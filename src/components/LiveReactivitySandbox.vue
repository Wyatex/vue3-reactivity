<script setup lang="ts">
import { computed, ref } from 'vue'
import type { EdgeFlowKind, GraphEdge, GraphNode } from '@/types/reactivity'
import ReactiveGraphStage from './ReactiveGraphStage.vue'
import CodeHighlightBlock from './CodeHighlightBlock.vue'
import {
  Eye,
  FlaskConical,
  GitBranch,
  Layers,
  Plus,
  RotateCcw,
  ShieldCheck,
  Zap,
} from 'lucide-vue-next'

// Simulated Reactivity Engine State
const countVal = ref(2)
const showSecretVal = ref(true)
const secretIndex = ref(1)
const secretVal = computed(() => `机密情报 #${secretIndex.value}`)

// Computed 1: isEven (watched by renderEffect)
const isEvenCached = ref(true)
const isEvenEvalCount = ref(1)

// Computed 2: lazyTenX (unwatched, pure lazy!)
const lazyTenXCached = ref<number | undefined>(undefined)
const lazyTenXDirty = ref(true)
const lazyTenXEvalCount = ref(0)
const lazyCacheHitCount = ref(0)

// Render Effect stats
const renderRunCount = ref(1)
const bailoutSavedCount = ref(0)
const lastActionFlow = ref<{
  activeEdges: Record<string, EdgeFlowKind>
  summary: string
}>({
  activeEdges: {},
  summary: '沙盒已初始化：renderEffect 当前订阅了 [isEven, showSecret, secretNote]；lazyTenX 处于惰性 Dirty 未计算状态。',
})

const logs = ref<string[]>([
  '[Init] renderEffect 首次运行 -> "偶数 | 机密情报 #1"',
])

function pushLog(msg: string) {
  logs.value = [...logs.value.slice(-6), msg]
}

const currentRenderedView = computed(() => {
  const parityText = isEvenCached.value ? '偶数' : '奇数'
  const noteText = showSecretVal.value ? secretVal.value : '【分支已隐藏】'
  return `${parityText} | ${noteText}`
})

// Action 1: count += 1 (Parity flips -> Effect MUST re-run)
function addCountByOne() {
  countVal.value += 1
  lazyTenXDirty.value = true

  // Push -> Pull checkDirty on isEven
  isEvenEvalCount.value++
  const nextEven = countVal.value % 2 === 0
  isEvenCached.value = nextEven
  renderRunCount.value++

  lastActionFlow.value = {
    activeEdges: {
      'e-cnt-even': 'trigger',
      'e-even-eff': 'trigger',
    },
    summary: `count 变为 ${countVal.value}：isEven 重算从 ${!nextEven} 变为 ${nextEven}（值改变了！），成功驱动 renderEffect 重新渲染；注意下方的 lazyTenX 仅标为 Dirty，计算 0 次！`,
  }
  pushLog(`[count+1=${countVal.value}] isEven 变更为 ${nextEven} -> 🎨 renderEffect 重绘: "${currentRenderedView.value}"`)
}

// Action 2: count += 2 (Parity stays SAME -> Push-Pull Bailout!)
function addCountByTwo() {
  countVal.value += 2
  lazyTenXDirty.value = true

  // Push marks renderEffect Pending -> Pull checkDirty evaluates isEven
  isEvenEvalCount.value++
  const nextEven = countVal.value % 2 === 0
  // nextEven === isEvenCached.value!
  bailoutSavedCount.value++

  lastActionFlow.value = {
    activeEdges: {
      'e-cnt-even': 'trigger',
      'e-even-eff': 'check',
    },
    summary: `✨ Push-Pull 拦截奇迹！count 变为 ${countVal.value}，renderEffect 先标为 Pending 并调用 checkDirty() 核实：isEven 重算后依然是 ${nextEven}（与旧缓存完全相等）！立即摘除 Pending，renderEffect 0 次重跑！`,
  }
  pushLog(`[count+2=${countVal.value}] isEven 重算仍为 ${nextEven} -> 🛡️ 值未变阻断传导！省下 1 次无效 DOM 渲染`)
}

