<script setup lang="ts">
import { KANBAN_COLUMNS } from '../../types/workspace'
import { useWorkspaceStore } from '../../stores/workspace'

const store = useWorkspaceStore()
</script>

<template>
  <div class="md:hidden sticky top-0 z-10 bg-slate-50/95 dark:bg-slate-950/95 backdrop-blur-sm border-b border-slate-200 dark:border-slate-800 px-3 py-2 overflow-x-auto">
    <div class="flex items-center gap-1.5 min-w-max">
      <button
        v-for="col in KANBAN_COLUMNS"
        :key="col.id"
        type="button"
        class="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold transition-all"
        :class="
          store.mobileActiveColumn === col.id
            ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900 shadow-xs'
            : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-800'
        "
        @click="store.mobileActiveColumn = col.id"
      >
        <span class="w-2 h-2 rounded-full" :class="col.dotClass" />
        <span>{{ col.shortLabel }}</span>
        <span
          class="px-1.5 py-0.2 rounded-full text-[10px]"
          :class="
            store.mobileActiveColumn === col.id
              ? 'bg-white/20 text-white dark:bg-slate-900/15 dark:text-slate-900'
              : 'bg-slate-100 dark:bg-slate-800 text-slate-500'
          "
        >
          {{ store.tasksByStatus[col.id].length }}
        </span>
      </button>
    </div>
  </div>
</template>
