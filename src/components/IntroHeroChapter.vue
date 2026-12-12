<script setup lang="ts">
import { computed, ref } from 'vue'
import { CHAPTERS } from '@/data/chaptersMeta'
import {
  ArrowRight,
  BookOpen,
  Code2,
  FlaskConical,
  RefreshCw,
  Sparkles,
  Zap,
} from 'lucide-vue-next'

const emit = defineEmits<{
  (e: 'navigate', targetId: string): void
  (e: 'openGlossary', termId?: string): void
}>()

// Interactive Demo: Plain JS (Stale) vs Reactive JS (Auto-synced)
const demoPrice = ref(20)
const demoQty = ref(2)

// Plain JS stays frozen until manually synced
const plainTotalSnapshot = ref(20 * 2)
const manualSyncCount = ref(0)

// Reactive JS updates automatically
const reactiveTotal = computed(() => demoPrice.value * demoQty.value)
const autoTriggerCount = ref(1)
const pulseFlash = ref(false)

function mutateDemo(deltaPrice: number, deltaQty: number) {
  const nextP = Math.max(5, demoPrice.value + deltaPrice)
  const nextQ = Math.max(1, demoQty.value + deltaQty)
  if (nextP !== demoPrice.value || nextQ !== demoQty.value) {
    demoPrice.value = nextP
    demoQty.value = nextQ
    autoTriggerCount.value++
    pulseFlash.value = true
    setTimeout(() => {
      pulseFlash.value = false
    }, 520)
  }
}

function manualSyncPlain() {
  plainTotalSnapshot.value = demoPrice.value * demoQty.value
  manualSyncCount.value++
}

const isPlainStale = computed(
  () => plainTotalSnapshot.value !== demoPrice.value * demoQty.value,
)
</script>

