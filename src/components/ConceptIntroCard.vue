<script setup lang="ts">
import type { ChapterMeta, EngineId } from '@/types/reactivity'
import { GLOSSARY_MAP } from '@/data/glossary'
import { AlertTriangle, BookOpen, Compass, Cpu, Sparkles } from 'lucide-vue-next'

defineProps<{
  chapter: ChapterMeta
  activeEngine: EngineId
}>()

const emit = defineEmits<{
  (e: 'openTerm', termId: string): void
  (e: 'selectEngine', engine: EngineId): void
}>()
</script>

<template>
  <div class="space-y-4">
    <!-- Chapter Hero Banner -->
    <div
      class="rounded-2xl border border-slate-200 dark:border-slate-800 bg-gradient-to-br from-white via-slate-50 to-emerald-50/40 dark:from-[#0f172a] dark:via-[#0d1527] dark:to-emerald-950/20 p-5 md:p-6 shadow-sm"
    >
      <div class="flex flex-wrap items-center gap-2.5 mb-2.5">
        <span class="px-2.5 py-0.5 rounded-md font-mono text-xs font-bold bg-emerald-600 text-white">
          CHAPTER {{ chapter.number }}
        </span>
        <span class="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 border border-indigo-500/25">
          {{ chapter.levelBadge }}
        </span>
      </div>

      <h1 class="text-xl md:text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight">
        {{ chapter.title }}
      </h1>

      <p class="mt-2 text-sm md:text-base font-medium text-emerald-800 dark:text-emerald-300 leading-relaxed">
        “{{ chapter.oneLiner }}”
      </p>

      <!-- Clickable Key Vocabulary Pills -->
      <div class="mt-4 pt-3.5 border-t border-slate-200/80 dark:border-slate-800/80 flex flex-wrap items-center gap-2">
        <span class="text-xs font-semibold text-slate-500 dark:text-slate-400 flex items-center gap-1">
          <BookOpen class="w-3.5 h-3.5 text-emerald-500" />
          本章核心词汇（点击秒查百科）：
        </span>
        <button
          v-for="termId in chapter.keyTerms"
          :key="termId"
          type="button"
          class="px-2.5 py-1 rounded-lg text-xs font-medium bg-white dark:bg-slate-800/90 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 hover:border-emerald-500 dark:hover:border-emerald-400 hover:text-emerald-600 dark:hover:text-emerald-300 transition cursor-pointer shadow-2xs"
          @click="emit('openTerm', termId)"
        >
          {{ GLOSSARY_MAP[termId]?.term ?? termId }}
          <span class="text-[10.5px] text-slate-400 ml-0.5 font-mono">
            {{ GLOSSARY_MAP[termId]?.enName.split(' ')[0] }}
          </span>
        </button>
      </div>
    </div>

    <!-- Metaphor + Pain Point Two-Column Card -->
    <div class="grid grid-cols-1 lg:grid-cols-12 gap-4">
      <div
        class="lg:col-span-7 rounded-2xl border border-amber-500/25 bg-amber-500/[0.04] dark:bg-amber-500/[0.06] p-4 md:p-5"
      >
        <div class="flex items-center gap-2 text-sm font-bold text-amber-700 dark:text-amber-300 mb-2">
          <Sparkles class="w-4 h-4 shrink-0" />
          <span>{{ chapter.metaphorTitle }}</span>
        </div>
        <p class="text-xs md:text-sm leading-relaxed text-slate-700 dark:text-slate-200">
          {{ chapter.metaphorStory }}
        </p>
      </div>

      <div
        class="lg:col-span-5 rounded-2xl border border-rose-500/20 bg-rose-500/[0.03] dark:bg-rose-500/[0.05] p-4 md:p-5 flex flex-col justify-between"
      >
        <div>
          <div class="flex items-center gap-2 text-sm font-bold text-rose-700 dark:text-rose-300 mb-2">
            <AlertTriangle class="w-4 h-4 shrink-0" />
            <span>它解决了什么真实痛点？</span>
          </div>
          <p class="text-xs md:text-sm leading-relaxed text-slate-700 dark:text-slate-300">
            {{ chapter.painPoint }}
          </p>
        </div>
      </div>
    </div>

    <!-- 3-Engine Architectural Comparison Strip -->
    <div
      class="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/60 p-4 shadow-2xs"
    >
      <div class="flex items-center justify-between gap-2 mb-3">
        <div class="flex items-center gap-2 text-xs md:text-sm font-bold text-slate-800 dark:text-slate-100">
          <Cpu class="w-4 h-4 text-indigo-500" />
          <span>三代响应式引擎在本机制上的实现演进（点击卡片可切换下方演示引擎）</span>
        </div>
        <span class="hidden sm:inline-flex items-center gap-1 text-[11px] text-slate-400">
          <Compass class="w-3.5 h-3.5" />
          源码级真实对比
        </span>
      </div>

      <div class="grid grid-cols-1 md:grid-cols-3 gap-3">
        <!-- Vue 3.5 -->
        <button
          type="button"
          class="text-left rounded-xl p-3 border transition cursor-pointer"
          :class="
            activeEngine === 'vue35'
              ? 'border-emerald-500 bg-emerald-500/10 shadow-xs'
              : 'border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 hover:border-slate-300 dark:hover:border-slate-700'
          "
          @click="emit('selectEngine', 'vue35')"
        >
          <div class="flex items-center justify-between mb-1">
            <span class="text-xs font-extrabold text-emerald-700 dark:text-emerald-300">Vue 3.5</span>
            <span class="text-[10px] font-mono px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-700 dark:text-emerald-300">
              链表重构版
            </span>
          </div>
          <p class="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
            {{ chapter.engineDiffSummary.vue35 }}
          </p>
        </button>

        <!-- Vue 3.6 -->
        <button
          type="button"
          class="text-left rounded-xl p-3 border transition cursor-pointer"
          :class="
            activeEngine === 'vue36'
              ? 'border-indigo-500 bg-indigo-500/10 shadow-xs'
              : 'border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 hover:border-slate-300 dark:hover:border-slate-700'
          "
          @click="emit('selectEngine', 'vue36')"
        >
          <div class="flex items-center justify-between mb-1">
            <span class="text-xs font-extrabold text-indigo-700 dark:text-indigo-300">Vue 3.6</span>
            <span class="text-[10px] font-mono px-1.5 py-0.5 rounded bg-indigo-500/15 text-indigo-700 dark:text-indigo-300">
              alien 内核版
            </span>
          </div>
          <p class="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
            {{ chapter.engineDiffSummary.vue36 }}
          </p>
        </button>

        <!-- alien-signals -->
        <button
          type="button"
          class="text-left rounded-xl p-3 border transition cursor-pointer"
          :class="
            activeEngine === 'alien'
              ? 'border-amber-500 bg-amber-500/10 shadow-xs'
              : 'border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 hover:border-slate-300 dark:hover:border-slate-700'
          "
          @click="emit('selectEngine', 'alien')"
        >
          <div class="flex items-center justify-between mb-1">
            <span class="text-xs font-extrabold text-amber-700 dark:text-amber-300">alien-signals</span>
            <span class="text-[10px] font-mono px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-700 dark:text-amber-300">
              极速信号原语
            </span>
          </div>
          <p class="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
            {{ chapter.engineDiffSummary.alien }}
          </p>
        </button>
      </div>
    </div>
  </div>
</template>
