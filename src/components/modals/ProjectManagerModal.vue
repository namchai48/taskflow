<script setup lang="ts">
import { computed, ref } from 'vue'
import { VueDraggable } from 'vue-draggable-plus'
import {
  Check,
  FolderKanban,
  GripVertical,
  Pencil,
  Plus,
  Trash2,
  X,
} from 'lucide-vue-next'
import { PROJECT_COLORS, type Project } from '../../types/workspace'
import { useWorkspaceStore } from '../../stores/workspace'

const store = useWorkspaceStore()

const newName = ref('')
const newColor = ref(PROJECT_COLORS[0]!)

const editingId = ref<string | null>(null)
const editName = ref('')
const editColor = ref(PROJECT_COLORS[0]!)
const confirmingDeleteId = ref<string | null>(null)

const draggableProjects = computed<Project[]>({
  get: () => store.activeProjects,
  set: (newOrder: Project[]) => {
    store.reorderProjects(newOrder)
  },
})

function countTasksInProject(projectId: string): number {
  return store.allLivingTasks.filter((t) => !t.archived && t.projectId === projectId).length
}

function handleCreate() {
  if (!newName.value.trim()) return
  store.addProject(newName.value.trim(), newColor.value)
  newName.value = ''
}

function startEdit(project: Project) {
  confirmingDeleteId.value = null
  editingId.value = project.id
  editName.value = project.name
  editColor.value = project.color
}

function cancelEdit() {
  editingId.value = null
}

function saveEdit(projectId: string) {
  const trimmed = editName.value.trim()
  if (!trimmed) return
  store.updateProject(projectId, {
    name: trimmed,
    color: editColor.value,
  })
  editingId.value = null
}

function requestDelete(project: Project) {
  const count = countTasksInProject(project.id)
  if (count > 0 && confirmingDeleteId.value !== project.id) {
    confirmingDeleteId.value = project.id
    return
  }
  store.deleteProject(project.id)
  confirmingDeleteId.value = null
  if (editingId.value === project.id) {
    editingId.value = null
  }
}
</script>

