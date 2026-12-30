<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { useWorkspaceStore } from './stores/workspace'
import AppSidebar from './components/layout/AppSidebar.vue'
import TopBar from './components/layout/TopBar.vue'
import MobileBottomNav from './components/layout/MobileBottomNav.vue'
import KanbanBoard from './components/board/KanbanBoard.vue'
import TodayView from './components/views/TodayView.vue'
import ListView from './components/views/ListView.vue'
import TaskDetailDrawer from './components/modals/TaskDetailDrawer.vue'
import QuickAddModal from './components/modals/QuickAddModal.vue'
import SyncSettingsModal from './components/modals/SyncSettingsModal.vue'
import ProjectManagerModal from './components/modals/ProjectManagerModal.vue'

const store = useWorkspaceStore()
const topBarRef = ref<InstanceType<typeof TopBar> | null>(null)

function isEditableElement(el: EventTarget | null): boolean {
  if (!(el instanceof HTMLElement)) return false
  const tag = el.tagName
  return (
    tag === 'INPUT' ||
    tag === 'TEXTAREA' ||
    tag === 'SELECT' ||
    el.isContentEditable
  )
}

function handleGlobalKeydown(e: KeyboardEvent) {
  if (e.key === 'Escape') {
    if (store.isQuickAddOpen) {
      store.isQuickAddOpen = false
      return
    }
    if (store.isProjectModalOpen) {
      store.isProjectModalOpen = false
      return
    }
    if (store.isSyncModalOpen) {
      store.isSyncModalOpen = false
      return
    }
    if (store.activeTaskId) {
      store.activeTaskId = null
      return
    }
  }

  // Cmd/Ctrl + K -> focus search
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
    e.preventDefault()
    topBarRef.value?.focusSearch()
    return
  }

  if (isEditableElement(e.target)) return

  // N -> Quick add task
  if (e.key.toLowerCase() === 'n' && !e.metaKey && !e.ctrlKey && !e.altKey) {
    e.preventDefault()
    store.openQuickAdd(store.activeView === 'today' ? 'todo' : 'inbox')
    return
  }

  // / -> Focus search
  if (e.key === '/') {
    e.preventDefault()
    topBarRef.value?.focusSearch()
  }
}

onMounted(() => {
  void store.initialize()
  window.addEventListener('keydown', handleGlobalKeydown)
})

onBeforeUnmount(() => {
  window.removeEventListener('keydown', handleGlobalKeydown)
})
</script>

<template>
  <div class="h-dvh w-screen overflow-hidden flex bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
    <!-- Desktop Left Collapsible Sidebar -->
    <AppSidebar />

    <!-- Main Content Column -->
    <div class="flex-1 flex flex-col min-w-0 min-h-0">
      <TopBar ref="topBarRef" />

      <main class="flex-1 flex flex-col min-h-0 overflow-hidden">
        <KanbanBoard v-if="store.activeView === 'kanban'" />
        <TodayView v-else-if="store.activeView === 'today'" />
        <ListView v-else />
      </main>
    </div>

    <!-- Mobile Companion Bottom Navigation -->
    <MobileBottomNav />

    <!-- Modals & Slide-over Detail Drawer -->
    <TaskDetailDrawer />
    <QuickAddModal />
    <SyncSettingsModal />
    <ProjectManagerModal />
  </div>
</template>
