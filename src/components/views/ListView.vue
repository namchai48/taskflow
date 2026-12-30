<script setup lang="ts">
import { computed, ref } from 'vue'
import { Archive, Check } from 'lucide-vue-next'
import {
  KANBAN_COLUMNS,
  PRIORITY_MAP,
  type TaskStatus,
} from '../../types/workspace'
import { useWorkspaceStore } from '../../stores/workspace'
import { formatDuration, formatShortDate, isTaskOverdue } from '../../lib/dateUtils'

const store = useWorkspaceStore()
const sortBy = ref<'priority' | 'dueDate' | 'status' | 'updatedAt'>('priority')

const sortedList = computed(() => {
  return [...store.filteredTasks].sort((a, b) => {
    if (a.status === 'done' && b.status !== 'done') return 1
    if (a.status !== 'done' && b.status === 'done') return -1

    if (sortBy.value === 'priority') {
      if (a.priority !== b.priority) return a.priority - b.priority
    } else if (sortBy.value === 'dueDate') {
      if (a.dueDate && b.dueDate) return a.dueDate.localeCompare(b.dueDate)
      if (a.dueDate) return -1
      if (b.dueDate) return 1
    } else if (sortBy.value === 'status') {
      const order: TaskStatus[] = ['in_progress', 'todo', 'blocked', 'inbox', 'done']
      const diff = order.indexOf(a.status) - order.indexOf(b.status)
      if (diff !== 0) return diff
    }
    return b.updatedAt.localeCompare(a.updatedAt)
  })
})

function statusLabel(status: TaskStatus): string {
  return KANBAN_COLUMNS.find((c) => c.id === status)?.label ?? status
}
</script>

<template>
  <div class="flex-1 overflow-y-auto px-4 md:px-6 py-4 pb-28 md:pb-8">
    <div class="max-w-6xl mx-auto space-y-3">
      <div class="flex items-center justify-between gap-2 flex-wrap">
        <div class="flex items-center gap-2">
          <h2 class="text-sm font-bold text-slate-800 dark:text-slate-100">
            รายการงานทั้งหมด ({{ sortedList.length }})
          </h2>
          <label class="inline-flex items-center gap-1.5 text-xs text-slate-500 cursor-pointer ml-2">
            <input
              v-model="store.showArchivedDone"
              type="checkbox"
              class="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
            />
            <Archive class="w-3.5 h-3.5" />
            <span>รวมงานที่ Archive แล้ว</span>
          </label>
        </div>

        <div class="flex items-center gap-2 text-xs">
          <span class="text-slate-400">เรียงตาม:</span>
          <select
            v-model="sortBy"
            class="px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200"
          >
            <option value="priority">ความสำคัญ (P1 - P4)</option>
            <option value="dueDate">วันครบกำหนดส่ง (Deadline)</option>
            <option value="status">สถานะคอลัมน์</option>
            <option value="updatedAt">แก้ไขล่าสุด</option>
          </select>
        </div>
      </div>

      <div class="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 overflow-hidden shadow-2xs">
        <div class="overflow-x-auto">
          <table class="w-full text-left border-collapse">
            <thead>
              <tr class="border-b border-slate-100 dark:border-slate-800 text-[11px] font-semibold uppercase tracking-wider text-slate-400 bg-slate-50/60 dark:bg-slate-800/40">
                <th class="py-2.5 pl-4 pr-2 w-9" />
                <th class="py-2.5 px-3">งาน</th>
                <th class="py-2.5 px-3 w-24">สำคัญ</th>
                <th class="py-2.5 px-3 w-32">สถานะ</th>
                <th class="py-2.5 px-3 w-36 hidden sm:table-cell">โปรเจกต์</th>
                <th class="py-2.5 px-3 w-28 hidden md:table-cell">วันลงมือทำ</th>
                <th class="py-2.5 px-3 w-28 hidden md:table-cell">กำหนดส่ง</th>
                <th class="py-2.5 pl-3 pr-4 w-24 hidden lg:table-cell text-right">เวลา</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100 dark:divide-slate-800/70 text-xs">
              <tr
                v-for="task in sortedList"
                :key="task.id"
                data-task-card
                class="hover:bg-slate-50 dark:hover:bg-slate-800/50 cursor-pointer transition-colors"
                :class="{ 'bg-indigo-50/60 dark:bg-indigo-950/30': store.activeTaskId === task.id }"
                @click="store.activeTaskId = store.activeTaskId === task.id ? null : task.id"
              >
                <td class="py-2.5 pl-4 pr-2" @click.stop>
                  <button
                    type="button"
                    class="w-4 h-4 rounded border flex items-center justify-center"
                    :class="
                      task.status === 'done'
                        ? 'bg-emerald-500 border-emerald-500 text-white'
                        : 'border-slate-300 dark:border-slate-600'
                    "
                    @click="store.toggleTaskDone(task.id)"
                  >
                    <Check v-if="task.status === 'done'" class="w-3 h-3 stroke-[3]" />
                  </button>
                </td>
                <td class="py-2.5 px-3 font-medium text-slate-800 dark:text-slate-100">
                  <span :class="{ 'line-through text-slate-400': task.status === 'done' }">
                    {{ task.title }}
                  </span>
                  <span
                    v-if="task.archived"
                    class="ml-1.5 text-[10px] px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-500"
                  >
                    Archived
                  </span>
                </td>
                <td class="py-2.5 px-3">
                  <span
                    class="text-[10px] font-bold px-1.5 py-0.5 rounded"
                    :class="PRIORITY_MAP[task.priority].badgeClass"
                  >
                    P{{ task.priority }}
                  </span>
                </td>
                <td class="py-2.5 px-3 text-slate-600 dark:text-slate-300">
                  {{ statusLabel(task.status) }}
                </td>
                <td class="py-2.5 px-3 hidden sm:table-cell text-slate-500">
                  <template v-if="task.projectId && store.projectsById.get(task.projectId)">
                    <span class="inline-flex items-center gap-1.5">
                      <span
                        class="w-2 h-2 rounded-full"
                        :style="{ backgroundColor: store.projectsById.get(task.projectId)?.color }"
                      />
                      {{ store.projectsById.get(task.projectId)?.name }}
                    </span>
                  </template>
                  <span v-else class="text-slate-400">—</span>
                </td>
                <td class="py-2.5 px-3 hidden md:table-cell text-slate-500">
                  {{ formatShortDate(task.scheduledDate) || '—' }}
                </td>
                <td
                  class="py-2.5 px-3 hidden md:table-cell"
                  :class="
                    isTaskOverdue(task.dueDate, task.status)
                      ? 'text-rose-600 dark:text-rose-400 font-semibold'
                      : 'text-slate-500'
                  "
                >
                  {{ formatShortDate(task.dueDate) || '—' }}
                </td>
                <td class="py-2.5 pl-3 pr-4 hidden lg:table-cell text-right text-slate-500">
                  {{ formatDuration(task.estimatedMinutes) || '—' }}
                </td>
              </tr>

              <tr v-if="sortedList.length === 0">
                <td colspan="8" class="py-10 text-center text-slate-400">
                  ไม่พบรายการงานตามเงื่อนไขที่กรอง
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  </div>
</template>