<template>
  <div class="space-y-6">
    <!-- Welcome Hero Card -->
    <section
      class="rounded-3xl border border-emerald-500/25 bg-gradient-to-br from-white via-emerald-50/40 to-indigo-50/50 dark:from-[#0c1427] dark:via-[#0b192e] dark:to-[#13132e] p-6 md:p-8 shadow-sm relative overflow-hidden"
    >
      <div class="max-w-3xl space-y-3">
        <div class="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-bold bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30">
          <Sparkles class="w-3.5 h-3.5" />
          <span>专为零基础小白打造 · 直通 Vue 3.5 / 3.6 &amp; alien-signals 真实源码</span>
        </div>

        <h1 class="text-2xl md:text-3xl font-extrabold text-slate-900 dark:text-white leading-tight">
          不再死记硬背八股文：用动态图解看懂 Vue 响应式系统的每一根指针转动
        </h1>

        <p class="text-sm md:text-base text-slate-600 dark:text-slate-300 leading-relaxed">
          很多教程一上来就甩出一堆
          <code class="px-1.5 py-0.5 rounded bg-slate-200/80 dark:bg-slate-800 font-mono text-xs">WeakMap</code>、
          <code class="px-1.5 py-0.5 rounded bg-slate-200/80 dark:bg-slate-800 font-mono text-xs">双向链表 Link</code>、
          <code class="px-1.5 py-0.5 rounded bg-slate-200/80 dark:bg-slate-800 font-mono text-xs">Push-Pull 脏检查</code>，把初学者直接劝退。在这里，我们先用生活直觉讲清<strong>“为什么要这么设计”</strong>，再用<strong>动态图表 + 用户代码与真实仓库源码双栏步进</strong>，带你一步步从零进阶为响应式架构高手！
        </p>

        <div class="pt-2 flex flex-wrap items-center gap-3">
          <button
            type="button"
            class="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-bold shadow-sm transition cursor-pointer"
            @click="emit('navigate', 'ch1-reactive-data')"
          >
            <span>从第 01 章开始闯关</span>
            <ArrowRight class="w-4 h-4" />
          </button>

          <button
            type="button"
            class="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-500/10 hover:bg-indigo-500/20 text-indigo-700 dark:text-indigo-300 border border-indigo-500/30 text-sm font-semibold transition cursor-pointer"
            @click="emit('navigate', 'live-sandbox')"
          >
            <FlaskConical class="w-4 h-4" />
            <span>打开自由交互沙盒</span>
          </button>

          <button
            type="button"
            class="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-200/70 dark:bg-slate-800 hover:bg-slate-300/70 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-sm font-semibold transition cursor-pointer"
            @click="emit('openGlossary')"
          >
            <BookOpen class="w-4 h-4 text-emerald-500" />
            <span>浏览 22 个核心词汇百科</span>
          </button>
        </div>
      </div>
    </section>

    <!-- 10-Second Interactive Icebreaker: Plain JS vs Reactive JS -->
    <section
      class="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/60 p-5 md:p-6 shadow-2xs space-y-4"
    >
      <div class="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div>
          <span class="text-xs font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
            10 秒破冰小实验
          </span>
          <h2 class="text-lg md:text-xl font-bold text-slate-900 dark:text-white mt-0.5">
            什么是“响应式”？点一下按钮看普通 JS 变量与响应式变量的本质区别
          </h2>
        </div>

        <!-- Shared Mutation Controls -->
        <div class="flex flex-wrap items-center gap-2">
          <button
            type="button"
            class="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition cursor-pointer shadow-2xs"
            @click="mutateDemo(10, 0)"
          >
            单价 +10 元 (当前 ¥{{ demoPrice }})
          </button>
          <button
            type="button"
            class="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold transition cursor-pointer shadow-2xs"
            @click="mutateDemo(0, 1)"
          >
            数量 +1 件 (当前 {{ demoQty }} 件)
          </button>
          <button
            type="button"
            class="px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition cursor-pointer"
            @click="demoPrice = 20; demoQty = 2; plainTotalSnapshot = 40"
          >
            重置
          </button>
        </div>
      </div>

      <div class="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <!-- Left: Plain Imperative JS -->
        <div
          class="rounded-xl border p-4 space-y-3 transition"
          :class="
            isPlainStale
              ? 'border-rose-500/50 bg-rose-500/[0.04]'
              : 'border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/70'
          "
        >
          <div class="flex items-center justify-between">
            <span class="text-xs font-bold text-slate-700 dark:text-slate-200">
              ❌ 普通 JavaScript（一次性算完就忘）
            </span>
            <span
              v-if="isPlainStale"
              class="px-2 py-0.5 rounded-full text-[11px] font-bold bg-rose-500/20 text-rose-600 dark:text-rose-300"
            >
              ⚠️ 总价已过期不同步！
            </span>
            <span
              v-else
              class="px-2 py-0.5 rounded-full text-[11px] bg-slate-200 dark:bg-slate-800 text-slate-500"
            >
              初始状态
            </span>
          </div>

          <pre class="p-3 rounded-lg bg-slate-900 text-slate-200 font-mono text-xs overflow-x-auto leading-relaxed">let price = {{ demoPrice }}, qty = {{ demoQty }}