// Action 3: Toggle Branch showSecret
function toggleBranch() {
  showSecretVal.value = !showSecretVal.value
  renderRunCount.value++

  if (!showSecretVal.value) {
    lastActionFlow.value = {
      activeEdges: {
        'e-show-eff': 'trigger',
        'e-sec-eff': 'unlink',
      },
      summary: `✂️ 分支切换为 false！renderEffect 重跑时跳过 secretNote.value，endTracking 游标截断自动剪断了 secretNote → renderEffect 的订阅连线！`,
    }
    pushLog(`[showSecret=false] ✂️ 自动解绑 secretNote 过期依赖 -> 🎨 重绘: "${currentRenderedView.value}"`)
  } else {
    lastActionFlow.value = {
      activeEdges: {
        'e-show-eff': 'trigger',
        'e-sec-eff': 'track',
      },
      summary: `🔗 分支切回 true！renderEffect 重新读取 secretNote.value，动态重新建立 Link 双向链表连接！`,
    }
    pushLog(`[showSecret=true] 🔗 重新收集订阅 secretNote -> 🎨 重绘: "${currentRenderedView.value}"`)
  }
}

// Action 4: Mutate secretNote
function mutateSecret() {
  secretIndex.value += 1
  if (showSecretVal.value) {
    renderRunCount.value++
    lastActionFlow.value = {
      activeEdges: {
        'e-sec-eff': 'trigger',
      },
      summary: `当前 showSecret 为 true（连线活跃），修改 secretNote 立即精准唤醒 renderEffect 更新画面！`,
    }
    pushLog(`[修改 secretNote] 当前处于真分支 -> 🎨 renderEffect 重绘: "${currentRenderedView.value}"`)
  } else {
    bailoutSavedCount.value++
    lastActionFlow.value = {
      activeEdges: {},
      summary: `🧊 安静如鸡！因为之前切到假分支时已经把 secretNote 的 Link 彻底清理退订了，它的 subs 为空，修改它完全不会惊动 renderEffect！`,
    }
    pushLog(`[修改 secretNote] subs 为空（已退订） -> 🧊 renderEffect 0 次触发，彻底杜绝遗留副作用！`)
  }
}

// Action 5: Read Lazy Computed lazyTenX.value
function readLazyComputed() {
  if (lazyTenXDirty.value) {
    lazyTenXEvalCount.value++
    lazyTenXCached.value = countVal.value * 10
    lazyTenXDirty.value = false
    lastActionFlow.value = {
      activeEdges: {
        'e-cnt-lazy': 'check',
      },
      summary: `🍹 按需惰性求值！因为 lazyTenX 处于 Dirty 状态，本次读取 .value 才真正触发 getter 计算 ${countVal.value} * 10 = ${lazyTenXCached.value}，并将结果缓存起来（转为 Clean）！`,
    }
    pushLog(`[读取 lazyTenX.value] 首次/脏态按需计算 -> 算出并缓存 ${lazyTenXCached.value}`)
  } else {
    lazyCacheHitCount.value++
    lastActionFlow.value = {
      activeEdges: {
        'e-cnt-lazy': 'reuse',
      },
      summary: `⚡ 极速缓存命中！count 没变过，lazyTenX 处于 Clean 干净状态，getter 0 次执行，直接秒回缓存值 ${lazyTenXCached.value}！`,
    }
    pushLog(`[再次读 lazyTenX.value] ⚡ Clean 状态直接命中缓存 ${lazyTenXCached.value}（getter 0 次执行）`)
  }
}

// Action 6: Batch 3 synchronous updates
function runBatchUpdates() {
  countVal.value += 1
  secretIndex.value += 1
  countVal.value += 2 // total count +3 (parity flips once!)
  lazyTenXDirty.value = true

  isEvenEvalCount.value++
  isEvenCached.value = countVal.value % 2 === 0
  renderRunCount.value++

  lastActionFlow.value = {
    activeEdges: {
      'e-cnt-even': 'trigger',
      'e-even-eff': 'trigger',
      ...(showSecretVal.value ? { 'e-sec-eff': 'trigger' as EdgeFlowKind } : {}),
    },
    summary: `📦 startBatch() 批量事务合并！同步连续执行了 3 次数据写入（count+1, 修改 secretNote, count+2），notifyBuffer 自动去重合并，endBatch() 时 renderEffect 只冲刷运行了 1 次！`,
  }
  pushLog(`[Batch 批量改3次] 自动去重合并 -> 📦 renderEffect 仅冲刷 1 次: "${currentRenderedView.value}"`)
}

