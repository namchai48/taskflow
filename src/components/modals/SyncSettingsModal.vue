<script setup lang="ts">
import { ref, watch } from 'vue'
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  Eye,
  EyeOff,
  HelpCircle,
  Loader2,
  Lock,
  Moon,
  RefreshCw,
  Sun,
  SunMoon,
  Unplug,
  Upload,
  X,
} from 'lucide-vue-next'
import { useWorkspaceStore } from '../../stores/workspace'
import { verifyGitHubRepository } from '../../lib/githubSync'
import type { GitHubSyncConfig } from '../../types/workspace'

const store = useWorkspaceStore()

const owner = ref('')
const repo = ref('')
const branch = ref('main')
const filePath = ref('data/workspace.json')
const token = ref('')
const autoSync = ref(true)
const showToken = ref(false)
const showGuide = ref(false)

const isTesting = ref(false)
const feedbackMsg = ref<{ type: 'success' | 'warning' | 'error'; text: string } | null>(null)
const fileInputRef = ref<HTMLInputElement | null>(null)

watch(
  () => store.isSyncModalOpen,
  (open) => {
    if (open) {
      feedbackMsg.value = null
      if (store.githubConfig) {
        owner.value = store.githubConfig.owner
        repo.value = store.githubConfig.repo
        branch.value = store.githubConfig.branch
        filePath.value = store.githubConfig.filePath
        token.value = store.githubConfig.token
        autoSync.value = store.githubConfig.autoSync
      }
    }
  },
)

async function handleSaveAndConnect() {
  if (!owner.value.trim() || !repo.value.trim() || !token.value.trim()) {
    feedbackMsg.value = {
      type: 'error',
      text: 'กรุณากรอก GitHub Username, ชื่อ Private Repo และ Personal Access Token ให้ครบ',
    }
    return
  }

  isTesting.value = true
  feedbackMsg.value = null

  const candidate: GitHubSyncConfig = {
    owner: owner.value.trim(),
    repo: repo.value.trim(),
    branch: branch.value.trim() || 'main',
    filePath: filePath.value.trim().replace(/^\/+/, '') || 'data/workspace.json',
    token: token.value.trim(),
    autoSync: autoSync.value,
  }

  const verify = await verifyGitHubRepository(candidate)
  if (!verify.ok) {
    isTesting.value = false
    feedbackMsg.value = {
      type: 'error',
      text: verify.errorMessage || 'ไม่สามารถเชื่อมต่อกับ GitHub Repository นี้ได้',
    }
    return
  }

  if (!verify.canPush) {
    isTesting.value = false
    feedbackMsg.value = {
      type: 'error',
      text: 'Token นี้ไม่มีสิทธิ์เขียนไฟล์ (กรุณาตั้งค่า Repository permissions -> Contents: Read and write)',
    }
    return
  }

  const synced = await store.connectGitHub(candidate)
  isTesting.value = false

  if (!synced) {
    feedbackMsg.value = {
      type: 'error',
      text: store.syncError || 'ซิงก์ข้อมูลครั้งแรกไม่สำเร็จ',
    }
    return
  }

  if (!verify.isPrivate) {
    feedbackMsg.value = {
      type: 'warning',
      text: `เชื่อมต่อสำเร็จแล้ว แต่ ${verify.fullName} ยังเป็น Public Repo! แนะนำให้เปลี่ยนเป็น Private Repo เพื่อความเป็นส่วนตัวของข้อมูลงาน`,
    }
  } else {
    feedbackMsg.value = {
      type: 'success',
      text: `เชื่อมต่อและซิงก์ข้อมูลกับ Private Repo (${verify.fullName}) สำเร็จเรียบร้อย!`,
    }
  }
}

async function handleDisconnect() {
  await store.disconnectGitHub()
  feedbackMsg.value = {
    type: 'success',
    text: 'ยกเลิกการเชื่อมต่อและลบ Token ออกจากเบราว์เซอร์เครื่องนี้แล้ว (ข้อมูลงานในเครื่องยังอยู่ครบ)',
  }
}

