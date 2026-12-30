<script setup lang="ts">
import { CalendarCheck2, Kanban, ListTodo, Settings2 } from 'lucide-vue-next'
import { useWorkspaceStore } from '../../stores/workspace'

const store = useWorkspaceStore()
</script>

<template>
  <nav class="md:hidden fixed bottom-0 inset-x-0 z-30 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-t border-slate-200 dark:border-slate-800 px-2 pt-1.5 pb-[calc(0.375rem+env(safe-area-inset-bottom))] flex items-center justify-around">
    <button
      type="button"
      class="flex flex-col items-center gap-0.5 px-3 py-1 rounded-lg text-[11px] font-medium"
      :class="store.activeView === 'kanban' ? 'text-indigo-600 dark:text-indigo-400' : 'text-slate-500 dark:text-slate-400'"
      @click="store.activeView = 'kanban'"
    >
      <Kanban class="w-4 h-4" />
      <span>บอร์ด</span>
    </button>

    <button
      type="button"
      class="flex flex-col items-center gap-0.5 px-3 py-1 rounded-lg text-[11px] font-medium"
      :class="store.activeView === 'today' ? 'text-indigo-600 dark:text-indigo-400' : 'text-slate-500 dark:text-slate-400'"
      @click="store.activeView = 'today'"
    >
      <CalendarCheck2 class="w-4 h-4" />
      <span>วันนี้</span>
    </button>

    <button
      type="button"
      class="flex flex-col items-center gap-0.5 px-3 py-1 rounded-lg text-[11px] font-medium"
      :class="store.activeView === 'list' ? 'text-indigo-600 dark:text-indigo-400' : 'text-slate-500 dark:text-slate-400'"
      @click="store.activeView = 'list'"
    >
      <ListTodo class="w-4 h-4" />
      <span>ทั้งหมด</span>
    </button>

    <button
      type="button"
      class="flex flex-col items-center gap-0.5 px-3 py-1 rounded-lg text-[11px] font-medium text-slate-500 dark:text-slate-400"
      @click="store.isSyncModalOpen = true"
    >
      <Settings2 class="w-4 h-4" />
      <span>ตั้งค่า Sync</span>
    </button>
  </nav>
</template>