function resetSandbox() {
  countVal.value = 2
  showSecretVal.value = true
  secretIndex.value = 1
  isEvenCached.value = true
  isEvenEvalCount.value = 1
  lazyTenXCached.value = undefined
  lazyTenXDirty.value = true
  lazyTenXEvalCount.value = 0
  lazyCacheHitCount.value = 0
  renderRunCount.value = 1
  bailoutSavedCount.value = 0
  lastActionFlow.value = {
    activeEdges: {},
    summary: '沙盒已重置回初始状态。随便点击上方任意按钮动手实验吧！',
  }
  logs.value = ['[Reset] 沙盒已重置 -> "偶数 | 机密情报 #1"']
}

const graphNodes = computed<GraphNode[]>(() => {
  const f = lastActionFlow.value.activeEdges
  return [
    {
      id: 'cnt',
      label: `count (Ref: ${countVal.value})`,
      subLabel: `当前数值: ${countVal.value}`,
      kind: 'dep',
      x: 125,
      y: 95,
      status: f['e-cnt-even'] ? 'triggered' : 'clean',
    },
    {
      id: 'show',
      label: `showSecret (${showSecretVal.value})`,
      subLabel: '三元分支开关',
      kind: 'dep',
      x: 125,
      y: 205,
      status: f['e-show-eff'] ? 'triggered' : 'clean',
    },
    {
      id: 'sec',
      label: 'secretNote (Ref)',
      subLabel: `'${secretVal.value}'`,
      kind: 'dep',
      x: 125,
      y: 315,
      status: !showSecretVal.value ? 'disposed' : f['e-sec-eff'] ? 'triggered' : 'clean',
      badge: showSecretVal.value ? '已订阅' : '已退订 (subs为空)',
    },
    {
      id: 'even',
      label: `isEven (${isEvenCached.value})`,
      subLabel: `count % 2 === 0 | 算过 ${isEvenEvalCount.value} 次`,
      kind: 'computed',
      x: 395,
      y: 125,
      status: f['e-even-eff'] === 'check' ? 'pending' : 'clean',
      flags: ['Mutable'],
      badge: f['e-even-eff'] === 'check' ? '值未变拦截!' : `缓存: ${isEvenCached.value}`,
    },
    {
      id: 'lazy',
      label: 'lazyTenX (惰性计算)',
      subLabel:
        lazyTenXDirty.value
          ? '尚未读取求值 (0 次空转)'
          : `缓存值: ${lazyTenXCached.value} (命中 ${lazyCacheHitCount.value} 次)`,
      kind: 'computed',
      x: 395,
      y: 300,
      status: lazyTenXDirty.value ? 'dirty' : 'clean',
      flags: lazyTenXDirty.value ? ['Mutable', 'Dirty'] : ['Mutable'],
      badge: lazyTenXDirty.value ? 'Lazy Dirty' : 'Clean 已缓存',
    },
    {
      id: 'eff',
      label: 'renderEffect (视图)',
      subLabel: `渲染 ${renderRunCount.value} 次: "${currentRenderedView.value}"`,
      kind: 'effect',
      x: 655,
      y: 205,
      status: f['e-even-eff'] === 'trigger' || f['e-show-eff'] === 'trigger' || f['e-sec-eff'] === 'trigger' ? 'active' : 'clean',
      flags: ['Watching'],
      badge: `已渲染 ${renderRunCount.value} 次`,
    },
  ]
})

