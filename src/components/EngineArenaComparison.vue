<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import type { EngineId } from '@/types/reactivity'
import { REPO_SOURCES } from '@/data/repoSources'
import { highlightCodeLine } from '@/utils/highlight'
import { Binary, Bookmark, Code2, Cpu, FolderGit2, Search } from 'lucide-vue-next'

const props = defineProps<{
  initialFileId?: string
}>()

const selectedEngineFilter = ref<EngineId | 'all'>('all')
const selectedFileId = ref(props.initialFileId || 'vue36-system')
const activeLandmarkIdx = ref(0)
const searchKeyword = ref('')
const codeScrollContainer = ref<HTMLElement | null>(null)

// Interactive Bitmask Decoder State (ReactiveFlags in Vue 3.6 & alien-signals)
const bitFlags = [
  { bit: 1 << 0, name: 'Mutable', bitPos: 0, desc: '可计算变更源 (Ref / Signal / Computed)' },
  { bit: 1 << 1, name: 'Watching', bitPos: 1, desc: '主动副作用监听者 (ReactiveEffect)' },
  { bit: 1 << 2, name: 'RecursedCheck', bitPos: 2, desc: '当前正在追踪调用栈中（拦截死循环）' },
  { bit: 1 << 3, name: 'Recursed', bitPos: 3, desc: '运行期发生自触发写入标记' },
  { bit: 1 << 4, name: 'Dirty', bitPos: 4, desc: '确定已脏！读取或冲刷时必须重新求值' },
  { bit: 1 << 5, name: 'Pending', bitPos: 5, desc: '疑似已脏！需先调用 checkDirty 核实上游' },
] as const

const currentMask = ref((1 << 0) | (1 << 5)) // Default: Mutable | Pending (Computed awaiting pull check)

function toggleBit(bit: number) {
  currentMask.value ^= bit
}

function applyPresetMask(mask: number) {
  currentMask.value = mask
}

const binaryString = computed(() =>
  currentMask.value.toString(2).padStart(6, '0'),
)

const maskDiagnosis = computed(() => {
  const m = currentMask.value
  if ((m & 1) && (m & 16)) return '典型状态：刚创建或上游直接变更的 Computed / Ref（Mutable | Dirty），下次读取必定重算。'
  if ((m & 1) && (m & 32)) return '典型状态：隔层收到推送预警的 Computed（Mutable | Pending），需先向上 checkDirty 核实。'
  if ((m & 2) && (m & 32)) return '典型状态：已排入 notifyBuffer 的 Effect（Watching | Pending），运行前需拉取校验上游 Computed 值是否真变了。'
  if ((m & 2) && (m & 4)) return '典型状态：正在同步执行 fn() 收集依赖中的 Effect（Watching | RecursedCheck）。'
  if (m === 1) return '典型状态：干净缓存生效中的 Computed / Ref（仅 Mutable，读取直接秒回 _value 缓存！）。'
  if (m === 2) return '典型状态：安静休眠监听中的 Effect（仅 Watching）。'
  return '自定义组合状态：点击上方预设按钮或单个开关体验源码中的位运算秒级判断！'
})

watch(
  () => props.initialFileId,
  (newId) => {
    if (newId && REPO_SOURCES.some((f) => f.id === newId)) {
      selectedFileId.value = newId
      selectedEngineFilter.value = 'all'
      activeLandmarkIdx.value = 0
      scrollToLine(activeFile.value.landmarks[0]?.line ?? 1)
    }
  },
)

const filteredFiles = computed(() => {
  if (selectedEngineFilter.value === 'all') return REPO_SOURCES
  return REPO_SOURCES.filter((f) => f.engine === selectedEngineFilter.value)
})

const activeFile = computed(
  () =>
    REPO_SOURCES.find((f) => f.id === selectedFileId.value) ??
    filteredFiles.value[0] ??
    REPO_SOURCES[0],
)

const activeLandmark = computed(
  () => activeFile.value.landmarks[activeLandmarkIdx.value] ?? activeFile.value.landmarks[0],
)

