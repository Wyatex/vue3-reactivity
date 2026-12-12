import type { ScenarioLab } from '@/types/reactivity'

// ============================================================================
// CHAPTER 5: 嵌套 Effect 与 activeSub 执行栈保护 (Nested Effects)
// ============================================================================
export const CH5_SCENARIOS: ScenarioLab[] = [
  {
    id: 'ch5-nested-component-effects',
    title: '父子组件渲染嵌套：prevSub 栈帧保存现场 vs 丢失现场的灾难',
    badge: '组件渲染底座',
    description: '在 Vue 中，<Parent> 渲染到一半挂载 <Child> 就是典型的 Effect 嵌套 Effect！看引擎如何用 JS 调用栈局部变量 prevSub 完美保护外层追踪。',
    userCode: `const headerTitle = ref('商城首页')
const childPrice = ref(99)
const footerCopy = ref('© 2026 Vue')

// 外层：模拟 <Parent /> 组件渲染 Effect
effect(function parentRender() {
  console.log('1. 渲染头部:', headerTitle.value)

  // 内层：模拟 <Child /> 子组件渲染 Effect
  effect(function childRender() {
    console.log('2. 渲染子组件价格:', childPrice.value)
  })

  // ⚠️ 关键考验：子组件跑完回到父组件后，footerCopy 还能收集到父 Effect 吗？
  console.log('3. 渲染底部:', footerCopy.value)
})`,
    steps: [
      {
        id: 'ch5-1',
        title: '第 1 步：启动外层 parentRender → prevSub 记住 undefined，activeSub = parentRender',
        phase: 'track',
        plainSummary: '外层父组件开始渲染！在进入 parentRender 之前，当前函数栈帧里的局部变量 prevSub 记住了旧的 activeSub（此时是 undefined），然后把全局牌子 activeSub 换成 parentRender。接着读取 headerTitle.value，顺利连上第一根线！',
        technicalDetail: 'parentRender.run() 栈帧 #1：prevSub = undefined，activeSub = parentRender。读取 headerTitle.value 触发 link(headerTitle, parentRender)。',
        activeSubStack: ['parentRender'],
        consoleOutput: ['1. 渲染头部: 商城首页'],
        userHighlightLines: [6, 7],
        nodes: [
          { id: 'h-ref', label: 'headerTitle', subLabel: "'商城首页'", kind: 'dep', x: 135, y: 95, status: 'tracking' },
          { id: 'c-ref', label: 'childPrice', subLabel: '99', kind: 'dep', x: 135, y: 205, status: 'idle' },
          { id: 'f-ref', label: 'footerCopy', subLabel: "'© 2026 Vue'", kind: 'dep', x: 135, y: 315, status: 'idle' },
          { id: 'p-eff', label: 'parentRender (父组件)', subLabel: '栈帧 #1: prevSub = undefined', kind: 'effect', x: 520, y: 135, status: 'active', flags: ['Watching'], badge: '★ 当前 activeSub' },
        ],
        edges: [
          { id: 'e-h-p', from: 'h-ref', to: 'p-eff', label: 'Link: headerTitle → 父', flow: 'track' },
        ],
        engineFocus: {
          vue35: {
            file: 'repos/vue-3.5/packages/reactivity/src/effect.ts',
            repoFileId: 'vue35-effect',
            code: `// 栈帧 #1 (parentRender.run):
const prevEffect = activeSub // prevEffect = undefined (保存在栈帧局部变量!)
activeSub = this             // activeSub = parentRender
try {
  return this.fn()           // 读取 headerTitle -> 绑定给 parentRender
}`,
            highlightLines: [2, 3, 5],
            note: 'Vue 3.5 直接借用 JS 原生函数调用栈帧里的 const prevEffect 保存上一层订阅者，连额外的 effectStack 数组都不用建！',
          },
          vue36: {
            file: 'repos/vue-3.6/packages/reactivity/src/effect.ts',
            repoFileId: 'vue36-effect',
            code: `// 栈帧 #1 (parentRender.run):
const prevSub = startTracking(this) // 返回旧值 undefined 存入栈帧 prevSub
try {
  return this.fn()                  // activeSub 当前指向 parentRender
} finally {
  endTracking(this, prevSub)
}`,
            highlightLines: [2, 4],
            note: 'startTracking 内部调用 setActiveSub(sub)，返回切换前的旧 activeSub 存在当前局部变量 prevSub 中。',
          },
          alien: {
            file: 'repos/alien-signals/src/index.ts',
            repoFileId: 'alien-index',
            code: `// 栈帧 #1 (外层 effect):
const prevSub = setActiveSub(e) // prevSub = undefined, activeSub = parent
try {
  ++runDepth
  e.cleanup = e.fn()
}`,
            highlightLines: [2, 5],
            note: 'alien-signals 同样通过局部变量 prevSub 压栈保存外层上下文。',
          },
        },
      },
      {
        id: 'ch5-2',
        title: '第 2 步：进入内层 childRender → 压入第二层栈帧（prevSub = parentRender）！',
        phase: 'track',
        plainSummary: '父组件渲染到一半遇到 <Child />，同步进入内层 childRender！childRender 在自己的栈帧里用局部变量 prevSub 夹好书签：“我进门前牌子上是 parentRender！”，然后把 activeSub 换成 childRender。读取 childPrice.value 时精准绑给子组件，绝不会绑错给父组件！',
        technicalDetail: 'childRender.run() 开启栈帧 #2：局部变量 prevSub = parentRender，全局 activeSub = childRender。读取 childPrice 精准建立 link(childPrice, childRender)。此外在 alien-signals 中还会建立父子销毁链 link(child, parent)！',
        activeSubStack: ['parentRender (挂起保存在 prevSub)', 'childRender (栈顶激活)'],
        consoleOutput: ['1. 渲染头部: 商城首页', '2. 渲染子组件价格: 99'],
        userHighlightLines: [10, 11],
        nodes: [
          { id: 'h-ref', label: 'headerTitle', subLabel: "'商城首页'", kind: 'dep', x: 135, y: 95, status: 'clean' },
          { id: 'c-ref', label: 'childPrice', subLabel: '99', kind: 'dep', x: 135, y: 205, status: 'tracking' },
          { id: 'f-ref', label: 'footerCopy', subLabel: "'© 2026 Vue' (待读)", kind: 'dep', x: 135, y: 315, status: 'idle' },
          { id: 'p-eff', label: 'parentRender (父组件)', subLabel: '暂时挂起在栈底', kind: 'effect', x: 520, y: 115, status: 'idle', flags: ['Watching'] },
          { id: 'c-eff', label: 'childRender (子组件)', subLabel: '栈帧 #2: prevSub = parentRender', kind: 'effect', x: 520, y: 275, status: 'active', flags: ['Watching'], badge: '★ 当前 activeSub' },
        ],
        edges: [
          { id: 'e-h-p', from: 'h-ref', to: 'p-eff', label: '父依赖 #1', flow: 'none' },
          { id: 'e-c-c', from: 'c-ref', to: 'c-eff', label: 'Link: childPrice → 子', flow: 'track' },
        ],
        engineGraphOverrides: {
          alien: {
            edges: [
              { id: 'e-h-p', from: 'h-ref', to: 'p-eff', label: '父依赖 #1', flow: 'none' },
              { id: 'e-c-c', from: 'c-ref', to: 'c-eff', label: 'Link: childPrice → 子', flow: 'track' },
              { id: 'e-child-parent', from: 'c-eff', to: 'p-eff', label: 'HasChildEffect 父子自动销毁链', dashed: true, flow: 'track' },
            ],
          },
        },
        engineFocus: {
          vue35: {
            file: 'repos/vue-3.5/packages/reactivity/src/effect.ts',
            repoFileId: 'vue35-effect',
            code: `// 栈帧 #2 (childRender.run):
const prevEffect = activeSub // <-- 夹好书签！prevEffect = parentRender
activeSub = this             // <-- 切换全局指针：activeSub = childRender
try {
  return this.fn()           // childPrice 精准绑定到 childRender
}`,
            highlightLines: [2, 3, 5],
            note: 'childPrice 修改时只会单独重渲染子组件，不会连累整个父组件重跑，这就是细粒度组件更新的奥秘！',
          },
          vue36: {
            file: 'repos/vue-3.6/packages/reactivity/src/system.ts',
            repoFileId: 'vue36-system',
            code: `export function setActiveSub(sub?: ReactiveNode): ReactiveNode | undefined {
  try {
    return activeSub     // 返回旧的 parentRender 给内层栈帧的 prevSub 保存
  } finally {
    activeSub = sub      // 全局 activeSub 切换为 childRender
  }
}`,
            highlightLines: [3, 5],
            note: 'Vue 3.6 的 setActiveSub 利用 try/finally 一行完成“返回旧值并赋新值”的优雅原子切换（在真实组件中还会配合 EffectScope 管理子组件生命周期）。',
          },
          alien: {
            file: 'repos/alien-signals/src/index.ts',
            repoFileId: 'alien-index',
            code: `const prevSub = setActiveSub(e) // prevSub = parentRender
if (prevSub !== undefined) {
  link(e, prevSub, 0)           // <-- 亮点！把子 effect 连到父 effect 名下
  prevSub.flags |= HasChildEffect
}`,
            highlightLines: [1, 2, 3, 4],
            note: '切换到 alien-signals 观察图表虚线：它自动把子 Effect 作为父 Effect 的依赖连起来！以后若父 Effect 重跑，会自动先销毁旧的子 Effect 避免内存泄漏！',
          },
        },
      },
      {
        id: 'ch5-3',
        title: '第 3 步：内层结束出栈还原 activeSub = parentRender → footerCopy 完美绑定父组件！',
        phase: 'complete',
        plainSummary: '内层 childRender 执行完毕，它的 finally 块立刻按照书签还原现场：activeSub = prevSub（变回 parentRender）！紧接着执行第 15 行读取 footerCopy.value，抬头一看牌子正好又是 parentRender，稳稳当当连上父组件！如果当年粗暴写成 activeSub = undefined，这里的底部版权信息就彻底失联了！',
        technicalDetail: '栈帧 #2 finally 执行 endTracking(childRender, parentRender)，将 activeSub 恢复为 parentRender。随后读取 footerCopy 建立 link(footerCopy, parentRender)。最后栈帧 #1 finally 将 activeSub 恢复为 undefined。',
        activeSubStack: ['parentRender (出栈完美还原!) → 结束后归空'],
        consoleOutput: [
          '1. 渲染头部: 商城首页',
          '2. 渲染子组件价格: 99',
          '3. 渲染底部: © 2026 Vue',
        ],
        userHighlightLines: [12, 15, 16],
        nodes: [
          { id: 'h-ref', label: 'headerTitle', subLabel: '已绑定父组件', kind: 'dep', x: 135, y: 95, status: 'clean' },
          { id: 'c-ref', label: 'childPrice', subLabel: '已绑定子组件', kind: 'dep', x: 135, y: 205, status: 'clean' },
          { id: 'f-ref', label: 'footerCopy', subLabel: '还原后精准绑定父组件!', kind: 'dep', x: 135, y: 315, status: 'tracking' },
          { id: 'p-eff', label: 'parentRender (父组件)', subLabel: '拥有依赖: [headerTitle, footerCopy]', kind: 'effect', x: 520, y: 125, status: 'active', flags: ['Watching'], badge: '★ 现场完美恢复!' },
          { id: 'c-eff', label: 'childRender (子组件)', subLabel: '拥有依赖: [childPrice]', kind: 'effect', x: 520, y: 285, status: 'clean', flags: ['Watching'] },
        ],
        edges: [
          { id: 'e-h-p', from: 'h-ref', to: 'p-eff', label: '父依赖 #1', flow: 'none' },
          { id: 'e-c-c', from: 'c-ref', to: 'c-eff', label: '子专属依赖', flow: 'none' },
          { id: 'e-f-p', from: 'f-ref', to: 'p-eff', label: '父依赖 #2 (不丢失 ✓)', flow: 'track' },
        ],
        engineFocus: {
          vue35: {
            file: 'repos/vue-3.5/packages/reactivity/src/effect.ts',
            repoFileId: 'vue35-effect',
            code: `} finally {
  cleanupDeps(this)
  activeSub = prevEffect // <-- 子组件退出时恢复为 parentRender！
  shouldTrack = prevShouldTrack
  this.flags &= ~EffectFlags.RUNNING
}`,
            highlightLines: [3],
            note: '即使有 20 层组件深层嵌套，JS 调用栈帧也会像俄罗斯套娃一样逐层精准压栈与弹栈还原。',
          },
          vue36: {
            file: 'repos/vue-3.6/packages/reactivity/src/system.ts',
            repoFileId: 'vue36-system',
            code: `export function endTracking(sub: ReactiveNode, prevSub?: ReactiveNode) {
  activeSub = prevSub // <-- 从栈帧恢复 parentRender！
  // ... 截断清理残余依赖
  sub.flags &= ~ReactiveFlags.RecursedCheck
}`,
            highlightLines: [2],
            note: 'endTracking 把 activeSub 无缝切回 parentRender，紧接着 footerCopy 被顺利收入 parentRender 囊中。',
          },
          alien: {
            file: 'repos/alien-signals/src/index.ts',
            repoFileId: 'alien-index',
            code: `} finally {
  --runDepth
  activeSub = prevSub // <-- 恢复为外层 parentRender
  e.flags &= ~ReactiveFlags.RecursedCheck
}`,
            highlightLines: [3],
            note: '同理在 finally 块保证即便内层函数抛出异常，activeSub 指针也绝不会错乱污染全局状态。',
          },
        },
      },
    ],
  },
]