<template>
  <Teleport to="body">
    <div
      v-if="store.isProjectModalOpen"
      class="fixed inset-0 z-50 flex items-center justify-center p-3 bg-slate-950/45 backdrop-blur-[1px]"
      @click.self="store.isProjectModalOpen = false"
    >
      <div class="w-full max-w-md max-h-[88vh] flex flex-col rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden">
        <!-- Header -->
        <header class="px-5 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
          <div class="flex items-center gap-2.5">
            <div class="w-8 h-8 rounded-lg bg-indigo-600 text-white flex items-center justify-center">
              <FolderKanban class="w-4 h-4" />
            </div>
            <div>
              <h2 class="text-sm font-bold text-slate-900 dark:text-white">
                จัดการโปรเจกต์ / หมวดงาน
              </h2>
              <p class="text-[11px] text-slate-500 dark:text-slate-400">
                เพิ่ม แก้ไขชื่อ เปลี่ยนสี หรือลากจัดลำดับหมวดงาน
              </p>
            </div>
          </div>

          <button
            type="button"
            class="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
            @click="store.isProjectModalOpen = false"
          >
            <X class="w-4 h-4" />
          </button>
        </header>

        <!-- Body -->
        <div class="flex-1 overflow-y-auto px-5 py-4 space-y-4">
          <!-- Create New Project Box -->
          <form
            class="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/80 space-y-2.5"
            @submit.prevent="handleCreate"
          >
            <div class="flex items-center gap-2">
              <input
                v-model="newName"
                type="text"
                placeholder="เพิ่มโปรเจกต์ / หมวดงานใหม่..."
                class="flex-1 text-xs md:text-sm px-3 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 focus:outline-none focus:border-indigo-500"
              />
              <button
                type="submit"
                :disabled="!newName.trim()"
                class="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 text-white shrink-0"
              >
                <Plus class="w-3.5 h-3.5" />
                <span>เพิ่ม</span>
              </button>
            </div>

            <div class="flex items-center justify-between gap-2">
              <div class="flex items-center gap-1.5 flex-wrap">
                <button
                  v-for="color in PROJECT_COLORS"
                  :key="color"
                  type="button"
                  class="w-5 h-5 rounded-full transition-transform"
                  :class="
                    newColor === color
                      ? 'ring-2 ring-offset-2 ring-slate-400 dark:ring-offset-slate-800 scale-110'
                      : 'opacity-75 hover:opacity-100'
                  "
                  :style="{ backgroundColor: color }"
                  @click="newColor = color"
                />
              </div>

              <label class="inline-flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400 cursor-pointer">
                <span>กำหนดสีเอง</span>
                <input
                  v-model="newColor"
                  type="color"
                  class="w-5 h-5 rounded cursor-pointer border-0 bg-transparent p-0"
                />
              </label>
            </div>
          </form>

          <!-- Existing Projects Draggable List -->
          <div class="space-y-2">
            <div class="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-slate-400 px-1">
              <span>รายการหมวดงาน ({{ store.activeProjects.length }})</span>
              <span v-if="store.activeProjects.length > 1">ลากไอคอนซ้ายเพื่อเรียงลำดับ</span>
            </div>

            <VueDraggable
              v-model="draggableProjects"
              :animation="180"
              handle=".project-drag-handle"
              class="space-y-2"
            >
              <div
                v-for="proj in draggableProjects"
                :key="proj.id"
                class="rounded-xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 p-2.5 transition-colors"
              >
                <!-- Inline Edit Mode -->
                <form
                  v-if="editingId === proj.id"
                  class="space-y-2.5"
                  @submit.prevent="saveEdit(proj.id)"
                >
                  <div class="flex items-center gap-2">
                    <input
                      v-model="editName"
                      type="text"
                      placeholder="ชื่อโปรเจกต์..."
                      class="flex-1 text-xs md:text-sm px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-800 border border-indigo-400 dark:border-indigo-500 focus:outline-none"
                      autofocus
                    />
                    <button
                      type="submit"
                      class="p-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white"
                      title="บันทึก"
                    >
                      <Check class="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      class="p-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-500 hover:text-slate-700"
                      title="ยกเลิก"
                      @click="cancelEdit"
                    >
                      <X class="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div class="flex items-center justify-between gap-2">
                    <div class="flex items-center gap-1.5 flex-wrap">
                      <button
                        v-for="color in PROJECT_COLORS"
                        :key="color"
                        type="button"
                        class="w-5 h-5 rounded-full transition-transform"
                        :class="
                          editColor === color
                            ? 'ring-2 ring-offset-2 ring-slate-400 dark:ring-offset-slate-900 scale-110'
                            : 'opacity-75 hover:opacity-100'
                        "
                        :style="{ backgroundColor: color }"
                        @click="editColor = color"
                      />
                    </div>
                    <input
                      v-model="editColor"
                      type="color"
                      title="เลือกสีเอง"
                      class="w-5 h-5 rounded cursor-pointer border-0 bg-transparent p-0"
                    />
                  </div>
                </form>

                <!-- Normal Display Row -->
                <div v-else class="flex items-center justify-between gap-2">
                  <div class="flex items-center gap-2 min-w-0 flex-1">
                    <button
                      type="button"
                      class="project-drag-handle p-1 text-slate-300 hover:text-slate-500 dark:text-slate-600 dark:hover:text-slate-400 cursor-grab active:cursor-grabbing shrink-0"
                      title="ลากเพื่อจัดลำดับ"
                    >
                      <GripVertical class="w-4 h-4" />
                    </button>

                    <span
                      class="w-3 h-3 rounded-full shrink-0"
                      :style="{ backgroundColor: proj.color }"
                    />

                    <button
                      type="button"
                      class="text-xs md:text-sm font-medium text-slate-800 dark:text-slate-100 truncate text-left hover:text-indigo-600 dark:hover:text-indigo-400"
                      @click="startEdit(proj)"
                    >
                      {{ proj.name }}
                    </button>

                    <span class="text-[11px] text-slate-400 shrink-0">
                      ({{ countTasksInProject(proj.id) }} งาน)
                    </span>
                  </div>

                  <div class="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      class="p-1.5 rounded-lg text-slate-400 hover:text-indigo-600 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                      title="แก้ไขชื่อและสี"
                      @click="startEdit(proj)"
                    >
                      <Pencil class="w-3.5 h-3.5" />
                    </button>

                    <button
                      v-if="confirmingDeleteId === proj.id"
                      type="button"
                      class="px-2 py-1 rounded-lg text-[11px] font-semibold bg-rose-600 text-white hover:bg-rose-500"
                      @click="requestDelete(proj)"
                    >
                      ยืนยันลบ?
                    </button>
                    <button
                      v-else
                      type="button"
                      class="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors"
                      title="ลบหมวดงาน (งานข้างในจะไม่ถูกลบ)"
                      @click="requestDelete(proj)"
                    >
                      <Trash2 class="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            </VueDraggable>

            <p
              v-if="store.activeProjects.length === 0"
              class="text-xs text-slate-400 text-center py-6"
            >
              ยังไม่มีโปรเจกต์ / หมวดงาน
            </p>
          </div>
        </div>

        <footer class="px-5 py-3 bg-slate-50 dark:bg-slate-800/40 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-[11px] text-slate-400">
          <span>เมื่อลบหมวดงาน งานข้างในจะย้ายไปเป็น "ไม่ระบุโปรเจกต์"</span>
          <button
            type="button"
            class="px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-200/80 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-300/70"
            @click="store.isProjectModalOpen = false"
          >
            เสร็จสิ้น
          </button>
        </footer>
      </div>
    </div>
  </Teleport>
</template>
