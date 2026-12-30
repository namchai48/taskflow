<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import { Sparkles, X } from 'lucide-vue-next'
import {
  KANBAN_COLUMNS,
  PRIORITY_MAP,
  type PriorityLevel,
  type TaskStatus,
} from '../../types/workspace'
import { useWorkspaceStore } from '../../stores/workspace'
import {
  formatDuration,
  formatShortDate,
  parseQuickCapture,
} from '../../lib/dateUtils'

const store = useWorkspaceStore()

const titleInput = ref('')
const descriptionInput = ref('')
const status = ref<TaskStatus>('inbox')
const priority = ref<PriorityLevel>(3)
const projectId = ref<string>('')
const scheduledDate = ref<string>('')
const dueDate = ref<string>('')
const estimatedMinutes = ref<number | null>(null)
const inputEl = ref<HTMLInputElement | null>(null)

watch(
  () => store.isQuickAddOpen,
  async (open) => {
    if (open) {
      status.value = store.quickAddDefaultStatus
      titleInput.value = ''
      descriptionInput.value = ''
      priority.value = 3
      projectId.value =
        store.selectedProjectId !== 'all' && store.selectedProjectId !== 'unassigned'
          ? store.selectedProjectId
          : ''
      scheduledDate.value = ''
      dueDate.value = ''
      estimatedMinutes.value = null
      await nextTick()
      inputEl.value?.focus()
    }
  },
)

const liveParsed = computed(() => parseQuickCapture(titleInput.value))

const hasParsedTokens = computed(
  () =>
    Boolean(
      liveParsed.value.priority ||
        liveParsed.value.scheduledDate ||
        liveParsed.value.estimatedMinutes ||
        liveParsed.value.tagNames.length > 0,
    ),
)

function handleSubmit() {
  if (!titleInput.value.trim()) return

  store.addTask({
    title: titleInput.value,
    description: descriptionInput.value,
    status: status.value,
    priority: priority.value,
    projectId: projectId.value || null,
    scheduledDate: scheduledDate.value || null,
    dueDate: dueDate.value || null,
    estimatedMinutes: estimatedMinutes.value,
    parseSyntax: true,
  })

  store.isQuickAddOpen = false
}
</script>

<template>
  <Teleport to="body">
    <div
      v-if="store.isQuickAddOpen"
      class="fixed inset-0 z-50 flex items-start justify-center pt-14 md:pt-24 px-3 bg-slate-950/40 backdrop-blur-[1px]"
      @click.self="store.isQuickAddOpen = false"
    >
      <form
        class="w-full max-w-xl rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden"
        @submit.prevent="handleSubmit"
      >
        <div class="px-4 pt-4 pb-3 space-y-3">
          <div class="flex items-center justify-between">
            <span class="text-xs font-semibold text-indigo-600 dark:text-indigo-400 flex items-center gap-1.5">
              <Sparkles class="w-3.5 h-3.5" />
              จดงานใหม่ (รองรับสูตรลัด !p1 @วันนี้ @พรุ่งนี้ ~30m #แท็ก)
            </span>
            <button
              type="button"
              class="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              @click="store.isQuickAddOpen = false"
            >
              <X class="w-4 h-4" />
            </button>
          </div>

          <input
            ref="inputEl"
            v-model="titleInput"
            type="text"
            placeholder="พิมพ์ชื่องาน เช่น เตรียมสไลด์ประชุม !p1 @พรุ่งนี้ ~45m #งานด่วน"
            class="w-full text-base font-semibold bg-transparent text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none"
          />

          <!-- Live Smart Syntax Preview -->
          <div
            v-if="hasParsedTokens"
            class="flex items-center flex-wrap gap-1.5 px-2.5 py-1.5 rounded-lg bg-indigo-50/70 dark:bg-indigo-950/40 text-[11px]"
          >
            <span class="text-slate-500 dark:text-slate-400">ตรวจพบอัตโนมัติ:</span>
            <span
              v-if="liveParsed.priority"
              class="px-1.5 py-0.5 rounded font-bold"
              :class="PRIORITY_MAP[liveParsed.priority].badgeClass"
            >
              P{{ liveParsed.priority }}
            </span>
            <span
              v-if="liveParsed.scheduledDate"
              class="px-1.5 py-0.5 rounded bg-white dark:bg-slate-800 text-indigo-600 dark:text-indigo-300 font-medium"
            >
              วันทำ: {{ formatShortDate(liveParsed.scheduledDate) }}
            </span>
            <span
              v-if="liveParsed.estimatedMinutes"
              class="px-1.5 py-0.5 rounded bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-medium"
            >
              เวลา: {{ formatDuration(liveParsed.estimatedMinutes) }}
            </span>
            <span
              v-for="t in liveParsed.tagNames"
              :key="t"
              class="px-1.5 py-0.5 rounded bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-medium"
            >
              #{{ t }}
            </span>
          </div>

          <textarea
            v-model="descriptionInput"
            rows="2"
            placeholder="รายละเอียดเพิ่มเติม (ไม่บังคับ)..."
            class="w-full text-xs md:text-sm bg-slate-50 dark:bg-slate-800/60 rounded-xl p-2.5 border border-slate-200/80 dark:border-slate-800 focus:outline-none focus:border-indigo-500"
          />

          <!-- Quick Selectors Row -->
          <div class="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1">
            <div>
              <label class="block text-[10px] text-slate-400 mb-0.5">คอลัมน์</label>
              <select
                v-model="status"
                class="w-full text-xs px-2 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
              >
                <option v-for="col in KANBAN_COLUMNS" :key="col.id" :value="col.id">
                  {{ col.label }}
                </option>
              </select>
            </div>

            <div>
              <label class="block text-[10px] text-slate-400 mb-0.5">ความสำคัญ</label>
              <select
                v-model.number="priority"
                class="w-full text-xs px-2 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
              >
                <option :value="1">P1 • ด่วนและสำคัญ</option>
                <option :value="2">P2 • สำคัญ</option>
                <option :value="3">P3 • ปกติ</option>
                <option :value="4">P4 • ไม่เร่งด่วน</option>
              </select>
            </div>

            <div>
              <label class="block text-[10px] text-slate-400 mb-0.5">โปรเจกต์</label>
              <select
                v-model="projectId"
                class="w-full text-xs px-2 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
              >
                <option value="">ไม่ระบุ</option>
                <option v-for="proj in store.activeProjects" :key="proj.id" :value="proj.id">
                  {{ proj.name }}
                </option>
              </select>
            </div>

            <div>
              <label class="block text-[10px] text-slate-400 mb-0.5">วันลงมือทำ</label>
              <input
                v-model="scheduledDate"
                type="date"
                class="w-full text-xs px-2 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
              />
            </div>
          </div>
        </div>

        <footer class="px-4 py-3 bg-slate-50 dark:bg-slate-800/50 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
          <div class="flex items-center gap-2 text-xs text-slate-500">
            <span>กำหนดส่ง:</span>
            <input
              v-model="dueDate"
              type="date"
              class="text-xs px-2 py-1 rounded bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
            />
          </div>

          <div class="flex items-center gap-2">
            <button
              type="button"
              class="px-3 py-1.5 rounded-lg text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-700"
              @click="store.isQuickAddOpen = false"
            >
              ยกเลิก
            </button>
            <button
              type="submit"
              :disabled="!titleInput.trim()"
              class="px-4 py-1.5 rounded-lg text-xs font-semibold bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 text-white shadow-xs"
            >
              บันทึกงาน (Enter)
            </button>
          </div>
        </footer>
      </form>
    </div>
  </Teleport>
</template>