function handleDownloadBackup() {
  const json = store.exportWorkspaceJson()
  const blob = new Blob([json], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `taskflow-backup-${new Date().toISOString().slice(0, 10)}.json`
  a.click()
  URL.revokeObjectURL(url)
}

async function handleImportFile(event: Event) {
  const file = (event.target as HTMLInputElement).files?.[0]
  if (!file) return
  try {
    const text = await file.text()
    await store.importWorkspaceJson(text)
    feedbackMsg.value = {
      type: 'success',
      text: 'นำเข้าข้อมูลจากไฟล์ Backup สำเร็จแล้ว',
    }
  } catch (err) {
    feedbackMsg.value = {
      type: 'error',
      text: err instanceof Error ? err.message : 'ไฟล์ JSON ไม่ถูกต้อง',
    }
  } finally {
    if (fileInputRef.value) fileInputRef.value.value = ''
  }
}
</script>

<template>
  <Teleport to="body">
    <div
      v-if="store.isSyncModalOpen"
      class="fixed inset-0 z-50 flex items-center justify-center p-3 bg-slate-950/45 backdrop-blur-[1px]"
      @click.self="store.isSyncModalOpen = false"
    >
      <div class="w-full max-w-lg max-h-[90vh] flex flex-col rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden">
        <!-- Header -->
        <header class="px-5 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
          <div class="flex items-center gap-2.5">
            <div class="w-8 h-8 rounded-lg bg-slate-900 dark:bg-indigo-600 text-white flex items-center justify-center">
              <Lock class="w-4 h-4" />
            </div>
            <div>
              <h2 class="text-sm font-bold text-slate-900 dark:text-white">
                ตั้งค่า GitHub Private Repo Sync
              </h2>
              <p class="text-[11px] text-slate-500 dark:text-slate-400">
                เข้าถึงข้อมูลงานจากคอมและมือถือโดยเก็บฐานข้อมูลไว้ใน GitHub ส่วนตัว 100%
              </p>
            </div>
          </div>
          <button
            type="button"
            class="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
            @click="store.isSyncModalOpen = false"
          >
            <X class="w-4 h-4" />
          </button>
        </header>

        <!-- Body -->
        <div class="flex-1 overflow-y-auto px-5 py-4 space-y-4">
          <!-- Expandable Step-by-Step PAT Guide -->
          <div class="rounded-xl bg-indigo-50/70 dark:bg-indigo-950/40 border border-indigo-200/70 dark:border-indigo-800/60 p-3">
            <button
              type="button"
              class="w-full flex items-center justify-between text-xs font-semibold text-indigo-800 dark:text-indigo-300"
              @click="showGuide = !showGuide"
            >
              <span class="flex items-center gap-1.5">
                <HelpCircle class="w-3.5 h-3.5" />
                วิธีสร้าง Private Data Repo และ Fine-Grained Token (ปลอดภัยสูงสุด)
              </span>
              <span>{{ showGuide ? 'ซ่อน' : 'ดูขั้นตอน' }}</span>
            </button>

            <ol
              v-if="showGuide"
              class="mt-2.5 space-y-1.5 text-xs text-slate-700 dark:text-slate-300 list-decimal list-inside leading-relaxed"
            >
              <li>สร้าง Repository ใหม่บน GitHub แบบ <strong>Private</strong> (เช่นชื่อ <code>my-tasks-data</code>) โดยเลือก Initialize with README</li>
              <li>ไปที่ GitHub <strong>Settings &rarr; Developer settings &rarr; Personal access tokens &rarr; Fine-grained tokens</strong></li>
              <li>กด <strong>Generate new token</strong> เลือก <strong>Only select repositories</strong> แล้วเลือกเฉพาะ Repo <code>my-tasks-data</code></li>
              <li>ในหัวข้อ <strong>Repository permissions</strong> เปิดสิทธิ์ <strong>Contents: Read and write</strong> เพียงข้อเดียว แล้วนำ Token มากรอกด้านล่าง</li>
            </ol>
          </div>

          <!-- Feedback Alert -->
          <div
            v-if="feedbackMsg || store.syncError"
            class="p-3 rounded-xl text-xs flex items-start gap-2 border"
            :class="
              feedbackMsg?.type === 'success'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-800 dark:bg-emerald-950/50 dark:border-emerald-800 dark:text-emerald-300'
                : feedbackMsg?.type === 'warning'
                  ? 'bg-amber-50 border-amber-200 text-amber-800 dark:bg-amber-950/50 dark:border-amber-800 dark:text-amber-300'
                  : 'bg-rose-50 border-rose-200 text-rose-800 dark:bg-rose-950/50 dark:border-rose-800 dark:text-rose-300'
            "
          >
            <CheckCircle2 v-if="feedbackMsg?.type === 'success'" class="w-4 h-4 shrink-0 mt-0.5" />
            <AlertTriangle v-else class="w-4 h-4 shrink-0 mt-0.5" />
            <span>{{ feedbackMsg?.text || store.syncError }}</span>
          </div>

          <!-- Connection Form -->
          <form class="space-y-3" @submit.prevent="handleSaveAndConnect">
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label class="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  GitHub Username / Owner
                </label>
                <input
                  v-model="owner"
                  type="text"
                  placeholder="เช่น namchai"
                  class="w-full text-xs px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label class="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  ชื่อ Private Data Repo
                </label>
                <input
                  v-model="repo"
                  type="text"
                  placeholder="เช่น my-tasks-data"
                  class="w-full text-xs px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 focus:outline-none focus:border-indigo-500"
                />
              </div>
            </div>

            <div class="grid grid-cols-2 gap-3">
              <div>
                <label class="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Branch
                </label>
                <input
                  v-model="branch"
                  type="text"
                  placeholder="main"
                  class="w-full text-xs px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label class="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  ตำแหน่งไฟล์ JSON
                </label>
                <input
                  v-model="filePath"
                  type="text"
                  placeholder="data/workspace.json"
                  class="w-full text-xs px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 focus:outline-none focus:border-indigo-500"
                />
              </div>
            </div>

            <div>
              <label class="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Fine-Grained Personal Access Token (เก็บเฉพาะในเครื่องนี้)
              </label>
              <div class="relative">
                <input
                  v-model="token"
                  :type="showToken ? 'text' : 'password'"
                  placeholder="github_pat_..."
                  class="w-full text-xs pl-3 pr-9 py-2 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 focus:outline-none focus:border-indigo-500 font-mono"
                />
                <button
                  type="button"
                  class="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                  @click="showToken = !showToken"
                >
                  <EyeOff v-if="showToken" class="w-4 h-4" />
                  <Eye v-else class="w-4 h-4" />
                </button>
              </div>
            </div>

            <label class="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300 cursor-pointer pt-1">
              <input
                v-model="autoSync"
                type="checkbox"
                class="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
              />
              <span>ซิงก์ขึ้น GitHub อัตโนมัติเมื่อมีการแก้ไขงาน (หน่วงเวลา 2.5 วินาที)</span>
            </label>

            <div class="flex items-center justify-between gap-2 pt-2">
              <div class="flex items-center gap-2">
                <button
                  v-if="store.githubConfig"
                  type="button"
                  class="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                  @click="handleDisconnect"
                >
                  <Unplug class="w-3.5 h-3.5" />
                  <span>ยกเลิกเชื่อมต่อ</span>
                </button>

                <button
                  v-if="store.githubConfig"
                  type="button"
                  class="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200"
                  :disabled="store.syncState === 'syncing'"
                  @click="store.syncNow()"
                >
                  <RefreshCw class="w-3.5 h-3.5" :class="{ 'animate-spin': store.syncState === 'syncing' }" />
                  <span>ซิงก์เดี๋ยวนี้</span>
                </button>
              </div>

              <button
                type="submit"
                :disabled="isTesting"
                class="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white shadow-xs"
              >
                <Loader2 v-if="isTesting" class="w-3.5 h-3.5 animate-spin" />
                <span>บันทึกและซิงก์ข้อมูล</span>
              </button>
            </div>
          </form>

          <!-- Theme Appearance Selector (Accessible on both Mobile & Desktop) -->
          <div class="pt-3 border-t border-slate-100 dark:border-slate-800">
            <p class="text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2">
              ธีมการแสดงผล (Appearance)
            </p>
            <div class="grid grid-cols-3 gap-2">
              <button
                type="button"
                class="flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-lg text-xs font-medium border transition-colors"
                :class="
                  store.theme === 'system'
                    ? 'bg-indigo-50 border-indigo-300 text-indigo-700 dark:bg-indigo-500/20 dark:border-indigo-500/40 dark:text-indigo-300'
                    : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                "
                @click="store.applyTheme('system')"
              >
                <SunMoon class="w-3.5 h-3.5" />
                <span>ตามระบบ</span>
              </button>

              <button
                type="button"
                class="flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-lg text-xs font-medium border transition-colors"
                :class="
                  store.theme === 'light'
                    ? 'bg-indigo-50 border-indigo-300 text-indigo-700 dark:bg-indigo-500/20 dark:border-indigo-500/40 dark:text-indigo-300'
                    : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                "
                @click="store.applyTheme('light')"
              >
                <Sun class="w-3.5 h-3.5" />
                <span>โหมดสว่าง</span>
              </button>

              <button
                type="button"
                class="flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-lg text-xs font-medium border transition-colors"
                :class="
                  store.theme === 'dark'
                    ? 'bg-indigo-50 border-indigo-300 text-indigo-700 dark:bg-indigo-500/20 dark:border-indigo-500/40 dark:text-indigo-300'
                    : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                "
                @click="store.applyTheme('dark')"
              >
                <Moon class="w-3.5 h-3.5" />
                <span>โหมดมืด</span>
              </button>
            </div>
          </div>

          <!-- Manual JSON Backup / Restore -->
          <div class="pt-3 border-t border-slate-100 dark:border-slate-800">
            <p class="text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2">
              สำรองข้อมูลแบบไฟล์ JSON (Manual Backup / Restore)
            </p>
            <div class="flex items-center gap-2 flex-wrap">
              <button
                type="button"
                class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700"
                @click="handleDownloadBackup"
              >
                <Download class="w-3.5 h-3.5" />
                <span>ดาวน์โหลดไฟล์ .json</span>
              </button>

              <button
                type="button"
                class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700"
                @click="fileInputRef?.click()"
              >
                <Upload class="w-3.5 h-3.5" />
                <span>นำเข้าไฟล์ .json</span>
              </button>
              <input
                ref="fileInputRef"
                type="file"
                accept="application/json,.json"
                class="hidden"
                @change="handleImportFile"
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  </Teleport>
</template>
