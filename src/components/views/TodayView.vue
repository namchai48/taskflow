<script setup lang="ts">
import { computed } from 'vue'
import {
  ArrowRightCircle,
  CalendarCheck2,
  CheckCircle2,
  Clock,
  Flame,
  Sparkles,
} from 'lucide-vue-next'
import { useWorkspaceStore } from '../../stores/workspace'
import { formatDuration, getLocalTodayISO } from '../../lib/dateUtils'
import TaskCard from '../board/TaskCard.vue'

const store = useWorkspaceStore()

const DAILY_CAPACITY_MINUTES = 360 // 6 hours realistic deep/focus work budget

const activeFocusList = computed(() =>
  store.todayFocusTasks.filter((t) => t.status !== 'done'),
)

const completedTodayList = computed(() =>
  store.todayFocusTasks.filter((t) => t.status === 'done'),
)

const totalPlannedMinutes = computed(() =>
  activeFocusList.value.reduce((sum, t) => sum + (t.estimatedMinutes || 0), 0),
)

const capacityPercent = computed(() =>
  Math.min(100, Math.round((totalPlannedMinutes.value / DAILY_CAPACITY_MINUTES) * 100)),
)

const backlogSuggestions = computed(() => {
  const today = getLocalTodayISO()
  const focusIds = new Set(store.todayFocusTasks.map((t) => t.id))
  return store.allLivingTasks
    .filter(
      (t) =>
        !t.archived &&
        t.status !== 'done' &&
        !focusIds.has(t.id) &&
        (t.scheduledDate === null || t.scheduledDate > today),
    )
    .sort((a, b) => a.priority - b.priority)
    .slice(0, 12)
})

function scheduleForToday(taskId: string) {
  const today = getLocalTodayISO()
  const target = store.allLivingTasks.find((t) => t.id === taskId)
  store.updateTask(taskId, {
    scheduledDate: today,
    status: target?.status === 'inbox' ? 'todo' : target?.status,
  })
}
</script>

