<script setup lang="ts">
import type { EngineId } from '@/types/reactivity'
import { BookOpen, FolderGit2, Menu, Moon, Sun } from 'lucide-vue-next'

defineProps<{
  activeEngine: EngineId
  isDark: boolean
}>()

const emit = defineEmits<{
  (e: 'update:activeEngine', engine: EngineId): void
  (e: 'openGlossary'): void
  (e: 'openRepoArena'): void
  (e: 'toggleTheme'): void
  (e: 'openMobileNav'): void
}>()

const engines: { id: EngineId; name: string }[] = [
  { id: 'vue35', name: 'Vue 3.5' },
  { id: 'vue36', name: 'Vue 3.6' },
  { id: 'alien', name: 'alien-signals' },
]
</script>

<template>
  <header
    class="sticky top-0 z-30 border-b border-slate-200 dark:border-slate-800/90 bg-white/85 dark:bg-[#080d1a]/85 backdrop-blur-md px-4 md:px-6 py-2.5 flex items-center justify-between gap-3"
  >
    <!-- Left: Mobile Menu + Global Engine Switcher -->
    <div class="flex items-center gap-3">
      <button
        type="button"
        class="p-2 rounded-lg border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 lg:hidden cursor-pointer"
        @click="emit('openMobileNav')"
      >
        <Menu class="w-4.5 h-4.5" />
      </button>

      <div class="flex items-center gap-2">
        <span class="hidden sm:inline text-xs font-semibold text-slate-500 dark:text-slate-400">
          底层源码视角：
        </span>
        <div class="inline-flex p-1 rounded-xl bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          <button
            v-for="eng in engines"
            :key="eng.id"
            type="button"
            class="px-2.5 py-1 rounded-lg text-xs font-bold transition cursor-pointer"
            :class="
              activeEngine === eng.id
                ? 'bg-emerald-600 text-white shadow-2xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            "
            @click="emit('update:activeEngine', eng.id)"
          >
            {{ eng.name }}
          </button>
        </div>
      </div>
    </div>

    <!-- Right: Quick Tools -->
    <div class="flex items-center gap-2">
      <button
        type="button"
        class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 border border-emerald-500/25 text-xs font-bold transition cursor-pointer"
        @click="emit('openGlossary')"
      >
        <BookOpen class="w-3.5 h-3.5" />
        <span>核心词汇百科</span>
      </button>

      <button
        type="button"
        class="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-indigo-500/10 hover:bg-indigo-500/20 text-indigo-700 dark:text-indigo-300 border border-indigo-500/25 text-xs font-bold transition cursor-pointer"
        @click="emit('openRepoArena')"
      >
        <FolderGit2 class="w-3.5 h-3.5" />
        <span>本地真实仓库源码</span>
      </button>

      <button
        type="button"
        class="p-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-800 transition cursor-pointer"
        :title="isDark ? '切换为亮色阅读模式' : '切换为暗色沉浸模式'"
        @click="emit('toggleTheme')"
      >
        <Sun v-if="isDark" class="w-4 h-4 text-amber-400" />
        <Moon v-else class="w-4 h-4 text-indigo-600" />
      </button>
    </div>
  </header>
</template>
