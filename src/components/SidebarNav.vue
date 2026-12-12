<script setup lang="ts">
import { CHAPTERS } from '@/data/chaptersMeta'
import {
  CheckCircle2,
  Compass,
  Cpu,
  FlaskConical,
  Layers,
  X,
} from 'lucide-vue-next'

defineProps<{
  activeViewId: string
  visitedIds: Set<string>
  mobileOpen: boolean
}>()

const emit = defineEmits<{
  (e: 'select', viewId: string): void
  (e: 'closeMobile'): void
}>()

function handleSelect(id: string) {
  emit('select', id)
  emit('closeMobile')
}
</script>

<template>
  <!-- Mobile Backdrop -->
  <div
    v-if="mobileOpen"
    class="fixed inset-0 z-40 bg-slate-950/50 backdrop-blur-xs lg:hidden"
    @click="emit('closeMobile')"
  />

  <aside
    class="fixed lg:sticky top-0 left-0 z-40 h-screen w-72 shrink-0 border-r border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#0a0f1d] flex flex-col transition-transform duration-200 lg:translate-x-0"
    :class="mobileOpen ? 'translate-x-0' : '-translate-x-full'"
  >
    <!-- Brand Logo Header -->
    <div class="px-4 py-4 border-b border-slate-200 dark:border-slate-800/90 flex items-center justify-between">
      <div
        class="flex items-center gap-2.5 cursor-pointer"
        @click="handleSelect('intro')"
      >
        <div class="w-9 h-9 rounded-xl bg-gradient-to-br from-emerald-500 to-indigo-600 text-white flex items-center justify-center shadow-sm">
          <Layers class="w-5 h-5" />
        </div>
        <div>
          <div class="text-sm font-extrabold text-slate-900 dark:text-white tracking-tight">
            Vue 响应式可视化实验室
          </div>
          <div class="text-[11px] font-mono text-emerald-600 dark:text-emerald-400">
            3.5 · 3.6 · alien-signals
          </div>
        </div>
      </div>

      <button
        type="button"
        class="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white lg:hidden cursor-pointer"
        @click="emit('closeMobile')"
      >
        <X class="w-4.5 h-4.5" />
      </button>
    </div>

    <!-- Navigation Scroll Area -->
    <nav class="flex-1 overflow-y-auto px-3 py-3 space-y-4">
      <!-- Part 0: Beginner Orientation -->
      <div>
        <div class="px-2.5 mb-1.5 text-[10.5px] font-bold uppercase tracking-wider text-slate-400">
          起点 · 零基础破冰
        </div>
        <button
          type="button"
          class="w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl text-xs font-semibold transition cursor-pointer"
          :class="
            activeViewId === 'intro'
              ? 'bg-emerald-600 text-white shadow-xs font-bold'
              : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/70'
          "
          @click="handleSelect('intro')"
        >
          <span class="flex items-center gap-2">
            <Compass class="w-4 h-4 shrink-0" />
            <span>00. 10秒看懂响应式与演进史</span>
          </span>
        </button>
      </div>

      <!-- Part 1: 8 Interactive Concept & Source Walkthrough Chapters -->
      <div>
        <div class="px-2.5 mb-1.5 text-[10.5px] font-bold uppercase tracking-wider text-slate-400">
          核心原理分步图解闯关 (01 - 08)
        </div>
        <div class="space-y-1">
          <button
            v-for="ch in CHAPTERS"
            :key="ch.id"
            type="button"
            class="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-left text-xs transition cursor-pointer"
            :class="
              activeViewId === ch.id
                ? 'bg-emerald-600 text-white shadow-xs font-bold'
                : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/70'
            "
            @click="handleSelect(ch.id)"
          >
            <div class="flex items-center gap-2 min-w-0">
              <span
                class="font-mono text-[11px] px-1.5 py-0.5 rounded shrink-0"
                :class="
                  activeViewId === ch.id
                    ? 'bg-white/20 text-white font-bold'
                    : 'bg-slate-200/80 dark:bg-slate-800 text-slate-500 dark:text-slate-400'
                "
              >
                {{ ch.number }}
              </span>
              <span class="truncate">{{ ch.shortTitle }}</span>
            </div>

            <CheckCircle2
              v-if="visitedIds.has(ch.id) && activeViewId !== ch.id"
              class="w-3.5 h-3.5 text-emerald-500 shrink-0"
            />
          </button>
        </div>
      </div>

      <!-- Part 2: Free Sandbox & Real Repo Arena -->
      <div>
        <div class="px-2.5 mb-1.5 text-[10.5px] font-bold uppercase tracking-wider text-slate-400">
          实战沙盒 &amp; 真实仓库源码
        </div>
        <div class="space-y-1">
          <button
            type="button"
            class="w-full flex items-center gap-2 px-3 py-2.5 rounded-xl text-xs font-semibold transition cursor-pointer"
            :class="
              activeViewId === 'live-sandbox'
                ? 'bg-indigo-600 text-white shadow-xs font-bold'
                : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/70'
            "
            @click="handleSelect('live-sandbox')"
          >
            <FlaskConical class="w-4 h-4 shrink-0 text-amber-500" :class="activeViewId === 'live-sandbox' ? '!text-white' : ''" />
            <span>自由交互实时推拉沙盒</span>
          </button>

          <button
            type="button"
            class="w-full flex items-center gap-2 px-3 py-2.5 rounded-xl text-xs font-semibold transition cursor-pointer"
            :class="
              activeViewId === 'engine-arena'
                ? 'bg-indigo-600 text-white shadow-xs font-bold'
                : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/70'
            "
            @click="handleSelect('engine-arena')"
          >
            <Cpu class="w-4 h-4 shrink-0 text-indigo-500" :class="activeViewId === 'engine-arena' ? '!text-white' : ''" />
            <span>09. 三代架构对比 &amp; 真实源码</span>
          </button>
        </div>
      </div>
    </nav>

    <!-- Bottom Progress Summary -->
    <div class="p-3.5 border-t border-slate-200 dark:border-slate-800/90 bg-slate-50/70 dark:bg-slate-900/50 text-xs">
      <div class="flex items-center justify-between text-slate-600 dark:text-slate-400 mb-1.5">
        <span>学习探索进度</span>
        <span class="font-mono font-bold text-emerald-600 dark:text-emerald-400">
          {{ visitedIds.size }} / {{ CHAPTERS.length }} 章
        </span>
      </div>
      <div class="w-full h-1.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
        <div
          class="h-full bg-gradient-to-r from-emerald-500 to-indigo-500 transition-all duration-300"
          :style="{ width: `${Math.min(100, (visitedIds.size / CHAPTERS.length) * 100)}%` }"
        />
      </div>
    </div>
  </aside>
</template>