const graphEdges = computed<GraphEdge[]>(() => {
  const f = lastActionFlow.value.activeEdges
  const edges: GraphEdge[] = [
    {
      id: 'e-cnt-even',
      from: 'cnt',
      to: 'even',
      label: '上游依赖',
      flow: f['e-cnt-even'] ?? 'none',
    },
    {
      id: 'e-even-eff',
      from: 'even',
      to: 'eff',
      label: f['e-even-eff'] === 'check' ? 'checkDirty: 值未变阻断!' : 'Link #1',
      flow: f['e-even-eff'] ?? 'none',
    },
    {
      id: 'e-show-eff',
      from: 'show',
      to: 'eff',
      label: 'Link #2 (分支条件)',
      flow: f['e-show-eff'] ?? 'none',
    },
    {
      id: 'e-cnt-lazy',
      from: 'cnt',
      to: 'lazy',
      label: lazyTenXDirty.value ? '不读就不算 (Lazy)' : '按需缓存已同步',
      dashed: lazyTenXDirty.value,
      flow: f['e-cnt-lazy'] ?? 'none',
    },
  ]

  if (showSecretVal.value) {
    edges.push({
      id: 'e-sec-eff',
      from: 'sec',
      to: 'eff',
      label: 'Link #3 (真分支活跃)',
      flow: f['e-sec-eff'] ?? 'none',
    })
  } else if (f['e-sec-eff'] === 'unlink') {
    edges.push({
      id: 'e-sec-eff',
      from: 'sec',
      to: 'eff',
      label: '✂ 游标截断已解绑!',
      stale: true,
      dashed: true,
      flow: 'unlink',
    })
  }

  return edges
})

const sandboxCode = computed(
  () => `const count = ref(${countVal.value})
const showSecret = ref(${showSecretVal.value})
const secretNote = ref('${secretVal.value}')

// 计算属性 1：被视图订阅，具备“值未变阻断下游更新”超能力
const isEven = computed(() => count.value % 2 === 0) // 当前: ${isEvenCached.value}

// 计算属性 2：无人订阅的纯惰性计算属性，不读绝不浪费 CPU！
const lazyTenX = computed(() => count.value * 10)    // 状态: ${lazyTenXDirty.value ? 'Dirty (待求值)' : `Clean (${lazyTenXCached.value})`}

effect(() => {
  // 动态三元分支：当 showSecret 为 false 时自动退订 secretNote！
  render((isEven.value ? '偶数' : '奇数') + ' | ' + (showSecret.value ? secretNote.value : '【分支已隐藏】'))
})`,
)
</script>

