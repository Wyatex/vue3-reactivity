<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import type { EngineId, ScenarioLab } from '@/types/reactivity'
import ReactiveGraphStage from './ReactiveGraphStage.vue'
import CodeHighlightBlock from './CodeHighlightBlock.vue'
import {
  ChevronLeft,
  ChevronRight,
  Lightbulb,
  Microscope,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
} from 'lucide-vue-next'

const props = defineProps<{
  scenarios: ScenarioLab[]
  engine: EngineId
}>()

const emit = defineEmits<{
  (e: 'update:engine', engine: EngineId): void
  (e: 'openRepo', repoFileId: string): void
}>()

const activeScenarioIdx = ref(0)
const currentStepIdx = ref(0)
const isPlaying = ref(false)
const speedMs = ref(2600)

let timer: ReturnType<typeof setInterval> | null = null

function stopAutoPlay() {
  isPlaying.value = false
  if (timer) {
    clearInterval(timer)
    timer = null
  }
}

function startAutoPlay() {
  stopAutoPlay()
  const total = activeScenario.value.steps.length
  if (currentStepIdx.value >= total - 1) {
    currentStepIdx.value = 0
  }
  isPlaying.value = true
  timer = setInterval(() => {
    if (currentStepIdx.value < activeScenario.value.steps.length - 1) {
      currentStepIdx.value++
    } else {
      stopAutoPlay()
    }
  }, speedMs.value)
}

function togglePlay() {
  if (isPlaying.value) stopAutoPlay()
  else startAutoPlay()
}

watch(speedMs, () => {
  if (isPlaying.value) startAutoPlay()
})

watch(
  () => props.scenarios,
  () => {
    stopAutoPlay()
    activeScenarioIdx.value = 0
    currentStepIdx.value = 0
  },
)

function selectScenario(idx: number) {
  stopAutoPlay()
  activeScenarioIdx.value = idx
  currentStepIdx.value = 0
}

const activeScenario = computed(
  () => props.scenarios[activeScenarioIdx.value] ?? props.scenarios[0],
)

const currentStep = computed(
  () => activeScenario.value.steps[currentStepIdx.value] ?? activeScenario.value.steps[0],
)

const resolvedGraph = computed(() => {
  const step = currentStep.value
  const override = step.engineGraphOverrides?.[props.engine]
  return {
    nodes: override?.nodes ?? step.nodes,
    edges: override?.edges ?? step.edges,
    activeSubStack: override?.activeSubStack ?? step.activeSubStack,
    queueItems: override?.queueItems ?? step.queueItems ?? [],
  }
})

const hasEngineGraphDiff = computed(() => {
  return !!currentStep.value.engineGraphOverrides
})

const activeEngineFocus = computed(() => currentStep.value.engineFocus[props.engine])

const engineTabs: { id: EngineId; label: string; sub: string }[] = [
  { id: 'vue35', label: 'Vue 3.5', sub: '双向链表 + version 计数' },
  { id: 'vue36', label: 'Vue 3.6', sub: '移植 alien 内核' },
  { id: 'alien', label: 'alien-signals', sub: '纯净 Push-Pull 原语' },
]

