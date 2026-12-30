import type { GitHubSyncConfig, WorkspaceData } from '../types/workspace'
import { clonePlain } from './db'

/**
 * UTF-8 safe Base64 encoder (supports Thai characters and large payloads without call-stack overflow).
 */
export function encodeUtf8Base64(text: string): string {
  const bytes = new TextEncoder().encode(text)
  let binary = ''
  const chunkSize = 0x8000
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const chunk = bytes.subarray(i, i + chunkSize)
    binary += String.fromCharCode(...chunk)
  }
  return btoa(binary)
}

/**
 * UTF-8 safe Base64 decoder for GitHub Contents API payloads.
 */
export function decodeUtf8Base64(base64: string): string {
  const cleaned = base64.replace(/\s/g, '')
  const binary = atob(cleaned)
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i)
  }
  return new TextDecoder().decode(bytes)
}

function buildHeaders(token: string): HeadersInit {
  return {
    Accept: 'application/vnd.github+json',
    Authorization: `Bearer ${token.trim()}`,
    'X-GitHub-Api-Version': '2022-11-28',
  }
}

function encodeRepoPath(filePath: string): string {
  return filePath
    .replace(/^\/+/, '')
    .split('/')
    .map((segment) => encodeURIComponent(segment))
    .join('/')
}

export interface RepoVerifyResult {
  ok: boolean
  isPrivate: boolean
  fullName: string
  defaultBranch: string
  canPush: boolean
  errorMessage?: string
}

export async function verifyGitHubRepository(config: GitHubSyncConfig): Promise<RepoVerifyResult> {
  const url = `https://api.github.com/repos/${encodeURIComponent(config.owner)}/${encodeURIComponent(config.repo)}?_t=${Date.now()}`
  try {
    const res = await fetch(url, {
      method: 'GET',
      headers: buildHeaders(config.token),
    })

    if (!res.ok) {
      if (res.status === 401) {
        return {
          ok: false,
          isPrivate: false,
          fullName: '',
          defaultBranch: 'main',
          canPush: false,
          errorMessage: 'Token ไม่ถูกต้องหรือหมดอายุ (401 Unauthorized)',
        }
      }
      if (res.status === 404) {
        return {
          ok: false,
          isPrivate: false,
          fullName: '',
          defaultBranch: 'main',
          canPush: false,
          errorMessage: 'ไม่พบ Repository หรือ Token นี้ไม่ได้รับสิทธิ์เข้าถึง Repo ดังกล่าว (404)',
        }
      }
      return {
        ok: false,
        isPrivate: false,
        fullName: '',
        defaultBranch: 'main',
        canPush: false,
        errorMessage: `เชื่อมต่อ GitHub ไม่สำเร็จ (HTTP ${res.status})`,
      }
    }

    const body = (await res.json()) as {
      private: boolean
      full_name: string
      default_branch: string
      permissions?: { push?: boolean }
    }

    return {
      ok: true,
      isPrivate: Boolean(body.private),
      fullName: body.full_name,
      defaultBranch: body.default_branch || 'main',
      canPush: body.permissions?.push ?? true,
    }
  } catch (err) {
    return {
      ok: false,
      isPrivate: false,
      fullName: '',
      defaultBranch: 'main',
      canPush: false,
      errorMessage: err instanceof Error ? err.message : 'ไม่สามารถเชื่อมต่อเครือข่ายได้',
    }
  }
}

interface RemoteFileSnapshot {
  exists: boolean
  sha: string | null
  data: WorkspaceData | null
  rawJson: string | null
}

/**
 * Fetches `data/workspace.json` from Private GitHub Repo.
 * Note: Avoids `Cache-Control` request header because `api.github.com` CORS blocks it;
 * uses `?_t=Date.now()` query param for cache-busting instead.
 */
