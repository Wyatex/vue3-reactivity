export type EngineId = 'vue35' | 'vue36' | 'alien'

export type NodeKind =
  | 'target'     // Raw Object / Proxy / WeakMap / Map container
  | 'dep'        // Dep / Ref / Signal (Data Producer)
  | 'computed'   // Computed node (Both Subscriber & Producer)
  | 'effect'     // ReactiveEffect / Watcher / Render Effect (Subscriber)
  | 'queue'      // Scheduler / Batch Queue / Cleanup resource

export type NodeVisualStatus =
  | 'idle'
  | 'active'     // Currently running or accessed
  | 'tracking'   // Being tracked / linked
  | 'triggered'  // Just mutated / triggered
  | 'dirty'      // Flagged Dirty (must re-evaluate)
  | 'pending'    // Flagged Pending (maybe dirty, needs checkDirty pull check)
  | 'clean'      // Verified clean / cached hit
  | 'disposed'   // Unlinked / stopped / inactive branch

export interface GraphNode {
  id: string
  label: string
  subLabel?: string
  kind: NodeKind
  x: number // SVG coordinate (viewBox 0..760 x 0..420)
  y: number
  width?: number
  height?: number
  value?: string
  status?: NodeVisualStatus
  flags?: string[]
  version?: number | string
  badge?: string
  details?: Record<string, string>
}

export type EdgeFlowKind =
  | 'none'
  | 'track'      // Green flow: dependency tracking / link()
  | 'trigger'    // Amber/Red flow: trigger / propagate() push
  | 'check'      // Sky/Indigo flow: checkDirty() / refreshComputed() pull
  | 'reuse'      // Cyan flow: cursor depsTail link reuse
  | 'unlink'     // Rose dashed: stale dependency removal

export interface GraphEdge {
  id: string
  from: string
  to: string
  label?: string
  flow?: EdgeFlowKind
  versionTag?: string     // e.g., "v:0", "v:-1", "cursor ✓"
  isCursorTail?: boolean  // Highlights depsTail pointer in 3.6 / alien-signals
  stale?: boolean         // Dimmed / slated for removal
  dashed?: boolean
  curveOffset?: number    // Optional quadratic curve offset for parallel/curved edges
}

export interface EngineCodeFocus {
  file: string            // Repo file path e.g. 'repos/vue-3.6/packages/reactivity/src/system.ts'
  repoFileId?: string     // Links directly to Real Repo Explorer file ID
  code: string            // Focused source implementation snippet
  highlightLines: number[]
  note: string            // Engine-specific explanation for this step
}

export interface StepFrame {
  id: string
  title: string
  phase: 'init' | 'track' | 'trigger' | 'propagate' | 'pull' | 'cleanup' | 'schedule' | 'complete'
  plainSummary: string          // Beginner-friendly plain-Chinese explanation
  technicalDetail: string       // Deep underlying data-structure explanation
  activeSubStack: string[]      // Visualizes call stack of activeSub e.g. ['outerEffect', 'innerEffect']
  queueItems?: string[]         // Items currently in batch / microtask scheduler queue
  consoleOutput?: string[]      // Simulated console / DOM output up to this step
  userHighlightLines: number[]  // Highlighted lines in User Code
  engineFocus: Record<EngineId, EngineCodeFocus>
  // Graph can be shared or engine-customized via engineGraphOverrides
  nodes: GraphNode[]
  edges: GraphEdge[]
  engineGraphOverrides?: Partial<
    Record<
      EngineId,
      {
        nodes?: GraphNode[]
        edges?: GraphEdge[]
        activeSubStack?: string[]
        queueItems?: string[]
      }
    >
  >
}

export interface ScenarioLab {
  id: string
  title: string
  badge: string
  description: string
  userCode: string
  steps: StepFrame[]
}

export interface FaqItem {
  question: string
  answer: string
  codeTip?: string
}

export interface ChapterMeta {
  id: string
  number: string
  title: string
  shortTitle: string
  levelBadge: '零基础破冰' | '核心闭环' | '避坑机制' | '高阶特性' | '源码巅峰'
  oneLiner: string
  metaphorTitle: string
  metaphorStory: string
  painPoint: string
  keyTerms: string[] // IDs into glossary
  engineDiffSummary: {
    vue35: string
    vue36: string
    alien: string
  }
  scenarios: ScenarioLab[]
  faqs: FaqItem[]
}

export interface GlossaryItem {
  id: string
  term: string
  enName: string
  category: '基础概念' | '核心数据结构' | '运行机制' | '高阶API与算法'
  shortDef: string
  metaphor: string
  detail: string
  codeExample?: string
  engineNote?: string
}

export interface RepoLandmark {
  label: string
  line: number
  summary: string
}

export interface RepoSourceEntry {
  id: string
  engine: EngineId
  engineLabel: string
  fileName: string
  repoPath: string
  summary: string
  rawContent: string
  landmarks: RepoLandmark[]
}