let total = price * qty // 只在最初算过一次！
// 之后改了 price 或 qty，total 根本不会自己变！</pre>

          <div class="flex items-center justify-between pt-1">
            <div class="text-sm">
              页面显示的 total：
              <span
                class="text-lg font-extrabold font-mono"
                :class="isPlainStale ? 'text-rose-500 line-through' : 'text-slate-800 dark:text-white'"
              >
                ¥{{ plainTotalSnapshot }}
              </span>
              <span v-if="isPlainStale" class="text-xs text-rose-500 ml-1.5">
                (真实应为 ¥{{ demoPrice * demoQty }})
              </span>
            </div>

            <button
              v-if="isPlainStale"
              type="button"
              class="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold cursor-pointer"
              @click="manualSyncPlain"
            >
              <RefreshCw class="w-3 h-3" />
              <span>手动重算并改 DOM ({{ manualSyncCount }})</span>
            </button>
          </div>
        </div>

        <!-- Right: Reactive JS -->
        <div
          class="rounded-xl border p-4 space-y-3 transition duration-300"
          :class="
            pulseFlash
              ? 'border-emerald-400 bg-emerald-500/15 shadow-md'
              : 'border-emerald-500/35 bg-emerald-500/[0.04]'
          "
        >
          <div class="flex items-center justify-between">
            <span class="text-xs font-bold text-emerald-700 dark:text-emerald-300 flex items-center gap-1.5">
              <Zap class="w-3.5 h-3.5" />
              ✅ Vue / alien-signals 响应式系统
            </span>
            <span class="px-2 py-0.5 rounded-full text-[11px] font-bold bg-emerald-500/20 text-emerald-700 dark:text-emerald-300">
              已自动响应 {{ autoTriggerCount }} 次 ⚡
            </span>
          </div>

          <pre class="p-3 rounded-lg bg-slate-900 text-emerald-200 font-mono text-xs overflow-x-auto leading-relaxed">const price = ref({{ demoPrice }}), qty = ref({{ demoQty }})