export async function fetchRemoteWorkspace(config: GitHubSyncConfig): Promise<RemoteFileSnapshot> {
  const path = encodeRepoPath(config.filePath || 'data/workspace.json')
  const url = `https://api.github.com/repos/${encodeURIComponent(config.owner)}/${encodeURIComponent(config.repo)}/contents/${path}?ref=${encodeURIComponent(config.branch || 'main')}&_t=${Date.now()}`

  const res = await fetch(url, {
    method: 'GET',
    headers: buildHeaders(config.token),
  })

  if (res.status === 404) {
    return { exists: false, sha: null, data: null, rawJson: null }
  }

  if (!res.ok) {
    const errText = await res.text().catch(() => '')
    throw new Error(`ดึงข้อมูลจาก GitHub ไม่สำเร็จ (HTTP ${res.status}): ${errText.slice(0, 140)}`)
  }

  const payload = (await res.json()) as {
    sha: string
    content?: string
    encoding?: string
    git_url?: string
  }

  let base64Content = payload.content || ''

  // Handle files > 1MB seamlessly via Git Blob endpoint
  if (!base64Content && payload.git_url) {
    const blobRes = await fetch(`${payload.git_url}?_t=${Date.now()}`, {
      method: 'GET',
      headers: buildHeaders(config.token),
    })
    if (!blobRes.ok) {
      throw new Error(`โหลด Git Blob ไม่สำเร็จ (HTTP ${blobRes.status})`)
    }
    const blobJson = (await blobRes.json()) as { content: string }
    base64Content = blobJson.content
  }

  const rawJson = decodeUtf8Base64(base64Content)
  const parsed = JSON.parse(rawJson) as WorkspaceData

  return {
    exists: true,
    sha: payload.sha,
    data: normalizeWorkspace(parsed),
    rawJson,
  }
}

function normalizeWorkspace(input: Partial<WorkspaceData> | null | undefined): WorkspaceData {
  return {
    schemaVersion: 1,
    lastUpdatedAt: input?.lastUpdatedAt || new Date().toISOString(),
    projects: Array.isArray(input?.projects) ? input.projects : [],
    tags: Array.isArray(input?.tags) ? input.tags : [],
    tasks: Array.isArray(input?.tasks)
      ? input.tasks.map((t) => ({
          ...t,
          archived: Boolean(t.archived),
          isPinned: Boolean(t.isPinned),
          tagIds: Array.isArray(t.tagIds) ? t.tagIds : [],
          subtasks: Array.isArray(t.subtasks) ? t.subtasks : [],
          deletedAt: t.deletedAt ?? null,
        }))
      : [],
  }
}

interface TimestampedEntity {
  id: string
  updatedAt: string
  deletedAt: string | null
}

function mergeEntityMaps<T extends TimestampedEntity>(
  localItems: T[],
  remoteItems: T[],
): { merged: T[]; remoteChanged: boolean; localChanged: boolean } {
  const map = new Map<string, T>()
  let remoteChanged = false
  let localChanged = false

  const remoteById = new Map(remoteItems.map((item) => [item.id, item]))
  const localById = new Map(localItems.map((item) => [item.id, item]))

  for (const rItem of remoteItems) {
    map.set(rItem.id, rItem)
  }

  for (const lItem of localItems) {
    const rItem = remoteById.get(lItem.id)
    if (!rItem) {
      map.set(lItem.id, lItem)
      remoteChanged = true
      continue
    }

    const lTime = Date.parse(lItem.updatedAt) || 0
    const rTime = Date.parse(rItem.updatedAt) || 0

    if (lTime > rTime) {
      map.set(lItem.id, lItem)
      remoteChanged = true
    } else if (rTime > lTime) {
      map.set(lItem.id, rItem)
      localChanged = true
    }
  }

  for (const rItem of remoteItems) {
    if (!localById.has(rItem.id)) {
      localChanged = true
    }
  }

  return {
    merged: Array.from(map.values()),
    remoteChanged,
    localChanged,
  }
}

/**
 * Entity-Level Last-Write-Wins Merge across Projects, Tags, and Tasks.
 * Prevents changes made on Mobile from overwriting distinct cards edited on Desktop.
 */
