<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import {
  Archive,
  Calendar,
  CalendarClock,
  Check,
  Clock,
  Pin,
  Plus,
  Tag as TagIcon,
  Trash2,
  X,
} from 'lucide-vue-next'
import {
  KANBAN_COLUMNS,
  PRIORITY_MAP,
  type PriorityLevel,
  type Task,
  type TaskStatus,
} from '../../types/workspace'
import { useWorkspaceStore } from '../../stores/workspace'
import { addDaysISO, getLocalTodayISO } from '../../lib/dateUtils'

const store = useWorkspaceStore()
const liveTask = computed(() => store.activeTask)
const isOpen = computed(() => Boolean(liveTask.value))

// Keep last non-null task reference so leave animation renders smoothly without null flicker
const task = ref<Task | null>(null)
watch(
  liveTask,
  (val) => {
    if (val) {
      task.value = val
    }
  },
  { immediate: true },
)

const newSubtaskTitle = ref('')
const newTagInput = ref('')

const durationPresets = [15, 30, 45, 60, 90, 120]
const priorities: PriorityLevel[] = [1, 2, 3, 4]

function handleAddSubtask() {
  if (!task.value || !newSubtaskTitle.value.trim()) return
  store.addSubtask(task.value.id, newSubtaskTitle.value)
  newSubtaskTitle.value = ''
}

function toggleTagOnTask(tagId: string) {
  if (!task.value) return
  const exists = task.value.tagIds.includes(tagId)
  const next = exists
    ? task.value.tagIds.filter((id) => id !== tagId)
    : [...task.value.tagIds, tagId]
  store.updateTask(task.value.id, { tagIds: next })
}

function handleCreateAndAttachTag() {
  if (!task.value || !newTagInput.value.trim()) return
  const tagId = store.ensureTagByName(newTagInput.value)
  if (!task.value.tagIds.includes(tagId)) {
    store.updateTask(task.value.id, { tagIds: [...task.value.tagIds, tagId] })
  }
  newTagInput.value = ''
}

function setQuickScheduled(offsetDays: number | null) {
  if (!task.value) return
  if (offsetDays === null) {
    store.updateTask(task.value.id, { scheduledDate: null })
    return
  }
  const today = getLocalTodayISO()
  store.updateTask(task.value.id, {
    scheduledDate: offsetDays === 0 ? today : addDaysISO(today, offsetDays),
  })
}

function handleDelete() {
  if (!task.value) return
  store.deleteTask(task.value.id)
}

function handleDocumentMouseDown(event: MouseEvent) {
  if (!isOpen.value) return
  const target = event.target as HTMLElement | null
  if (!target) return
  if (target.closest('.drawer-panel') || target.closest('[data-task-card]')) {
    return
  }
  store.activeTaskId = null
}

onMounted(() => {
  document.addEventListener('mousedown', handleDocumentMouseDown)
})

onBeforeUnmount(() => {
  document.removeEventListener('mousedown', handleDocumentMouseDown)
})
</script>

