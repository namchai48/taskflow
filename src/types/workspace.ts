export type TaskStatus = 'inbox' | 'todo' | 'in_progress' | 'blocked' | 'done'

export type PriorityLevel = 1 | 2 | 3 | 4

export type ViewMode = 'kanban' | 'today' | 'list'

export type SyncState =
  | 'disconnected'
  | 'idle'
  | 'pending'
  | 'syncing'
  | 'synced'
  | 'offline'
  | 'error'

export interface Subtask {
  id: string
  title: string
  completed: boolean
}

export interface Project {
  id: string
  name: string
  color: string
  sortOrder: string
  archived: boolean
  updatedAt: string
  deletedAt: string | null
}

export interface Tag {
  id: string
  name: string
  color: string
  updatedAt: string
  deletedAt: string | null
}

export interface Task {
  id: string
  projectId: string | null
  title: string
  description: string
  status: TaskStatus
  priority: PriorityLevel
  sortOrder: string
  scheduledDate: string | null // YYYY-MM-DD (Do Date)
  dueDate: string | null // YYYY-MM-DD (Deadline)
  estimatedMinutes: number | null
  tagIds: string[]
  subtasks: Subtask[]
  isPinned: boolean
  archived: boolean
  completedAt: string | null
  createdAt: string
  updatedAt: string
  deletedAt: string | null
}

export interface WorkspaceData {
  schemaVersion: number
  lastUpdatedAt: string
  projects: Project[]
  tags: Tag[]
  tasks: Task[]
}

export interface GitHubSyncConfig {
  owner: string
  repo: string
  branch: string
  filePath: string
  token: string
  autoSync: boolean
}

export interface KanbanColumnMeta {
  id: TaskStatus
  label: string
  shortLabel: string
  subtitle: string
  dotClass: string
  badgeClass: string
}

export const KANBAN_COLUMNS: KanbanColumnMeta[] = [
  {
    id: 'inbox',
    label: 'Inbox',
    shortLabel: 'Inbox',
    subtitle: 'งานจดด่วน รอจัดแผน',
    dotClass: 'bg-slate-400',
    badgeClass: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300',
  },
  {
    id: 'todo',
    label: 'Todo',
    shortLabel: 'Todo',
    subtitle: 'วางแผนจะลงมือทำ',
    dotClass: 'bg-blue-500',
    badgeClass: 'bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300',
  },
  {
    id: 'in_progress',
    label: 'In Progress',
    shortLabel: 'Doing',
    subtitle: 'กำลังโฟกัสทำอยู่',
    dotClass: 'bg-indigo-500',
    badgeClass: 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300',
  },
  {
    id: 'blocked',
    label: 'Blocked',
    shortLabel: 'Blocked',
    subtitle: 'ติดปัญหา / รอข้อมูล',
    dotClass: 'bg-amber-500',
    badgeClass: 'bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300',
  },
  {
    id: 'done',
    label: 'Done',
    shortLabel: 'Done',
    subtitle: 'เสร็จสมบูรณ์แล้ว',
    dotClass: 'bg-emerald-500',
    badgeClass: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300',
  },
]

export interface PriorityMeta {
  level: PriorityLevel
  code: string
  label: string
  badgeClass: string
  borderClass: string
  dotClass: string
}

export const PRIORITY_MAP: Record<PriorityLevel, PriorityMeta> = {
  1: {
    level: 1,
    code: 'P1',
    label: 'P1 • สำคัญและด่วนมาก',
    badgeClass:
      'bg-rose-50 text-rose-700 ring-1 ring-inset ring-rose-600/20 dark:bg-rose-950/60 dark:text-rose-300 dark:ring-rose-500/30',
    borderClass: 'border-l-rose-500',
    dotClass: 'bg-rose-500',
  },
  2: {
    level: 2,
    code: 'P2',
    label: 'P2 • สำคัญ ควรวางแผนทำ',
    badgeClass:
      'bg-amber-50 text-amber-700 ring-1 ring-inset ring-amber-600/20 dark:bg-amber-950/60 dark:text-amber-300 dark:ring-amber-500/30',
    borderClass: 'border-l-amber-500',
    dotClass: 'bg-amber-500',
  },
  3: {
    level: 3,
    code: 'P3',
    label: 'P3 • งานทั่วไป',
    badgeClass:
      'bg-sky-50 text-sky-700 ring-1 ring-inset ring-sky-600/20 dark:bg-sky-950/60 dark:text-sky-300 dark:ring-sky-500/30',
    borderClass: 'border-l-sky-500',
    dotClass: 'bg-sky-500',
  },
  4: {
    level: 4,
    code: 'P4',
    label: 'P4 • ไม่เร่งด่วน / เก็บไว้ก่อน',
    badgeClass:
      'bg-slate-100 text-slate-600 ring-1 ring-inset ring-slate-500/15 dark:bg-slate-800 dark:text-slate-400 dark:ring-slate-700',
    borderClass: 'border-l-slate-300 dark:border-l-slate-700',
    dotClass: 'bg-slate-400',
  },
}

export const PROJECT_COLORS = [
  '#4f46e5', // Indigo
  '#2563eb', // Blue
  '#0891b2', // Cyan
  '#059669', // Emerald
  '#d97706', // Amber
  '#e11d48', // Rose
  '#9333ea', // Purple
  '#475569', // Slate
]
