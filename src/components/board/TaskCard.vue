<script setup lang="ts">
import { computed } from 'vue'
import {
  AlertCircle,
  Calendar,
  CalendarClock,
  Check,
  CheckSquare,
  Clock,
  Pin,
} from 'lucide-vue-next'
import {
  KANBAN_COLUMNS,
  PRIORITY_MAP,
  type Task,
  type TaskStatus,
} from '../../types/workspace'
import { useWorkspaceStore } from '../../stores/workspace'
import {
  formatDuration,
  formatShortDate,
  isTaskDueSoon,
  isTaskOverdue,
} from '../../lib/dateUtils'

const props = defineProps<{
  task: Task
}>()

const store = useWorkspaceStore()

const priorityInfo = computed(() => PRIORITY_MAP[props.task.priority])
const project = computed(() =>
  props.task.projectId ? store.projectsById.get(props.task.projectId) : null,
)

const taskTags = computed(() =>
  props.task.tagIds
    .map((id) => store.tagsById.get(id))
    .filter((t): t is NonNullable<typeof t> => Boolean(t)),
)

const subtaskStats = computed(() => {
  const total = props.task.subtasks.length
  if (total === 0) return null
  const done = props.task.subtasks.filter((s) => s.completed).length
  return {
    done,
    total,
    percent: Math.round((done / total) * 100),
  }
})

const overdue = computed(() => isTaskOverdue(props.task.dueDate, props.task.status))
const dueSoon = computed(
  () => !overdue.value && isTaskDueSoon(props.task.dueDate, props.task.status),
)

function handleMobileStatusChange(event: Event) {
  const next = (event.target as HTMLSelectElement).value as TaskStatus
  store.updateTask(props.task.id, { status: next })
}
</script>

