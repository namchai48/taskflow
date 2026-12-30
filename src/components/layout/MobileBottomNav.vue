<script setup lang="ts">
import { computed } from 'vue'
import { CalendarCheck2, Kanban, ListTodo, Settings2 } from 'lucide-vue-next'
import { useWorkspaceStore } from '../../stores/workspace'

const store = useWorkspaceStore()

const activeIndex = computed(() => {
  if (store.isSyncModalOpen) return 3
  if (store.activeView === 'kanban') return 0
  if (store.activeView === 'today') return 1
  return 2
})
</script>

<template>
  <div
    class="md:hidden fixed inset-x-0 bottom-0 z-30 px-5 pb-[max(0.875rem,calc(env(safe-area-inset-bottom)+0.35rem))] pt-2 pointer-events-none flex justify-center"
  >
    <nav
      aria-label="เมนูหลักบนมือถือ"
      class="pointer-events-auto w-full max-w-[350px] p-1.5 rounded-full bg-white/68 dark:bg-slate-950/62 backdrop-blur-2xl backdrop-saturate-150 border border-white/80 dark:border-white/14 ring-1 ring-slate-900/8 dark:ring-black/45 shadow-[0_12px_32px_-4px_rgba(15,23,42,0.18),inset_0_1px_0_0_rgba(255,255,255,0.85)] dark:shadow-[0_16px_36px_-4px_rgba(0,0,0,0.72),inset_0_1px_0_0_rgba(255,255,255,0.18)]"
    >
      <div class="relative grid grid-cols-4 items-center">
        <!-- Sliding Liquid Glass Active Pill -->
        <div
          class="absolute inset-y-0 left-0 w-1/4 rounded-full bg-slate-900/10 dark:bg-white/16 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.45)] dark:shadow-[inset_0_1px_0_0_rgba(255,255,255,0.22)] transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] pointer-events-none"
          :style="{ transform: `translateX(${activeIndex * 100}%)` }"
        />

        <button
          type="button"
          class="relative z-10 flex flex-col items-center justify-center gap-0.5 py-1.5 rounded-full text-[10px] font-semibold transition-all duration-200 active:scale-92"
          :class="
            activeIndex === 0
              ? 'text-indigo-600 dark:text-white'
              : 'text-slate-600/85 dark:text-slate-300/75 hover:text-slate-900 dark:hover:text-white'
          "
          @click="store.activeView = 'kanban'"
        >
          <Kanban class="w-[18px] h-[18px]" :class="{ 'stroke-[2.4]': activeIndex === 0 }" />
          <span>บอร์ด</span>
        </button>

        <button
          type="button"
          class="relative z-10 flex flex-col items-center justify-center gap-0.5 py-1.5 rounded-full text-[10px] font-semibold transition-all duration-200 active:scale-92"
          :class="
            activeIndex === 1
              ? 'text-indigo-600 dark:text-white'
              : 'text-slate-600/85 dark:text-slate-300/75 hover:text-slate-900 dark:hover:text-white'
          "
          @click="store.activeView = 'today'"
        >
          <CalendarCheck2 class="w-[18px] h-[18px]" :class="{ 'stroke-[2.4]': activeIndex === 1 }" />
          <span>วันนี้</span>
        </button>

        <button
          type="button"
          class="relative z-10 flex flex-col items-center justify-center gap-0.5 py-1.5 rounded-full text-[10px] font-semibold transition-all duration-200 active:scale-92"
          :class="
            activeIndex === 2
              ? 'text-indigo-600 dark:text-white'
              : 'text-slate-600/85 dark:text-slate-300/75 hover:text-slate-900 dark:hover:text-white'
          "
          @click="store.activeView = 'list'"
        >
          <ListTodo class="w-[18px] h-[18px]" :class="{ 'stroke-[2.4]': activeIndex === 2 }" />
          <span>ทั้งหมด</span>
        </button>

        <button
          type="button"
          class="relative z-10 flex flex-col items-center justify-center gap-0.5 py-1.5 rounded-full text-[10px] font-semibold transition-all duration-200 active:scale-92"
          :class="
            activeIndex === 3
              ? 'text-indigo-600 dark:text-white'
              : 'text-slate-600/85 dark:text-slate-300/75 hover:text-slate-900 dark:hover:text-white'
          "
          @click="store.isSyncModalOpen = true"
        >
          <Settings2 class="w-[18px] h-[18px]" :class="{ 'stroke-[2.4]': activeIndex === 3 }" />
          <span>ตั้งค่า</span>
        </button>
      </div>
    </nav>
  </div>
</template>