// ============================================================================
// CHAPTER 6: 调度执行 (Scheduler) 与批量合并更新 (Batching)
// ============================================================================
export const CH6_SCENARIOS: ScenarioLab[] = [
  {
    id: 'ch6-scheduler-microtask',
    title: '微任务调度器（Scheduler）与批量去重：连续改 3 次数据，DOM 只更新 1 次！',
    badge: '性能加速器',
    description: '如果在同步代码里连续执行 count.value++ 三次，没有调度器就会重绘 3 次页面！看 scheduler + Set 微任务队列如何合并成 1 次最终更新。',
    userCode: `const count = ref(1)
const jobQueue = new Set<() => void>()
let isFlushing = false

const runner = effect(() => {
  console.log('🎨 渲染 DOM 视图:', count.value)
}, {
  scheduler() {
    jobQueue.add(runner) // Set 自动对同一个任务去重！
    if (!isFlushing) {
      isFlushing = true
      queueMicrotask(() => {
        jobQueue.forEach(job => job())
        jobQueue.clear(); isFlushing = false
      })
    }
  }
})

// 同步连续修改 3 次！
count.value = 2
count.value = 3
count.value = 4`,
    steps: [
      {
        id: 'ch6-1',
        title: '第 1 步：首次挂载 —— 即使传了 scheduler，首次运行依然同步执行以建立依赖',
        phase: 'track',
        plainSummary: '创建带 scheduler 配置的 effect 时，第一次运行是正常直接跑 fn() 的（这样才能把初始页面画出来并收集 count 依赖）。此时控制台打印第一次“🎨 渲染 DOM 视图: 1”。',
        technicalDetail: 'effect(fn, { scheduler }) 构造 ReactiveEffect，挂载 scheduler（在 Vue 3.6 中直接将 e.notify 覆写为调用 scheduler），然后立即调用 e.run() 完成首次追踪。',
        activeSubStack: [],
        queueItems: [],
        consoleOutput: ['🎨 渲染 DOM 视图: 1'],
        userHighlightLines: [5, 6, 8],
        nodes: [
          { id: 'cnt', label: 'count (Ref)', subLabel: 'value: 1', kind: 'dep', x: 145, y: 185, status: 'clean' },
          { id: 'eff', label: 'renderEffect', subLabel: '已挂载自定义 scheduler()', kind: 'effect', x: 410, y: 185, status: 'clean', flags: ['Watching'], badge: '拥有 scheduler' },
          { id: 'mq', label: '微任务队列 (jobQueue)', subLabel: 'Set [ 空 ] | isFlushing: false', kind: 'queue', x: 650, y: 185, status: 'idle' },
        ],
        edges: [
          { id: 'e-c-e', from: 'cnt', to: 'eff', label: 'Link 已建立', flow: 'track' },
        ],
        engineFocus: {
          vue35: {
            file: 'repos/vue-3.5/packages/reactivity/src/effect.ts',
            repoFileId: 'vue35-effect',
            code: `trigger(): void {
  if (this.flags & EffectFlags.PAUSED) {
    pausedQueueEffects.add(this)
  } else if (this.scheduler) {
    this.scheduler() // <-- 后续更新不再直接调 runIfDirty，而是交给 scheduler 决定！
  } else {
    this.runIfDirty()
  }
}`,
            highlightLines: [4, 5],
            note: 'Vue 3.5 在 trigger() 方法里判断：只要配置了 this.scheduler，控制权就完全移交给调度器！',
          },
          vue36: {
            file: 'repos/vue-3.6/packages/reactivity/src/effect.ts',
            repoFileId: 'vue36-effect',
            code: `if (scheduler) {
  e.notify = () => {
    if (!(e.flags & (EffectFlags.PAUSED | EffectFlags.STOP))) {
      scheduler() // <-- Vue 3.6 直接覆写实例的 notify 方法，零多余 if 判断！
    }
  }
}`,
            highlightLines: [2, 4],
            note: 'Vue 3.6 做了一个极客微优化：配置了 scheduler 时直接覆写该实例的 notify 方法，普通无 scheduler 的 effect 完全不用承担 if (this.scheduler) 分支预测开销！',
          },
          alien: {
            file: 'repos/alien-signals/src/index.ts',
            repoFileId: 'alien-index',
            code: `// alien-signals 提供原生的 startBatch() / endBatch() 同步事务合并：
startBatch() // ++batchDepth，期间所有触发只排队不冲刷！
count(2); count(3); count(4)
endBatch()   // --batchDepth === 0 时统一调用一次 flush()！`,
            highlightLines: [2, 3, 4],
            note: 'alien-signals 内核通过 startBatch/endBatch 做同步批处理，上层框架也可在 createReactiveSystem({ notify }) 钩子中接入微任务队列。',
          },
        },
      },
      {
        id: 'ch6-2',
        title: '第 2 步：第 1 次修改 count.value = 2 → 拦截不立即渲染，推入微任务队列！',
        phase: 'schedule',
        plainSummary: '执行 count.value = 2！引擎没有傻乎乎地立刻去重绘 DOM，而是敲响了 scheduler 的门。scheduler 把 runner 放进 Set 集合，并向浏览器注册了一个微任务（queueMicrotask）：“等这波同步 JS 全跑完再统一结账！”注意看控制台：此刻完全没有新输出！',
        technicalDetail: 'count 更新为 2 -> flush 调用 e.notify() / scheduler() -> jobQueue.add(runner)（size 变为 1），isFlushing 设为 true 并注册微任务回调。主线程同步代码继续往下走。',
        activeSubStack: [],
        queueItems: ['runner (待冲刷微任务)'],
        consoleOutput: ['🎨 渲染 DOM 视图: 1'],
        userHighlightLines: [9, 10, 11, 12, 21],
        nodes: [
          { id: 'cnt', label: 'count (Ref)', subLabel: 'value: 1 → 2', kind: 'dep', x: 145, y: 185, status: 'triggered' },
          { id: 'eff', label: 'renderEffect (Dirty)', subLabel: '被 scheduler 拦截延后!', kind: 'effect', x: 410, y: 185, status: 'dirty', flags: ['Watching', 'Dirty'], badge: '暂不执行 fn!' },
          { id: 'mq', label: '微任务队列 (Set)', subLabel: 'Set [ runner ] (已注册微任务)', kind: 'queue', x: 650, y: 185, status: 'active', badge: '队列长度: 1' },
        ],
        edges: [
          { id: 'e-c-e', from: 'cnt', to: 'eff', label: '1. 触发 notify', flow: 'trigger' },
          { id: 'e-e-q', from: 'eff', to: 'mq', label: '2. scheduler 入队', flow: 'trigger' },
        ],
        engineFocus: {
          vue35: {
            file: 'repos/vue-3.5/packages/runtime-core/src/scheduler.ts',
            repoFileId: 'vue35-effect',
            code: `// Vue 组件真实的渲染调度器 queueJob 核心思想：
if (!(job.flags & SchedulerJobFlags.QUEUED)) {
  queue.push(job)
  job.flags |= SchedulerJobFlags.QUEUED // 位标志 O(1) 去重！
  queueFlush() // currentFlushPromise = resolvedPromise.then(flushJobs)
}`,
            highlightLines: [2, 3, 4, 5],
            note: '在 Vue runtime-core 真实源码中，甚至不用 Set，而是直接给 job 打上 QUEUED 二进制位标记实现极致 O(1) 入队去重！',
          },
          vue36: {
            file: 'repos/vue-3.6/packages/reactivity/src/effect.ts',
            repoFileId: 'vue36-effect',
            code: `// count.value = 2 触发 flush() -> 调用覆写后的 e.notify():
e.notify = () => {
  if (!(e.flags & (EffectFlags.PAUSED | EffectFlags.STOP))) {
    scheduler() // 仅入队，不调用 e.run()，所以 e.flags 依然保持 Dirty！
  }
}`,
            highlightLines: [4],
            note: '因为此时没有调用 e.run()，effect 身上的 Dirty 标志保留着，继续等待微任务到来。',
          },
          alien: {
            file: 'repos/alien-signals/src/index.ts',
            repoFileId: 'alien-index',
            code: `// notify 将 effect 推入 queued 缓冲区并摘掉 Watching 防止重复入队：
queued[insertIndex++] = effect
effect.flags &= ~ReactiveFlags.Watching // <-- 天然去重！未冲刷前绝不重复入队`,
            highlightLines: [2, 3],
            note: 'alien-signals 在入队瞬间执行 flags &= ~Watching，后续同一批次再改多少次都不会二次入队！',
          },
        },
      },
      {
        id: 'ch6-3',
        title: '第 3 步：连续第 2、3 次修改 count = 3, count = 4 → Set 自动去重，0 次多余入队！',
        phase: 'schedule',
        plainSummary: '主线程一口气跑完 count.value = 3 和 count.value = 4！虽然再次触发了 scheduler，但 Set 集合一看：“runner 已经在队列里躺着了”，而且 isFlushing 已经是 true，全部原地去重吸收！中间过渡值 2 和 3 连碰都没碰过 DOM！',
        technicalDetail: 'count 依次变为 3、4。jobQueue.add(runner) 幂等去重（Set.size 恒为 1），isFlushing 为 true 跳过重复注册微任务。同步代码块到此全部执行完毕！',
        activeSubStack: [],
        queueItems: ['runner (已合并 3 次修改，Set 去重仅 1 项)'],
        consoleOutput: ['🎨 渲染 DOM 视图: 1'],
        userHighlightLines: [9, 10, 22, 23],
        nodes: [
          { id: 'cnt', label: 'count (Ref)', subLabel: '2 → 3 → 4 (最终态: 4)', kind: 'dep', x: 145, y: 185, status: 'triggered', badge: '连改 3 次' },
          { id: 'eff', label: 'renderEffect (Dirty)', subLabel: '跳过中间态 2 和 3!', kind: 'effect', x: 410, y: 185, status: 'dirty', flags: ['Watching', 'Dirty'] },
          { id: 'mq', label: '微任务队列 (Set)', subLabel: 'Set [ runner ] (去重后仍只有 1 项!)', kind: 'queue', x: 650, y: 185, status: 'active', badge: '完美去重 ✓' },
        ],
        edges: [
          { id: 'e-c-e', from: 'cnt', to: 'eff', label: '多次变更被吸收', flow: 'reuse' },
          { id: 'e-e-q', from: 'eff', to: 'mq', label: 'Set 幂等去重', flow: 'reuse' },
        ],
        engineFocus: {
          vue35: {
            file: 'repos/vue-3.5/packages/reactivity/src/effect.ts',
            repoFileId: 'vue35-effect',
            code: `// 即使在同步 startBatch() 内部连续修改：
if (!(this.flags & EffectFlags.NOTIFIED)) {
  batch(this) // 已标记 NOTIFIED 的订阅者不会重复挂入 batchedSub 链表！
}`,
            highlightLines: [2, 3],
            note: '无论是底层同步 NOTIFIED 标志还是上层微任务 QUEUED 标志，核心哲学都是“状态合并去重”。',
          },
          vue36: {
            file: 'repos/vue-3.6/packages/reactivity/src/system.ts',
            repoFileId: 'vue36-system',
            code: `// system.ts propagate() 中：
// 当节点已经带有 Dirty 或 Pending 标志时，直接短路跳过重复入队！
} else if (!(flags & (ReactiveFlags.RecursedCheck | ReactiveFlags.Recursed))) {
  flags = ReactiveFlags.None // <-- 已在队列等待冲刷，不再推入 notifyBuffer！
}`,
            highlightLines: [3, 4],
            note: '在 Vue 3.6 中，因为第一次改值后 effect 已经处于 Dirty 状态且尚未 run()，第二次、第三次改值时 propagate 看到它已经是 Dirty，连 notifyBuffer 都不会再进！极其高效！',
          },
          alien: {
            file: 'repos/alien-signals/src/system.ts',
            repoFileId: 'alien-system',
            code: `// alien-signals system.ts 第 131 行完全一致：
} else if (!(flags & (ReactiveFlags.RecursedCheck | ReactiveFlags.Recursed))) {
  flags = ReactiveFlags.None // 已标记 Pending/Dirty，直接短路！
}`,
            highlightLines: [2, 3],
            note: '连 scheduler 回调都不需要被重复调用第 2、3 次，从源头传播层就完成了 O(1) 剪枝！',
          },
        },
      },
      {
        id: 'ch6-4',
        title: '第 4 步：同步代码结束，微任务队列冲刷（Flush）→ 一步到位只渲染最终值 4！',
        phase: 'complete',
        plainSummary: '当前宏任务同步代码全部跑完，浏览器事件循环立刻执行微任务队列！queueMicrotask 取出唯一的 runner 执行一次，读取到最新的 count.value = 4，DOM 只更新了 1 次就呈现了最终结果！这就是为什么你在 Vue 方法里改十几个变量，页面也丝滑不卡顿的原因！',
        technicalDetail: 'Microtask checkpoint 触发：遍历 jobQueue 调用 runner() -> effect.run() 读取 count.value(4) -> 打印 "🎨 渲染 DOM 视图: 4" -> 清空 jobQueue 并重置 isFlushing = false。',
        activeSubStack: [],
        queueItems: [],
        consoleOutput: ['🎨 渲染 DOM 视图: 1', '🎨 渲染 DOM 视图: 4  (✨ 跳过了 2 和 3，仅重绘 1 次！)'],
        userHighlightLines: [12, 13, 14],
        nodes: [
          { id: 'cnt', label: 'count (Ref)', subLabel: 'value: 4', kind: 'dep', x: 145, y: 185, status: 'clean' },
          { id: 'eff', label: 'renderEffect (已冲刷)', subLabel: '一步到位读取最新值 4!', kind: 'effect', x: 410, y: 185, status: 'clean', flags: ['Watching'], badge: '仅重跑 1 次 🎉' },
          { id: 'mq', label: '微任务队列 (已清空)', subLabel: 'Set [ 空 ] | isFlushing: false', kind: 'queue', x: 650, y: 185, status: 'clean' },
        ],
        edges: [
          { id: 'e-q-e', from: 'mq', to: 'eff', label: '1. 微任务触发 job()', flow: 'check' },
          { id: 'e-c-e', from: 'cnt', to: 'eff', label: '2. 读取最终值 4', flow: 'track' },
        ],
        engineFocus: {
          vue35: {
            file: 'repos/vue-3.5/packages/reactivity/src/effect.ts',
            repoFileId: 'vue35-effect',
            code: `// 微任务执行 job() -> runner() -> effect.run():
// 重新收集同步最新依赖版本号 link.version = dep.version，渲染最终状态 4`,
            highlightLines: [1, 2],
            note: '这就是 nextTick() 存在的意义：因为 DOM 更新被调度到了微任务，同步改完数据后需 await nextTick() 才能拿到新 DOM！',
          },
          vue36: {
            file: 'repos/vue-3.6/packages/reactivity/src/effect.ts',
            repoFileId: 'vue36-effect',
            code: `// 微任务调用 runner() -> startTracking 清除 Dirty 标志并完成唯一一次重绘：
sub.flags = (sub.flags & ~(Recursed | Dirty | Pending)) | RecursedCheck`,
            highlightLines: [2],
            note: 'Dirty 标志被清除，重新进入干净的 Watching 监听态。',
          },
          alien: {
            file: 'repos/alien-signals/src/index.ts',
            repoFileId: 'alien-index',
            code: `function flush(): void {
  while (notifyIndex < queuedLength) {
    const effect = queued[notifyIndex]!
    queued[notifyIndex++] = undefined
    run(effect) // 冲刷执行唯一一次最终态计算！
  }
}`,
            highlightLines: [2, 5],
            note: 'flush 循环清空队列，把整批状态变更浓缩为最小化计算。',
          },
        },
      },
    ],
  },
]