<template>
  <Teleport to="body">
    <Transition name="drawer">
      <div
        v-if="isOpen && task"
        class="fixed inset-0 z-40 flex justify-end bg-slate-950/35 backdrop-blur-[1px] md:bg-transparent md:backdrop-blur-none md:pointer-events-none"
        @click.self="store.activeTaskId = null"
      >
        <aside class="drawer-panel pointer-events-auto w-full max-w-lg bg-white dark:bg-slate-900 h-full shadow-2xl border-l border-slate-200 dark:border-slate-800 flex flex-col overflow-hidden">
        <!-- Drawer Header -->
        <header class="px-5 py-3.5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2 shrink-0">
          <div class="flex items-center gap-2">
            <select
              :value="task.status"
              class="text-xs font-semibold px-2.5 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-100 border border-slate-200 dark:border-slate-700 focus:outline-none focus:border-indigo-500"
              @change="store.updateTask(task.id, { status: ($event.target as HTMLSelectElement).value as TaskStatus })"
            >
              <option v-for="col in KANBAN_COLUMNS" :key="col.id" :value="col.id">
                {{ col.label }}
              </option>
            </select>

            <button
              type="button"
              class="p-1.5 rounded-lg border transition-colors"
              :class="
                task.isPinned
                  ? 'bg-indigo-50 border-indigo-200 text-indigo-600 dark:bg-indigo-500/20 dark:border-indigo-500/40 dark:text-indigo-300'
                  : 'border-slate-200 dark:border-slate-700 text-slate-400 hover:text-slate-600'
              "
              title="ปักหมุดไว้บนสุดของคอลัมน์"
              @click="store.updateTask(task.id, { isPinned: !task.isPinned })"
            >
              <Pin class="w-3.5 h-3.5" :class="{ 'fill-current': task.isPinned }" />
            </button>
          </div>

          <button
            type="button"
            class="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 dark:hover:text-slate-200 dark:hover:bg-slate-800"
            @click="store.activeTaskId = null"
          >
            <X class="w-4 h-4" />
          </button>
        </header>

        <!-- Drawer Scrollable Body -->
        <Transition name="drawer-content" mode="out-in">
          <div :key="task.id" class="flex-1 overflow-y-auto px-5 py-4 space-y-5">
          <!-- Title -->
          <div>
            <input
              :value="task.title"
              type="text"
              placeholder="ชื่องาน..."
              class="w-full text-base md:text-lg font-bold bg-transparent text-slate-900 dark:text-white border-b border-transparent focus:border-indigo-500 pb-1 focus:outline-none"
              @input="store.updateTask(task.id, { title: ($event.target as HTMLInputElement).value })"
            />
          </div>

          <!-- Priority & Project Grid -->
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label class="block text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
                ระดับความสำคัญ
              </label>
              <div class="grid grid-cols-4 gap-1">
                <button
                  v-for="p in priorities"
                  :key="p"
                  type="button"
                  class="py-1.5 rounded-lg text-xs font-bold border transition-all"
                  :class="
                    task.priority === p
                      ? PRIORITY_MAP[p].badgeClass + ' border-current'
                      : 'border-slate-200 dark:border-slate-700 text-slate-500 hover:bg-slate-50 dark:hover:bg-slate-800'
                  "
                  @click="store.updateTask(task.id, { priority: p })"
                >
                  P{{ p }}
                </button>
              </div>
            </div>

            <div>
              <div class="flex items-center justify-between mb-1.5">
                <label class="block text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  โปรเจกต์
                </label>
                <button
                  type="button"
                  class="text-[11px] font-medium text-indigo-600 dark:text-indigo-400 hover:underline"
                  @click="store.isProjectModalOpen = true"
                >
                  จัดการหมวดงาน
                </button>
              </div>
              <select
                :value="task.projectId ?? ''"
                class="w-full text-xs px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 focus:outline-none focus:border-indigo-500"
                @change="store.updateTask(task.id, { projectId: ($event.target as HTMLSelectElement).value || null })"
              >
                <option value="">ไม่ระบุโปรเจกต์</option>
                <option v-for="proj in store.activeProjects" :key="proj.id" :value="proj.id">
                  {{ proj.name }}
                </option>
              </select>
            </div>
          </div>

          <!-- Dates Planning (Scheduled Date vs Due Date) -->
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200/70 dark:border-slate-800">
            <div>
              <label class="flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                <Calendar class="w-3.5 h-3.5 text-indigo-500" />
                วันวางแผนลงมือทำ (Do Date)
              </label>
              <input
                :value="task.scheduledDate ?? ''"
                type="date"
                class="w-full text-xs px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 focus:outline-none focus:border-indigo-500"
                @change="store.updateTask(task.id, { scheduledDate: ($event.target as HTMLInputElement).value || null })"
              />
              <div class="flex items-center gap-1.5 mt-1.5">
                <button
                  type="button"
                  class="text-[11px] px-2 py-0.5 rounded bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-300 hover:bg-indigo-100"
                  @click="setQuickScheduled(0)"
                >
                  วันนี้
                </button>
                <button
                  type="button"
                  class="text-[11px] px-2 py-0.5 rounded bg-slate-200/70 dark:bg-slate-800 text-slate-600 dark:text-slate-300"
                  @click="setQuickScheduled(1)"
                >
                  พรุ่งนี้
                </button>
                <button
                  v-if="task.scheduledDate"
                  type="button"
                  class="text-[11px] px-1.5 py-0.5 text-slate-400 hover:text-rose-500"
                  @click="setQuickScheduled(null)"
                >
                  ล้าง
                </button>
              </div>
            </div>

            <div>
              <label class="flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                <CalendarClock class="w-3.5 h-3.5 text-rose-500" />
                วันครบกำหนดส่ง (Deadline)
              </label>
              <input
                :value="task.dueDate ?? ''"
                type="date"
                class="w-full text-xs px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 focus:outline-none focus:border-indigo-500"
                @change="store.updateTask(task.id, { dueDate: ($event.target as HTMLInputElement).value || null })"
              />
              <button
                v-if="task.dueDate"
                type="button"
                class="mt-1.5 text-[11px] text-slate-400 hover:text-rose-500"
                @click="store.updateTask(task.id, { dueDate: null })"
              >
                ล้างกำหนดส่ง
              </button>
            </div>
          </div>

          <!-- Estimated Duration -->
          <div>
            <label class="flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              <Clock class="w-3.5 h-3.5 text-slate-400" />
              เวลาที่ใช้โดยประมาณ (นาที)
            </label>
            <div class="flex items-center gap-1.5 flex-wrap">
              <button
                v-for="mins in durationPresets"
                :key="mins"
                type="button"
                class="px-2.5 py-1 rounded-lg text-xs font-medium border transition-colors"
                :class="
                  task.estimatedMinutes === mins
                    ? 'bg-indigo-600 border-indigo-600 text-white'
                    : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                "
                @click="store.updateTask(task.id, { estimatedMinutes: task.estimatedMinutes === mins ? null : mins })"
              >
                {{ mins >= 60 ? `${mins / 60} ชม.` : `${mins} น.` }}
              </button>
              <input
                :value="task.estimatedMinutes ?? ''"
                type="number"
                min="0"
                step="5"
                placeholder="ระบุนาที..."
                class="w-24 text-xs px-2.5 py-1 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 focus:outline-none focus:border-indigo-500"
                @change="
                  store.updateTask(task.id, {
                    estimatedMinutes: Number(($event.target as HTMLInputElement).value) || null,
                  })
                "
              />
            </div>
          </div>

          <!-- Tags -->
          <div>
            <label class="flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              <TagIcon class="w-3.5 h-3.5 text-slate-400" />
              แท็ก (#)
            </label>
            <div class="flex items-center flex-wrap gap-1.5 mb-2">
              <button
                v-for="tag in store.activeTags"
                :key="tag.id"
                type="button"
                class="px-2.5 py-1 rounded-full text-xs font-medium border transition-colors"
                :class="
                  task.tagIds.includes(tag.id)
                    ? 'bg-indigo-50 border-indigo-300 text-indigo-700 dark:bg-indigo-500/20 dark:border-indigo-500/40 dark:text-indigo-300'
                    : 'border-slate-200 dark:border-slate-700 text-slate-500 hover:bg-slate-50 dark:hover:bg-slate-800'
                "
                @click="toggleTagOnTask(tag.id)"
              >
                #{{ tag.name }}
              </button>
            </div>
            <form class="flex gap-1.5" @submit.prevent="handleCreateAndAttachTag">
              <input
                v-model="newTagInput"
                type="text"
                placeholder="พิมพ์ชื่อแท็กใหม่แล้วกด Enter..."
                class="flex-1 text-xs px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 focus:outline-none focus:border-indigo-500"
              />
              <button
                type="submit"
                class="px-2.5 py-1.5 rounded-lg text-xs font-medium bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300"
              >
                เพิ่มแท็ก
              </button>
            </form>
          </div>

          <!-- Description / Notes -->
          <div>
            <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              รายละเอียด / โน้ตบันทึกงาน
            </label>
            <textarea
              :value="task.description"
              rows="4"
              placeholder="บันทึกรายละเอียด ลิงก์อ้างอิง หรือขั้นตอนการทำงาน..."
              class="w-full text-xs md:text-sm p-3 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 focus:outline-none focus:border-indigo-500 leading-relaxed"
              @input="store.updateTask(task.id, { description: ($event.target as HTMLTextAreaElement).value })"
            />
          </div>

          <!-- Subtasks Checklist -->
          <div>
            <div class="flex items-center justify-between mb-2">
              <label class="text-xs font-semibold text-slate-700 dark:text-slate-300">
                รายการย่อย (Subtasks Checklist)
              </label>
              <span v-if="task.subtasks.length > 0" class="text-[11px] text-slate-400">
                เสร็จ {{ task.subtasks.filter((s) => s.completed).length }}/{{ task.subtasks.length }}
              </span>
            </div>

            <div class="space-y-1.5 mb-2.5">
              <div
                v-for="sub in task.subtasks"
                :key="sub.id"
                class="group flex items-center gap-2.5 px-2.5 py-1.5 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800/60"
              >
                <button
                  type="button"
                  class="w-4 h-4 rounded border flex items-center justify-center shrink-0"
                  :class="
                    sub.completed
                      ? 'bg-emerald-500 border-emerald-500 text-white'
                      : 'border-slate-300 dark:border-slate-600'
                  "
                  @click="store.toggleSubtask(task.id, sub.id)"
                >
                  <Check v-if="sub.completed" class="w-3 h-3 stroke-[3]" />
                </button>
                <span
                  class="flex-1 text-xs md:text-sm text-slate-700 dark:text-slate-200"
                  :class="{ 'line-through text-slate-400': sub.completed }"
                >
                  {{ sub.title }}
                </span>
                <button
                  type="button"
                  class="opacity-0 group-hover:opacity-100 p-1 text-slate-400 hover:text-rose-500"
                  @click="store.deleteSubtask(task.id, sub.id)"
                >
                  <Trash2 class="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <form class="flex gap-1.5" @submit.prevent="handleAddSubtask">
              <input
                v-model="newSubtaskTitle"
                type="text"
                placeholder="เพิ่มขั้นตอนย่อย..."
                class="flex-1 text-xs px-3 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 focus:outline-none focus:border-indigo-500"
              />
              <button
                type="submit"
                class="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-medium flex items-center gap-1"
              >
                <Plus class="w-3.5 h-3.5" />
                <span>เพิ่ม</span>
              </button>
            </form>
          </div>
          </div>
        </Transition>

        <!-- Drawer Footer -->
        <footer class="px-5 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs shrink-0">
          <button
            type="button"
            class="inline-flex items-center gap-1.5 text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
            @click="store.updateTask(task.id, { archived: !task.archived })"
          >
            <Archive class="w-3.5 h-3.5" />
            <span>{{ task.archived ? 'นำออกจาก Archive' : 'เก็บเข้า Archive' }}</span>
          </button>

          <button
            type="button"
            class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50 font-medium"
            @click="handleDelete"
          >
            <Trash2 class="w-3.5 h-3.5" />
            <span>ลบงานนี้</span>
          </button>
        </footer>
      </aside>
      </div>
    </Transition>
  </Teleport>
</template>
