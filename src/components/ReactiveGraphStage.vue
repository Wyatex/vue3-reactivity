<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import type { EdgeFlowKind, GraphEdge, GraphNode, NodeKind, NodeVisualStatus } from '@/types/reactivity'
import { estimateTextWidth } from '@/utils/highlight'
import { Cpu, Layers, ListOrdered, Terminal, X } from 'lucide-vue-next'

const props = withDefaults(
  defineProps<{
    nodes: GraphNode[]
    edges: GraphEdge[]
    activeSubStack?: string[]
    queueItems?: string[]
    consoleOutput?: string[]
  }>(),
  {
    activeSubStack: () => [],
    queueItems: () => [],
    consoleOutput: () => [],
  },
)

const selectedNodeId = ref<string | null>(null)

watch(
  () => props.nodes,
  (nextNodes) => {
    if (selectedNodeId.value && !nextNodes.some((n) => n.id === selectedNodeId.value)) {
      selectedNodeId.value = null
    }
  },
)

const selectedNode = computed(() =>
  props.nodes.find((n) => n.id === selectedNodeId.value) ?? null,
)

const nodeMap = computed(() => {
  const m = new Map<string, GraphNode>()
  for (const n of props.nodes) m.set(n.id, n)
  return m
})

function getNodeWidth(n: GraphNode): number {
  if (n.width) return n.width
  const titleW = estimateTextWidth(n.label, 12.5) + 28
  const subW = n.subLabel ? estimateTextWidth(n.subLabel, 11) + 28 : 0
  return Math.max(182, Math.min(234, Math.max(titleW, subW)))
}

function getNodeHeight(n: GraphNode): number {
  return n.height ?? (n.flags && n.flags.length ? 86 : 72)
}

function getBadgeWidth(text: string): number {
  return Math.max(88, Math.min(144, estimateTextWidth(text, 9.5) + 20))
}

function kindMeta(kind: NodeKind) {
  switch (kind) {
    case 'dep':
      return {
        tag: '数据源 Dep/Signal',
        fill: 'rgba(16, 185, 129, 0.13)',
        stroke: '#10b981',
        headerBg: '#10b981',
      }
    case 'computed':
      return {
        tag: '计算属性 Computed',
        fill: 'rgba(99, 102, 241, 0.14)',
        stroke: '#6366f1',
        headerBg: '#6366f1',
      }
    case 'effect':
      return {
        tag: '副作用 Effect/Sub',
        fill: 'rgba(245, 158, 11, 0.14)',
        stroke: '#f59e0b',
        headerBg: '#f59e0b',
      }
    case 'queue':
      return {
        tag: '队列 / 外部资源',
        fill: 'rgba(168, 85, 247, 0.13)',
        stroke: '#a855f7',
        headerBg: '#a855f7',
      }
    default:
      return {
        tag: '结构 / 链表节点',
        fill: 'rgba(6, 182, 212, 0.12)',
        stroke: '#06b6d4',
        headerBg: '#0891b2',
      }
  }
}

function statusMeta(status?: NodeVisualStatus) {
  switch (status) {
    case 'active':
      return { ring: '#34d399', glow: true, label: '运行中' }
    case 'tracking':
      return { ring: '#10b981', glow: true, label: '收集连线' }
    case 'triggered':
      return { ring: '#f97316', glow: true, label: '变更触发' }
    case 'dirty':
      return { ring: '#f43f5e', glow: true, label: 'Dirty (已脏)' }
    case 'pending':
      return { ring: '#a855f7', glow: true, label: 'Pending (待核验)' }
    case 'clean':
      return { ring: '#22c55e', glow: false, label: 'Clean' }
    case 'disposed':
      return { ring: '#64748b', glow: false, label: '已失效/解绑' }
    default:
      return { ring: '', glow: false, label: '' }
  }
}

function flowColor(flow?: EdgeFlowKind, stale?: boolean): string {
  if (stale || flow === 'unlink') return '#f43f5e'
  switch (flow) {
    case 'track':
      return '#10b981'
    case 'trigger':
      return '#f59e0b'
    case 'check':
      return '#38bdf8'
    case 'reuse':
      return '#06b6d4'
    default:
      return '#64748b'
  }
}

interface ComputedEdgeGeom {
  edge: GraphEdge
  path: string
  labelX: number
  labelY: number
  pillWidth: number
  color: string
  animated: boolean
}

