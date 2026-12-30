import type { PriorityLevel, TaskStatus } from '../types/workspace'

/**
 * Returns local YYYY-MM-DD in user's local timezone (safe across midnight in UTC+7).
 */
export function getLocalTodayISO(date: Date = new Date()): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export function addDaysISO(baseISO: string, days: number): string {
  const [y, m, d] = baseISO.split('-').map(Number)
  const dt = new Date(y || 2026, (m || 1) - 1, d || 1)
  dt.setDate(dt.getDate() + days)
  return getLocalTodayISO(dt)
}

export function isTaskOverdue(dueDate: string | null, status: TaskStatus): boolean {
  if (!dueDate || status === 'done') return false
  return dueDate < getLocalTodayISO()
}

export function isTaskDueToday(dueDate: string | null): boolean {
  if (!dueDate) return false
  return dueDate === getLocalTodayISO()
}

export function isTaskDueSoon(dueDate: string | null, status: TaskStatus, withinDays = 2): boolean {
  if (!dueDate || status === 'done') return false
  const today = getLocalTodayISO()
  const limit = addDaysISO(today, withinDays)
  return dueDate >= today && dueDate <= limit
}

export function formatShortDate(dateISO: string | null): string {
  if (!dateISO) return ''
  const today = getLocalTodayISO()
  const tomorrow = addDaysISO(today, 1)
  const yesterday = addDaysISO(today, -1)

  if (dateISO === today) return 'วันนี้'
  if (dateISO === tomorrow) return 'พรุ่งนี้'
  if (dateISO === yesterday) return 'เมื่อวาน'

  const [y, m, d] = dateISO.split('-').map(Number)
  if (!y || !m || !d) return dateISO
  const dt = new Date(y, m - 1, d)
  return dt.toLocaleDateString('th-TH', {
    day: 'numeric',
    month: 'short',
  })
}

export function formatDuration(minutes: number | null | undefined): string {
  if (!minutes || minutes <= 0) return ''
  if (minutes < 60) return `${minutes} นาที`
  const hrs = Math.floor(minutes / 60)
  const mins = minutes % 60
  if (mins === 0) return `${hrs} ชม.`
  return `${hrs} ชม. ${mins} น.`
}

export interface ParsedQuickCapture {
  title: string
  priority?: PriorityLevel
  scheduledDate?: string
  estimatedMinutes?: number
  tagNames: string[]
}

/**
 * Parses quick capture shortcuts:
 * Example: "เตรียมสไลด์ประชุม !p1 @พรุ่งนี้ ~45m #ด่วน"
 */
export function parseQuickCapture(raw: string): ParsedQuickCapture {
  let text = raw.trim()
  let priority: PriorityLevel | undefined
  let scheduledDate: string | undefined
  let estimatedMinutes: number | undefined
  const tagNames: string[] = []

  // Priority: !p1 .. !p4
  text = text.replace(/(?:^|\s)!p([1-4])(?=\s|$)/gi, (_match, level) => {
    priority = Number(level) as PriorityLevel
    return ' '
  })

  // Scheduled Date: @today, @วันนี้, @tomorrow, @tmr, @พรุ่งนี้
  const today = getLocalTodayISO()
  text = text.replace(/(?:^|\s)@(today|วันนี้)(?=\s|$)/gi, () => {
    scheduledDate = today
    return ' '
  })
  text = text.replace(/(?:^|\s)@(tomorrow|tmr|พรุ่งนี้)(?=\s|$)/gi, () => {
    scheduledDate = addDaysISO(today, 1)
    return ' '
  })

  // Estimated Duration: ~30m, ~1.5h, ~2h
  text = text.replace(/(?:^|\s)~(\d+(?:\.\d+)?)(m|min|h|hr)(?=\s|$)/gi, (_match, val, unit) => {
    const num = parseFloat(val)
    if (!Number.isNaN(num) && num > 0) {
      const isHour = unit.toLowerCase().startsWith('h')
      estimatedMinutes = Math.round(isHour ? num * 60 : num)
    }
    return ' '
  })

  // Tags: #tagName (supports Thai & English characters)
  text = text.replace(/(?:^|\s)#([\p{L}\p{N}_-]+)(?=\s|$)/gu, (_match, tag) => {
    if (tag) tagNames.push(tag)
    return ' '
  })

  const cleanTitle = text.replace(/\s+/g, ' ').trim()
  return {
    title: cleanTitle || raw.trim(),
    priority,
    scheduledDate,
    estimatedMinutes,
    tagNames,
  }
}

export function createId(prefix: string): string {
  const ts = Date.now().toString(36)
  const rand = Math.random().toString(36).slice(2, 8)
  return `${prefix}_${ts}${rand}`
}