effect(() =&gt; {
  total = price.value * qty.value // 读数据时自动记下订阅关系！
})</pre>

          <div class="flex items-center justify-between pt-1">
            <div class="text-sm">
              页面实时显示的 total：
              <span class="text-xl font-extrabold font-mono text-emerald-600 dark:text-emerald-300">
                ¥{{ reactiveTotal }}
              </span>
            </div>
            <span class="text-xs text-emerald-700 dark:text-emerald-300 font-medium">
              改数据 → 顺着 Link 自动重跑副作用！
            </span>
          </div>
        </div>
      </div>
    </section>

    <!-- Three-Generation Reactivity Evolution Timeline -->
    <section
      class="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/60 p-5 md:p-6 shadow-2xs space-y-4"
    >
      <div>
        <span class="text-xs font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
          历史脉络一眼看穿
        </span>
        <h2 class="text-lg md:text-xl font-bold text-slate-900 dark:text-white mt-0.5">
          为什么会有 Vue 3.5、alien-signals 和 Vue 3.6？三代响应式架构进化史
        </h2>
      </div>

      <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div class="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 p-4 space-y-2">
          <div class="text-xs font-mono text-slate-500">第 1 代 (Vue 3.0 ~ 3.4)</div>
          <div class="text-sm font-bold text-slate-800 dark:text-slate-100">
            Set 哈希集合 + 位运算早期探索
          </div>
          <p class="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
            每个属性用 <code class="font-mono">Set&lt;ReactiveEffect&gt;</code> 存订阅者。好理解，但在组件成千上万时，频繁创建、扩容和清理 Set 集合带来明显内存占用与 GC 开销。
          </p>
        </div>

        <div class="rounded-xl border border-emerald-500/30 bg-emerald-500/[0.04] p-4 space-y-2">
          <div class="text-xs font-mono text-emerald-600 dark:text-emerald-400 font-bold">第 2 代 (Vue 3.5 重构里程碑)</div>
          <div class="text-sm font-bold text-slate-800 dark:text-slate-100">
            双向十字链表 Link + Version 版本计数
          </div>
          <p class="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
            借鉴 Preact Signals 思想，用四指针双向链表 <code class="font-mono">Link</code> 彻底取代 Set！内存大降 56%，配合 <code class="font-mono">dep.version</code> 与 <code class="font-mono">globalVersion</code> 让深层计算属性快如闪电。
          </p>
        </div>

        <div class="rounded-xl border border-indigo-500/35 bg-indigo-500/[0.05] p-4 space-y-2">
          <div class="text-xs font-mono text-indigo-600 dark:text-indigo-400 font-bold">第 3 代 (alien-signals → Vue 3.6)</div>
          <div class="text-sm font-bold text-slate-800 dark:text-slate-100">
            统一 ReactiveNode + 游标复用 + 非递归推拉
          </div>
          <p class="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
            Johnson Chu 打造出极致纯粹的 <code class="font-mono">alien-signals</code>，Vue 3.6 直接将其移植为 <code class="font-mono">system.ts</code> 内核：Ref/Computed 省去独立 Dep 对象，游标 <code class="font-mono">depsTail</code> 省去前置扫描，显式栈循环消灭递归爆栈！
          </p>
        </div>
      </div>
    </section>

    <!-- Full Curriculum Navigation Cards -->
    <section class="space-y-3">
      <div class="flex items-center justify-between">
        <h2 class="text-lg font-bold text-slate-900 dark:text-white">
          循序渐进闯关路线图（点击任意章节即可开始交互式实验）
        </h2>
      </div>

      <div class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3.5">
        <button
          v-for="ch in CHAPTERS"
          :key="ch.id"
          type="button"
          class="group text-left rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/60 hover:border-emerald-500/60 dark:hover:border-emerald-400/50 p-4 transition shadow-2xs hover:shadow-md cursor-pointer flex flex-col justify-between"
          @click="emit('navigate', ch.id)"
        >
          <div>
            <div class="flex items-center justify-between gap-2 mb-2">
              <span class="px-2 py-0.5 rounded font-mono text-xs font-extrabold bg-emerald-500/15 text-emerald-700 dark:text-emerald-300">
                CH {{ ch.number }}
              </span>
              <span class="text-[11px] px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400">
                {{ ch.levelBadge }}
              </span>
            </div>
            <h3 class="text-sm font-bold text-slate-900 dark:text-white group-hover:text-emerald-600 dark:group-hover:text-emerald-300 transition">
              {{ ch.title }}
            </h3>
            <p class="text-xs text-slate-500 dark:text-slate-400 mt-1.5 line-clamp-2 leading-relaxed">
              {{ ch.oneLiner }}
            </p>
          </div>

          <div class="mt-3 pt-2.5 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between text-xs font-semibold text-emerald-600 dark:text-emerald-400">
            <span>包含 {{ ch.scenarios.length }} 个动态图解实验</span>
            <ArrowRight class="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
          </div>
        </button>

        <!-- Extra Card: Real Repo Explorer -->
        <button
          type="button"
          class="group text-left rounded-2xl border border-indigo-500/35 bg-gradient-to-br from-indigo-500/[0.06] to-purple-500/[0.06] hover:border-indigo-400 p-4 transition shadow-2xs hover:shadow-md cursor-pointer flex flex-col justify-between"
          @click="emit('navigate', 'engine-arena')"
        >
          <div>
            <div class="flex items-center justify-between gap-2 mb-2">
              <span class="px-2 py-0.5 rounded font-mono text-xs font-extrabold bg-indigo-600 text-white">
                CH 09 · 终极对决
              </span>
              <span class="text-[11px] px-2 py-0.5 rounded-full bg-indigo-500/20 text-indigo-700 dark:text-indigo-300">
                源码巅峰
              </span>
            </div>
            <h3 class="text-sm font-bold text-slate-900 dark:text-white group-hover:text-indigo-500 dark:group-hover:text-indigo-300 transition">
              三代引擎架构全景表 &amp; 本地真实仓库源码浏览器
            </h3>
            <p class="text-xs text-slate-500 dark:text-slate-400 mt-1.5 leading-relaxed">
              直接阅读本项目已拉取到本地 <code class="font-mono">repos/</code> 目录下的 Vue 3.5、Vue 3.6 与 alien-signals 原版完整源码文件与地标批注！
            </p>
          </div>

          <div class="mt-3 pt-2.5 border-t border-indigo-500/20 flex items-center justify-between text-xs font-semibold text-indigo-600 dark:text-indigo-300">
            <span class="inline-flex items-center gap-1">
              <Code2 class="w-3.5 h-3.5" />
              直读 15 个真实核心源码文件
            </span>
            <ArrowRight class="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
          </div>
        </button>
      </div>
    </section>
  </div>
</template>