// ============================================================================
// CHAPTER 7: computed 计算属性、Lazy 惰性求值 与 Push-Pull (Dirty vs Pending)
// ============================================================================
export const CH7_SCENARIOS: ScenarioLab[] = [
  {
    id: 'ch7-push-pull-bailout',
    title: '场景 A：Lazy 惰性求值 + 值未变阻断传导（Dirty 与 Pending 推拉双状态机）',
    badge: '皇冠明珠算法',
    description: '当 count 从 2 变成 4 时，isEven 算出来依然是 true！看 Vue 3.5 (version 比对) 与 Vue 3.6 / alien-signals (Pending + checkDirty 推拉模型) 如何做到下游 Effect 0 次重跑！',
    userCode: `const count = ref(2)

// 1. 创建计算属性：判断是否为偶数（创建时 Lazy 不执行！）
const isEven = computed(() => {
  console.log('⚙️ 计算 isEven...')
  return count.value % 2 === 0
})

// 2. 下游副作用只关心“是不是偶数”，不直接关心 count 具体是几
effect(() => {
  console.log('🖼️ 渲染徽章:', isEven.value ? '偶数' : '奇数')
})

// 3. 把 count 从 2 改成 4（变了，但依然是偶数！）
count.value = 4`,
    steps: [
      {
        id: 'ch7-a-1',
        title: '第 1 步：创建 computed(getter) —— 纯惰性（Lazy），一行计算代码都不跑！',
        phase: 'init',
        plainSummary: '执行第 4 行创建 isEven 计算属性时，控制台静悄悄！因为它是 Lazy（惰性）的：没人读它之前，它只给自己贴上一张“Dirty（待计算）”便利贴，甚至连它依赖 count 这件事都还不知道！',
        technicalDetail: 'new ComputedRefImpl(getter) 初始化 _value = undefined，flags = Mutable | Dirty（Vue 3.6）或 EffectFlags.DIRTY（Vue 3.5）。此时 getter 执行次数 = 0，deps 链表为空。',
        activeSubStack: [],
        consoleOutput: ['// 创建完毕，getter 执行 0 次（纯惰性 Lazy）'],
        userHighlightLines: [1, 4, 5, 6, 7],
        nodes: [
          { id: 'cnt', label: 'count (Ref: 2)', subLabel: 'subs: 空 (尚未被连接!)', kind: 'dep', x: 140, y: 190, status: 'idle' },
          { id: 'comp', label: 'isEven (Computed)', subLabel: '_value: undefined (尚未求值)', kind: 'computed', x: 420, y: 190, status: 'dirty', flags: ['Mutable', 'Dirty'], badge: 'Lazy: 初始 Dirty' },
        ],
        edges: [],
        engineFocus: {
          vue35: {
            file: 'repos/vue-3.5/packages/reactivity/src/computed.ts',
            repoFileId: 'vue35-computed',
            code: `export class ComputedRefImpl<T = any> implements Subscriber {
  _value: any = undefined
  readonly dep: Dep = new Dep(this)
  flags: EffectFlags = EffectFlags.DIRTY // <-- 初始仅标记 DIRTY，绝不执行 fn！
}`,
            highlightLines: [1, 3, 4],
            note: '注意对比：Vue 3.5 的 ComputedRefImpl 内部还要额外 new Dep(this)；而 Vue 3.6 自身就是 ReactiveNode，省去了这个额外对象！',
          },
          vue36: {
            file: 'repos/vue-3.6/packages/reactivity/src/computed.ts',
            repoFileId: 'vue36-computed',
            code: `export class ComputedRefImpl<T = any> implements ReactiveNode {
  _value: T | undefined = undefined
  subs: Link | undefined = undefined
  deps: Link | undefined = undefined
  flags: ReactiveFlags = ReactiveFlags.Mutable | ReactiveFlags.Dirty // 惰性标记
}`,
            highlightLines: [1, 5],
            note: 'Vue 3.6 的 ComputedRefImpl 同时拥有 deps（向上订阅）与 subs（向下广播），单对象搞定双面身份！',
          },
          alien: {
            file: 'repos/alien-signals/src/index.ts',
            repoFileId: 'alien-index',
            code: `export function computed<T>(getter: (previousValue?: T) => T): () => T {
  return computedOper.bind({
    value: undefined, subs: undefined, deps: undefined,
    flags: ReactiveFlags.None, // 首次被读时 (!flags) 才触发首次求值
    getter,
  })
}`,
            highlightLines: [2, 3, 4],
            note: 'alien-signals 创建 computed 仅需绑定一个极简字面量节点，惰性待命。',
          },
        },
      },
      {
        id: 'ch7-a-2',
        title: '第 2 步：下游 effect 首次读取 isEven.value → 按需拉取求值并缓存结果 true',
        phase: 'pull',
        plainSummary: '下游 effect 运行并读取 isEven.value！isEven 一看自己贴着 Dirty 便利贴，立刻把 activeSub 临时切成自己，去读 count.value(2) 算出 true 存进 _value 缓存起来，撕掉 Dirty 贴纸！从此图上形成了三层链条：count ──▶ isEven ──▶ renderEffect。如果现在再读 100 次 isEven.value，都直接秒回缓存的 true！',
        technicalDetail: 'effect 读 isEven.value -> isEven 发现 Dirty -> 调用 update() 将 activeSub 设为 isEven -> 读取 count 建立 Link(count, isEven) -> 算出 true 缓存到 _value 并清除 Dirty -> 建立 Link(isEven, effect)。',
        activeSubStack: [],
        consoleOutput: ['⚙️ 计算 isEven...', '🖼️ 渲染徽章: 偶数'],
        userHighlightLines: [10, 11],
        nodes: [
          { id: 'cnt', label: 'count (2)', subLabel: '源头数据', kind: 'dep', x: 130, y: 190, status: 'clean' },
          { id: 'comp', label: 'isEven (Computed)', subLabel: '_value: true (已缓存 ✓)', kind: 'computed', x: 390, y: 190, status: 'clean', flags: ['Mutable'], badge: 'Clean 缓存生效' },
          { id: 'eff', label: 'badgeEffect', subLabel: '显示: "偶数"', kind: 'effect', x: 640, y: 190, status: 'clean', flags: ['Watching'] },
        ],
        edges: [
          { id: 'e-c-comp', from: 'cnt', to: 'comp', label: 'Link #1 (上游依赖)', flow: 'track' },
          { id: 'e-comp-eff', from: 'comp', to: 'eff', label: 'Link #2 (下游订阅)', flow: 'track' },
        ],
        engineFocus: {
          vue35: {
            file: 'repos/vue-3.5/packages/reactivity/src/computed.ts',
            repoFileId: 'vue35-computed',
            code: `get value(): T {
  const link = this.dep.track() // 1. 让外层 effect 订阅 isEven.dep
  refreshComputed(this)         // 2. 按需重算，清除 DIRTY，dep.version 变为 1
  if (link) link.version = this.dep.version
  return this._value
}`,
            highlightLines: [2, 3, 4, 5],
            note: 'refreshComputed 算出新值 true 后清除 DIRTY 标志，后续读取发现未 DIRTY 直接返回 _value 缓存。',
          },
          vue36: {
            file: 'repos/vue-3.6/packages/reactivity/src/computed.ts',
            repoFileId: 'vue36-computed',
            code: `get value(): T {
  const flags = this.flags
  if (flags & ReactiveFlags.Dirty || (flags & Pending && checkDirty(this.deps!, this))) {
    if (this.update()) { ... } // 算出 _value = true，endTracking 自动清除 Dirty！
  }
  if (activeSub !== undefined) link(this, activeSub) // 连向下游 effect
  return this._value!
}`,
            highlightLines: [3, 4, 6, 7],
            note: 'update() 完成后 isEven 的 flags 只剩 Mutable（既不 Dirty 也不 Pending），后续读取直接直通 return this._value！',
          },
          alien: {
            file: 'repos/alien-signals/src/index.ts',
            repoFileId: 'alien-index',
            code: `} else if (!flags) { // 首次求值
  this.flags = ReactiveFlags.Mutable | ReactiveFlags.RecursedCheck
  const prevSub = setActiveSub(this)
  try { this.value = this.getter() } finally { activeSub = prevSub; ... }
}
if (activeSub !== undefined) link(this, activeSub, cycle)
return this.value!`,
            highlightLines: [1, 4, 6, 7],
            note: 'alien-signals 首次求值后 flags 变为 Mutable(1)，处于干净缓存态。',
          },
        },
      },
      {
        id: 'ch7-a-3',
        title: '第 3 步：【Push 推送阶段】count.value = 4 —— 只推送轻量标记（Dirty / Pending），绝不盲目计算！',
        phase: 'propagate',
        plainSummary: '重头戏来了！执行 count.value = 4。注意 Push-Pull 架构的精髓：在修改数据的瞬间（Push 阶段），引擎绝不运行 isEven 的计算函数！\n在 Vue 3.6 / alien-signals 中：count 直接紧邻的 isEven 被标为 Dirty（上游真变了），而隔了一层的 badgeEffect 只被标为 Pending（“疑似脏了，因为还不知道 isEven 算出来会不会变！”），并把 badgeEffect 放入待核验队列。',
        technicalDetail: 'count setter 调用 propagate(count.subs) + shallowPropagate(count.subs)：紧邻下游 isEven 获得 Dirty | Pending；深层下游 badgeEffect 仅获得 Pending（意思：必须先向上 checkDirty 核实后才决定跑不跑），并推入 notifyBuffer 准备 flush。',
        activeSubStack: [],
        queueItems: ['badgeEffect (状态: Pending 待向上核实)'],
        consoleOutput: ['⚙️ 计算 isEven...', '🖼️ 渲染徽章: 偶数'],
        userHighlightLines: [15],
        nodes: [
          { id: 'cnt', label: 'count (2 → 4)', subLabel: '触发 Push 状态广播!', kind: 'dep', x: 130, y: 190, status: 'triggered', badge: 'Push 源头' },
          { id: 'comp', label: 'isEven (Computed)', subLabel: '标为 Dirty (尚未重算!)', kind: 'computed', x: 390, y: 190, status: 'dirty', flags: ['Mutable', 'Dirty'], badge: '确定需重算' },
          { id: 'eff', label: 'badgeEffect', subLabel: '标为 Pending (疑似脏，先别急着跑!)', kind: 'effect', x: 640, y: 190, status: 'pending', flags: ['Watching', 'Pending'], badge: 'Pending 待核验!' },
        ],
        edges: [
          { id: 'e-c-comp', from: 'cnt', to: 'comp', label: '1. Push: 标为 Dirty', flow: 'trigger' },
          { id: 'e-comp-eff', from: 'comp', to: 'eff', label: '2. Push: 仅标为 Pending!', flow: 'trigger' },
        ],
        engineGraphOverrides: {
          vue35: {
            nodes: [
              { id: 'cnt', label: 'count (2 → 4)', subLabel: 'dep.version = 1', kind: 'dep', x: 130, y: 190, status: 'triggered', version: 1 },
              { id: 'comp', label: 'isEven (Computed)', subLabel: '标记 DIRTY | dep.version 仍为 1', kind: 'computed', x: 390, y: 190, status: 'dirty', flags: ['DIRTY'], version: 1 },
              { id: 'eff', label: 'badgeEffect', subLabel: '进入 batchedSub 等待 runIfDirty()', kind: 'effect', x: 640, y: 190, status: 'pending', flags: ['ACTIVE', 'NOTIFIED'] },
            ],
          },
        },
        engineFocus: {
          vue35: {
            file: 'repos/vue-3.5/packages/reactivity/src/dep.ts',
            repoFileId: 'vue35-dep',
            code: `for (let link = this.subs; link; link = link.prevSub) {
  if (link.sub.notify()) {
    // isEven.notify() 仅给自己打上 EffectFlags.DIRTY 并返回 true，
    // 接着通知 isEven.dep 把下游 badgeEffect 加入 batchedSub 批处理链表
    ;(link.sub as ComputedRefImpl).dep.notify()
  }
}`,
            highlightLines: [2, 5],
            note: 'Vue 3.5 在通知阶段同样只标记 isEven 为 DIRTY，绝不立即执行 getter。',
          },
          vue36: {
            file: 'repos/vue-3.6/packages/reactivity/src/system.ts',
            repoFileId: 'vue36-system',
            code: `// propagate() 沿图向下广播 Pending：
sub.flags = flags | ReactiveFlags.Pending
if (flags & ReactiveFlags.Watching) {
  notifyBuffer[notifyBufferLength++] = sub as Effect // badgeEffect 入队
}
// 若当前节点是 Mutable (即 computed isEven)，继续用显式栈向下广播它的 subs！`,
            highlightLines: [2, 3, 4],
            note: '看清 Pending 标志的天才设计：propagate 经过 computed 时，下游只拿到 Pending 而非 Dirty！',
          },
          alien: {
            file: 'repos/alien-signals/src/system.ts',
            repoFileId: 'alien-system',
            code: `sub.flags = flags | ReactiveFlags.Pending
if (flags & ReactiveFlags.Watching) notify(sub)
if (flags & ReactiveFlags.Mutable) {
  // 继续沿着 computed.subs 压栈传播 Pending（全程 while 循环无递归！）
}`,
            highlightLines: [1, 2, 3],
            note: '哪怕有 1000 层 computed 串联，alien-signals 的显式栈 while 循环也绝不会报 Maximum call stack size exceeded！',
          },
        },
      },
      {
        id: 'ch7-a-4',
        title: '第 4 步：【Pull 拉取核验阶段】checkDirty 发现 4 依然是偶数 → 当场阻断，下游 Effect 0 次重跑！',
        phase: 'complete',
        plainSummary: '队列开始冲刷 badgeEffect！badgeEffect 没有贸然重跑，而是先看自己身上贴的是 Pending，于是向上拉取询问（checkDirty）：\n1️⃣ 让上游 isEven 重算一次：4 % 2 === 0 得到新结果 true；\n2️⃣ 对比上次缓存的旧结果也是 true（值根本没变！）；\n3️⃣ 既然还是 true，直接撕掉 badgeEffect 身上的 Pending 贴纸，取消本次重跑！DOM 连一根毫毛都没动！',
        technicalDetail: 'flush 调用 badgeEffect.notify() -> 检查 this.dirty -> 因处于 Pending 调用 checkDirty(deps, badgeEffect) -> 触发 isEven.update() 算出 true，hasChanged(true, true) 返回 false！checkDirty 返回 false，清除 badgeEffect 的 Pending 标志，跳过 this.run()！',
        activeSubStack: [],
        queueItems: [],
        consoleOutput: [
          '⚙️ 计算 isEven...',
          '🖼️ 渲染徽章: 偶数',
          '⚙️ 计算 isEven...  (4 % 2 === 0 仍为 true)',
          '// 🛡️ 值未改变！成功阻断传导，badgeEffect 0 次重跑！',
        ],
        userHighlightLines: [5, 6],
        nodes: [
          { id: 'cnt', label: 'count (4)', subLabel: '最新值: 4', kind: 'dep', x: 130, y: 190, status: 'clean' },
          { id: 'comp', label: 'isEven (Computed)', subLabel: '重算 4%2===0 仍为 true (未变!)', kind: 'computed', x: 390, y: 190, status: 'clean', flags: ['Mutable'], badge: 'update() === false!' },
          { id: 'eff', label: 'badgeEffect (成功拦截!)', subLabel: '清除 Pending，跳过重跑 ✓', kind: 'effect', x: 640, y: 190, status: 'clean', flags: ['Watching'], badge: '0 次无效 DOM 更新 🎉' },
        ],
        edges: [
          { id: 'e-comp-eff', from: 'eff', to: 'comp', label: '1. Pull: checkDirty() 向上核实', flow: 'check' },
          { id: 'e-c-comp', from: 'comp', to: 'cnt', label: '2. 读取 count(4) 重算仍为 true', flow: 'check' },
        ],
        engineFocus: {
          vue35: {
            file: 'repos/vue-3.5/packages/reactivity/src/effect.ts',
            repoFileId: 'vue35-effect',
            code: `// badgeEffect.runIfDirty() -> isDirty() -> refreshComputed(isEven):
const value = computed.fn(computed._value)
if (dep.version === 0 || hasChanged(value, computed._value)) {
  computed._value = value
  dep.version++ // <-- 因为 true === true，不进这个 if！dep.version 保持 1 不变！
}
// isDirty 比对 link.version(1) === dep.version(1)，返回 false，不跑 effect！`,
            highlightLines: [2, 3, 5, 7],
            note: 'Vue 3.5 通过“值未变则不递增 computed.dep.version”，让下游 isDirty() 比对版本号相等从而放弃重跑。',
          },
          vue36: {
            file: 'repos/vue-3.6/packages/reactivity/src/effect.ts',
            repoFileId: 'vue36-effect',
            code: `get dirty(): boolean {
  if (flags & ReactiveFlags.Dirty) return true
  if (flags & ReactiveFlags.Pending) {
    if (checkDirty(this.deps!, this)) { // <-- isEven.update() 返回 false！
      this.flags |= ReactiveFlags.Dirty; return true
    } else {
      this.flags &= ~ReactiveFlags.Pending // <-- 摘除 Pending，返回 false 阻断执行！
    }
  }
  return false
}`,
            highlightLines: [3, 4, 7, 10],
            note: 'Vue 3.6 的 Push-Pull 状态机闭环：Push 标 Pending -> Pull 调 checkDirty -> 值没变直接摘掉 Pending 返回 false！',
          },
          alien: {
            file: 'repos/alien-signals/src/index.ts',
            repoFileId: 'alien-index',
            code: `function run(e: EffectNode): void {
  const flags = e.flags
  if (flags & Dirty || (flags & Pending && checkDirty(e.deps!, e))) {
    // 只有真脏了才进这里执行 e.fn()
  } else if (e.deps !== undefined) {
    e.flags = ReactiveFlags.Watching // <-- checkDirty 为 false，恢复平静不执行！
  }
}`,
            highlightLines: [3, 6],
            note: 'alien-signals 在 flush() 的 run() 入口通过一模一样的短路判定，把所有无效副作用扼杀在摇篮里。',
          },
        },
      },
    ],
  },
  {
    id: 'ch7-diamond-glitch-free',
    title: '场景 B：菱形依赖问题（Diamond Problem）与 Glitch-Free 无闪烁保证',
    badge: '架构试金石',
    description: '数据源 A 同时派生出计算属性 B 和 C，而 Effect D 同时读取 B 和 C。改一次 A，如何确保 D 只跑 1 次且绝不会看到“新 B + 旧 C”的错乱撕裂数据？',
    userCode: `const base = ref(1)
const plusOne = computed(() => base.value + 1)
const timesTen = computed(() => base.value * 10)

// 菱形汇合点：同时读取两个计算属性
effect(() => {
  console.log(\`汇总: \${plusOne.value} & \${timesTen.value}\`)
})

// 修改顶点 base：观察菱形两条路径如何汇合且只执行 1 次！
base.value = 2`,
    steps: [
      {
        id: 'ch7-b-1',
        title: '第 1 步：初始挂载构建经典“菱形依赖拓扑图（A → B/C → D）”',
        phase: 'track',
        plainSummary: '首次运行后，顶点 base(1) 同时分出两条支路：上面是 plusOne(2)，下面是 timesTen(10)，最后在最右边的 summaryEffect 汇合打印出 "汇总: 2 & 10"。如果是一个粗糙的纯推送系统，一旦改了 base，先顺着上面支路通知 D 跑一次（此时下面还没更新，读到新 3 和旧 10 的错乱数据！），再顺着下面支路通知 D 跑第二次——这就叫“中间态闪烁（Glitch）”！',
        technicalDetail: '拓扑结构：base.subs 包含 [plusOne, timesTen]；plusOne.subs 和 timesTen.subs 均指向同一个终端节点 summaryEffect。',
        activeSubStack: [],
        consoleOutput: ['汇总: 2 & 10'],
        userHighlightLines: [1, 2, 3, 6, 7],
        nodes: [
          { id: 'a', label: 'base (顶点 A)', subLabel: 'value: 1', kind: 'dep', x: 120, y: 195, status: 'clean' },
          { id: 'b', label: 'plusOne (支路 B)', subLabel: 'base + 1 = 2', kind: 'computed', x: 375, y: 100, status: 'clean', flags: ['Mutable'] },
          { id: 'c', label: 'timesTen (支路 C)', subLabel: 'base * 10 = 10', kind: 'computed', x: 375, y: 290, status: 'clean', flags: ['Mutable'] },
          { id: 'd', label: 'summaryEffect (汇合 D)', subLabel: '同时依赖 B 与 C', kind: 'effect', x: 635, y: 195, status: 'clean', flags: ['Watching'] },
        ],
        edges: [
          { id: 'e-ab', from: 'a', to: 'b', label: '支路 1', flow: 'none' },
          { id: 'e-ac', from: 'a', to: 'c', label: '支路 2', flow: 'none' },
          { id: 'e-bd', from: 'b', to: 'd', label: '依赖 B', flow: 'none' },
          { id: 'e-cd', from: 'c', to: 'd', label: '依赖 C', flow: 'none' },
        ],
        engineFocus: {
          vue35: {
            file: 'repos/vue-3.5/packages/reactivity/src/dep.ts',
            repoFileId: 'vue35-dep',
            code: `// base.trigger() 最外层包了 startBatch() ... endBatch()！
// 在传播标记期间 batchDepth > 0，绝对不会中途执行任何 Effect！`,
            highlightLines: [1, 2],
            note: '先完整标记整张图，最后在 endBatch 统一拉取执行，这是消灭菱形闪烁的第一法则。',
          },
          vue36: {
            file: 'repos/vue-3.6/packages/reactivity/src/system.ts',
            repoFileId: 'vue36-system',
            code: `// propagate() 只做两件事：打标记 + 把叶子 Effect 放进 notifyBuffer
// 整个 propagate() 跑完把整棵菱形树全标好之后，才调用 flush()！`,
            highlightLines: [1, 2],
            note: 'Push 阶段只标不跑，天然隔绝了半更新状态！',
          },
          alien: {
            file: 'repos/alien-signals/src/index.ts',
            repoFileId: 'alien-index',
            code: `propagate(subs, !!runDepth) // 第 1 阶段：纯状态传播与入队（不求值）
if (!batchDepth) {
  flush()                   // 第 2 阶段：统一出队拉取求值（Glitch-Free！）
}`,
            highlightLines: [1, 3],
            note: '严格区分传播阶段（propagate）与冲刷阶段（flush）。',
          },
        },
      },
      {
        id: 'ch7-b-2',
        title: '第 2 步：base.value = 2 → Push 阶段一次性标完两条支路，D 在队列中自动去重仅入队 1 次！',
        phase: 'propagate',
        plainSummary: '修改 base.value = 2！propagate 沿着菱形两路飞速打标：\n1️⃣ 走上路：plusOne 标 Dirty，并顺手把汇合点 D 标为 Pending 放进队列；\n2️⃣ 走下路：timesTen 标 Dirty，再看汇合点 D——发现 D 身上已经贴着 Pending 了，直接跳过不重复入队！\n整个 Push 阶段结束，队列里只有 1 个 D，且 B、C、D 一次计算都还没跑！',
        technicalDetail: 'propagate 深度优先先走上支路将 D 标为 Pending 并推入 notifyBuffer；回溯走下支路到达 D 时，因 D 已携带 Pending 标志，flags 置为 None 短路返回，保证 D 在 notifyBuffer 中只出现一次！',
        activeSubStack: [],
        queueItems: ['summaryEffect (两路汇合去重，仅入队 1 次!)'],
        consoleOutput: ['汇总: 2 & 10'],
        userHighlightLines: [10],
        nodes: [
          { id: 'a', label: 'base (1 → 2)', subLabel: '修改顶点', kind: 'dep', x: 120, y: 195, status: 'triggered' },
          { id: 'b', label: 'plusOne (Dirty)', subLabel: '待重算', kind: 'computed', x: 375, y: 100, status: 'dirty', flags: ['Mutable', 'Dirty'] },
          { id: 'c', label: 'timesTen (Dirty)', subLabel: '待重算', kind: 'computed', x: 375, y: 290, status: 'dirty', flags: ['Mutable', 'Dirty'] },
          { id: 'd', label: 'summaryEffect (Pending)', subLabel: '第2条支路到达时自动短路去重!', kind: 'effect', x: 635, y: 195, status: 'pending', flags: ['Watching', 'Pending'], badge: '仅入队 1 次 ✓' },
        ],
        edges: [
          { id: 'e-ab', from: 'a', to: 'b', label: '1. 标 Dirty', flow: 'trigger' },
          { id: 'e-bd', from: 'b', to: 'd', label: '2. 标 Pending 并入队', flow: 'trigger' },
          { id: 'e-ac', from: 'a', to: 'c', label: '3. 标 Dirty', flow: 'trigger' },
          { id: 'e-cd', from: 'c', to: 'd', label: '4. 已是 Pending，短路跳过!', dashed: true, flow: 'reuse' },
        ],
        engineFocus: {
          vue35: {
            file: 'repos/vue-3.5/packages/reactivity/src/effect.ts',
            repoFileId: 'vue35-effect',
            code: `if (!(this.flags & EffectFlags.NOTIFIED)) {
  batch(this) // 上支路已将 D 标为 NOTIFIED，下支路再次通知 D 时直接忽略！
}`,
            highlightLines: [1, 2],
            note: 'Vue 3.5 利用 NOTIFIED 标志拦截了菱形第二条支路的重复入队。',
          },
          vue36: {
            file: 'repos/vue-3.6/packages/reactivity/src/system.ts',
            repoFileId: 'vue36-system',
            code: `if (!(flags & (RecursedCheck | Recursed | Pending))) {
  sub.flags = flags | ReactiveFlags.Pending // 上支路首次到达 D，贴上 Pending 并入队
} else if (!(flags & (RecursedCheck | Recursed))) {
  flags = ReactiveFlags.None // <-- 下支路再次到达 D，见已有 Pending，立即短路！
}`,
            highlightLines: [2, 4],
            note: 'Pending 位不仅用来做惰性核验，还顺便充当了图遍历的“已访问（Visited）”去重位，一石二鸟！',
          },
          alien: {
            file: 'repos/alien-signals/src/system.ts',
            repoFileId: 'alien-system',
            code: `if (!(flags & (RecursedCheck | Recursed | Dirty | Pending))) {
  sub.flags = flags | ReactiveFlags.Pending
} else if (!(flags & (RecursedCheck | Recursed))) {
  flags = ReactiveFlags.None // 菱形汇合点 O(1) 去重剪枝
}`,
            highlightLines: [2, 4],
            note: '与 Vue 3.6 完全一致的菱形剪枝逻辑。',
          },
        },
      },
      {
        id: 'ch7-b-3',
        title: '第 3 步：flush 出队执行 D → 依次拉取最新 B(3) 和最新 C(20)，零闪烁只输出 1 次！',
        phase: 'complete',
        plainSummary: 'Push 全部打标完毕，进入 flush() 执行队列里唯一的 summaryEffect！\n执行过程中：读 plusOne.value 算出最新值 3；接着读 timesTen.value 算出最新值 20；最后打印出唯一一行完全同步的 "汇总: 3 & 20"！既没有重复执行，也绝不可能出现 "3 & 10" 这种撕裂闪烁！',
        technicalDetail: 'flush() 取出 D -> checkDirty 触发 plusOne.update()(=3) 返回 true -> D.run() 执行：plusOne.value 直接命中刚算好的缓存 3，timesTen.value 见自身处于 Dirty 立即调用 update() 算出 20 -> 输出 "汇总: 3 & 20"。全部节点回归 Clean 状态！',
        activeSubStack: [],
        queueItems: [],
        consoleOutput: ['汇总: 2 & 10', '汇总: 3 & 20  (✨ 零中间态闪烁 Glitch-Free，仅运行 1 次！)'],
        userHighlightLines: [7],
        nodes: [
          { id: 'a', label: 'base (2)', subLabel: 'value: 2', kind: 'dep', x: 120, y: 195, status: 'clean' },
          { id: 'b', label: 'plusOne (3)', subLabel: '最新缓存: 3 ✓', kind: 'computed', x: 375, y: 100, status: 'clean', flags: ['Mutable'] },
          { id: 'c', label: 'timesTen (20)', subLabel: '最新缓存: 20 ✓', kind: 'computed', x: 375, y: 290, status: 'clean', flags: ['Mutable'] },
          { id: 'd', label: 'summaryEffect', subLabel: '拿到一致快照: 3 & 20', kind: 'effect', x: 635, y: 195, status: 'clean', flags: ['Watching'], badge: 'Glitch-Free ✓' },
        ],
        edges: [
          { id: 'e-bd', from: 'd', to: 'b', label: '拉取最新 3', flow: 'check' },
          { id: 'e-cd', from: 'd', to: 'c', label: '拉取最新 20', flow: 'check' },
          { id: 'e-ab', from: 'b', to: 'a', label: '已同步', flow: 'none' },
          { id: 'e-ac', from: 'c', to: 'a', label: '已同步', flow: 'none' },
        ],
        engineFocus: {
          vue35: {
            file: 'repos/vue-3.5/packages/reactivity/src/computed.ts',
            repoFileId: 'vue35-computed',
            code: `// D 运行时先后访问 plusOne.value 和 timesTen.value，
// 两者此时都携带着 DIRTY 标志，各自调用一次 refreshComputed 拿到最新值 3 和 20！`,
            highlightLines: [1, 2],
            note: 'B 计算 1 次，C 计算 1 次，D 运行 1 次，达到理论最优计算次数。',
          },
          vue36: {
            file: 'repos/vue-3.6/packages/reactivity/src/computed.ts',
            repoFileId: 'vue36-computed',
            code: `// checkDirty 期间已将第 1 个依赖 plusOne 更新为 3 并清除其 Dirty；
// D.run() 中读 plusOne.value 直接返回缓存 3，读 timesTen.value 见 Dirty 更新为 20！`,
            highlightLines: [1, 2],
            note: '每个节点最多只重算 1 次，绝无冗余求值。',
          },
          alien: {
            file: 'repos/alien-signals/src/system.ts',
            repoFileId: 'alien-system',
            code: `// checkDirty 发现首个变脏分支即确认 dirty = true 提前返回，
// 剩余分支在 D 实际读取 computedOper() 时按需完成求值！`,
            highlightLines: [1, 2],
            note: '甚至如果 D 内部有条件短路不读 C，C 连这一次求值都能省掉！',
          },
        },
      },
    ],
  },
]

