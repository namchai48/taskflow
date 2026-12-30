<script setup lang="ts">
import { computed } from 'vue'
import { VueDraggable } from 'vue-draggable-plus'
import { Archive, ArrowDownWideNarrow, Plus } from 'lucide-vue-next'
import { KANBAN_COLUMNS, type Task, type TaskStatus } from '../../types/workspace'
import { useWorkspaceStore } from '../../stores/workspace'
import { formatDuration } from '../../lib/dateUtils'
import TaskCard from './TaskCard.vue'
import MobileStatusTabs from './MobileStatusTabs.vue'

const store = useWorkspaceStore()

function columnDuration(status: TaskStatus): string {
  const total = store.tasksByStatus[status].reduce(
    (sum, t) => sum + (t.estimatedMinutes || 0),
    0,
  )
  return formatDuration(total)
}

function getColumnModel(status: TaskStatus) {
  return computed<Task[]>({
    get: () => store.tasksByStatus[status],
    set: (newList: Task[]) => {
      store.applyColumnDrop(status, newList)
    },
  })
}

const columnModels: Record<TaskStatus, ReturnType<typeof getColumnModel>> = {
  inbox: getColumnModel('inbox'),
  todo: getColumnModel('todo'),
  in_progress: getColumnModel('in_progress'),
  blocked: getColumnModel('blocked'),
  done: getColumnModel('done'),
}

const activeMobileColMeta = computed(
  () => KANBAN_COLUMNS.find((c) => c.id === store.mobileActiveColumn) ?? KANBAN_COLUMNS[1]!,
)
</script>

<template>
  <div class="flex-1 flex flex-col min-h-0 overflow-hidden">
    <!-- Mobile Companion Sticky Tabs (< 768px) -->
    <MobileStatusTabs />

    <!-- Mobile Single-Column Companion View (< 768px) -->
    <div class="md:hidden flex-1 overflow-y-auto px-3 pt-3 pb-24 space-y-2.5">
      <div class="flex items-center justify-between px-1 mb-1">
        <div>
          <h2 class="text-sm font-bold text-slate-800 dark:text-slate-100">
            {{ activeMobileColMeta.label }}
          </h2>
          <p class="text-xs text-slate-500 dark:text-slate-400">
            {{ activeMobileColMeta.subtitle }}
          </p>
        </div>
        <div class="flex items-center gap-1.5">
          <button
            v-if="store.tasksByStatus[store.mobileActiveColumn].length > 1"
            type="button"
            class="text-xs px-2.5 py-1 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 flex items-center gap-1"
            @click="store.sortColumnByPriority(store.mobileActiveColumn)"
          >
            <ArrowDownWideNarrow class="w-3.5 h-3.5" />
            <span>เรียง P1-P4</span>
          </button>
        </div>
      </div>

      <TaskCard
        v-for="task in store.tasksByStatus[store.mobileActiveColumn]"
        :key="task.id"
        :task="task"
      />

      <div
        v-if="store.tasksByStatus[store.mobileActiveColumn].length === 0"
        class="py-12 text-center rounded-2xl border border-dashed border-slate-200 dark:border-slate-800"
      >
        <p class="text-sm text-slate-400 dark:text-slate-500">ไม่มีงานในคอลัมน์นี้</p>
        <button
          type="button"
          class="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 dark:text-indigo-400"
          @click="store.openQuickAdd(store.mobileActiveColumn)"
        >
          <Plus class="w-3.5 h-3.5" />
          เพิ่มงานใน {{ activeMobileColMeta.label }}
        </button>
      </div>
    </div>

    <!-- Desktop Multi-Column Kanban Board (>= 768px) -->
    <div class="hidden md:flex flex-1 overflow-x-auto overflow-y-hidden px-5 py-4 gap-4">
      <section
        v-for="col in KANBAN_COLUMNS"
        :key="col.id"
        class="flex flex-col w-76 xl:w-80 shrink-0 rounded-2xl bg-slate-100/75 dark:bg-slate-900/55 border border-slate-200/70 dark:border-slate-800/80 max-h-full"
      >
        <!-- Column Header -->
        <header class="px-3.5 pt-3 pb-2.5 flex items-center justify-between gap-2 shrink-0">
          <div class="flex items-center gap-2 min-w-0">
            <span class="w-2.5 h-2.5 rounded-full shrink-0" :class="col.dotClass" />
            <h2 class="text-sm font-bold text-slate-800 dark:text-slate-100 truncate">
              {{ col.label }}
            </h2>
            <span
              class="text-xs font-semibold px-2 py-0.5 rounded-full"
              :class="col.badgeClass"
            >
              {{ store.tasksByStatus[col.id].length }}
            </span>
          </div>

          <div class="flex items-center gap-1">
            <span
              v-if="columnDuration(col.id)"
              class="text-[11px] text-slate-400 dark:text-slate-500 mr-1"
              title="เวลารวมของคอลัมน์นี้"
            >
              {{ columnDuration(col.id) }}
            </span>

            <button
              v-if="store.tasksByStatus[col.id].length > 1"
              type="button"
              class="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-white/80 dark:hover:text-slate-200 dark:hover:bg-slate-800 transition-colors"
              title="จัดเรียงตามความสำคัญ (P1 -> P4)"
              @click="store.sortColumnByPriority(col.id)"
            >
              <ArrowDownWideNarrow class="w-3.5 h-3.5" />
            </button>

            <button
              v-if="col.id === 'done' && store.tasksByStatus.done.length > 0"
              type="button"
              class="p-1.5 rounded-lg text-slate-400 hover:text-emerald-600 hover:bg-white/80 dark:hover:bg-slate-800 transition-colors"
              title="เก็บงานที่เสร็จแล้วเข้า Archive เพื่อให้บอร์ดสะอาด"
              @click="store.archiveCompletedTasks()"
            >
              <Archive class="w-3.5 h-3.5" />
            </button>

            <button
              type="button"
              class="p-1.5 rounded-lg text-slate-400 hover:text-indigo-600 hover:bg-white/80 dark:hover:text-indigo-400 dark:hover:bg-slate-800 transition-colors"
              :title="`เพิ่มงานลงใน ${col.label}`"
              @click="store.openQuickAdd(col.id)"
            >
              <Plus class="w-3.5 h-3.5" />
            </button>
          </div>
        </header>

        <!-- Draggable Cards Area -->
        <VueDraggable
          v-model="columnModels[col.id].value"
          group="taskflow-kanban"
          :animation="180"
          ghost-class="kanban-ghost"
          drag-class="kanban-drag"
          class="flex-1 overflow-y-auto px-2.5 pb-3 space-y-2.5 min-h-[120px]"
        >
          <TaskCard
            v-for="task in columnModels[col.id].value"
            :key="task.id"
            :task="task"
          />
        </VueDraggable>

        <!-- Empty Column Hint -->
        <div
          v-if="store.tasksByStatus[col.id].length === 0"
          class="px-3 pb-4 text-center pointer-events-none -mt-16 mb-8"
        >
          <p class="text-xs text-slate-400 dark:text-slate-600">{{ col.subtitle }}</p>
        </div>
      </section>
    </div>
  </div>
</template>