function selectFile(id: string) {
  selectedFileId.value = id
  activeLandmarkIdx.value = 0
  const targetLine = REPO_SOURCES.find((f) => f.id === id)?.landmarks[0]?.line ?? 1
  scrollToLine(targetLine)
}

function jumpToLandmark(idx: number, line: number) {
  activeLandmarkIdx.value = idx
  scrollToLine(line)
}

function scrollToLine(lineNum: number) {
  nextTick(() => {
    const container = codeScrollContainer.value
    if (!container) return
    const lineEl = container.querySelector(`[data-line="${lineNum}"]`) as HTMLElement | null
    if (lineEl) {
      container.scrollTo({
        top: Math.max(0, lineEl.offsetTop - 90),
        behavior: 'smooth',
      })
    }
  })
}

const highlightedFileLines = computed(() =>
  activeFile.value.rawContent.split('\n').map((text, idx) => ({
    num: idx + 1,
    raw: text,
    html: highlightCodeLine(text),
  })),
)

const rawLines = computed(() => {
  const targetStart = activeLandmark.value?.line ?? -100
  const kw = searchKeyword.value.trim().toLowerCase()
  return highlightedFileLines.value.map((item) => {
    const isLandmarkRange = item.num >= targetStart && item.num <= targetStart + 14
    const isSearchMatch = kw.length > 1 && item.raw.toLowerCase().includes(kw)
    return {
      num: item.num,
      html: item.html,
      isLandmarkRange,
      isSearchMatch,
    }
  })
})

const searchMatchLines = computed(() => {
  if (searchKeyword.value.trim().length < 2) return []
  return rawLines.value.filter((l) => l.isSearchMatch).map((l) => l.num)
})

const comparisonRows = [
  {
    dim: '核心图节点模型',
    vue35: 'Dep 类 + Subscriber 接口分离（多态节点结构）',
    vue36: '大一统 ReactiveNode 接口（Dep/Ref/Computed/Effect/Scope 同构）',
    alien: '极简纯对象 ReactiveNode（V8 单态内联缓存极致友好）',
  },
  {
    dim: 'Ref 内存开销',
    vue35: '双对象：new RefImpl() + 内部额外 new Dep()',
    vue36: '单对象：RefImpl 直接实现 ReactiveNode 内联 subs，省去 50% 对象分配！',
    alien: '函数闭包：signalOper.bind({ currentValue, pendingValue, subs, flags })',
  },
  {
    dim: 'Computed 内存开销',
    vue35: '双对象：ComputedRefImpl + 内部额外 new Dep(this)',
    vue36: '单对象：ComputedRefImpl 自身兼具 deps 与 subs 链表，无额外 Dep！',
    alien: '函数闭包：computedOper.bind({ value, getter, deps, subs, flags })',
  },
  {
    dim: '分支切换与依赖清理',
    vue35: '两遍遍历法：运行前 prepareDeps 全置 version=-1，运行后清理仍为 -1 的边',
    vue36: '游标截断法（零前置遍历）：运行前仅 depsTail=undefined，按序推进游标，尾部残余一键 unlink！',
    alien: '游标截断法原版首创（depsTail 游标匹配 + purgeDeps 尾部截断）',
  },
  {
    dim: '计算属性脏检查模型',
    vue35: '拉取版本比对：globalVersion 快路 + link.version !== dep.version',
    vue36: 'Push-Pull 双状态位：propagate 推 Pending(32) → checkDirty 拉取按需转 Dirty(16)',
    alien: 'Push-Pull 双状态位（propagate + checkDirty + shallowPropagate）',
  },
  {
    dim: '深层传播防爆栈机制',
    vue35: '函数调用栈递归通知 / refreshComputed 递归拉取',
    vue36: '显式链表栈 Stack<Link> 纯 while 循环迭代，千层计算链零爆栈风险！',
    alien: '显式链表栈 Stack<Link> 纯 while 循环迭代，零递归调用开销',
  },
  {
    dim: '用户副作用清理 API',
    vue35: '新增 onEffectCleanup / onWatcherCleanup（单函数槽位 + WeakMap）',
    vue36: 'cleanups[] 数组 + cleanupsLength 游标原地复用，单 Effect 支持注册多清理函数',
    alien: 'React 风格直接由 effect(() => () => cleanup()) 返回清理函数',
  },
  {
    dim: 'watch 侦听器架构',
    vue35: '函数闭包工厂 watch() + augmentJob 钩子注入',
    vue36: '面向对象继承：WatcherEffect → RenderWatcherEffect 覆写 notify() 分流 pre/post/sync',
    alien: '保持内核极简不内置业务层 watch，由上层框架按需组合',
  },
]
</script>