<template>
  <article
    data-task-card
    class="group relative rounded-xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 border-l-4 p-3 shadow-2xs hover:shadow-md hover:border-slate-300 dark:hover:border-slate-700 transition-all cursor-pointer select-none"
    :class="[
      priorityInfo.borderClass,
      task.status === 'done' ? 'opacity-70' : '',
      store.activeTaskId === task.id
        ? 'ring-2 ring-indigo-500/80 border-indigo-400 dark:border-indigo-500 shadow-md'
        : '',
    ]"
    @click="store.activeTaskId = store.activeTaskId === task.id ? null : task.id"
  >
    <!-- Top Row: Checkbox + Priority + Project + Pin -->
    <div class="flex items-center justify-between gap-2 mb-1.5">
      <div class="flex items-center gap-1.5 min-w-0">
        <button
          type="button"
          class="w-4 h-4 rounded-md border flex items-center justify-center transition-colors shrink-0"
          :class="
            task.status === 'done'
              ? 'bg-emerald-500 border-emerald-500 text-white'
              : 'border-slate-300 dark:border-slate-600 hover:border-indigo-500'
          "
          :title="task.status === 'done' ? 'ยกเลิกสถานะเสร็จ' : 'ทำเครื่องหมายว่าเสร็จ'"
          @click.stop="store.toggleTaskDone(task.id)"
        >
          <Check v-if="task.status === 'done'" class="w-3 h-3 stroke-[3]" />
        </button>

        <span
          class="text-[10px] font-bold px-1.5 py-0.5 rounded-md leading-none"
          :class="priorityInfo.badgeClass"
        >
          {{ priorityInfo.code }}
        </span>

        <span
          v-if="project"
          class="inline-flex items-center gap-1 text-[11px] text-slate-500 dark:text-slate-400 truncate"
        >
          <span class="w-2 h-2 rounded-full shrink-0" :style="{ backgroundColor: project.color }" />
          <span class="truncate">{{ project.name }}</span>
        </span>
      </div>

      <button
        type="button"
        class="p-1 rounded-md transition-opacity"
        :class="
          task.isPinned
            ? 'text-indigo-600 dark:text-indigo-400 opacity-100'
            : 'text-slate-300 dark:text-slate-600 opacity-0 group-hover:opacity-100 hover:text-slate-600'
        "
        title="ปักหมุดไว้บนสุดของคอลัมน์"
        @click.stop="store.updateTask(task.id, { isPinned: !task.isPinned })"
      >
        <Pin class="w-3.5 h-3.5" :class="{ 'fill-current': task.isPinned }" />
      </button>
    </div>

    <!-- Task Title -->
    <h3
      class="text-sm font-medium leading-snug text-slate-800 dark:text-slate-100 break-words"
      :class="{ 'line-through text-slate-400 dark:text-slate-500': task.status === 'done' }"
    >
      {{ task.title }}
    </h3>

    <!-- Optional Description Snippet -->
    <p
      v-if="task.description"
      class="mt-1 text-xs text-slate-500 dark:text-slate-400 line-clamp-2 leading-relaxed"
    >
      {{ task.description }}
    </p>

    <!-- Subtask Progress Bar -->
    <div v-if="subtaskStats" class="mt-2.5 space-y-1">
      <div class="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
        <span class="inline-flex items-center gap-1">
          <CheckSquare class="w-3 h-3" />
          รายการย่อย
        </span>
        <span class="font-medium">{{ subtaskStats.done }}/{{ subtaskStats.total }}</span>
      </div>
      <div class="h-1.5 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
        <div
          class="h-full rounded-full transition-all duration-300"
          :class="subtaskStats.percent === 100 ? 'bg-emerald-500' : 'bg-indigo-500'"
          :style="{ width: `${subtaskStats.percent}%` }"
        />
      </div>
    </div>

    <!-- Metadata Footer Chips -->
    <div
      v-if="task.scheduledDate || task.dueDate || task.estimatedMinutes || taskTags.length > 0"
      class="mt-2.5 flex items-center flex-wrap gap-1.5"
    >
      <!-- Scheduled (Do Date) -->
      <span
        v-if="task.scheduledDate"
        class="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[11px] font-medium bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300"
        title="วันที่วางแผนลงมือทำ"
      >
        <Calendar class="w-3 h-3" />
        {{ formatShortDate(task.scheduledDate) }}
      </span>

      <!-- Due Date (Deadline) -->
      <span
        v-if="task.dueDate"
        class="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[11px] font-medium"
        :class="
          overdue
            ? 'bg-rose-50 text-rose-700 ring-1 ring-rose-500/30 dark:bg-rose-950/70 dark:text-rose-300 font-semibold'
            : dueSoon
              ? 'bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300'
              : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
        "
        title="กำหนดส่ง (Deadline)"
      >
        <AlertCircle v-if="overdue" class="w-3 h-3" />
        <CalendarClock v-else class="w-3 h-3" />
        ส่ง {{ formatShortDate(task.dueDate) }}
      </span>

      <!-- Estimated Time -->
      <span
        v-if="task.estimatedMinutes"
        class="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[11px] bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400"
      >
        <Clock class="w-3 h-3" />
        {{ formatDuration(task.estimatedMinutes) }}
      </span>

      <!-- Tags -->
      <span
        v-for="tag in taskTags"
        :key="tag.id"
        class="inline-flex items-center px-1.5 py-0.5 rounded-md text-[11px] font-medium bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300"
      >
        #{{ tag.name }}
      </span>
    </div>

    <!-- Mobile One-Tap Status Switcher (Hidden on Desktop where Drag & Drop is primary) -->
    <div class="mt-2.5 pt-2 border-t border-slate-100 dark:border-slate-800/80 flex md:hidden items-center justify-between" @click.stop>
      <span class="text-[11px] text-slate-400">ย้ายคอลัมน์:</span>
      <select
        :value="task.status"
        class="text-xs font-medium px-2 py-1 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700"
        @change="handleMobileStatusChange"
      >
        <option v-for="col in KANBAN_COLUMNS" :key="col.id" :value="col.id">
          {{ col.label }}
        </option>
      </select>
    </div>
  </article>
</template>