function phaseBadge(phase: string) {
  switch (phase) {
    case 'init':
      return { text: '初始化 Init', cls: 'bg-slate-500/15 text-slate-600 dark:text-slate-300 border-slate-500/30' }
    case 'track':
      return { text: '依赖收集 Track', cls: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30' }
    case 'trigger':
      return { text: '派发更新 Trigger', cls: 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30' }
    case 'propagate':
      return { text: '推标记 Push/Propagate', cls: 'bg-purple-500/15 text-purple-700 dark:text-purple-300 border-purple-500/30' }
    case 'pull':
      return { text: '拉取核验 Pull/Check', cls: 'bg-sky-500/15 text-sky-700 dark:text-sky-300 border-sky-500/30' }
    case 'cleanup':
      return { text: '清理与退订 Cleanup', cls: 'bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/30' }
    case 'schedule':
      return { text: '调度排队 Schedule', cls: 'bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 border-indigo-500/30' }
    default:
      return { text: '闭环完成 Complete', cls: 'bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 border-emerald-500/40' }
  }
}

function onKeydown(e: KeyboardEvent) {
  const tag = (e.target as HTMLElement | null)?.tagName
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return
  if (e.key === 'ArrowRight') {
    stopAutoPlay()
    if (currentStepIdx.value < activeScenario.value.steps.length - 1) {
      currentStepIdx.value++
    }
  } else if (e.key === 'ArrowLeft') {
    stopAutoPlay()
    if (currentStepIdx.value > 0) {
      currentStepIdx.value--
    }
  }
}

onMounted(() => {
  window.addEventListener('keydown', onKeydown)
})

onBeforeUnmount(() => {
  stopAutoPlay()
  window.removeEventListener('keydown', onKeydown)
})
</script>

<template>
  <section
    class="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white/80 dark:bg-slate-900/50 backdrop-blur-sm p-4 md:p-5 shadow-sm space-y-4"
  >
    <!-- Scenario Selector Tabs (if > 1 scenario) -->
    <div v-if="scenarios.length > 1" class="flex flex-wrap items-center gap-2 pb-2 border-b border-slate-200 dark:border-slate-800">
      <button
        v-for="(sc, idx) in scenarios"
        :key="sc.id"
        type="button"
        class="px-3.5 py-2 rounded-xl text-xs md:text-sm font-semibold transition flex items-center gap-2 cursor-pointer border"
        :class="
          idx === activeScenarioIdx
            ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/40 shadow-xs'
            : 'bg-slate-100/80 dark:bg-slate-800/60 text-slate-600 dark:text-slate-400 border-transparent hover:border-slate-300 dark:hover:border-slate-700'
        "
        @click="selectScenario(idx)"
      >
        <span class="px-1.5 py-0.5 rounded text-[10px] bg-emerald-500/20 text-emerald-700 dark:text-emerald-300">
          {{ sc.badge }}
        </span>
        <span>{{ sc.title }}</span>
      </button>
    </div>

    <!-- Scenario Header & Playback Control Bar -->
    <div class="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
      <div>
        <div class="flex items-center gap-2 flex-wrap">
          <span class="px-2 py-0.5 rounded-md text-[11px] font-bold bg-emerald-500/15 text-emerald-600 dark:text-emerald-300">
            交互式分步图解实验室
          </span>
          <h3 class="text-base md:text-lg font-bold text-slate-900 dark:text-white">
            {{ activeScenario.title }}
          </h3>
        </div>
        <p class="text-xs md:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
          {{ activeScenario.description }}（支持键盘 <kbd class="px-1.5 py-0.5 rounded bg-slate-200 dark:bg-slate-800 font-mono text-[11px]">←</kbd> <kbd class="px-1.5 py-0.5 rounded bg-slate-200 dark:bg-slate-800 font-mono text-[11px]">→</kbd> 快捷步进）
        </p>
      </div>

      <!-- Playback Buttons -->
      <div class="flex flex-wrap items-center gap-2 shrink-0">
        <button
          type="button"
          class="p-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 transition cursor-pointer"
          title="重置回第 1 步"
          @click="stopAutoPlay(); currentStepIdx = 0"
        >
          <RotateCcw class="w-4 h-4" />
        </button>

        <button
          type="button"
          class="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700 disabled:opacity-40 transition cursor-pointer"
          :disabled="currentStepIdx === 0"
          @click="stopAutoPlay(); currentStepIdx--"
        >
          <ChevronLeft class="w-4 h-4" />
          <span>上一步</span>
        </button>

        <button
          type="button"
          class="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-bold text-white shadow-xs transition cursor-pointer"
          :class="isPlaying ? 'bg-amber-500 hover:bg-amber-600' : 'bg-emerald-600 hover:bg-emerald-500'"
          @click="togglePlay"
        >
          <Pause v-if="isPlaying" class="w-3.5 h-3.5" />
          <Play v-else class="w-3.5 h-3.5" />
          <span>{{ isPlaying ? '暂停演示' : '自动播放' }}</span>
        </button>

        <button
          type="button"
          class="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-emerald-500/40 bg-emerald-500/10 text-xs font-semibold text-emerald-700 dark:text-emerald-300 hover:bg-emerald-500/20 disabled:opacity-40 transition cursor-pointer"
          :disabled="currentStepIdx >= activeScenario.steps.length - 1"
          @click="stopAutoPlay(); currentStepIdx++"
        >
          <span>下一步</span>
          <ChevronRight class="w-4 h-4" />
        </button>

        <select
          v-model.number="speedMs"
          class="px-2 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 text-xs text-slate-700 dark:text-slate-300 cursor-pointer"
          title="自动播放速度"
        >
          <option :value="3600">慢速 0.7x</option>
          <option :value="2600">标准 1.0x</option>
          <option :value="1600">快速 1.5x</option>
        </select>
      </div>
    </div>

    <!-- Step Progress Timeline Pills -->
    <div class="flex items-center gap-1.5 overflow-x-auto pb-1">
      <button
        v-for="(st, sIdx) in activeScenario.steps"
        :key="st.id"
        type="button"
        class="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition cursor-pointer border"
        :class="
          sIdx === currentStepIdx
            ? 'bg-emerald-600 text-white border-emerald-500 shadow-xs font-bold'
            : sIdx < currentStepIdx
              ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/25'
              : 'bg-slate-100 dark:bg-slate-800/70 text-slate-500 dark:text-slate-400 border-transparent hover:border-slate-300 dark:hover:border-slate-700'
        "
        @click="stopAutoPlay(); currentStepIdx = sIdx"
      >
        <span
          class="w-4 h-4 rounded-full text-[10px] inline-flex items-center justify-center font-bold"
          :class="
            sIdx === currentStepIdx
              ? 'bg-white text-emerald-700'
              : 'bg-slate-300/70 dark:bg-slate-700 text-slate-700 dark:text-slate-300'
          "
        >
          {{ sIdx + 1 }}
        </span>
        <span class="max-w-[180px] truncate">{{ st.title.replace(/^第\s*\d+\s*步：/, '') }}</span>
      </button>
    </div>

    <!-- Current Step Narrative Card (Plain Summary + Technical Detail) -->
    <div class="rounded-xl border border-emerald-500/25 bg-emerald-500/[0.04] dark:bg-emerald-500/[0.06] p-3.5 md:p-4 space-y-2.5">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div class="flex items-center gap-2 flex-wrap">
          <span
            class="px-2.5 py-0.5 rounded-full text-[11px] font-bold border"
            :class="phaseBadge(currentStep.phase).cls"
          >
            {{ phaseBadge(currentStep.phase).text }}
          </span>
          <h4 class="text-sm md:text-base font-bold text-slate-900 dark:text-white">
            {{ currentStep.title }}
          </h4>
        </div>
        <span class="text-xs font-mono text-slate-400">
          Step {{ currentStepIdx + 1 }} / {{ activeScenario.steps.length }}
        </span>
      </div>

      <div class="grid grid-cols-1 lg:grid-cols-2 gap-3 pt-1">
        <div class="rounded-lg bg-white/80 dark:bg-slate-900/70 border border-slate-200/80 dark:border-slate-800 p-3">
          <div class="flex items-center gap-1.5 text-xs font-bold text-emerald-600 dark:text-emerald-400 mb-1">
            <Lightbulb class="w-3.5 h-3.5" />
            <span>小白白话解读（当前发生了什么？）</span>
          </div>
          <p class="text-xs md:text-[13px] leading-relaxed text-slate-700 dark:text-slate-200 whitespace-pre-line">
            {{ currentStep.plainSummary }}
          </p>
        </div>

        <div class="rounded-lg bg-white/80 dark:bg-slate-900/70 border border-slate-200/80 dark:border-slate-800 p-3">
          <div class="flex items-center gap-1.5 text-xs font-bold text-indigo-600 dark:text-indigo-400 mb-1">
            <Microscope class="w-3.5 h-3.5" />
            <span>底层数据结构与内存指针变化</span>
          </div>
          <p class="text-xs md:text-[13px] leading-relaxed text-slate-600 dark:text-slate-300">
            {{ currentStep.technicalDetail }}
          </p>
        </div>
      </div>
    </div>

    <!-- Main Split Stage: Dynamic Graph (Left) + Dual Code Walkthrough (Right) -->
    <div class="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
      <!-- Left: Dynamic SVG Graph Stage -->
      <div class="xl:col-span-7">
        <ReactiveGraphStage
          :nodes="resolvedGraph.nodes"
          :edges="resolvedGraph.edges"
          :active-sub-stack="resolvedGraph.activeSubStack"
          :queue-items="resolvedGraph.queueItems"
          :console-output="currentStep.consoleOutput"
        />
      </div>

      <!-- Right: User Code + Switchable Underlying Source Code -->
      <div class="xl:col-span-5 space-y-3">
        <!-- Pane 1: User-side Code -->
        <CodeHighlightBlock
          title="① 用户侧代码（你写的业务代码）"
          :code="activeScenario.userCode"
          :highlight-lines="currentStep.userHighlightLines"
          max-height="220px"
          accent-color="emerald"
        />

        <!-- Engine Switcher Bar right above Underlying Code -->
        <div class="rounded-xl border border-indigo-500/25 bg-slate-100/70 dark:bg-slate-900/90 p-2 space-y-2">
          <div class="flex items-center justify-between gap-2 px-1">
            <span class="text-xs font-bold text-slate-700 dark:text-slate-200 flex items-center gap-1.5">
              <span>② 底层源码实现对比</span>
              <span
                v-if="hasEngineGraphDiff"
                class="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-semibold bg-amber-500/20 text-amber-600 dark:text-amber-300 animate-pulse"
              >
                <Sparkles class="w-2.5 h-2.5" />
                切换可见图表差异!
              </span>
            </span>
          </div>

          <div class="grid grid-cols-3 gap-1.5">
            <button
              v-for="tab in engineTabs"
              :key="tab.id"
              type="button"
              class="px-2 py-1.5 rounded-lg text-left transition cursor-pointer border"
              :class="
                engine === tab.id
                  ? 'bg-indigo-600 text-white border-indigo-500 shadow-xs'
                  : 'bg-white dark:bg-slate-800/80 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-indigo-400'
              "
              @click="emit('update:engine', tab.id)"
            >
              <div class="text-xs font-bold leading-tight">{{ tab.label }}</div>
              <div
                class="text-[10px] truncate mt-0.5"
                :class="engine === tab.id ? 'text-indigo-100' : 'text-slate-400'"
              >
                {{ tab.sub }}
              </div>
            </button>
          </div>

          <!-- Pane 2: Underlying Engine Code -->
          <CodeHighlightBlock
            :file-path="activeEngineFocus.file"
            :code="activeEngineFocus.code"
            :highlight-lines="activeEngineFocus.highlightLines"
            :repo-file-id="activeEngineFocus.repoFileId"
            max-height="235px"
            accent-color="indigo"
            @open-repo="(id) => emit('openRepo', id)"
          />

          <!-- Engine-specific source note -->
          <div class="px-2.5 py-2 rounded-lg bg-indigo-500/10 border border-indigo-500/20 text-xs text-slate-700 dark:text-slate-200 leading-relaxed">
            <span class="font-bold text-indigo-600 dark:text-indigo-300">源码要点：</span>
            {{ activeEngineFocus.note }}
          </div>
        </div>
      </div>
    </div>
  </section>
</template>