<template>
  <div class="space-y-5">
    <!-- Hero Header -->
    <section
      class="rounded-2xl border border-indigo-500/30 bg-gradient-to-r from-indigo-500/[0.08] via-emerald-500/[0.06] to-amber-500/[0.06] p-5 md:p-6"
    >
      <div class="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div class="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold bg-indigo-600 text-white mb-2">
            <FlaskConical class="w-3.5 h-3.5" />
            <span>自由交互实时响应式演练场</span>
          </div>
          <h1 class="text-xl md:text-2xl font-extrabold text-slate-900 dark:text-white">
            亲手拨动响应式状态图：同时检验分支退订、Lazy 惰性、批量合并与 Push-Pull 拦截
          </h1>
          <p class="text-xs md:text-sm text-slate-600 dark:text-slate-300 mt-1">
            不用按固定剧本走！自由点击下方 6 个操作按钮，观察链表自动剪断、惰性按需计算以及偶数值未变时的无效渲染拦截。
          </p>
        </div>

        <button
          type="button"
          class="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 transition cursor-pointer"
          @click="resetSandbox"
        >
          <RotateCcw class="w-3.5 h-3.5" />
          <span>重置沙盒状态</span>
        </button>
      </div>

      <!-- Telemetry Counter Cards -->
      <div class="grid grid-cols-2 md:grid-cols-4 gap-3 mt-4">
        <div class="rounded-xl bg-white/85 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 p-3">
          <div class="text-[11px] text-slate-500 dark:text-slate-400">DOM 视图实际渲染次数</div>
          <div class="text-xl font-extrabold font-mono text-amber-600 dark:text-amber-400 mt-0.5">
            {{ renderRunCount }} 次
          </div>
        </div>
        <div class="rounded-xl bg-white/85 dark:bg-slate-900/80 border border-emerald-500/30 p-3">
          <div class="text-[11px] text-emerald-700 dark:text-emerald-400 flex items-center gap-1">
            <ShieldCheck class="w-3.5 h-3.5" />
            <span>成功拦截的无效渲染次数</span>
          </div>
          <div class="text-xl font-extrabold font-mono text-emerald-600 dark:text-emerald-300 mt-0.5">
            {{ bailoutSavedCount }} 次
          </div>
        </div>
        <div class="rounded-xl bg-white/85 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 p-3">
          <div class="text-[11px] text-slate-500 dark:text-slate-400">isEven 计算属性求值次数</div>
          <div class="text-xl font-extrabold font-mono text-indigo-600 dark:text-indigo-400 mt-0.5">
            {{ isEvenEvalCount }} 次
          </div>
        </div>
        <div class="rounded-xl bg-white/85 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 p-3">
          <div class="text-[11px] text-slate-500 dark:text-slate-400">lazyTenX 求值 / 缓存命中</div>
          <div class="text-xl font-extrabold font-mono text-purple-600 dark:text-purple-400 mt-0.5">
            {{ lazyTenXEvalCount }} 算 / {{ lazyCacheHitCount }} 缓存
          </div>
        </div>
      </div>
    </section>

    <!-- Interactive Action Console Buttons -->
    <section
      class="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/60 p-4 space-y-3"
    >
      <div class="flex flex-wrap gap-2.5">
        <button
          type="button"
          class="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition cursor-pointer shadow-2xs"
          @click="addCountByOne"
        >
          <Plus class="w-3.5 h-3.5" />
          <span>count += 1 (奇偶翻转 → 触发重绘)</span>
        </button>

        <button
          type="button"
          class="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold transition cursor-pointer shadow-2xs"
          @click="addCountByTwo"
        >
          <ShieldCheck class="w-3.5 h-3.5" />
          <span>count += 2 (奇偶不变 → 体验 Push-Pull 阻断!)</span>
        </button>

        <button
          type="button"
          class="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold transition cursor-pointer shadow-2xs"
          @click="toggleBranch"
        >
          <GitBranch class="w-3.5 h-3.5" />
          <span>切换分支 showSecret = {{ !showSecretVal }}</span>
        </button>

        <button
          type="button"
          class="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-rose-500/40 bg-rose-500/10 hover:bg-rose-500/20 text-rose-700 dark:text-rose-300 text-xs font-bold transition cursor-pointer"
          @click="mutateSecret"
        >
          <Zap class="w-3.5 h-3.5" />
          <span>修改 secretNote (测试退订后是否还会误触发)</span>
        </button>

        <button
          type="button"
          class="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-purple-500/40 bg-purple-500/10 hover:bg-purple-500/20 text-purple-700 dark:text-purple-300 text-xs font-bold transition cursor-pointer"
          @click="readLazyComputed"
        >
          <Eye class="w-3.5 h-3.5" />
          <span>手动读取 lazyTenX.value (体验 Lazy &amp; 缓存)</span>
        </button>

        <button
          type="button"
          class="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-cyan-500/40 bg-cyan-500/10 hover:bg-cyan-500/20 text-cyan-700 dark:text-cyan-300 text-xs font-bold transition cursor-pointer"
          @click="runBatchUpdates"
        >
          <Layers class="w-3.5 h-3.5" />
          <span>startBatch 同步连改 3 次数据 (仅渲染 1 次)</span>
        </button>
      </div>

      <!-- Live feedback banner -->
      <div class="rounded-xl bg-emerald-500/10 border border-emerald-500/25 px-3.5 py-2.5 text-xs md:text-[13px] text-slate-800 dark:text-slate-100 leading-relaxed">
        <span class="font-bold text-emerald-700 dark:text-emerald-300">实时引擎反馈：</span>
        {{ lastActionFlow.summary }}
      </div>
    </section>

    <!-- Graph + Live Code Split -->
    <div class="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
      <div class="xl:col-span-7">
        <ReactiveGraphStage
          :nodes="graphNodes"
          :edges="graphEdges"
          :active-sub-stack="[]"
          :queue-items="[]"
          :console-output="logs"
        />
      </div>

      <div class="xl:col-span-5">
        <CodeHighlightBlock
          title="当前沙盒实时等价代码状态"
          :code="sandboxCode"
          :highlight-lines="[6, 9, 13]"
          max-height="360px"
        />
      </div>
    </div>
  </div>
</template>