// ============================================================================
// CHAPTER 8: watch 与 watchEffect 全流程拆解
// ============================================================================
export const CH8_SCENARIOS: ScenarioLab[] = [
  {
    id: 'ch8-watch-lifecycle',
    title: 'watch(source, cb, options) 底层拆解：ReactiveEffect + 新旧值对比 + flush 调度时机',
    badge: '业务高频 API',
    description: 'watch 并不是什么神秘魔法，它就是“把数据源包成 getter 交给 ReactiveEffect，再把 cb(newVal, oldVal) 塞进调度器”！看 3.5 与 3.6 WatcherEffect 的精妙实现。',
    userCode: `const user = reactive({ profile: { score: 60 }, name: '阿呆' })

// 监听深层对象或 getter，默认惰性（首次不触发 cb），默认 flush: 'pre'
watch(
  () => user.profile,
  (newVal, oldVal) => {
    console.log('🔔 侦听到分数变化:', newVal.score)
  },
  { deep: true, flush: 'pre' }
)

// 修改深层嵌套属性
user.profile.score = 100`,
    steps: [
      {
        id: 'ch8-1',
        title: '第 1 步：数据源归一化 + deep: true 包装 traverse() 递归追踪器',
        phase: 'init',
        plainSummary: '你传给 watch 的第一个参数可以是 ref、reactive 对象、getter 函数或数组。watch 第一步就是把它们统一打包成一个标准的 getter 函数！因为你还开了 deep: true，它会在外层再套一件 traverse() 战袍——待会儿一运行，就会像扫雷一样把 profile 里面所有深层子属性全摸一遍！',
        technicalDetail: 'Vue 3.5 在 watch() 函数内构造闭包 getter；Vue 3.6 创建 new RenderWatcherEffect(instance, source, cb, options, flush)（继承自 WatcherEffect -> ReactiveEffect）。若 cb && deep，将 baseGetter 包装为 () => traverse(baseGetter(), depth)。',
        activeSubStack: [],
        consoleOutput: [],
        userHighlightLines: [4, 5, 9],
        nodes: [
          { id: 'src', label: 'user.profile (Proxy)', subLabel: '{ score: 60 }', kind: 'dep', x: 150, y: 190, status: 'idle' },
          { id: 'trav', label: 'traverse() 深度包装器', subLabel: '递归遍历所有子属性触发 track', kind: 'target', x: 395, y: 190, status: 'active', badge: 'deep: true' },
          { id: 'weff', label: 'WatcherEffect', subLabel: 'oldValue: INITIAL_WATCHER_VALUE {}', kind: 'effect', x: 635, y: 190, status: 'active', flags: ['Watching', 'ALLOW_RECURSE'] },
        ],
        edges: [
          { id: 'e-w-t', from: 'weff', to: 'trav', label: '包装 getter', flow: 'none' },
          { id: 'e-t-s', from: 'trav', to: 'src', label: '准备深度扫描', flow: 'none' },
        ],
        engineFocus: {
          vue35: {
            file: 'repos/vue-3.5/packages/reactivity/src/watch.ts',
            repoFileId: 'vue35-watch',
            code: `if (cb && deep) {
  const baseGetter = getter
  const depth = deep === true ? Infinity : deep // Vue 3.5 起支持传数字如 deep: 2 指定层数！
  getter = () => traverse(baseGetter(), isMultiSource ? depth + 1 : depth)
}
effect = new ReactiveEffect(getter)`,
            highlightLines: [1, 3, 4, 6],
            note: '实用技巧：从 Vue 3.5 开始 deep 不仅可以传 true，还可以传数字（如 deep: 2 只监听两层），大幅提升大对象 watch 性能！',
          },
          vue36: {
            file: 'repos/vue-3.6/packages/reactivity/src/watch.ts',
            repoFileId: 'vue36-watch',
            code: `export class WatcherEffect extends ReactiveEffect {
  constructor(source, public cb, public options = EMPTY_OBJ) {
    // ...归一化 source 为 getter
    if (cb && deep) {
      const baseGetter = getter
      const depth = deep === true ? Infinity : deep
      getter = () => traverse(baseGetter(), isMultiSource ? depth + 1 : depth)
    }
    super(getter) // <-- 直接继承自 ReactiveEffect，告别多层闭包！
  }
}`,
            highlightLines: [1, 4, 7, 9],
            note: 'Vue 3.6 把 watch 重构成了 WatcherEffect 类继承体系，所有状态直接存为实例字段，内存更省、创建更快！',
          },
          alien: {
            file: 'repos/alien-signals/src/index.ts',
            repoFileId: 'alien-index',
            code: `// alien-signals 作为底层信号原语库不内置业务层 watch，
// 可基于 effect() 在 8 行代码内轻松构建自定义 watch：
function watch<T>(source: () => T, cb: (n: T, o: T) => void) {
  let oldVal: T, first = true
  return effect(() => {
    const newVal = source()
    if (!first) cb(newVal, oldVal); first = false; oldVal = newVal
  })
}`,
            highlightLines: [5, 6, 7],
            note: '这也印证了响应式分层哲学：只要内核有强大的 effect/computed，上层 watch 只是语法糖封装。',
          },
        },
      },
      {
        id: 'ch8-2',
        title: '第 2 步：首次运行收集深层依赖并拍下初始快照 oldValue（默认 Lazy 不触发 cb 回调！）',
        phase: 'track',
        plainSummary: '紧接着 WatcherEffect 跑第一次 getter：traverse 顺藤摸瓜读取了 user.profile 以及里面的 score(60)，把每一层都跟 WatcherEffect 连上了 Link（注意没被访问的 user.name 不会被连线！）。拿到返回值存入 this.oldValue 留作底片——因为没传 immediate: true，此时回调函数 cb 一次都不执行！',
        technicalDetail: 'effect.run(true) 执行 getter + traverse()，依次 track(user, "profile") 和 track(user.profile, "score")，将结果保存到 oldValue。由于 initialRun && !immediate，直接 return 不调用 cb。',
        activeSubStack: [],
        consoleOutput: ['// 首次收集完毕，oldValue 已记录，cb 未触发（默认惰性回调）'],
        userHighlightLines: [5, 6, 9],
        nodes: [
          { id: 'p-dep', label: 'Dep (user.profile)', subLabel: '外层引用已订阅', kind: 'dep', x: 145, y: 120, status: 'clean' },
          { id: 's-dep', label: 'Dep (profile.score)', subLabel: 'value: 60 (深层已订阅!)', kind: 'dep', x: 145, y: 275, status: 'tracking' },
          { id: 'weff', label: 'WatcherEffect', subLabel: 'oldValue 已保存 | cb 暂不触发', kind: 'effect', x: 535, y: 195, status: 'clean', flags: ['Watching'], badge: '深层依赖已锁定 ✓' },
        ],
        edges: [
          { id: 'e-p-w', from: 'p-dep', to: 'weff', label: 'Link #1 (外层属性)', flow: 'track' },
          { id: 'e-s-w', from: 's-dep', to: 'weff', label: 'Link #2 (traverse 深层属性)', flow: 'track' },
        ],
        engineFocus: {
          vue35: {
            file: 'repos/vue-3.5/packages/reactivity/src/watch.ts',
            repoFileId: 'vue35-watch',
            code: `// initial run:
if (cb) {
  if (immediate) {
    job(true)              // immediate: true 时立即跑一次 cb(newVal, undefined)
  } else {
    oldValue = effect.run() // <-- 默认只跑 getter 收集依赖并记下初始 oldValue！
  }
}`,
            highlightLines: [3, 6],
            note: '这就是 watch 与 watchEffect 的直观区别：watch 首次只跑 getter 攒 oldValue，不跑回调 cb！',
          },
          vue36: {
            file: 'repos/vue-3.6/packages/reactivity/src/watch.ts',
            repoFileId: 'vue36-watch',
            code: `run(initialRun = false): void {
  const oldValue = this.oldValue
  const newValue = (this.oldValue = super.run()) // 收集依赖并更新 oldValue
  if (!this.cb) return
  if (initialRun && !this.options.immediate) {
    return // <-- 首次运行且非 immediate，直接安静返回！
  }
  // ...执行 cb
}`,
            highlightLines: [3, 5, 6],
            note: 'Vue 3.6 在 WatcherEffect.run(true) 中清晰明了地完成首次收集与惰性跳过。',
          },
          alien: {
            file: 'repos/alien-signals/src/index.ts',
            repoFileId: 'alien-index',
            code: `// traverse 的核心：在 activeSub 激活期间递归读取对象属性触发 track/link
function traverse(value: any, seen = new Set()) {
  if (!isObject(value) || seen.has(value)) return value
  seen.add(value) // seen 集合防止循环引用对象死循环！
  for (const k in value) traverse(value[k], seen)
  return value
}`,
            highlightLines: [3, 4, 5],
            note: '注意 traverse 内部的 seen 集合：哪怕对象存在 a.self = a 循环引用，也能安全退出绝不死循环！',
          },
        },
      },
      {
        id: 'ch8-3',
        title: '第 3 步：修改 user.profile.score = 100 → 根据 flush ("pre" | "post" | "sync") 分流调度！',
        phase: 'schedule',
        plainSummary: '执行 user.profile.score = 100！深层管家 Dep("score") 立刻顺着刚才 traverse 绑好的 Link #2 通知 WatcherEffect！\n此时 flush 选项决定什么时候跑你的回调 cb：\n• flush: "pre"（默认）：放进组件 DOM 更新前的微任务队列；\n• flush: "post"：放进组件 DOM 更新完成后的队列（适合在回调里拿更新后的新 DOM 元素！）；\n• flush: "sync"：不等微任务，当场同步立刻执行！',
        technicalDetail: 'score setter 触发 propagate -> flush 调用 RenderWatcherEffect.notify()。因为 flush === "pre"，调用 queueJob(this.job) 将侦听任务排入渲染前微任务队列。',
        activeSubStack: [],
        queueItems: ['RenderWatcherEffect.job (flush: "pre" 组件更新前队列)'],
        consoleOutput: ['// 首次收集完毕，oldValue 已记录，cb 未触发（默认惰性回调）'],
        userHighlightLines: [9, 13],
        nodes: [
          { id: 's-dep', label: 'Dep (profile.score)', subLabel: '60 → 100!', kind: 'dep', x: 135, y: 200, status: 'triggered' },
          { id: 'weff', label: 'RenderWatcherEffect', subLabel: 'notify() 按 flush 分流', kind: 'effect', x: 395, y: 200, status: 'dirty', flags: ['Watching', 'Dirty'] },
          { id: 'q-pre', label: 'pre 微任务队列 (默认)', subLabel: '在组件 DOM 重绘前执行', kind: 'queue', x: 645, y: 110, status: 'active', badge: "flush: 'pre' ★" },
          { id: 'q-post', label: 'post 渲染后队列', subLabel: '可安全读取新 DOM 节点', kind: 'queue', x: 645, y: 280, status: 'idle', badge: "flush: 'post'" },
        ],
        edges: [
          { id: 'e-s-w', from: 's-dep', to: 'weff', label: '1. 深层修改触发', flow: 'trigger' },
          { id: 'e-w-pre', from: 'weff', to: 'q-pre', label: '2. queueJob() 入 pre 队', flow: 'trigger' },
        ],
        engineFocus: {
          vue35: {
            file: 'repos/vue-3.5/packages/runtime-core/src/apiWatch.ts',
            repoFileId: 'vue35-watch',
            code: `if (flush === 'post') {
  baseWatchOptions.scheduler = job => queuePostRenderEffect(job, suspense)
} else if (flush !== 'sync') {
  // 默认 'pre'：首次外全部推入 queueJob 微任务队列
  baseWatchOptions.scheduler = (job, isFirstRun) => isFirstRun ? job() : queueJob(job)
} // 若为 'sync' 则不传异步 scheduler，同步立即执行 job！`,
            highlightLines: [1, 2, 5, 6],
            note: '一张源码看懂 watch / watchPostEffect / watchSyncEffect 的唯一区别：就是塞进了不同的 scheduler 队列！',
          },
          vue36: {
            file: 'repos/vue-3.6/packages/runtime-core/src/apiWatch.ts',
            repoFileId: 'vue36-apiWatch',
            code: `// RenderWatcherEffect.notify() (apiWatch.ts 第 198 行):
notify(): void {
  if (!(this.flags & EffectFlags.PAUSED)) {
    if (this.flush === 'post') {
      queuePostRenderEffect(this.job, undefined, suspense)
    } else if (this.flush === 'pre') {
      queueJob(this.job, uid, true) // <-- 进入组件更新前微任务队列
    } else {
      this.job()                    // <-- flush: 'sync' 同步直跑
    }
  }
}`,
            highlightLines: [4, 5, 6, 7, 9],
            note: 'Vue 3.6 的 RenderWatcherEffect.notify() 把三种 flush 模式的流向写得犹如教科书般清晰！',
          },
          alien: {
            file: 'repos/alien-signals/src/index.ts',
            repoFileId: 'alien-index',
            code: `// 默认同步 flush() 对应 Vue 的 flush: 'sync'；
// 若在 createReactiveSystem({ notify }) 中使用 queueMicrotask 延迟 flush，即对应异步队列。`,
            highlightLines: [1, 2],
            note: '同步/异步冲刷完全由 notify 队列消费时机决定。',
          },
        },
      },
      {
        id: 'ch8-4',
        title: '第 4 步：队列执行 job → 重新运行 getter 拿新值，暂停追踪安全触发 cb(newVal, oldVal)！',
        phase: 'complete',
        plainSummary: '微任务队列开始冲刷 job()！WatcherEffect 先调用 super.run() 拿到最新值并重新收集最新依赖，确认有变化后：\n⚠️ 极其关键的保护细节：在调用你的回调函数 cb(newVal, oldVal) 之前，引擎特意把 activeSub 暂停（设为 undefined）！这样你在 cb 回调里面随便读任何其他响应式变量，都绝不会被误当成 watch 的监听源收集进去！',
        technicalDetail: 'job 执行 this.run() -> super.run() 获取 newValue -> setActiveSub(undefined) / pauseTracking() 屏蔽回调内追踪 -> 执行 cleanupCallback() -> 调用 cb(newValue, oldValue, boundCleanup) -> 恢复 setActiveSub(prevSub)！',
        activeSubStack: ['undefined (执行 watch 回调 cb 期间严格屏蔽依赖收集!)'],
        queueItems: [],
        consoleOutput: ['🔔 侦听到分数变化: 100'],
        userHighlightLines: [6, 7, 8],
        nodes: [
          { id: 's-dep', label: 'Dep (profile.score)', subLabel: '最新值: 100', kind: 'dep', x: 145, y: 195, status: 'clean' },
          { id: 'weff', label: 'WatcherEffect', subLabel: '1. super.run() 取新值', kind: 'effect', x: 395, y: 195, status: 'clean', flags: ['Watching'] },
          { id: 'cb-box', label: '用户回调 cb(newVal, oldVal)', subLabel: '在 activeSub = undefined 下安全运行!', kind: 'queue', x: 645, y: 195, status: 'active', badge: '回调内读数据不收集 ✓' },
        ],
        edges: [
          { id: 'e-s-w', from: 's-dep', to: 'weff', label: '已同步最新值 100', flow: 'track' },
          { id: 'e-w-cb', from: 'weff', to: 'cb-box', label: 'pauseTracking -> 执行 cb', flow: 'check' },
        ],
        engineFocus: {
          vue35: {
            file: 'repos/vue-3.5/packages/reactivity/src/watch.ts',
            repoFileId: 'vue35-watch',
            code: `const newValue = effect.run() // 1. 仅在跑 source getter 时收集依赖！
if (deep || forceTrigger || hasChanged(newValue, oldValue)) {
  pauseTracking()             // 2. 暂停追踪！cb 内部读任何 ref 都不会被收集
  try {
    if (cleanup) cleanup()
    cb!(newValue, oldValue, boundCleanup)
    oldValue = newValue
  } finally { resetTracking() }
}`,
            highlightLines: [1, 3, 6, 8],
            note: '很多新手困惑“为什么 watch 的第二个回调函数里读了 count.value，以后改 count 不会触发这个 watch？”——答案就在第 3 行的 pauseTracking()！',
          },
          vue36: {
            file: 'repos/vue-3.6/packages/reactivity/src/watch.ts',
            repoFileId: 'vue36-watch',
            code: `const oldValue = this.oldValue
const newValue = (this.oldValue = super.run()) // 1. 仅 getter 期间收集依赖
if (initialRun || deep || this.forceTrigger || hasChanged(newValue, oldValue)) {
  const prevSub = setActiveSub() // 2. setActiveSub(undefined) 屏蔽回调追踪！
  try {
    this.cleanupCallback()
    this.cb(newValue, oldValue, this.boundCleanup)
  } finally { setActiveSub(prevSub) }
}`,
            highlightLines: [2, 4, 7, 8],
            note: 'Vue 3.6 直接调用 setActiveSub()（不传参即设为 undefined）暂停收集，比 3.5 的 trackStack 数组压栈更快更干净！',
          },
          alien: {
            file: 'repos/alien-signals/src/index.ts',
            repoFileId: 'alien-index',
            code: `// 若在 alien-signals 中实现同等语义的 watch，同样在执行 cb 时包裹：
const prevSub = setActiveSub(undefined)
try { cb(newVal, oldVal) } finally { setActiveSub(prevSub) }`,
            highlightLines: [2, 3],
            note: '显式区分“追踪读取区（source getter）”与“无追踪副作用区（callback）”是 watch API 的核心契约。',
          },
        },
      },
    ],
  },
]
