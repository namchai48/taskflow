<script setup lang="ts">
import { computed, ref } from 'vue'
import {
  CalendarCheck2,
  CheckCircle2,
  Cloud,
  CloudOff,
  FolderKanban,
  Kanban,
  ListTodo,
  Loader2,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  Pencil,
  Plus,
  RefreshCw,
  Settings2,
  Sun,
  SunMoon,
  Trash2,
  AlertTriangle,
} from 'lucide-vue-next'
import { useWorkspaceStore } from '../../stores/workspace'
import { PROJECT_COLORS, type Project } from '../../types/workspace'

const store = useWorkspaceStore()

const isAddingProject = ref(false)
const newProjectName = ref('')
const newProjectColor = ref(PROJECT_COLORS[0]!)

const editingProjectId = ref<string | null>(null)
const editProjectName = ref('')
const editProjectColor = ref(PROJECT_COLORS[0]!)

function startInlineEditProject(project: Project) {
  editingProjectId.value = project.id
  editProjectName.value = project.name
  editProjectColor.value = project.color
}

function saveInlineEditProject(projectId: string) {
  if (!editProjectName.value.trim()) return
  store.updateProject(projectId, {
    name: editProjectName.value.trim(),
    color: editProjectColor.value,
  })
  editingProjectId.value = null
}

const openTaskCount = computed(
  () => store.allLivingTasks.filter((t) => !t.archived && t.status !== 'done').length,
)

const todayPendingCount = computed(
  () => store.todayFocusTasks.filter((t) => t.status !== 'done').length,
)

function countProjectTasks(projectId: string | null): number {
  return store.allLivingTasks.filter(
    (t) => !t.archived && t.status !== 'done' && t.projectId === projectId,
  ).length
}

function handleCreateProject() {
  if (!newProjectName.value.trim()) return
  const proj = store.addProject(newProjectName.value, newProjectColor.value)
  store.selectedProjectId = proj.id
  newProjectName.value = ''
  isAddingProject.value = false
}

const syncStatusInfo = computed(() => {
  switch (store.syncState) {
    case 'synced':
      return { label: 'ซิงก์กับ GitHub แล้ว', color: 'text-emerald-600 dark:text-emerald-400' }
    case 'syncing':
      return { label: 'กำลังซิงก์ข้อมูล...', color: 'text-indigo-600 dark:text-indigo-400' }
    case 'pending':
      return { label: 'รอบันทึกขึ้น GitHub...', color: 'text-amber-600 dark:text-amber-400' }
    case 'offline':
      return { label: 'ออฟไลน์ (บันทึกในเครื่อง)', color: 'text-slate-500 dark:text-slate-400' }
    case 'error':
      return { label: 'ซิงก์ไม่สำเร็จ คลิกตรวจสอบ', color: 'text-rose-600 dark:text-rose-400' }
    case 'idle':
      return { label: 'เชื่อมต่อ GitHub แล้ว', color: 'text-slate-600 dark:text-slate-300' }
    default:
      return { label: 'โหมดในเครื่อง (คลิกผูก GitHub)', color: 'text-slate-500 dark:text-slate-400' }
  }
})

const themeLabel = computed(() => {
  if (store.theme === 'dark') return 'โหมดมืด'
  if (store.theme === 'light') return 'โหมดสว่าง'
  return 'ตามระบบ'
})
</script>

