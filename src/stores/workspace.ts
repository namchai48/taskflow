import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import {
  PROJECT_COLORS,
  type GitHubSyncConfig,
  type PriorityLevel,
  type Project,
  type SyncState,
  type Tag,
  type Task,
  type TaskStatus,
  type ViewMode,
  type WorkspaceData,
} from '../types/workspace'
import {
  createId,
  getLocalTodayISO,
  isTaskDueToday,
  isTaskOverdue,
  parseQuickCapture,
} from '../lib/dateUtils'
import {
  clonePlain,
  loadGitHubConfig,
  loadLastSyncedAt,
  loadLocalWorkspace,
  loadRemoteSha,
  loadThemePreference,
  saveGitHubConfig,
  saveLastSyncedAt,
  saveLocalWorkspace,
  saveRemoteSha,
  saveThemePreference,
  type ThemePreference,
} from '../lib/db'
import { compareOrderKeys, generateKeyBetween, generateSequentialKeys } from '../lib/ordering'
import { fetchRemoteWorkspace, mergeWorkspaces, performGitHubSync } from '../lib/githubSync'

function createStarterWorkspace(): WorkspaceData {
  const seedTime = '2026-01-01T00:00:00.000Z'
  const today = getLocalTodayISO()
  const keys = generateSequentialKeys(4)

  return {
    schemaVersion: 1,
    lastUpdatedAt: seedTime,
    projects: [
      {
        id: 'proj_starter_work',
        name: 'งานหลัก',
        color: '#4f46e5',
        sortOrder: keys[0]!,
        archived: false,
        updatedAt: seedTime,
        deletedAt: null,
      },
      {
        id: 'proj_starter_personal',
        name: 'โปรเจกต์ส่วนตัว',
        color: '#059669',
        sortOrder: keys[1]!,
        archived: false,
        updatedAt: seedTime,
        deletedAt: null,
      },
    ],
    tags: [
      {
        id: 'tag_starter_focus',
        name: 'โฟกัส',
        color: '#6366f1',
        updatedAt: seedTime,
        deletedAt: null,
      },
      {
        id: 'tag_starter_urgent',
        name: 'ด่วน',
        color: '#e11d48',
        updatedAt: seedTime,
        deletedAt: null,
      },
    ],
    tasks: [
      {
        id: 'task_starter_welcome',
        projectId: 'proj_starter_personal',
        title: 'เชื่อมต่อ GitHub Private Repo เพื่อ Sync ข้อมูลข้ามอุปกรณ์',
        description:
          'คลิกปุ่ม **GitHub Sync** ด้านซ้ายล่างหรือมุมขวาบน แล้วใส่ Fine-Grained Personal Access Token ของ Private Repo สำหรับเก็บข้อมูลส่วนตัว',
        status: 'todo',
        priority: 1,
        sortOrder: keys[0]!,
        scheduledDate: today,
        dueDate: null,
        estimatedMinutes: 15,
        tagIds: ['tag_starter_focus'],
        subtasks: [
          { id: 'sub_s1', title: 'สร้าง Private Repo เปล่าสำหรับเก็บข้อมูลบน GitHub', completed: false },
          { id: 'sub_s2', title: 'สร้าง Fine-Grained PAT (สิทธิ์ Contents: Read & Write)', completed: false },
          { id: 'sub_s3', title: 'กรอกค่าในหน้าตั้งค่า GitHub Sync', completed: false },
        ],
        isPinned: true,
        archived: false,
        completedAt: null,
        createdAt: seedTime,
        updatedAt: seedTime,
        deletedAt: null,
      },
      {
        id: 'task_starter_kanban',
        projectId: 'proj_starter_work',
        title: 'ทดลองลากการ์ดข้ามคอลัมน์ หรือกดปุ่ม N เพื่อจดงานด่วน',
        description:
          'รองรับการพิมพ์สูตรลัด เช่น `สรุปแผนงาน !p1 @วันนี้ ~45m #ด่วน` ระบบจะแยกความสำคัญ วันลงมือทำ เวลา และแท็กให้อัตโนมัติ',
        status: 'in_progress',
        priority: 2,
        sortOrder: keys[1]!,
        scheduledDate: today,
        dueDate: today,
        estimatedMinutes: 30,
        tagIds: [],
        subtasks: [],
        isPinned: false,
        archived: false,
        completedAt: null,
        createdAt: seedTime,
        updatedAt: seedTime,
        deletedAt: null,
      },
      {
        id: 'task_starter_inbox',
        projectId: null,
        title: 'ไอเดียงานใหม่ที่จดเข้ามาใน Inbox รอจัดลำดับ',
        description: 'งานที่เพิ่งนึกออกให้โยนเข้า Inbox ก่อน แล้วค่อยลากไปวางใน Todo พร้อมกำหนดวันทำ',
        status: 'inbox',
        priority: 3,
        sortOrder: keys[2]!,
        scheduledDate: null,
        dueDate: null,
        estimatedMinutes: 20,
        tagIds: [],
        subtasks: [],
        isPinned: false,
        archived: false,
        completedAt: null,
        createdAt: seedTime,
        updatedAt: seedTime,
        deletedAt: null,
      },
    ],
  }
}