const computedEdges = computed<ComputedEdgeGeom[]>(() => {
  const list: ComputedEdgeGeom[] = []
  for (const e of props.edges) {
    const fromNode = nodeMap.value.get(e.from)
    const toNode = nodeMap.value.get(e.to)
    if (!fromNode || !toNode) continue

    const fw = getNodeWidth(fromNode) / 2
    const fh = getNodeHeight(fromNode) / 2
    const tw = getNodeWidth(toNode) / 2
    const th = getNodeHeight(toNode) / 2

    const dx = toNode.x - fromNode.x
    const dy = toNode.y - fromNode.y

    let x1 = fromNode.x
    let y1 = fromNode.y
    let x2 = toNode.x
    let y2 = toNode.y

    if (Math.abs(dx) > Math.abs(dy) * 1.15) {
      x1 = dx > 0 ? fromNode.x + fw : fromNode.x - fw
      x2 = dx > 0 ? toNode.x - tw - 4 : toNode.x + tw + 4
      y1 = fromNode.y + (dy !== 0 ? Math.sign(dy) * Math.min(14, Math.abs(dy) * 0.15) : 0)
      y2 = toNode.y - (dy !== 0 ? Math.sign(dy) * Math.min(14, Math.abs(dy) * 0.15) : 0)
    } else {
      y1 = dy > 0 ? fromNode.y + fh : fromNode.y - fh
      y2 = dy > 0 ? toNode.y - th - 4 : toNode.y + th + 4
    }

    const mx = (x1 + x2) / 2
    const my = (y1 + y2) / 2 + (e.curveOffset ?? 0)
    const c1x = x1 + (x2 - x1) * 0.38
    const c2x = x1 + (x2 - x1) * 0.62
    const path =
      Math.abs(x1 - x2) < 25
        ? `M ${x1} ${y1} Q ${mx + (e.curveOffset ?? 18)} ${my} ${x2} ${y2}`
        : `M ${x1} ${y1} C ${c1x} ${y1 + (e.curveOffset ?? 0)}, ${c2x} ${y2 + (e.curveOffset ?? 0)}, ${x2} ${y2}`

    const color = flowColor(e.flow, e.stale)
    const animated = !!e.flow && e.flow !== 'none'
    const fullLabel = `${e.label ?? ''}${e.versionTag ? ` [${e.versionTag}]` : ''}`
    const pillWidth = Math.max(96, Math.min(256, estimateTextWidth(fullLabel, 10.5) + 22))

    list.push({
      edge: e,
      path,
      labelX: mx,
      labelY: my - 8,
      pillWidth,
      color,
      animated,
    })
  }
  return list
})
</script>