<template>
  <div class="space-y-6">
    <!-- Chapter Header -->
    <section
      class="rounded-2xl border border-indigo-500/30 bg-gradient-to-br from-white via-indigo-50/40 to-emerald-50/30 dark:from-[#0d1428] dark:via-[#111733] dark:to-[#0c1d29] p-5 md:p-6 shadow-sm"
    >
      <div class="inline-flex items-center gap-2 px-2.5 py-0.5 rounded-md font-mono text-xs font-bold bg-indigo-600 text-white mb-2">
        <Cpu class="w-3.5 h-3.5" />
        <span>CHAPTER 09 · 三代引擎终极对比 &amp; 本地仓库源码阅读器</span>
      </div>
      <h1 class="text-xl md:text-2xl font-extrabold text-slate-900 dark:text-white">
        Vue 3.5 vs Vue 3.6 vs alien-signals 架构全景矩阵与真实源码直读
      </h1>
      <p class="text-xs md:text-sm text-slate-600 dark:text-slate-300 mt-1.5 leading-relaxed">
        本项目已将官方
        <code class="px-1.5 py-0.5 rounded bg-slate-200/80 dark:bg-slate-800 font-mono text-xs">Vue 3.5 (v3.5.47)</code>、
        <code class="px-1.5 py-0.5 rounded bg-slate-200/80 dark:bg-slate-800 font-mono text-xs">Vue 3.6 (v3.6.0-rc.19)</code> 与
        <code class="px-1.5 py-0.5 rounded bg-slate-200/80 dark:bg-slate-800 font-mono text-xs">alien-signals (v3.2.1)</code>
        仓库源码直接拉取至本地 <code class="px-1.5 py-0.5 rounded bg-slate-200/80 dark:bg-slate-800 font-mono text-xs">./repos/</code> 目录，并在下方提供带中文地标导航的原版源码阅读器！
      </p>
    </section>

    <!-- Interactive Bitmask Flags Decoder (Demystifying Bitwise Operations for Beginners) -->
    <section
      class="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/60 p-5 shadow-2xs space-y-4"
    >
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div>
          <div class="flex items-center gap-1.5 text-xs font-bold text-emerald-600 dark:text-emerald-400">
            <Binary class="w-4 h-4" />
            <span>小白不再怕位运算 · ReactiveFlags 6位二进制拨码解码器</span>
          </div>
          <h2 class="text-base font-bold text-slate-900 dark:text-white mt-0.5">
            亲手拨动 Vue 3.6 / alien-signals 的整数 <code class="font-mono">node.flags</code> 开关
          </h2>
        </div>

        <div class="flex flex-wrap gap-1.5 text-xs">
          <button
            type="button"
            class="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-emerald-500/20 text-slate-700 dark:text-slate-300 font-medium cursor-pointer"
            @click="applyPresetMask(1)"
          >
            干净 Computed (1)
          </button>
          <button
            type="button"
            class="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-purple-500/20 text-slate-700 dark:text-slate-300 font-medium cursor-pointer"
            @click="applyPresetMask(1 | 32)"
          >
            疑似脏 Computed (33)
          </button>
          <button
            type="button"
            class="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-rose-500/20 text-slate-700 dark:text-slate-300 font-medium cursor-pointer"
            @click="applyPresetMask(1 | 16)"
          >
            确定脏 Computed (17)
          </button>
          <button
            type="button"
            class="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-amber-500/20 text-slate-700 dark:text-slate-300 font-medium cursor-pointer"
            @click="applyPresetMask(2 | 4)"
          >
            运行中 Effect (6)
          </button>
        </div>
      </div>

      <div class="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
        <button
          v-for="f in bitFlags"
          :key="f.name"
          type="button"
          class="text-left p-3 rounded-xl border transition cursor-pointer"
          :class="
            currentMask & f.bit
              ? 'border-emerald-500 bg-emerald-500/12 shadow-2xs'
              : 'border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 opacity-70 hover:opacity-100'
          "
          @click="toggleBit(f.bit)"
        >
          <div class="flex items-center justify-between font-mono text-xs mb-1">
            <span class="font-bold text-slate-800 dark:text-slate-100">{{ f.name }}</span>
            <span
              class="px-1.5 py-0.5 rounded text-[10px] font-bold"
              :class="
                currentMask & f.bit
                  ? 'bg-emerald-600 text-white'
                  : 'bg-slate-200 dark:bg-slate-700 text-slate-500'
              "
            >
              {{ currentMask & f.bit ? '1 (开)' : '0 (关)' }}
            </span>
          </div>
          <div class="font-mono text-[10.5px] text-indigo-600 dark:text-indigo-300 mb-1">
            1 &lt;&lt; {{ f.bitPos }} = {{ f.bit }}
          </div>
          <div class="text-[11px] text-slate-500 dark:text-slate-400 leading-snug">
            {{ f.desc }}
          </div>
        </button>
      </div>

      <div class="rounded-xl bg-slate-100/80 dark:bg-slate-900/90 border border-slate-200 dark:border-slate-800 px-4 py-3 flex flex-col md:flex-row md:items-center justify-between gap-2 text-xs">
        <div class="font-mono flex flex-wrap items-center gap-3">
          <span>
            十进制 <strong class="text-emerald-600 dark:text-emerald-300 text-sm">flags = {{ currentMask }}</strong>
          </span>
          <span>
            二进制 <strong class="text-indigo-600 dark:text-indigo-300 text-sm">0b{{ binaryString }}</strong>
          </span>
          <span class="text-slate-500">
            源码检测 <code class="text-amber-600 dark:text-amber-300">(flags &amp; Pending) !== 0</code> ➔
            <strong>{{ Boolean(currentMask & 32) }}</strong>
          </span>
        </div>
        <div class="text-slate-700 dark:text-slate-300 font-medium">
          {{ maskDiagnosis }}
        </div>
      </div>
    </section>

    <!-- 8-Dimension Architecture Comparison Matrix -->
    <section
      class="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/60 overflow-hidden shadow-2xs"
    >
      <div class="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
        <h2 class="text-base font-bold text-slate-900 dark:text-white">
          一表看懂三代响应式内核的 8 大核心架构差异
        </h2>
      </div>

      <div class="overflow-x-auto">
        <table class="w-full text-left border-collapse text-xs md:text-[13px]">
          <thead>
            <tr class="bg-slate-100/90 dark:bg-slate-800/80 text-slate-700 dark:text-slate-200 border-b border-slate-200 dark:border-slate-800">
              <th class="py-3 px-4 font-bold w-[15%]">对比维度</th>
              <th class="py-3 px-4 font-bold text-emerald-700 dark:text-emerald-300 w-[28%]">Vue 3.5 (@vue/reactivity)</th>
              <th class="py-3 px-4 font-bold text-indigo-700 dark:text-indigo-300 w-[30%]">Vue 3.6 (system.ts 新内核)</th>
              <th class="py-3 px-4 font-bold text-amber-700 dark:text-amber-300 w-[27%]">alien-signals (原版引擎)</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-200/80 dark:divide-slate-800/80">
            <tr
              v-for="row in comparisonRows"
              :key="row.dim"
              class="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition"
            >
              <td class="py-3 px-4 font-bold text-slate-800 dark:text-slate-100">
                {{ row.dim }}
              </td>
              <td class="py-3 px-4 text-slate-600 dark:text-slate-300 leading-relaxed">
                {{ row.vue35 }}
              </td>
              <td class="py-3 px-4 text-slate-700 dark:text-slate-200 font-medium leading-relaxed bg-indigo-500/[0.03]">
                {{ row.vue36 }}
              </td>
              <td class="py-3 px-4 text-slate-600 dark:text-slate-300 leading-relaxed">
                {{ row.alien }}
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>

    <!-- Real Repository Source Code Explorer -->
    <section
      id="real-repo-explorer"
      class="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0b1020] overflow-hidden shadow-sm"
    >
      <!-- Explorer Top Bar -->
      <div
        class="flex flex-wrap items-center justify-between gap-3 px-4 py-3 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/90"
      >
        <div class="flex items-center gap-2">
          <FolderGit2 class="w-4.5 h-4.5 text-emerald-500" />
          <h2 class="text-sm md:text-base font-bold text-slate-900 dark:text-white">
            本地 <code class="font-mono text-emerald-600 dark:text-emerald-300">./repos/</code> 真实仓库源码对照浏览器
          </h2>
        </div>

        <!-- Engine Filter Pills -->
        <div class="flex flex-wrap items-center gap-1.5">
          <button
            v-for="f in [
              { id: 'all', label: '全部仓库 (15)' },
              { id: 'vue35', label: 'Vue 3.5 (6)' },
              { id: 'vue36', label: 'Vue 3.6 (7)' },
              { id: 'alien', label: 'alien-signals (2)' },
            ] as const"
            :key="f.id"
            type="button"
            class="px-2.5 py-1 rounded-lg text-xs font-semibold transition cursor-pointer"
            :class="
              selectedEngineFilter === f.id
                ? 'bg-emerald-600 text-white'
                : 'bg-slate-200/70 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-300/70 dark:hover:bg-slate-700'
            "
            @click="selectedEngineFilter = f.id"
          >
            {{ f.label }}
          </button>
        </div>
      </div>

      <div class="grid grid-cols-1 lg:grid-cols-12">
        <!-- Left File List & Landmarks -->
        <div class="lg:col-span-4 border-b lg:border-b-0 lg:border-r border-slate-200 dark:border-slate-800 p-3 space-y-4 bg-slate-50/50 dark:bg-slate-900/40">
          <div>
            <div class="text-[11px] font-bold uppercase tracking-wider text-slate-400 px-1 mb-2">
              选择真实源码文件
            </div>
            <div class="space-y-1 max-h-[250px] overflow-y-auto pr-1">
              <button
                v-for="file in filteredFiles"
                :key="file.id"
                type="button"
                class="w-full text-left px-2.5 py-2 rounded-xl text-xs transition cursor-pointer flex items-center justify-between gap-2 border"
                :class="
                  activeFile.id === file.id
                    ? 'bg-indigo-600 text-white border-indigo-500 font-bold shadow-2xs'
                    : 'bg-white dark:bg-slate-800/60 text-slate-700 dark:text-slate-300 border-slate-200/80 dark:border-slate-800 hover:border-indigo-400'
                "
                @click="selectFile(file.id)"
              >
                <span class="flex items-center gap-1.5 truncate">
                  <Code2 class="w-3.5 h-3.5 shrink-0" />
                  <span class="font-mono truncate">{{ file.fileName }}</span>
                </span>
                <span
                  class="px-1.5 py-0.5 rounded text-[10px] shrink-0"
                  :class="
                    activeFile.id === file.id
                      ? 'bg-white/20 text-white'
                      : file.engine === 'vue35'
                        ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                        : file.engine === 'vue36'
                          ? 'bg-indigo-500/15 text-indigo-700 dark:text-indigo-300'
                          : 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                  "
                >
                  {{ file.engine === 'vue35' ? '3.5' : file.engine === 'vue36' ? '3.6' : 'alien' }}
                </span>
              </button>
            </div>
          </div>

          <!-- Curated Landmarks for Active File -->
          <div>
            <div class="text-[11px] font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400 px-1 mb-2 flex items-center gap-1">
              <Bookmark class="w-3.5 h-3.5" />
              <span>核心函数地标导读（点击直达对应行）</span>
            </div>
            <div class="space-y-2">
              <button
                v-for="(lm, lIdx) in activeFile.landmarks"
                :key="lm.line"
                type="button"
                class="w-full text-left p-2.5 rounded-xl border text-xs transition cursor-pointer"
                :class="
                  activeLandmarkIdx === lIdx
                    ? 'border-emerald-500 bg-emerald-500/10'
                    : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/60 hover:border-emerald-400'
                "
                @click="jumpToLandmark(lIdx, lm.line)"
              >
                <div class="flex items-center justify-between gap-2 font-bold text-slate-800 dark:text-slate-100">
                  <span class="font-mono text-[11.5px]">{{ lm.label }}</span>
                  <span class="px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 font-mono text-[10px] shrink-0">
                    L{{ lm.line }}
                  </span>
                </div>
                <p class="text-[11.5px] text-slate-600 dark:text-slate-400 mt-1 leading-relaxed">
                  {{ lm.summary }}
                </p>
              </button>
            </div>
          </div>
        </div>

        <!-- Right Raw Repository File Viewer -->
        <div class="lg:col-span-8 flex flex-col">
          <!-- File Info & In-file Search -->
          <div class="px-4 py-2.5 border-b border-slate-200 dark:border-slate-800 bg-slate-100/70 dark:bg-slate-900/70 flex flex-wrap items-center justify-between gap-2">
            <div class="min-w-0">
              <div class="font-mono text-xs font-bold text-indigo-600 dark:text-indigo-300 truncate">
                {{ activeFile.repoPath }}
              </div>
              <div class="text-[11.5px] text-slate-500 dark:text-slate-400 mt-0.5">
                {{ activeFile.summary }}
              </div>
            </div>

            <div class="flex items-center gap-2">
              <div class="relative">
                <Search class="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  v-model="searchKeyword"
                  type="text"
                  placeholder="在当前源码中搜索符号..."
                  class="pl-8 pr-3 py-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-800 dark:text-slate-200 focus:outline-none focus:border-emerald-500 w-48"
                />
              </div>
              <button
                v-if="searchMatchLines.length"
                type="button"
                class="px-2 py-1 rounded bg-amber-500/20 text-amber-700 dark:text-amber-300 text-[11px] font-mono cursor-pointer"
                @click="scrollToLine(searchMatchLines[0])"
              >
                命中 {{ searchMatchLines.length }} 行 ↵
              </button>
            </div>
          </div>

          <!-- Raw Source Lines Container -->
          <div
            ref="codeScrollContainer"
            class="relative h-[560px] overflow-auto py-2 font-mono text-[12px] leading-[1.65] bg-slate-50/60 dark:bg-[#080c18]"
          >
            <div
              v-for="line in rawLines"
              :key="line.num"
              :data-line="line.num"
              class="flex items-start px-3"
              :class="
                line.isSearchMatch
                  ? 'bg-amber-500/25 border-l-3 border-amber-500'
                  : line.isLandmarkRange
                    ? 'bg-emerald-500/12 border-l-3 border-emerald-500'
                    : 'border-l-3 border-transparent hover:bg-slate-200/40 dark:hover:bg-slate-800/40'
              "
            >
              <span
                class="w-10 pr-3 text-right select-none shrink-0 text-[11px]"
                :class="
                  line.isLandmarkRange || line.isSearchMatch
                    ? 'text-emerald-600 dark:text-emerald-300 font-bold'
                    : 'text-slate-400 dark:text-slate-600'
                "
              >
                {{ line.num }}
              </span>
              <span class="whitespace-pre text-slate-800 dark:text-slate-200" v-html="line.html" />
            </div>
          </div>
        </div>
      </div>
    </section>
  </div>
</template>