<template>
  <div class="flex-1 overflow-y-auto px-4 md:px-6 py-5 pb-24 md:pb-8">
    <div class="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-3 gap-6">
      <!-- Left 2 Columns: Today's Execution Plan -->
      <div class="lg:col-span-2 space-y-5">
        <!-- Daily Capacity Summary Card -->
        <div class="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-4 md:p-5 shadow-2xs">
          <div class="flex items-start justify-between gap-4 flex-wrap">
            <div class="flex items-center gap-3">
              <div class="w-10 h-10 rounded-xl bg-indigo-50 dark:bg-indigo-500/15 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
                <CalendarCheck2 class="w-5 h-5" />
              </div>
              <div>
                <h2 class="text-base font-bold text-slate-900 dark:text-white">
                  แผนโฟกัสงานวันนี้ (Today Focus)
                </h2>
                <p class="text-xs text-slate-500 dark:text-slate-400">
                  รวมงานที่ตั้งใจทำวันนี้ งานที่กำลังทำ (In Progress) และงานที่ครบกำหนดส่ง
                </p>
              </div>
            </div>

            <div class="text-right">
              <div class="flex items-center gap-1.5 text-sm font-bold text-slate-900 dark:text-white justify-end">
                <Clock class="w-4 h-4 text-indigo-500" />
                <span>{{ formatDuration(totalPlannedMinutes) || 'ยังไม่ระบุเวลา' }}</span>
              </div>
              <p class="text-[11px] text-slate-400">
                จากงบเวลาโฟกัสแนะนำ 6 ชม./วัน
              </p>
            </div>
          </div>

          <!-- Capacity Bar -->
          <div class="mt-4 space-y-1.5">
            <div class="h-2 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
              <div
                class="h-full rounded-full transition-all duration-300"
                :class="
                  totalPlannedMinutes > DAILY_CAPACITY_MINUTES
                    ? 'bg-rose-500'
                    : capacityPercent > 75
                      ? 'bg-amber-500'
                      : 'bg-indigo-600'
                "
                :style="{ width: `${capacityPercent}%` }"
              />
            </div>
            <div class="flex justify-between text-[11px] text-slate-500 dark:text-slate-400">
              <span>ค้างทำวันนี้ {{ activeFocusList.length }} งาน</span>
              <span
                v-if="totalPlannedMinutes > DAILY_CAPACITY_MINUTES"
                class="text-rose-600 dark:text-rose-400 font-semibold"
              >
                คำแนะนำ: งานวันนี้แน่นเกิน 6 ชม. ควรเลื่อนงาน P3/P4 บางส่วนไปวันอื่น
              </span>
              <span v-else>เสร็จแล้ววันนี้ {{ completedTodayList.length }} งาน</span>
            </div>
          </div>
        </div>

        <!-- Active Today Tasks -->
        <div class="space-y-2.5">
          <h3 class="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5 px-1">
            <Flame class="w-3.5 h-3.5 text-amber-500" />
            ลำดับงานที่ต้องลุยวันนี้ ({{ activeFocusList.length }})
          </h3>

          <TaskCard v-for="task in activeFocusList" :key="task.id" :task="task" />

          <div
            v-if="activeFocusList.length === 0"
            class="rounded-2xl border border-dashed border-slate-200 dark:border-slate-800 py-10 px-4 text-center"
          >
            <Sparkles class="w-7 h-7 text-indigo-400 mx-auto mb-2" />
            <p class="text-sm font-medium text-slate-700 dark:text-slate-300">
              ยังไม่มีงานค้างในแผนวันนี้
            </p>
            <p class="text-xs text-slate-400 mt-1">
              กดเลือกงานจาก Backlog ด้านขวา หรือกดปุ่ม N เพื่อสร้างงานใหม่สำหรับวันนี้ได้เลย
            </p>
          </div>
        </div>

        <!-- Completed Today -->
        <div v-if="completedTodayList.length > 0" class="space-y-2.5 pt-2">
          <h3 class="text-xs font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400 flex items-center gap-1.5 px-1">
            <CheckCircle2 class="w-3.5 h-3.5" />
            ทำเสร็จแล้ววันนี้ ({{ completedTodayList.length }})
          </h3>
          <TaskCard v-for="task in completedTodayList" :key="task.id" :task="task" />
        </div>
      </div>

      <!-- Right Column: Pull from Inbox / Backlog into Today -->
      <aside class="space-y-3">
        <div class="rounded-2xl bg-slate-100/80 dark:bg-slate-900/60 border border-slate-200/80 dark:border-slate-800 p-4">
          <h3 class="text-sm font-bold text-slate-800 dark:text-slate-100">
            ดึงงานจาก Backlog มาทำวันนี้
          </h3>
          <p class="text-xs text-slate-500 dark:text-slate-400 mt-0.5 mb-3">
            เรียงตามลำดับความสำคัญ (P1 -> P4) กดปุ่มลูกศรเพื่อวางแผนลงมือทำวันนี้
          </p>

          <div class="space-y-2">
            <div
              v-for="item in backlogSuggestions"
              :key="item.id"
              class="p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 flex items-center justify-between gap-2 hover:border-indigo-300 dark:hover:border-indigo-500/40 transition-colors"
            >
              <button
                type="button"
                data-task-card
                class="min-w-0 flex-1 text-left"
                @click="store.activeTaskId = store.activeTaskId === item.id ? null : item.id"
              >
                <div class="flex items-center gap-1.5">
                  <span class="text-[10px] font-bold text-slate-500">P{{ item.priority }}</span>
                  <span class="text-xs font-medium text-slate-800 dark:text-slate-200 truncate">
                    {{ item.title }}
                  </span>
                </div>
                <p v-if="item.estimatedMinutes" class="text-[10px] text-slate-400 mt-0.5">
                  ใช้เวลา ~{{ formatDuration(item.estimatedMinutes) }}
                </p>
              </button>

              <button
                type="button"
                class="p-1.5 rounded-lg text-indigo-600 dark:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-950/60 shrink-0"
                title="ดึงเข้าแผนวันนี้"
                @click="scheduleForToday(item.id)"
              >
                <ArrowRightCircle class="w-4 h-4" />
              </button>
            </div>

            <p v-if="backlogSuggestions.length === 0" class="text-xs text-slate-400 py-4 text-center">
              ไม่มีงานอื่นค้างใน Backlog
            </p>
          </div>
        </div>
      </aside>
    </div>
  </div>
</template>
