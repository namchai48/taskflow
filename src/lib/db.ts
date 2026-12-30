import { get, set, del } from 'idb-keyval'
import { toRaw } from 'vue'
import type { GitHubSyncConfig, WorkspaceData } from '../types/workspace'

const WORKSPACE_KEY = 'taskflow:workspace:v1'
const REMOTE_SHA_KEY = 'taskflow:remote_sha:v1'
const LAST_SYNCED_KEY = 'taskflow:last_synced_at:v1'
const GITHUB_CONFIG_KEY = 'taskflow:github_config:v1'
const THEME_KEY = 'taskflow:theme:v1'

/**
 * Strips Vue 3 reactive Proxy wrappers safely before persisting into IndexedDB
 * to prevent `DataCloneError: Proxy object could not be cloned`.
 */
export function clonePlain<T>(value: T): T {
  return JSON.parse(JSON.stringify(toRaw(value))) as T
}

export async function loadLocalWorkspace(): Promise<WorkspaceData | null> {
  try {
    const stored = await get<WorkspaceData>(WORKSPACE_KEY)
    if (stored && typeof stored === 'object' && Array.isArray(stored.tasks)) {
      return stored
    }
  } catch {
    // Fallback to localStorage if IndexedDB is blocked
    const fallback = localStorage.getItem(WORKSPACE_KEY)
    if (fallback) {
      try {
        return JSON.parse(fallback) as WorkspaceData
      } catch {
        return null
      }
    }
  }
  return null
}

export async function saveLocalWorkspace(data: WorkspaceData): Promise<void> {
  const plain = clonePlain(data)
  try {
    await set(WORKSPACE_KEY, plain)
  } catch {
    localStorage.setItem(WORKSPACE_KEY, JSON.stringify(plain))
  }
}

export async function loadRemoteSha(): Promise<string | null> {
  try {
    return (await get<string>(REMOTE_SHA_KEY)) ?? null
  } catch {
    return localStorage.getItem(REMOTE_SHA_KEY)
  }
}

export async function saveRemoteSha(sha: string | null): Promise<void> {
  try {
    if (sha) {
      await set(REMOTE_SHA_KEY, sha)
    } else {
      await del(REMOTE_SHA_KEY)
    }
  } catch {
    if (sha) localStorage.setItem(REMOTE_SHA_KEY, sha)
    else localStorage.removeItem(REMOTE_SHA_KEY)
  }
}

export async function loadLastSyncedAt(): Promise<string | null> {
  try {
    return (await get<string>(LAST_SYNCED_KEY)) ?? null
  } catch {
    return localStorage.getItem(LAST_SYNCED_KEY)
  }
}

export async function saveLastSyncedAt(iso: string | null): Promise<void> {
  try {
    if (iso) await set(LAST_SYNCED_KEY, iso)
    else await del(LAST_SYNCED_KEY)
  } catch {
    if (iso) localStorage.setItem(LAST_SYNCED_KEY, iso)
    else localStorage.removeItem(LAST_SYNCED_KEY)
  }
}

export function loadGitHubConfig(): GitHubSyncConfig | null {
  try {
    const raw = localStorage.getItem(GITHUB_CONFIG_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as GitHubSyncConfig
    if (!parsed.owner || !parsed.repo || !parsed.token) return null
    return {
      owner: parsed.owner.trim(),
      repo: parsed.repo.trim(),
      branch: (parsed.branch || 'main').trim(),
      filePath: (parsed.filePath || 'data/workspace.json').trim().replace(/^\/+/, ''),
      token: parsed.token.trim(),
      autoSync: parsed.autoSync ?? true,
    }
  } catch {
    return null
  }
}

export function saveGitHubConfig(config: GitHubSyncConfig | null): void {
  if (!config) {
    localStorage.removeItem(GITHUB_CONFIG_KEY)
    return
  }
  localStorage.setItem(
    GITHUB_CONFIG_KEY,
    JSON.stringify({
      ...config,
      owner: config.owner.trim(),
      repo: config.repo.trim(),
      branch: (config.branch || 'main').trim(),
      filePath: (config.filePath || 'data/workspace.json').trim().replace(/^\/+/, ''),
      token: config.token.trim(),
    }),
  )
}

export type ThemePreference = 'light' | 'dark' | 'system'

export function loadThemePreference(): ThemePreference {
  const saved = localStorage.getItem(THEME_KEY)
  if (saved === 'light' || saved === 'dark' || saved === 'system') return saved
  return 'system'
}

export function saveThemePreference(theme: ThemePreference): void {
  localStorage.setItem(THEME_KEY, theme)
}