export function mergeWorkspaces(
  localRaw: WorkspaceData,
  remoteRaw: WorkspaceData,
): { merged: WorkspaceData; shouldPushToRemote: boolean; localUpdatedFromRemote: boolean } {
  const local = normalizeWorkspace(clonePlain(localRaw))
  const remote = normalizeWorkspace(remoteRaw)

  const projMerge = mergeEntityMaps(local.projects, remote.projects)
  const tagMerge = mergeEntityMaps(local.tags, remote.tags)
  const taskMerge = mergeEntityMaps(local.tasks, remote.tasks)

  const shouldPushToRemote =
    projMerge.remoteChanged || tagMerge.remoteChanged || taskMerge.remoteChanged
  const localUpdatedFromRemote =
    projMerge.localChanged || tagMerge.localChanged || taskMerge.localChanged

  const latestTimestamp = shouldPushToRemote
    ? new Date().toISOString()
    : remote.lastUpdatedAt || local.lastUpdatedAt

  return {
    merged: {
      schemaVersion: 1,
      lastUpdatedAt: latestTimestamp,
      projects: projMerge.merged,
      tags: tagMerge.merged,
      tasks: taskMerge.merged,
    },
    shouldPushToRemote,
    localUpdatedFromRemote,
  }
}

async function putRemoteWorkspace(
  config: GitHubSyncConfig,
  data: WorkspaceData,
  sha: string | null,
): Promise<string> {
  const path = encodeRepoPath(config.filePath || 'data/workspace.json')
  const url = `https://api.github.com/repos/${encodeURIComponent(config.owner)}/${encodeURIComponent(config.repo)}/contents/${path}`

  const formattedJson = JSON.stringify(clonePlain(data), null, 2)
  const contentBase64 = encodeUtf8Base64(formattedJson)

  const body: Record<string, unknown> = {
    message: `chore(sync): update workspace [${new Date().toISOString()}]`,
    content: contentBase64,
    branch: config.branch || 'main',
  }
  if (sha) {
    body.sha = sha
  }

  const res = await fetch(url, {
    method: 'PUT',
    headers: {
      ...buildHeaders(config.token),
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body),
  })

  if (res.status === 409 || res.status === 422) {
    const conflictError = new Error('SHA_CONFLICT')
    conflictError.name = 'GitHubShaConflictError'
    throw conflictError
  }

  if (!res.ok) {
    const errText = await res.text().catch(() => '')
    throw new Error(`บันทึกข้อมูลขึ้น GitHub ไม่สำเร็จ (HTTP ${res.status}): ${errText.slice(0, 140)}`)
  }

  const result = (await res.json()) as { content?: { sha?: string } }
  return result.content?.sha || ''
}

export interface SyncExecutionResult {
  workspace: WorkspaceData
  sha: string | null
  pushed: boolean
  pulledChanges: boolean
}

/**
 * Full bidirectional sync cycle (Pull -> Entity Merge -> Conditional Push -> Conflict Retry).
 */
export async function performGitHubSync(
  config: GitHubSyncConfig,
  localWorkspace: WorkspaceData,
  forcePush = false,
): Promise<SyncExecutionResult> {
  const attemptSync = async (): Promise<SyncExecutionResult> => {
    const remote = await fetchRemoteWorkspace(config)

    // First-time bootstrap: create data/workspace.json in the Private Repo
    if (!remote.exists || !remote.data) {
      const payload: WorkspaceData = {
        ...clonePlain(localWorkspace),
        schemaVersion: 1,
        lastUpdatedAt: new Date().toISOString(),
      }
      const newSha = await putRemoteWorkspace(config, payload, null)
      return {
        workspace: payload,
        sha: newSha,
        pushed: true,
        pulledChanges: false,
      }
    }

    const { merged, shouldPushToRemote, localUpdatedFromRemote } = mergeWorkspaces(
      localWorkspace,
      remote.data,
    )

    if (shouldPushToRemote || forcePush) {
      const newSha = await putRemoteWorkspace(config, merged, remote.sha)
      return {
        workspace: merged,
        sha: newSha,
        pushed: true,
        pulledChanges: localUpdatedFromRemote,
      }
    }

    return {
      workspace: merged,
      sha: remote.sha,
      pushed: false,
      pulledChanges: localUpdatedFromRemote,
    }
  }

  try {
    return await attemptSync()
  } catch (err) {
    // Automatic retry once if another device pushed between our GET and PUT
    if (err instanceof Error && err.name === 'GitHubShaConflictError') {
      return await attemptSync()
    }
    throw err
  }
}