function isUntouchedStarterWorkspace(ws: WorkspaceData): boolean {
  return ws.lastUpdatedAt === '2026-01-01T00:00:00.000Z'
}

export interface NewTaskInput {
  title: string
  description?: string
  status?: TaskStatus
  priority?: PriorityLevel
  projectId?: string | null
  scheduledDate?: string | null
  dueDate?: string | null
  estimatedMinutes?: number | null
  tagIds?: string[]
  parseSyntax?: boolean
}

export const useWorkspaceStore = defineStore('workspace', () => {
  // Core Workspace State
  const projects = ref<Project[]>([])
  const tags = ref<Tag[]>([])
  const tasks = ref<Task[]>([])
  const lastUpdatedAt = ref<string>('2026-01-01T00:00:00.000Z')
  const isHydrated = ref(false)

  // UI & Filter State
  const activeView = ref<ViewMode>('kanban')
  const mobileActiveColumn = ref<TaskStatus>('todo')
  const selectedProjectId = ref<string>('all') // 'all' | 'unassigned' | project.id
  const selectedPriority = ref<PriorityLevel | null>(null)
  const selectedTagId = ref<string | null>(null)
  const todayOnlyFilter = ref(false)
  const showArchivedDone = ref(false)
  const searchQuery = ref('')
  const activeTaskId = ref<string | null>(null)
  const isQuickAddOpen = ref(false)
  const quickAddDefaultStatus = ref<TaskStatus>('inbox')
  const isSyncModalOpen = ref(false)
  const isProjectModalOpen = ref(false)
  const isSidebarCollapsed = ref(false)
  const theme = ref<ThemePreference>('system')

  // GitHub Sync State
  const githubConfig = ref<GitHubSyncConfig | null>(null)
  const syncState = ref<SyncState>('disconnected')
  const syncError = ref<string | null>(null)
  const lastSyncedAt = ref<string | null>(null)
  const remoteSha = ref<string | null>(null)

  const AUTO_SYNC_IDLE_MS = 5000
  const VISIBILITY_SYNC_COOLDOWN_MS = 15000

  let debounceTimer: ReturnType<typeof setTimeout> | null = null
  let isSyncInFlight = false
  let pendingSyncAfterFlight = false
  let mutationRevision = 0
  let lastUserActionAt = 0

  // Theme management
  function applyTheme(pref: ThemePreference) {
    theme.value = pref
    saveThemePreference(pref)
    const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches
    const shouldBeDark = pref === 'dark' || (pref === 'system' && prefersDark)
    document.documentElement.classList.toggle('dark', shouldBeDark)

    const metaTheme = document.querySelector('meta[name="theme-color"]')
    if (metaTheme) {
      metaTheme.setAttribute('content', shouldBeDark ? '#0f172a' : '#ffffff')
    }
  }

  function cycleTheme() {
    const order: ThemePreference[] = ['system', 'light', 'dark']
    const next = order[(order.indexOf(theme.value) + 1) % order.length]!
    applyTheme(next)
  }

  // Computed getters
  const activeProjects = computed(() =>
    projects.value
      .filter((p) => !p.deletedAt && !p.archived)
      .sort((a, b) => compareOrderKeys(a.sortOrder, b.sortOrder)),
  )

  const projectsById = computed(() => {
    const map = new Map<string, Project>()
    for (const p of projects.value) {
      if (!p.deletedAt) map.set(p.id, p)
    }
    return map
  })

  const activeTags = computed(() =>
    tags.value.filter((t) => !t.deletedAt).sort((a, b) => a.name.localeCompare(b.name, 'th')),
  )

  const tagsById = computed(() => {
    const map = new Map<string, Tag>()
    for (const t of tags.value) {
      if (!t.deletedAt) map.set(t.id, t)
    }
    return map
  })

  const allLivingTasks = computed(() => tasks.value.filter((t) => !t.deletedAt))

  const filteredTasks = computed(() => {
    const q = searchQuery.value.trim().toLowerCase()
    const today = getLocalTodayISO()

    return allLivingTasks.value.filter((task) => {
      if (task.archived && !showArchivedDone.value) return false

      if (selectedProjectId.value === 'unassigned') {
        if (task.projectId !== null) return false
      } else if (selectedProjectId.value !== 'all') {
        if (task.projectId !== selectedProjectId.value) return false
      }

      if (selectedPriority.value !== null && task.priority !== selectedPriority.value) {
        return false
      }

      if (selectedTagId.value !== null && !task.tagIds.includes(selectedTagId.value)) {
        return false
      }

      if (todayOnlyFilter.value) {
        const relevantToday =
          task.scheduledDate === today ||
          isTaskDueToday(task.dueDate) ||
          isTaskOverdue(task.dueDate, task.status) ||
          task.status === 'in_progress'
        if (!relevantToday) return false
      }

      if (q) {
        const inTitle = task.title.toLowerCase().includes(q)
        const inDesc = task.description.toLowerCase().includes(q)
        const inSub = task.subtasks.some((s) => s.title.toLowerCase().includes(q))
        if (!inTitle && !inDesc && !inSub) return false
      }

      return true
    })
  })

  function sortTasksForColumn(list: Task[]): Task[] {
    return [...list].sort((a, b) => {
      if (a.isPinned !== b.isPinned) return a.isPinned ? -1 : 1
      const keyCmp = compareOrderKeys(a.sortOrder, b.sortOrder)
      if (keyCmp !== 0) return keyCmp
      return a.createdAt.localeCompare(b.createdAt)
    })
  }

  const tasksByStatus = computed<Record<TaskStatus, Task[]>>(() => {
    const buckets: Record<TaskStatus, Task[]> = {
      inbox: [],
      todo: [],
      in_progress: [],
      blocked: [],
      done: [],
    }
    for (const task of filteredTasks.value) {
      buckets[task.status].push(task)
    }
    return {
      inbox: sortTasksForColumn(buckets.inbox),
      todo: sortTasksForColumn(buckets.todo),
      in_progress: sortTasksForColumn(buckets.in_progress),
      blocked: sortTasksForColumn(buckets.blocked),
      done: sortTasksForColumn(buckets.done),
    }
  })

  const todayFocusTasks = computed(() => {
    const today = getLocalTodayISO()
    return allLivingTasks.value
      .filter((t) => {
        if (t.archived) return false
        if (t.status === 'done') {
          return t.completedAt?.slice(0, 10) === today
        }
        return (
          t.status === 'in_progress' ||
          (t.scheduledDate !== null && t.scheduledDate <= today) ||
          isTaskDueToday(t.dueDate) ||
          isTaskOverdue(t.dueDate, t.status)
        )
      })
      .sort((a, b) => {
        if (a.status === 'done' && b.status !== 'done') return 1
        if (a.status !== 'done' && b.status === 'done') return -1
        if (a.priority !== b.priority) return a.priority - b.priority
        return compareOrderKeys(a.sortOrder, b.sortOrder)
      })
  })

  const workloadSummary = computed(() => {
    const focusActive = filteredTasks.value.filter(
      (t) => t.status === 'todo' || t.status === 'in_progress',
    )
    const totalMinutes = focusActive.reduce((sum, t) => sum + (t.estimatedMinutes || 0), 0)
    const overdueCount = allLivingTasks.value.filter(
      (t) => !t.archived && isTaskOverdue(t.dueDate, t.status),
    ).length
    const inboxCount = allLivingTasks.value.filter(
      (t) => !t.archived && t.status === 'inbox',
    ).length

    return {
      activeCount: focusActive.length,
      totalMinutes,
      overdueCount,
      inboxCount,
    }
  })

  const activeTask = computed(() => {
    if (!activeTaskId.value) return null
    return allLivingTasks.value.find((t) => t.id === activeTaskId.value) ?? null
  })

  function getSnapshot(): WorkspaceData {
    return {
      schemaVersion: 1,
      lastUpdatedAt: lastUpdatedAt.value,
      projects: projects.value,
      tags: tags.value,
      tasks: tasks.value,
    }
  }

  function applyWorkspaceSnapshot(ws: WorkspaceData) {
    projects.value = ws.projects
    tags.value = ws.tags
    tasks.value = ws.tasks
    lastUpdatedAt.value = ws.lastUpdatedAt
  }

  function scheduleAutoSync() {
    if (!githubConfig.value?.autoSync) return
    if (debounceTimer) clearTimeout(debounceTimer)

    const elapsed = Date.now() - lastUserActionAt
    const waitMs = Math.max(500, AUTO_SYNC_IDLE_MS - elapsed)

    debounceTimer = setTimeout(() => {
      debounceTimer = null
      void syncNow()
    }, waitMs)
  }

  async function persistAndScheduleSync() {
    mutationRevision += 1
    lastUserActionAt = Date.now()
    lastUpdatedAt.value = new Date(lastUserActionAt).toISOString()
    await saveLocalWorkspace(getSnapshot())

    if (!githubConfig.value) {
      syncState.value = 'disconnected'
      return
    }

    if (!navigator.onLine) {
      syncState.value = 'offline'
      return
    }

    syncState.value = 'pending'
    if (!githubConfig.value.autoSync) {
      return
    }

    scheduleAutoSync()
  }

  async function syncNow(forcePush = false): Promise<boolean> {
    if (!githubConfig.value) {
      syncState.value = 'disconnected'
      return false
    }
    if (!navigator.onLine) {
      syncState.value = 'offline'
      return false
    }

    if (isSyncInFlight) {
      pendingSyncAfterFlight = true
      return false
    }

    if (debounceTimer) {
      clearTimeout(debounceTimer)
      debounceTimer = null
    }

    isSyncInFlight = true
    syncState.value = 'syncing'
    syncError.value = null

    const revisionAtStart = mutationRevision
    const snapshotAtStart = clonePlain(getSnapshot())

    try {
      // If this device still only has the untouched starter template, pull remote cleanly first
      if (isUntouchedStarterWorkspace(snapshotAtStart) && !forcePush) {
        const remote = await fetchRemoteWorkspace(githubConfig.value)
        if (remote.exists && remote.data) {
          if (mutationRevision === revisionAtStart) {
            applyWorkspaceSnapshot(remote.data)
            await saveLocalWorkspace(remote.data)
          } else {
            const reconciled = mergeWorkspaces(getSnapshot(), remote.data)
            applyWorkspaceSnapshot(reconciled.merged)
            await saveLocalWorkspace(reconciled.merged)
          }
          remoteSha.value = remote.sha
          await saveRemoteSha(remote.sha)
          const nowIso = new Date().toISOString()
          lastSyncedAt.value = nowIso
          await saveLastSyncedAt(nowIso)
          syncState.value = mutationRevision === revisionAtStart ? 'synced' : 'pending'
          if (mutationRevision !== revisionAtStart) {
            scheduleAutoSync()
          }
          return true
        }
      }

      const result = await performGitHubSync(githubConfig.value, snapshotAtStart, forcePush)
      remoteSha.value = result.sha
      await saveRemoteSha(result.sha)

      const hasNewLocalEditsDuringFlight = mutationRevision !== revisionAtStart

      if (!hasNewLocalEditsDuringFlight) {
        if (result.pulledChanges) {
          applyWorkspaceSnapshot(result.workspace)
          await saveLocalWorkspace(result.workspace)
        }
        const nowIso = new Date().toISOString()
        lastSyncedAt.value = nowIso
        await saveLastSyncedAt(nowIso)
        syncState.value = 'synced'
      } else {
        if (result.pulledChanges) {
          const reconciled = mergeWorkspaces(getSnapshot(), result.workspace)
          if (reconciled.localUpdatedFromRemote) {
            applyWorkspaceSnapshot(reconciled.merged)
            await saveLocalWorkspace(reconciled.merged)
          }
        }
        const nowIso = new Date().toISOString()
        lastSyncedAt.value = nowIso
        await saveLastSyncedAt(nowIso)
        syncState.value = 'pending'
        scheduleAutoSync()
      }

      return true
    } catch (err) {
      syncState.value = 'error'
      syncError.value = err instanceof Error ? err.message : 'ซิงก์ข้อมูลไม่สำเร็จ'
      return false
    } finally {
      isSyncInFlight = false
      if (pendingSyncAfterFlight) {
        pendingSyncAfterFlight = false
        if (Date.now() - lastUserActionAt < AUTO_SYNC_IDLE_MS && githubConfig.value?.autoSync) {
          scheduleAutoSync()
        } else {
          void syncNow()
        }
      }
    }
  }

  async function initialize() {
    if (isHydrated.value) return

    applyTheme(loadThemePreference())
    githubConfig.value = loadGitHubConfig()
    remoteSha.value = await loadRemoteSha()
    lastSyncedAt.value = await loadLastSyncedAt()

    const localData = await loadLocalWorkspace()
    if (localData) {
      applyWorkspaceSnapshot(localData)
    } else {
      const starter = createStarterWorkspace()
      applyWorkspaceSnapshot(starter)
      await saveLocalWorkspace(starter)
    }

    isHydrated.value = true

    if (githubConfig.value) {
      syncState.value = navigator.onLine ? 'idle' : 'offline'
      if (navigator.onLine) {
        void syncNow()
      }
    } else {
      syncState.value = 'disconnected'
    }

    window.addEventListener('online', () => {
      if (githubConfig.value) {
        void syncNow()
      }
    })
    window.addEventListener('offline', () => {
      if (githubConfig.value) {
        syncState.value = 'offline'
      }
    })
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState !== 'visible' || !githubConfig.value || !navigator.onLine) {
        return
      }
      if (debounceTimer || Date.now() - lastUserActionAt < AUTO_SYNC_IDLE_MS) {
        return
      }
      const lastSyncMs = lastSyncedAt.value ? Date.parse(lastSyncedAt.value) : 0
      if (lastSyncMs && Date.now() - lastSyncMs < VISIBILITY_SYNC_COOLDOWN_MS) {
        return
      }
      void syncNow()
    })
  }

  // Tag Helpers
  function ensureTagByName(rawName: string): string {
    const clean = rawName.trim()
    const existing = tags.value.find(
      (t) => !t.deletedAt && t.name.toLowerCase() === clean.toLowerCase(),
    )
    if (existing) return existing.id

    const now = new Date().toISOString()
    const color = PROJECT_COLORS[tags.value.length % PROJECT_COLORS.length]!
    const newTag: Tag = {
      id: createId('tag'),
      name: clean,
      color,
      updatedAt: now,
      deletedAt: null,
    }
    tags.value.push(newTag)
    return newTag.id
  }

  function addTag(name: string, color: string): Tag {
    const now = new Date().toISOString()
    const newTag: Tag = {
      id: createId('tag'),
      name: name.trim(),
      color,
      updatedAt: now,
      deletedAt: null,
    }
    tags.value.push(newTag)
    void persistAndScheduleSync()
    return newTag
  }

  function deleteTag(tagId: string) {
    const now = new Date().toISOString()
    const target = tags.value.find((t) => t.id === tagId)
    if (target) {
      target.deletedAt = now
      target.updatedAt = now
    }
    for (const task of tasks.value) {
      if (task.tagIds.includes(tagId)) {
        task.tagIds = task.tagIds.filter((id) => id !== tagId)
        task.updatedAt = now
      }
    }
    if (selectedTagId.value === tagId) selectedTagId.value = null
    void persistAndScheduleSync()
  }

  // Project Operations
  function addProject(name: string, color: string): Project {
    const now = new Date().toISOString()
    const lastProj = activeProjects.value[activeProjects.value.length - 1]
    const sortOrder = generateKeyBetween(lastProj?.sortOrder ?? null, null)
    const proj: Project = {
      id: createId('proj'),
      name: name.trim(),
      color,
      sortOrder,
      archived: false,
      updatedAt: now,
      deletedAt: null,
    }
    projects.value.push(proj)
    void persistAndScheduleSync()
    return proj
  }

  function updateProject(projectId: string, patch: Partial<Pick<Project, 'name' | 'color' | 'archived'>>) {
    const target = projects.value.find((p) => p.id === projectId)
    if (!target) return
    const normalizedPatch = {
      ...patch,
      ...(patch.name !== undefined ? { name: patch.name.trim() } : {}),
    }
    Object.assign(target, normalizedPatch, { updatedAt: new Date().toISOString() })
    void persistAndScheduleSync()
  }

  function reorderProjects(newOrderedProjects: Project[]) {
    const keys = generateSequentialKeys(newOrderedProjects.length)
    const now = new Date().toISOString()
    newOrderedProjects.forEach((item, idx) => {
      const target = projects.value.find((p) => p.id === item.id)
      if (target && target.sortOrder !== keys[idx]) {
        target.sortOrder = keys[idx]!
        target.updatedAt = now
      }
    })
    void persistAndScheduleSync()
  }

  function deleteProject(projectId: string) {
    const now = new Date().toISOString()
    const target = projects.value.find((p) => p.id === projectId)
    if (!target) return
    target.deletedAt = now
    target.updatedAt = now

    for (const task of tasks.value) {
      if (task.projectId === projectId) {
        task.projectId = null
        task.updatedAt = now
      }
    }
    if (selectedProjectId.value === projectId) {
      selectedProjectId.value = 'all'
    }
    void persistAndScheduleSync()
  }

  // Task Operations
  function addTask(input: NewTaskInput): Task {
    const now = new Date().toISOString()
    const parsed = input.parseSyntax !== false ? parseQuickCapture(input.title) : null

    const finalTitle = parsed ? parsed.title : input.title.trim()
    const finalPriority: PriorityLevel = parsed?.priority ?? input.priority ?? 3
    const finalScheduledDate = parsed?.scheduledDate ?? input.scheduledDate ?? null
    const finalEstimated = parsed?.estimatedMinutes ?? input.estimatedMinutes ?? null
    const finalStatus: TaskStatus =
      input.status ?? (finalScheduledDate ? 'todo' : 'inbox')

    const resolvedTagIds = new Set<string>(input.tagIds ?? [])
    if (parsed?.tagNames.length) {
      for (const tagName of parsed.tagNames) {
        resolvedTagIds.add(ensureTagByName(tagName))
      }
    }

    const defaultProjId =
      input.projectId !== undefined
        ? input.projectId
        : selectedProjectId.value !== 'all' && selectedProjectId.value !== 'unassigned'
          ? selectedProjectId.value
          : null

    // Place new task at the top of its target column
    const colTasks = allLivingTasks.value
      .filter((t) => !t.archived && t.status === finalStatus)
      .sort((a, b) => compareOrderKeys(a.sortOrder, b.sortOrder))
    const firstKey = colTasks[0]?.sortOrder ?? null
    const sortOrder = generateKeyBetween(null, firstKey)

    const task: Task = {
      id: createId('task'),
      projectId: defaultProjId,
      title: finalTitle,
      description: input.description?.trim() ?? '',
      status: finalStatus,
      priority: finalPriority,
      sortOrder,
      scheduledDate: finalScheduledDate,
      dueDate: input.dueDate ?? null,
      estimatedMinutes: finalEstimated,
      tagIds: Array.from(resolvedTagIds),
      subtasks: [],
      isPinned: false,
      archived: false,
      completedAt: finalStatus === 'done' ? now : null,
      createdAt: now,
      updatedAt: now,
      deletedAt: null,
    }

    tasks.value.push(task)
    void persistAndScheduleSync()
    return task
  }

  function updateTask(
    taskId: string,
    patch: Partial<
      Omit<Task, 'id' | 'createdAt' | 'updatedAt' | 'deletedAt'>
    >,
  ) {
    const task = tasks.value.find((t) => t.id === taskId)
    if (!task) return
    const now = new Date().toISOString()

    if (patch.status && patch.status !== task.status) {
      if (patch.status === 'done') {
        patch.completedAt = now
      } else if (task.status === 'done') {
        patch.completedAt = null
      }
    }

    Object.assign(task, patch, { updatedAt: now })
    void persistAndScheduleSync()
  }

  function toggleTaskDone(taskId: string) {
    const task = tasks.value.find((t) => t.id === taskId)
    if (!task) return
    const nextStatus: TaskStatus = task.status === 'done' ? 'todo' : 'done'
    updateTask(taskId, { status: nextStatus })
  }

  function deleteTask(taskId: string) {
    const task = tasks.value.find((t) => t.id === taskId)
    if (!task) return
    const now = new Date().toISOString()
    task.deletedAt = now
    task.updatedAt = now
    if (activeTaskId.value === taskId) {
      activeTaskId.value = null
    }
    void persistAndScheduleSync()
  }

  /**
   * Called by Kanban drag-and-drop when a column's ordered array changes
   * (either reordered within the same column or dropped from another column).
   */
  function applyColumnDrop(targetStatus: TaskStatus, newOrderedTasks: Task[], movedIndex?: number) {
    const now = new Date().toISOString()

    if (
      typeof movedIndex === 'number' &&
      movedIndex >= 0 &&
      movedIndex < newOrderedTasks.length
    ) {
      const movedCard = newOrderedTasks[movedIndex]!
      const realTask = tasks.value.find((t) => t.id === movedCard.id)
      if (!realTask) return

      const prevCard = movedIndex > 0 ? newOrderedTasks[movedIndex - 1] : null
      const nextCard =
        movedIndex < newOrderedTasks.length - 1 ? newOrderedTasks[movedIndex + 1] : null

      // Ensure pinned consistency if dragged next to a pinned/unpinned boundary
      if (prevCard && prevCard.isPinned && !realTask.isPinned && nextCard?.isPinned) {
        realTask.isPinned = true
      } else if (nextCard && !nextCard.isPinned && realTask.isPinned && !prevCard?.isPinned) {
        realTask.isPinned = false
      }

      const prevKey =
        prevCard && prevCard.isPinned === realTask.isPinned ? prevCard.sortOrder : null
      const nextKey =
        nextCard && nextCard.isPinned === realTask.isPinned ? nextCard.sortOrder : null

      if (prevKey && nextKey && prevKey >= nextKey) {
        // Re-normalize keys in column if keys ever collided
        const freshKeys = generateSequentialKeys(newOrderedTasks.length)
        newOrderedTasks.forEach((item, idx) => {
          const t = tasks.value.find((x) => x.id === item.id)
          if (t) {
            t.sortOrder = freshKeys[idx]!
            t.updatedAt = now
          }
        })
      } else {
        realTask.sortOrder = generateKeyBetween(prevKey, nextKey)
      }

      if (realTask.status !== targetStatus) {
        if (targetStatus === 'done') {
          realTask.completedAt = now
        } else if (realTask.status === 'done') {
          realTask.completedAt = null
        }
        realTask.status = targetStatus
      }
      realTask.updatedAt = now
    } else {
      // Fallback full column re-index
      const freshKeys = generateSequentialKeys(newOrderedTasks.length)
      newOrderedTasks.forEach((item, idx) => {
        const realTask = tasks.value.find((t) => t.id === item.id)
        if (!realTask) return
        const changed =
          realTask.status !== targetStatus || realTask.sortOrder !== freshKeys[idx]
        if (changed) {
          if (targetStatus === 'done' && realTask.status !== 'done') {
            realTask.completedAt = now
          } else if (targetStatus !== 'done' && realTask.status === 'done') {
            realTask.completedAt = null
          }
          realTask.status = targetStatus
          realTask.sortOrder = freshKeys[idx]!
          realTask.updatedAt = now
        }
      })
    }

    void persistAndScheduleSync()
  }

  function sortColumnByPriority(status: TaskStatus) {
    const colTasks = [...tasksByStatus.value[status]]
    if (colTasks.length <= 1) return

    colTasks.sort((a, b) => {
      if (a.isPinned !== b.isPinned) return a.isPinned ? -1 : 1
      if (a.priority !== b.priority) return a.priority - b.priority
      if (a.dueDate && b.dueDate) return a.dueDate.localeCompare(b.dueDate)
      if (a.dueDate) return -1
      if (b.dueDate) return 1
      return a.createdAt.localeCompare(b.createdAt)
    })

    const keys = generateSequentialKeys(colTasks.length)
    const now = new Date().toISOString()
    colTasks.forEach((item, idx) => {
      const target = tasks.value.find((t) => t.id === item.id)
      if (target) {
        target.sortOrder = keys[idx]!
        target.updatedAt = now
      }
    })
    void persistAndScheduleSync()
  }

  function archiveCompletedTasks() {
    const now = new Date().toISOString()
    let changed = false
    for (const task of tasks.value) {
      if (!task.deletedAt && !task.archived && task.status === 'done') {
        task.archived = true
        task.updatedAt = now
        changed = true
      }
    }
    if (changed) {
      void persistAndScheduleSync()
    }
  }

  // Subtask helpers
  function addSubtask(taskId: string, title: string) {
    const task = tasks.value.find((t) => t.id === taskId)
    if (!task || !title.trim()) return
    task.subtasks.push({
      id: createId('sub'),
      title: title.trim(),
      completed: false,
    })
    task.updatedAt = new Date().toISOString()
    void persistAndScheduleSync()
  }

  function toggleSubtask(taskId: string, subtaskId: string) {
    const task = tasks.value.find((t) => t.id === taskId)
    if (!task) return
    const sub = task.subtasks.find((s) => s.id === subtaskId)
    if (!sub) return
    sub.completed = !sub.completed
    task.updatedAt = new Date().toISOString()
    void persistAndScheduleSync()
  }

  function deleteSubtask(taskId: string, subtaskId: string) {
    const task = tasks.value.find((t) => t.id === taskId)
    if (!task) return
    task.subtasks = task.subtasks.filter((s) => s.id !== subtaskId)
    task.updatedAt = new Date().toISOString()
    void persistAndScheduleSync()
  }

  // GitHub Configuration & JSON Backup
  async function connectGitHub(config: GitHubSyncConfig): Promise<boolean> {
    githubConfig.value = config
    saveGitHubConfig(config)
    return await syncNow()
  }

  async function disconnectGitHub() {
    if (debounceTimer) clearTimeout(debounceTimer)
    githubConfig.value = null
    saveGitHubConfig(null)
    remoteSha.value = null
    await saveRemoteSha(null)
    syncState.value = 'disconnected'
    syncError.value = null
  }

  function exportWorkspaceJson(): string {
    return JSON.stringify(getSnapshot(), null, 2)
  }

  async function importWorkspaceJson(rawJson: string) {
    const parsed = JSON.parse(rawJson) as WorkspaceData
    if (!parsed || !Array.isArray(parsed.tasks)) {
      throw new Error('รูปแบบไฟล์ JSON ไม่ถูกต้อง')
    }
    applyWorkspaceSnapshot({
      schemaVersion: 1,
      lastUpdatedAt: new Date().toISOString(),
      projects: Array.isArray(parsed.projects) ? parsed.projects : [],
      tags: Array.isArray(parsed.tags) ? parsed.tags : [],
      tasks: parsed.tasks,
    })
    await persistAndScheduleSync()
  }

  function openQuickAdd(status: TaskStatus = 'inbox') {
    quickAddDefaultStatus.value = status
    isQuickAddOpen.value = true
  }

  function clearFilters() {
    selectedProjectId.value = 'all'
    selectedPriority.value = null
    selectedTagId.value = null
    todayOnlyFilter.value = false
    searchQuery.value = ''
  }

  return {
    // State
    projects,
    tags,
    tasks,
    lastUpdatedAt,
    isHydrated,
    activeView,
    mobileActiveColumn,
    selectedProjectId,
    selectedPriority,
    selectedTagId,
    todayOnlyFilter,
    showArchivedDone,
    searchQuery,
    activeTaskId,
    isQuickAddOpen,
    quickAddDefaultStatus,
    isSyncModalOpen,
    isProjectModalOpen,
    isSidebarCollapsed,
    theme,
    githubConfig,
    syncState,
    syncError,
    lastSyncedAt,

    // Getters
    activeProjects,
    projectsById,
    activeTags,
    tagsById,
    allLivingTasks,
    filteredTasks,
    tasksByStatus,
    todayFocusTasks,
    workloadSummary,
    activeTask,

    // Actions
    initialize,
    applyTheme,
    cycleTheme,
    syncNow,
    connectGitHub,
    disconnectGitHub,
    addProject,
    updateProject,
    reorderProjects,
    deleteProject,
    addTag,
    ensureTagByName,
    deleteTag,
    addTask,
    updateTask,
    toggleTaskDone,
    deleteTask,
    applyColumnDrop,
    sortColumnByPriority,
    archiveCompletedTasks,
    addSubtask,
    toggleSubtask,
    deleteSubtask,
    exportWorkspaceJson,
    importWorkspaceJson,
    openQuickAdd,
    clearFilters,
  }
})
