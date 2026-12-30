<script setup lang="ts">
import { computed, ref } from 'vue'
import {
  AlertCircle,
  Calendar,
  CheckCircle2,
  Clock,
  CloudOff,
  FilterX,
  FolderKanban,
  Kanban,
  Loader2,
  Moon,
  Plus,
  RefreshCw,
  Search,
  Sun,
  SunMoon,
  X,
} from 'lucide-vue-next'
import { useWorkspaceStore } from '../../stores/workspace'
import { PRIORITY_MAP, type PriorityLevel } from '../../types/workspace'
import { formatDuration } from '../../lib/dateUtils'

const store = useWorkspaceStore()
const searchInputRef = ref<HTMLInputElement | null>(null)

defineExpose({
  focusSearch: () => searchInputRef.value?.focus(),
})

const hasActiveFilters = computed(
  () =>
    store.selectedProjectId !== 'all' ||
    store.selectedPriority !== null ||
    store.selectedTagId !== null ||
    store.todayOnlyFilter ||
    store.searchQuery.trim() !== '',
)

const priorities: PriorityLevel[] = [1, 2, 3, 4]

function togglePriorityFilter(level: PriorityLevel) {
  store.selectedPriority = store.selectedPriority === level ? null : level
}
</script>

<template>
  <header class="border-b border-slate-200/80 dark:border-slate-800/80 bg-white/90 dark:bg-slate-900/90 backdrop-blur-sm px-3 md:px-5 py-2.5 shrink-0">
    <div class="flex items-center justify-between gap-2.5 flex-wrap">
      <!-- Mobile Brand Header -->
      <div class="flex md:hidden items-center gap-2">
        <div class="w-7 h-7 rounded-lg bg-indigo-600 flex items-center justify-center text-white">
          <Kanban class="w-3.5 h-3.5" />
        </div>
        <span class="font-bold text-sm text-slate-900 dark:text-white">TaskFlow</span>
      </div>

      <!-- Search Input -->
      <div class="relative flex-1 min-w-[180px] max-w-md order-3 md:order-1 w-full md:w-auto">
        <Search class="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          ref="searchInputRef"
          v-model="store.searchQuery"
          type="text"
          placeholder="ค้นหางาน... (กด / หรือ Cmd+K)"
          class="w-full pl-9 pr-8 py-1.5 text-xs md:text-sm rounded-lg bg-slate-100/80 dark:bg-slate-800/80 border border-transparent focus:border-indigo-500 focus:bg-white dark:focus:bg-slate-900 focus:outline-none transition-all"
        />
        <button
          v-if="store.searchQuery"
          type="button"
          class="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
          @click="store.searchQuery = ''"
        >
          <X class="w-3.5 h-3.5" />
        </button>
      </div>

      <!-- Desktop Filter Pills & Workload Summary -->
      <div class="hidden lg:flex items-center gap-2 order-2">
        <!-- Today Only Toggle -->
        <button
          type="button"
          class="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium border transition-colors"
          :class="
            store.todayOnlyFilter
              ? 'bg-indigo-50 border-indigo-300 text-indigo-700 dark:bg-indigo-500/20 dark:border-indigo-500/40 dark:text-indigo-300'
              : 'bg-white dark:bg-slate-800/70 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50'
          "
          @click="store.todayOnlyFilter = !store.todayOnlyFilter"
        >
          <Calendar class="w-3.5 h-3.5" />
          <span>เฉพาะวันนี้</span>
        </button>

        <!-- Priority Quick Filters -->
        <div class="flex items-center bg-slate-100/80 dark:bg-slate-800/80 p-0.5 rounded-lg">
          <button
            v-for="p in priorities"
            :key="p"
            type="button"
            class="px-2 py-1 rounded-md text-xs font-semibold transition-colors"
            :class="
              store.selectedPriority === p
                ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs'
                : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
            "
            @click="togglePriorityFilter(p)"
          >
            <span class="inline-block w-1.5 h-1.5 rounded-full mr-1" :class="PRIORITY_MAP[p].dotClass" />
            P{{ p }}
          </button>
        </div>

        <!-- Tag Filter Dropdown -->
        <select
          v-if="store.activeTags.length > 0"
          :value="store.selectedTagId ?? ''"
          class="text-xs px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 focus:outline-none focus:border-indigo-500"
          @change="store.selectedTagId = ($event.target as HTMLSelectElement).value || null"
        >
          <option value="">ทุกแท็ก (#)</option>
          <option v-for="tag in store.activeTags" :key="tag.id" :value="tag.id">
            #{{ tag.name }}
          </option>
        </select>

        <button
          v-if="hasActiveFilters"
          type="button"
          class="flex items-center gap-1 px-2 py-1.5 rounded-lg text-xs text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors"
          @click="store.clearFilters()"
        >
          <FilterX class="w-3.5 h-3.5" />
          <span>ล้างตัวกรอง</span>
        </button>
      </div>

      <!-- Right Actions: Workload Pill + Mobile Sync + New Task CTA -->
      <div class="flex items-center gap-2 order-2 md:order-3">
        <!-- Workload capacity summary -->
        <div
          class="hidden xl:flex items-center gap-2.5 px-3 py-1.5 rounded-lg bg-slate-100/80 dark:bg-slate-800/70 text-xs text-slate-600 dark:text-slate-300"
          title="งานที่อยู่ใน Todo และ In Progress"
        >
          <span class="font-medium">
            โฟกัส <strong class="text-slate-900 dark:text-white">{{ store.workloadSummary.activeCount }}</strong> งาน
          </span>
          <span
            v-if="store.workloadSummary.totalMinutes > 0"
            class="flex items-center gap-1 text-indigo-600 dark:text-indigo-400 font-medium border-l border-slate-300 dark:border-slate-700 pl-2.5"
          >
            <Clock class="w-3.5 h-3.5" />
            {{ formatDuration(store.workloadSummary.totalMinutes) }}
          </span>
          <span
            v-if="store.workloadSummary.overdueCount > 0"
            class="flex items-center gap-1 text-rose-600 dark:text-rose-400 font-semibold border-l border-slate-300 dark:border-slate-700 pl-2.5"
          >
            <AlertCircle class="w-3.5 h-3.5" />
            เลยกำหนด {{ store.workloadSummary.overdueCount }}
          </span>
        </div>

        <!-- Mobile Project Manager Button -->
        <button
          type="button"
          class="md:hidden p-2 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300"
          title="จัดการโปรเจกต์ / หมวดงาน"
          @click="store.isProjectModalOpen = true"
        >
          <FolderKanban class="w-4 h-4" />
        </button>

        <!-- Mobile Theme Switcher Button -->
        <button
          type="button"
          class="md:hidden p-2 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300"
          :title="store.theme === 'dark' ? 'โหมดมืด' : store.theme === 'light' ? 'โหมดสว่าง' : 'ธีมตามระบบ'"
          @click="store.cycleTheme()"
        >
          <Moon v-if="store.theme === 'dark'" class="w-4 h-4 text-indigo-400" />
          <Sun v-else-if="store.theme === 'light'" class="w-4 h-4 text-amber-500" />
          <SunMoon v-else class="w-4 h-4 text-slate-500 dark:text-slate-300" />
        </button>

        <!-- Mobile Sync Status Button -->
        <button
          type="button"
          class="md:hidden p-2 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300"
          @click="store.githubConfig ? store.syncNow() : (store.isSyncModalOpen = true)"
        >
          <Loader2 v-if="store.syncState === 'syncing'" class="w-4 h-4 animate-spin text-indigo-500" />
          <CheckCircle2 v-else-if="store.syncState === 'synced'" class="w-4 h-4 text-emerald-500" />
          <CloudOff v-else-if="store.syncState === 'disconnected'" class="w-4 h-4 text-slate-400" />
          <RefreshCw v-else class="w-4 h-4 text-amber-500" />
        </button>

        <!-- Primary Add Task CTA -->
        <button
          type="button"
          class="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 active:bg-indigo-700 text-white text-xs md:text-sm font-semibold shadow-xs shadow-indigo-500/20 transition-colors cursor-pointer"
          @click="store.openQuickAdd(store.activeView === 'today' ? 'todo' : 'inbox')"
        >
          <Plus class="w-4 h-4" />
          <span>เพิ่มงาน</span>
          <kbd class="hidden md:inline-block ml-1 px-1.5 py-0.2 text-[10px] font-mono bg-indigo-500/80 rounded border border-indigo-400/50">
            N
          </kbd>
        </button>
      </div>
    </div>
  </header>
</template>