<template>
  <aside
    class="hidden md:flex flex-col border-r border-slate-200/80 dark:border-slate-800/80 bg-white/90 dark:bg-slate-900/90 backdrop-blur-sm transition-all duration-200 shrink-0 select-none"
    :class="store.isSidebarCollapsed ? 'w-16' : 'w-64'"
  >
    <!-- Brand Header -->
    <div class="h-14 px-3.5 flex items-center justify-between border-b border-slate-100 dark:border-slate-800/80">
      <div v-if="!store.isSidebarCollapsed" class="flex items-center gap-2.5 min-w-0">
        <div class="w-8 h-8 rounded-lg bg-indigo-600 flex items-center justify-center text-white shadow-sm shadow-indigo-500/30 shrink-0">
          <Kanban class="w-4 h-4" />
        </div>
        <div class="truncate">
          <h1 class="text-sm font-bold tracking-tight text-slate-900 dark:text-white leading-none">
            TaskFlow
          </h1>
          <p class="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
            Personal Kanban
          </p>
        </div>
      </div>

      <button
        type="button"
        class="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 dark:hover:text-slate-200 dark:hover:bg-slate-800 transition-colors mx-auto"
        :class="{ 'mx-0': !store.isSidebarCollapsed }"
        :title="store.isSidebarCollapsed ? 'ขยายแถบด้านซ้าย' : 'พับแถบด้านซ้าย'"
        @click="store.isSidebarCollapsed = !store.isSidebarCollapsed"
      >
        <PanelLeftOpen v-if="store.isSidebarCollapsed" class="w-4 h-4" />
        <PanelLeftClose v-else class="w-4 h-4" />
      </button>
    </div>

    <!-- Main Navigation -->
    <div class="p-2.5 space-y-1">
      <button
        type="button"
        class="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-sm font-medium transition-colors"
        :class="
          store.activeView === 'kanban'
            ? 'bg-indigo-50 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300'
            : 'text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800/70'
        "
        title="Kanban Board"
        @click="store.activeView = 'kanban'"
      >
        <Kanban class="w-4 h-4 shrink-0" />
        <span v-if="!store.isSidebarCollapsed" class="flex-1 text-left truncate">Kanban Board</span>
        <span
          v-if="!store.isSidebarCollapsed && openTaskCount > 0"
          class="text-xs px-1.5 py-0.5 rounded-md bg-slate-200/70 dark:bg-slate-800 text-slate-600 dark:text-slate-300"
        >
          {{ openTaskCount }}
        </span>
      </button>

      <button
        type="button"
        class="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-sm font-medium transition-colors"
        :class="
          store.activeView === 'today'
            ? 'bg-indigo-50 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300'
            : 'text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800/70'
        "
        title="วางแผนวันนี้ (Today Focus)"
        @click="store.activeView = 'today'"
      >
        <CalendarCheck2 class="w-4 h-4 shrink-0" />
        <span v-if="!store.isSidebarCollapsed" class="flex-1 text-left truncate">วางแผนวันนี้</span>
        <span
          v-if="!store.isSidebarCollapsed && todayPendingCount > 0"
          class="text-xs px-1.5 py-0.5 rounded-md bg-indigo-100 text-indigo-700 dark:bg-indigo-900/60 dark:text-indigo-300 font-semibold"
        >
          {{ todayPendingCount }}
        </span>
      </button>

      <button
        type="button"
        class="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-sm font-medium transition-colors"
        :class="
          store.activeView === 'list'
            ? 'bg-indigo-50 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300'
            : 'text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800/70'
        "
        title="รายการงานทั้งหมด"
        @click="store.activeView = 'list'"
      >
        <ListTodo class="w-4 h-4 shrink-0" />
        <span v-if="!store.isSidebarCollapsed" class="flex-1 text-left truncate">งานทั้งหมด (List)</span>
      </button>
    </div>

    <!-- Projects Section -->
    <div v-if="!store.isSidebarCollapsed" class="flex-1 overflow-y-auto px-2.5 py-2 border-t border-slate-100 dark:border-slate-800/80">
      <div class="flex items-center justify-between px-2 mb-1.5">
        <span class="text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
          โปรเจกต์ / หมวดงาน
        </span>
        <div class="flex items-center gap-0.5">
          <button
            type="button"
            class="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
            title="จัดการ / แก้ไขหมวดงานทั้งหมด"
            @click="store.isProjectModalOpen = true"
          >
            <Pencil class="w-3 h-3" />
          </button>
          <button
            type="button"
            class="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
            title="เพิ่มโปรเจกต์ใหม่"
            @click="isAddingProject = !isAddingProject"
          >
            <Plus class="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      <!-- Inline Add Project Form -->
      <form
        v-if="isAddingProject"
        class="mb-2 p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-2"
        @submit.prevent="handleCreateProject"
      >
        <input
          v-model="newProjectName"
          type="text"
          placeholder="ชื่อโปรเจกต์..."
          class="w-full text-xs px-2.5 py-1.5 rounded-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          autofocus
        />
        <div class="flex items-center gap-1.5 flex-wrap">
          <button
            v-for="color in PROJECT_COLORS"
            :key="color"
            type="button"
            class="w-4 h-4 rounded-full transition-transform"
            :class="newProjectColor === color ? 'ring-2 ring-offset-1 ring-slate-400 dark:ring-offset-slate-900 scale-110' : 'opacity-75 hover:opacity-100'"
            :style="{ backgroundColor: color }"
            @click="newProjectColor = color"
          />
        </div>
        <div class="flex justify-end gap-1.5 pt-1">
          <button
            type="button"
            class="text-xs px-2 py-1 rounded text-slate-500 hover:bg-slate-200/60 dark:hover:bg-slate-700"
            @click="isAddingProject = false"
          >
            ยกเลิก
          </button>
          <button
            type="submit"
            class="text-xs px-2.5 py-1 rounded bg-indigo-600 text-white font-medium hover:bg-indigo-500"
          >
            สร้าง
          </button>
        </div>
      </form>

      <div class="space-y-0.5">
        <button
          type="button"
          class="w-full flex items-center gap-2.5 px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors"
          :class="
            store.selectedProjectId === 'all'
              ? 'bg-slate-100 text-slate-900 dark:bg-slate-800 dark:text-white'
              : 'text-slate-600 hover:bg-slate-100/70 dark:text-slate-400 dark:hover:bg-slate-800/50'
          "
          @click="store.selectedProjectId = 'all'"
        >
          <FolderKanban class="w-3.5 h-3.5 text-slate-400 shrink-0" />
          <span class="flex-1 text-left truncate">ทุกโปรเจกต์</span>
        </button>

        <button
          type="button"
          class="w-full flex items-center gap-2.5 px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors"
          :class="
            store.selectedProjectId === 'unassigned'
              ? 'bg-slate-100 text-slate-900 dark:bg-slate-800 dark:text-white'
              : 'text-slate-600 hover:bg-slate-100/70 dark:text-slate-400 dark:hover:bg-slate-800/50'
          "
          @click="store.selectedProjectId = 'unassigned'"
        >
          <span class="w-2.5 h-2.5 rounded-full border border-slate-400 shrink-0" />
          <span class="flex-1 text-left truncate">ไม่ระบุโปรเจกต์</span>
          <span class="text-[11px] text-slate-400">{{ countProjectTasks(null) }}</span>
        </button>

        <div
          v-for="project in store.activeProjects"
          :key="project.id"
        >
          <form
            v-if="editingProjectId === project.id"
            class="my-1 p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800/70 border border-indigo-300 dark:border-indigo-500/50 space-y-2"
            @submit.prevent="saveInlineEditProject(project.id)"
          >
            <input
              v-model="editProjectName"
              type="text"
              placeholder="ชื่อโปรเจกต์..."
              class="w-full text-xs px-2.5 py-1.5 rounded-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              autofocus
            />
            <div class="flex items-center gap-1.5 flex-wrap">
              <button
                v-for="color in PROJECT_COLORS"
                :key="color"
                type="button"
                class="w-4 h-4 rounded-full transition-transform"
                :class="
                  editProjectColor === color
                    ? 'ring-2 ring-offset-1 ring-slate-400 dark:ring-offset-slate-900 scale-110'
                    : 'opacity-75 hover:opacity-100'
                "
                :style="{ backgroundColor: color }"
                @click="editProjectColor = color"
              />
            </div>
            <div class="flex justify-end gap-1.5 pt-0.5">
              <button
                type="button"
                class="text-xs px-2 py-1 rounded text-slate-500 hover:bg-slate-200/60 dark:hover:bg-slate-700"
                @click="editingProjectId = null"
              >
                ยกเลิก
              </button>
              <button
                type="submit"
                class="text-xs px-2.5 py-1 rounded bg-indigo-600 text-white font-medium hover:bg-indigo-500"
              >
                บันทึก
              </button>
            </div>
          </form>

          <div
            v-else
            class="group flex items-center rounded-lg transition-colors"
            :class="
              store.selectedProjectId === project.id
                ? 'bg-slate-100 text-slate-900 dark:bg-slate-800 dark:text-white'
                : 'text-slate-600 hover:bg-slate-100/70 dark:text-slate-400 dark:hover:bg-slate-800/50'
            "
          >
            <button
              type="button"
              class="flex-1 flex items-center gap-2.5 px-2.5 py-1.5 text-xs font-medium min-w-0"
              @click="store.selectedProjectId = project.id"
            >
              <span
                class="w-2.5 h-2.5 rounded-full shrink-0"
                :style="{ backgroundColor: project.color }"
              />
              <span class="flex-1 text-left truncate">{{ project.name }}</span>
              <span class="text-[11px] text-slate-400 group-hover:hidden">
                {{ countProjectTasks(project.id) }}
              </span>
            </button>
            <button
              type="button"
              class="hidden group-hover:flex p-1 rounded text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400"
              title="แก้ไขชื่อและสีโปรเจกต์"
              @click.stop="startInlineEditProject(project)"
            >
              <Pencil class="w-3 h-3" />
            </button>
            <button
              type="button"
              class="hidden group-hover:flex p-1 mr-1 rounded text-slate-400 hover:text-rose-600"
              title="ลบโปรเจกต์"
              @click.stop="store.deleteProject(project.id)"
            >
              <Trash2 class="w-3 h-3" />
            </button>
          </div>
        </div>
      </div>
    </div>

    <div v-else class="flex-1" />

    <!-- Footer: GitHub Sync & Theme -->
    <div class="p-2.5 border-t border-slate-100 dark:border-slate-800/80 space-y-1.5">
      <div
        v-if="!store.isSidebarCollapsed"
        class="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-700/70"
      >
        <div class="flex items-center justify-between gap-2">
          <button
            type="button"
            class="flex items-center gap-2 min-w-0 text-left flex-1"
            @click="store.isSyncModalOpen = true"
          >
            <Loader2
              v-if="store.syncState === 'syncing'"
              class="w-4 h-4 text-indigo-500 animate-spin shrink-0"
            />
            <CheckCircle2
              v-else-if="store.syncState === 'synced'"
              class="w-4 h-4 text-emerald-500 shrink-0"
            />
            <AlertTriangle
              v-else-if="store.syncState === 'error'"
              class="w-4 h-4 text-rose-500 shrink-0"
            />
            <CloudOff
              v-else-if="store.syncState === 'disconnected' || store.syncState === 'offline'"
              class="w-4 h-4 text-slate-400 shrink-0"
            />
            <Cloud v-else class="w-4 h-4 text-amber-500 shrink-0" />

            <div class="min-w-0">
              <p class="text-xs font-semibold truncate" :class="syncStatusInfo.color">
                {{ syncStatusInfo.label }}
              </p>
              <p v-if="store.githubConfig" class="text-[10px] text-slate-400 truncate">
                {{ store.githubConfig.owner }}/{{ store.githubConfig.repo }}
              </p>
            </div>
          </button>

          <button
            v-if="store.githubConfig"
            type="button"
            class="p-1.5 rounded-lg text-slate-400 hover:text-indigo-600 hover:bg-white dark:hover:bg-slate-700 transition-colors"
            title="ซิงก์ข้อมูลเดี๋ยวนี้"
            :disabled="store.syncState === 'syncing'"
            @click="store.syncNow()"
          >
            <RefreshCw class="w-3.5 h-3.5" :class="{ 'animate-spin': store.syncState === 'syncing' }" />
          </button>
        </div>
      </div>

      <div class="flex items-center gap-1" :class="store.isSidebarCollapsed ? 'flex-col' : 'justify-between'">
        <button
          type="button"
          class="flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          title="ตั้งค่า GitHub Sync & สำรองข้อมูล"
          @click="store.isSyncModalOpen = true"
        >
          <Settings2 class="w-3.5 h-3.5 shrink-0" />
          <span v-if="!store.isSidebarCollapsed">ตั้งค่า GitHub Sync</span>
        </button>

        <button
          type="button"
          class="flex items-center gap-1.5 px-2 py-1.5 rounded-lg text-xs text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          :title="`สลับธีม (${themeLabel})`"
          @click="store.cycleTheme()"
        >
          <Moon v-if="store.theme === 'dark'" class="w-3.5 h-3.5" />
          <Sun v-else-if="store.theme === 'light'" class="w-3.5 h-3.5" />
          <SunMoon v-else class="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  </aside>
</template>