<template>
  <div
    class="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0b1121] overflow-hidden shadow-sm flex flex-col"
  >
    <!-- Top Legend & activeSub Stack Bar -->
    <div
      class="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 border-b border-slate-200 dark:border-slate-800 bg-slate-50/90 dark:bg-slate-900/70 text-xs"
    >
      <div class="flex flex-wrap items-center gap-3">
        <span class="inline-flex items-center gap-1.5 text-slate-600 dark:text-slate-300">
          <span class="w-2.5 h-2.5 rounded-full bg-emerald-500"></span>
          数据源 Dep/Ref
        </span>
        <span class="inline-flex items-center gap-1.5 text-slate-600 dark:text-slate-300">
          <span class="w-2.5 h-2.5 rounded-full bg-indigo-500"></span>
          计算属性 Computed
        </span>
        <span class="inline-flex items-center gap-1.5 text-slate-600 dark:text-slate-300">
          <span class="w-2.5 h-2.5 rounded-full bg-amber-500"></span>
          副作用 Effect
        </span>
        <span class="inline-flex items-center gap-1.5 text-slate-600 dark:text-slate-300">
          <span class="w-2.5 h-2.5 rounded-full bg-cyan-500"></span>
          链表/结构
        </span>
      </div>

      <!-- Global activeSub indicator -->
      <div class="flex items-center gap-1.5">
        <Cpu class="w-3.5 h-3.5 text-cyan-500" />
        <span class="text-slate-500 dark:text-slate-400 font-mono">activeSub 栈:</span>
        <template v-if="activeSubStack.length">
          <span
            v-for="(frame, idx) in activeSubStack"
            :key="idx"
            class="px-2 py-0.5 rounded-md font-mono text-[11px] font-semibold border"
            :class="
              idx === activeSubStack.length - 1
                ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/40'
                : 'bg-slate-200/70 dark:bg-slate-800 text-slate-500 dark:text-slate-400 border-slate-300 dark:border-slate-700'
            "
          >
            {{ frame }}
          </span>
        </template>
        <span
          v-else
          class="px-2 py-0.5 rounded-md font-mono text-[11px] bg-slate-200/60 dark:bg-slate-800/80 text-slate-500 dark:text-slate-400"
        >
          undefined (空闲)
        </span>
      </div>
    </div>

    <!-- Dynamic SVG Graph Stage -->
    <div class="relative w-full bg-slate-50/40 dark:bg-[#080d1a] select-none">
      <svg
        viewBox="0 0 780 390"
        class="w-full h-auto min-h-[275px] max-h-[415px] block"
      >
        <defs>
          <pattern id="dot-grid" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle cx="2" cy="2" r="1" class="fill-slate-300/70 dark:fill-slate-800" />
          </pattern>

          <marker
            id="arrow-emerald"
            viewBox="0 0 10 10"
            refX="8"
            refY="5"
            markerWidth="6"
            markerHeight="6"
            orient="auto-start-reverse"
          >
            <path d="M 0 1.5 L 9 5 L 0 8.5 z" fill="#10b981" />
          </marker>
          <marker
            id="arrow-amber"
            viewBox="0 0 10 10"
            refX="8"
            refY="5"
            markerWidth="6"
            markerHeight="6"
            orient="auto-start-reverse"
          >
            <path d="M 0 1.5 L 9 5 L 0 8.5 z" fill="#f59e0b" />
          </marker>
          <marker
            id="arrow-sky"
            viewBox="0 0 10 10"
            refX="8"
            refY="5"
            markerWidth="6"
            markerHeight="6"
            orient="auto-start-reverse"
          >
            <path d="M 0 1.5 L 9 5 L 0 8.5 z" fill="#38bdf8" />
          </marker>
          <marker
            id="arrow-cyan"
            viewBox="0 0 10 10"
            refX="8"
            refY="5"
            markerWidth="6"
            markerHeight="6"
            orient="auto-start-reverse"
          >
            <path d="M 0 1.5 L 9 5 L 0 8.5 z" fill="#06b6d4" />
          </marker>
          <marker
            id="arrow-rose"
            viewBox="0 0 10 10"
            refX="8"
            refY="5"
            markerWidth="6"
            markerHeight="6"
            orient="auto-start-reverse"
          >
            <path d="M 0 1.5 L 9 5 L 0 8.5 z" fill="#f43f5e" />
          </marker>
          <marker
            id="arrow-slate"
            viewBox="0 0 10 10"
            refX="8"
            refY="5"
            markerWidth="6"
            markerHeight="6"
            orient="auto-start-reverse"
          >
            <path d="M 0 1.5 L 9 5 L 0 8.5 z" fill="#64748b" />
          </marker>
        </defs>

        <!-- Grid Background -->
        <rect width="780" height="390" fill="url(#dot-grid)" />

        <!-- Edges Layer -->
        <g v-for="item in computedEdges" :key="item.edge.id">
          <!-- Base line -->
          <path
            :d="item.path"
            fill="none"
            :stroke="item.color"
            :stroke-width="item.animated ? 2.4 : 1.7"
            :stroke-opacity="item.edge.stale ? 0.5 : 0.85"
            :stroke-dasharray="item.edge.dashed || item.edge.stale ? '5 5' : undefined"
            :class="item.animated && !item.edge.stale ? 'animate-dash-flow' : ''"
            :marker-end="
              item.edge.stale || item.edge.flow === 'unlink'
                ? 'url(#arrow-rose)'
                : item.edge.flow === 'track'
                  ? 'url(#arrow-emerald)'
                  : item.edge.flow === 'trigger'
                    ? 'url(#arrow-amber)'
                    : item.edge.flow === 'check'
                      ? 'url(#arrow-sky)'
                      : item.edge.flow === 'reuse'
                        ? 'url(#arrow-cyan)'
                        : 'url(#arrow-slate)'
            "
          />

          <!-- Animated glowing particle travelling along active edge -->
          <circle
            v-if="item.animated && item.edge.flow !== 'unlink'"
            r="4"
            :fill="item.color"
          >
            <animateMotion dur="1.15s" repeatCount="indefinite" :path="item.path" />
          </circle>

          <!-- Edge label pill with adaptive width -->
          <g v-if="item.edge.label || item.edge.versionTag">
            <rect
              :x="item.labelX - item.pillWidth / 2"
              :y="item.labelY - 11"
              :width="item.pillWidth"
              height="20"
              rx="6"
              class="fill-white/95 dark:fill-slate-900/95"
              :stroke="item.color"
              stroke-opacity="0.45"
              stroke-width="1"
            />
            <text
              :x="item.labelX"
              :y="item.labelY + 3"
              text-anchor="middle"
              class="text-[10.5px] font-medium fill-slate-700 dark:fill-slate-200"
            >
              {{ item.edge.label }}
              <tspan
                v-if="item.edge.versionTag"
                :fill="item.color"
                font-weight="700"
              >
                [{{ item.edge.versionTag }}]
              </tspan>
            </text>
          </g>
        </g>

        <!-- Nodes Layer -->
        <g
          v-for="node in nodes"
          :key="node.id"
          class="node-transition cursor-pointer"
          :transform="`translate(${node.x - getNodeWidth(node) / 2}, ${node.y - getNodeHeight(node) / 2})`"
          :opacity="node.status === 'disposed' ? 0.52 : 1"
          @click="selectedNodeId = selectedNodeId === node.id ? null : node.id"
        >
          <!-- Outer active pulse halo -->
          <rect
            v-if="statusMeta(node.status).glow"
            :x="-5"
            :y="-5"
            :width="getNodeWidth(node) + 10"
            :height="getNodeHeight(node) + 10"
            rx="16"
            fill="none"
            :stroke="statusMeta(node.status).ring || kindMeta(node.kind).stroke"
            stroke-width="2"
            stroke-opacity="0.45"
          />

          <!-- Card body -->
          <rect
            :width="getNodeWidth(node)"
            :height="getNodeHeight(node)"
            rx="12"
            class="fill-white dark:fill-[#111a30]"
            :stroke="
              selectedNodeId === node.id
                ? '#38bdf8'
                : statusMeta(node.status).ring || kindMeta(node.kind).stroke
            "
            :stroke-width="selectedNodeId === node.id || statusMeta(node.status).glow ? 2.2 : 1.5"
          />

          <!-- Top colored accent strip -->
          <rect
            x="1"
            y="1"
            :width="getNodeWidth(node) - 2"
            height="6"
            rx="4"
            :fill="kindMeta(node.kind).headerBg"
          />

          <!-- Top-right floating status / version badge -->
          <g v-if="node.badge || node.version !== undefined">
            <rect
              :x="getNodeWidth(node) - getBadgeWidth(node.badge ?? `ver: ${node.version}`) - 4"
              y="-11"
              :width="getBadgeWidth(node.badge ?? `ver: ${node.version}`)"
              height="18"
              rx="9"
              :fill="statusMeta(node.status).ring || kindMeta(node.kind).headerBg"
            />
            <text
              :x="getNodeWidth(node) - getBadgeWidth(node.badge ?? `ver: ${node.version}`) / 2 - 4"
              y="1"
              text-anchor="middle"
              fill="#ffffff"
              class="text-[9.5px] font-bold"
            >
              {{ node.badge ?? `ver: ${node.version}` }}
            </text>
          </g>

          <!-- Main Node Title -->
          <text
            x="12"
            y="26"
            class="text-[12.5px] font-bold fill-slate-800 dark:fill-slate-100"
          >
            {{ node.label }}
          </text>

          <!-- SubLabel -->
          <text
            v-if="node.subLabel"
            x="12"
            y="45"
            class="text-[11px] font-mono fill-slate-500 dark:text-slate-400"
          >
            {{ node.subLabel }}
          </text>

          <!-- Bitmask Flags Row -->
          <g v-if="node.flags && node.flags.length" transform="translate(10, 56)">
            <g
              v-for="(flag, fIdx) in node.flags.slice(0, 3)"
              :key="flag"
              :transform="`translate(${fIdx * 62}, 0)`"
            >
              <rect
                width="58"
                height="17"
                rx="4"
                :fill="
                  flag.includes('Dirty') || flag.includes('DIRTY')
                    ? 'rgba(244, 63, 94, 0.2)'
                    : flag.includes('Pending')
                      ? 'rgba(168, 85, 247, 0.22)'
                      : 'rgba(16, 185, 129, 0.16)'
                "
              />
              <text
                x="29"
                y="12"
                text-anchor="middle"
                class="text-[9.5px] font-mono font-semibold"
                :fill="
                  flag.includes('Dirty') || flag.includes('DIRTY')
                    ? '#fb7185'
                    : flag.includes('Pending')
                      ? '#c084fc'
                      : '#34d399'
                "
              >
                {{ flag.length > 8 ? flag.slice(0, 8) : flag }}
              </text>
            </g>
          </g>
        </g>
      </svg>

      <!-- Hint / Selected Node Inspector Overlay -->
      <div
        v-if="!selectedNode"
        class="absolute bottom-2 right-3 text-[11px] text-slate-400 dark:text-slate-500 pointer-events-none"
      >
        💡 点击任意图节点可检视内部属性详情
      </div>

      <div
        v-else
        class="absolute bottom-2.5 right-2.5 max-w-xs rounded-xl border border-cyan-500/40 bg-white/95 dark:bg-slate-900/95 backdrop-blur p-3 shadow-xl text-xs"
      >
        <div class="flex items-center justify-between gap-3 mb-1.5">
          <div class="font-bold text-slate-800 dark:text-slate-100 flex items-center gap-1.5">
            <Layers class="w-3.5 h-3.5 text-cyan-500" />
            <span>{{ selectedNode.label }}</span>
          </div>
          <button
            type="button"
            class="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
            @click="selectedNodeId = null"
          >
            <X class="w-3.5 h-3.5" />
          </button>
        </div>
        <div class="text-[11px] text-slate-500 dark:text-slate-400 mb-1.5">
          角色类型：<span class="font-semibold text-cyan-600 dark:text-cyan-300">{{ kindMeta(selectedNode.kind).tag }}</span>
        </div>
        <div v-if="selectedNode.subLabel" class="font-mono text-[11px] text-slate-700 dark:text-slate-300 mb-1">
          状态摘要：{{ selectedNode.subLabel }}
        </div>
        <div v-if="selectedNode.flags?.length" class="font-mono text-[11px] text-emerald-600 dark:text-emerald-300 mb-1">
          位掩码 Flags：{{ selectedNode.flags.join(' | ') }}
        </div>
        <template v-if="selectedNode.details">
          <div
            v-for="(val, key) in selectedNode.details"
            :key="key"
            class="text-[11px] text-slate-600 dark:text-slate-300 mt-0.5"
          >
            <span class="font-semibold">{{ key }}:</span> {{ val }}
          </div>
        </template>
      </div>
    </div>

    <!-- Bottom Runtime Strip: Queue + Console Output -->
    <div
      class="grid grid-cols-1 md:grid-cols-2 border-t border-slate-200 dark:border-slate-800 divide-y md:divide-y-0 md:divide-x divide-slate-200 dark:divide-slate-800 text-xs bg-slate-50/70 dark:bg-slate-900/50"
    >
      <!-- Scheduler / Batch Queue -->
      <div class="px-3.5 py-2.5 flex items-start gap-2">
        <ListOrdered class="w-4 h-4 text-purple-500 shrink-0 mt-0.5" />
        <div class="min-w-0 flex-1">
          <div class="font-semibold text-slate-700 dark:text-slate-300 mb-1">
            调度 / 批处理缓冲区 (Batch / Microtask Queue)
          </div>
          <div v-if="queueItems.length" class="flex flex-wrap gap-1.5">
            <span
              v-for="(q, idx) in queueItems"
              :key="idx"
              class="px-2 py-0.5 rounded-md font-mono text-[11px] bg-purple-500/15 text-purple-700 dark:text-purple-300 border border-purple-500/30"
            >
              {{ q }}
            </span>
          </div>
          <div v-else class="text-slate-400 dark:text-slate-500 font-mono text-[11px]">
            [ 队列为空 ]
          </div>
        </div>
      </div>

      <!-- Simulated Console / DOM View Output -->
      <div class="px-3.5 py-2.5 flex items-start gap-2">
        <Terminal class="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
        <div class="min-w-0 flex-1">
          <div class="font-semibold text-slate-700 dark:text-slate-300 mb-1">
            控制台 / 视图实时输出 (Console &amp; DOM)
          </div>
          <div v-if="consoleOutput.length" class="space-y-0.5 font-mono text-[11.5px]">
            <div
              v-for="(line, idx) in consoleOutput"
              :key="idx"
              :class="
                line.startsWith('//')
                  ? 'text-slate-400 dark:text-slate-500 italic'
                  : idx === consoleOutput.length - 1
                    ? 'text-emerald-700 dark:text-emerald-300 font-semibold'
                    : 'text-slate-600 dark:text-slate-400'
              "
            >
              <span v-if="!line.startsWith('//')" class="text-slate-400 mr-1">&gt;</span>{{ line }}
            </div>
          </div>
          <div v-else class="text-slate-400 dark:text-slate-500 font-mono text-[11px]">
            (尚无输出)
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
