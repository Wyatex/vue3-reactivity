import type { RepoSourceEntry } from '@/types/reactivity'

// Authentic raw source imports directly from the cloned repositories in ./repos/
import vue35DepRaw from '@repos/vue-3.5/packages/reactivity/src/dep.ts?raw'
import vue35EffectRaw from '@repos/vue-3.5/packages/reactivity/src/effect.ts?raw'
import vue35ComputedRaw from '@repos/vue-3.5/packages/reactivity/src/computed.ts?raw'
import vue35RefRaw from '@repos/vue-3.5/packages/reactivity/src/ref.ts?raw'
import vue35BaseHandlersRaw from '@repos/vue-3.5/packages/reactivity/src/baseHandlers.ts?raw'
import vue35WatchRaw from '@repos/vue-3.5/packages/reactivity/src/watch.ts?raw'

import vue36SystemRaw from '@repos/vue-3.6/packages/reactivity/src/system.ts?raw'
import vue36DepRaw from '@repos/vue-3.6/packages/reactivity/src/dep.ts?raw'
import vue36EffectRaw from '@repos/vue-3.6/packages/reactivity/src/effect.ts?raw'
import vue36ComputedRaw from '@repos/vue-3.6/packages/reactivity/src/computed.ts?raw'
import vue36RefRaw from '@repos/vue-3.6/packages/reactivity/src/ref.ts?raw'
import vue36WatchRaw from '@repos/vue-3.6/packages/reactivity/src/watch.ts?raw'
import vue36ApiWatchRaw from '@repos/vue-3.6/packages/runtime-core/src/apiWatch.ts?raw'

import alienSystemRaw from '@repos/alien-signals/src/system.ts?raw'
import alienIndexRaw from '@repos/alien-signals/src/index.ts?raw'

export const REPO_SOURCES: RepoSourceEntry[] = [
  // ==================== Vue 3.5 ====================
  {
    id: 'vue35-dep',
    engine: 'vue35',
    engineLabel: 'Vue 3.5 (v3.5.47)',
    fileName: 'dep.ts',
    repoPath: 'repos/vue-3.5/packages/reactivity/src/dep.ts',
    summary: 'Vue 3.5 双向链表节点 Link、依赖管家 Dep（含 version 计数与 activeLink 快查）、以及 targetMap 三级映射与 track/trigger 入口。',
    rawContent: vue35DepRaw,
    landmarks: [
      { label: 'class Link (双向链表节点)', line: 32, summary: '连接 Dep 与 Subscriber 的多对多桥梁，维护 nextDep/prevDep 与 nextSub/prevSub 四个指针及 version 版本号。' },
      { label: 'class Dep & dep.track()', line: 67, summary: '利用 activeLink 判断是否已订阅；若 version === -1 说明是本轮重跑复用的旧依赖，直接同步 version 并移至队尾。' },
      { label: 'dep.trigger() & dep.notify()', line: 167, summary: '递增 dep.version 和 globalVersion，开启 startBatch 批量事务并逆序通知所有订阅者。' },
      { label: 'addSub() (Computed 懒订阅激活)', line: 207, summary: '当 computed 首次获得外部订阅者时，才惰性地把该 computed 挂载到它上游所有依赖的 subs 链表中！' },
      { label: 'targetMap & track() / trigger()', line: 240, summary: 'WeakMap<target, Map<key, Dep>> 经典三级结构，处理普通属性、数组 length 与 ITERATE_KEY。' },
    ],
  },
  {
    id: 'vue35-effect',
    engine: 'vue35',
    engineLabel: 'Vue 3.5 (v3.5.47)',
    fileName: 'effect.ts',
    repoPath: 'repos/vue-3.5/packages/reactivity/src/effect.ts',
    summary: 'Vue 3.5 的 ReactiveEffect 核心：prepareDeps(置 -1) + cleanupDeps(清理 -1) 分支清理算法、isDirty/refreshComputed 拉取校验、以及 batchedSub 链表批处理。',
    rawContent: vue35EffectRaw,
    landmarks: [
      { label: 'enum EffectFlags', line: 41, summary: '使用二进制位掩码表示 ACTIVE、RUNNING、TRACKING、NOTIFIED、DIRTY、PAUSED、EVALUATED 状态。' },
      { label: 'ReactiveEffect.run()', line: 162, summary: '执行用户清理 -> prepareDeps 标记旧依赖 -> 切换 activeSub 并利用 finally 恢复现场 -> cleanupDeps 移除未命中依赖。' },
      { label: 'batch() & endBatch()', line: 251, summary: '通过单向链表 batchedSub 收集所有待触发的 Effect，在最外层事务结束时一次性顺序冲刷。' },
      { label: 'prepareDeps() & cleanupDeps()', line: 312, summary: 'Vue 3.5 分支切换灵魂：运行前将所有 link.version 设为 -1，运行后仍为 -1 的即为废弃分支依赖，O(1) 从双向链表摘除！' },
      { label: 'isDirty() & refreshComputed()', line: 353, summary: '拉取式脏检查：比对 link.version !== dep.version 以及 globalVersion 快速通道，只有值真正变化才递增 computed.dep.version。' },
      { label: 'onEffectCleanup()', line: 558, summary: '注册用户副作用清理回调；在下次 run 前以 activeSub = undefined 无追踪状态安全执行。' },
    ],
  },
  {
    id: 'vue35-computed',
    engine: 'vue35',
    engineLabel: 'Vue 3.5 (v3.5.47)',
    fileName: 'computed.ts',
    repoPath: 'repos/vue-3.5/packages/reactivity/src/computed.ts',
    summary: 'Vue 3.5 计算属性 ComputedRefImpl：不再创建内部 ReactiveEffect 实例，自身直接实现 Subscriber 并持有一个 Dep 实例。',
    rawContent: vue35ComputedRaw,
    landmarks: [
      { label: 'class ComputedRefImpl', line: 47, summary: '既是上游数据的 Subscriber（拥有 deps/depsTail），又是下游 Effect 的数据源（拥有 readonly dep = new Dep(this)）。' },
      { label: 'notify() (标记 DIRTY)', line: 117, summary: '上游变更时仅标记 EffectFlags.DIRTY 并返回 true 让外层继续通知 computed.dep，绝不立即执行 getter！' },
      { label: 'get value() (按需拉取求值)', line: 131, summary: '读取 .value 时才先做 dep.track()，再调用 refreshComputed(this) 按需重算并同步 link.version。' },
    ],
  },
  {
    id: 'vue35-ref',
    engine: 'vue35',
    engineLabel: 'Vue 3.5 (v3.5.47)',
    fileName: 'ref.ts',
    repoPath: 'repos/vue-3.5/packages/reactivity/src/ref.ts',
    summary: 'Vue 3.5 的 RefImpl：通过 getter/setter 拦截 .value 访问，内部额外持有 dep = new Dep()，若传入对象则自动调用 toReactive()。',
    rawContent: vue35RefRaw,
    landmarks: [
      { label: 'class RefImpl', line: 114, summary: '持有 _value、_rawValue 和独立的 dep = new Dep() 实例（对比 Vue 3.6 省去了这个额外 Dep 对象！）。' },
      { label: 'get value / set value', line: 129, summary: 'get 调用 this.dep.track()，set 使用 Object.is (hasChanged) 比较新旧值后调用 this.dep.trigger()。' },
    ],
  },
  {
    id: 'vue35-baseHandlers',
    engine: 'vue35',
    engineLabel: 'Vue 3.5 (v3.5.47)',
    fileName: 'baseHandlers.ts',
    repoPath: 'repos/vue-3.5/packages/reactivity/src/baseHandlers.ts',
    summary: 'reactive() 背后的 Proxy Handler：利用 Reflect.get/set 保证 receiver (this) 指向正确，并实现深层对象的惰性代理 (Lazy Proxy)。',
    rawContent: vue35BaseHandlersRaw,
    landmarks: [
      { label: 'BaseReactiveHandler.get()', line: 55, summary: '拦截属性读取 -> Reflect.get(target, key, receiver) -> track(target, GET, key) -> 若结果是对象才递归懒代理 reactive(res)。' },
      { label: 'MutableReactiveHandler.set()', line: 142, summary: '区分 ADD（新增属性）与 SET（修改属性），值变化时调用 trigger() 通知对应 key 及迭代依赖。' },
    ],
  },
  {
    id: 'vue35-watch',
    engine: 'vue35',
    engineLabel: 'Vue 3.5 (v3.5.47)',
    fileName: 'watch.ts',
    repoPath: 'repos/vue-3.5/packages/reactivity/src/watch.ts',
    summary: 'Vue 3.5 将基础 watch 逻辑下沉到 @vue/reactivity 包：封装不同数据源 getter、新旧值对比、onWatcherCleanup 与 traverse 深度遍历。',
    rawContent: vue35WatchRaw,
    landmarks: [
      { label: 'onWatcherCleanup()', line: 114, summary: 'Vue 3.5 新增的简洁清理注册 API，无需依赖回调函数参数，用 WeakMap 绑定到当前 activeWatcher。' },
      { label: 'watch() 数据源归一化', line: 164, summary: '将 Ref、Reactive 对象、数组或 Getter 函数统一包装为 ReactiveEffect 的 getter 函数。' },
      { label: 'job() 新旧值比对与回调触发', line: 251, summary: '利用 effect.scheduler 接管更新时机，对比 hasChanged(newValue, oldValue)，执行清理函数后触发 cb(newVal, oldVal)。' },
      { label: 'traverse() 深度遍历追踪', line: 359, summary: '递归读取对象所有层级属性触发 track，并对响应式数组使用 ARRAY_ITERATE_KEY 做极速优化。' },
    ],
  },

  // ==================== Vue 3.6 ====================
  {
    id: 'vue36-system',
    engine: 'vue36',
    engineLabel: 'Vue 3.6 (v3.6.0-rc.19)',
    fileName: 'system.ts',
    repoPath: 'repos/vue-3.6/packages/reactivity/src/system.ts',
    summary: 'Vue 3.6 移植自 alien-signals 的全新响应式内核！统一 ReactiveNode 节点模型、游标式 link/unlink 零预遍历复用、以及 Push-Pull 迭代式 propagate & walkDirty 算法。',
    rawContent: vue36SystemRaw,
    landmarks: [
      { label: 'ReactiveNode & ReactiveFlags', line: 8, summary: '大一统节点接口（Dep/Ref/Computed/Effect/Scope 全都实现它），核心状态位：Mutable | Watching | Dirty | Pending。' },
      { label: 'link() (depsTail 游标 O(1) 复用)', line: 73, summary: '无需运行前遍历置 -1！直接检查 depsTail 后的下一个节点 nextDep 是否正是当前访问的 dep，命中则移动游标直接复用！' },
      { label: 'unlink() (无订阅 Computed 自动释放)', line: 119, summary: '断开双向链表并清空指针防内存泄漏；当 Mutable 节点（Computed）失去最后一个订阅者时自动释放其上游依赖。' },
      { label: 'propagate() (Push 阶段：标记 Pending)', line: 165, summary: '使用显式链表栈代替递归避免爆栈！向下游广播 Pending 状态，并将终端 Watching (Effect) 推入 notifyBuffer 队列。' },
      { label: 'startTracking() & endTracking()', line: 242, summary: '开始追踪仅需将 depsTail = undefined；结束追踪时把 depsTail 之后残余未访问到的旧依赖全部 unlink 截断！' },
      { label: 'checkDirty() & walkDirty() (Pull 阶段)', line: 306, summary: '按需拉取检查 Pending 链路上的 Computed 是否真正产生新值，若值未变则清除 Pending 阻断无效 Effect 重跑！' },
    ],
  },
  {
    id: 'vue36-dep',
    engine: 'vue36',
    engineLabel: 'Vue 3.6 (v3.6.0-rc.19)',
    fileName: 'dep.ts',
    repoPath: 'repos/vue-3.6/packages/reactivity/src/dep.ts',
    summary: 'Vue 3.6 极简化的 Dep 类：直接实现 ReactiveNode，体积大幅缩减，当 _subs 归零时自动从对象 depsMap 中自我删除释放内存。',
    rawContent: vue36DepRaw,
    landmarks: [
      { label: 'class Dep implements ReactiveNode', line: 18, summary: '不再需要 version、sc 计数器或 activeLink，只保留 _subs、subsTail 和 flags 三个极简字段！' },
      { label: 'track() & trigger()', line: 118, summary: 'track 直接调用 system.ts 的 link(dep, activeSub)；trigger 调用 propagate(dep.subs) + shallowPropagate(dep.subs)。' },
    ],
  },
  {
    id: 'vue36-effect',
    engine: 'vue36',
    engineLabel: 'Vue 3.6 (v3.6.0-rc.19)',
    fileName: 'effect.ts',
    repoPath: 'repos/vue-3.6/packages/reactivity/src/effect.ts',
    summary: 'Vue 3.6 的 ReactiveEffect：直接作为 ReactiveNode 接入图谱，连与 EffectScope 的归属关系都复用了 link(this, activeEffectScope)！',
    rawContent: vue36EffectRaw,
    landmarks: [
      { label: 'class ReactiveEffect implements ReactiveNode', line: 57, summary: '默认携带 Watching | Dirty 标志；cleanups 采用数组 + cleanupsLength 游标复用，支持注册多个清理函数且零重复分配。' },
      { label: 'notify() & run()', line: 113, summary: 'notify 先读取 this.dirty 触发 checkDirty 拉取校验；run 内部极其干净：cleanup -> startTracking -> fn() -> endTracking。' },
      { label: 'get dirty() (Pending 按需转 Dirty)', line: 156, summary: '若为 Dirty 直接返回 true；若为 Pending 则调用 checkDirty() 检查上游计算属性是否真变了。' },
      { label: 'scheduler 覆写 notify', line: 199, summary: '传入 scheduler 时直接覆写实例的 e.notify 方法，省去了每次常规触发的分支判断开销。' },
    ],
  },
  {
    id: 'vue36-computed',
    engine: 'vue36',
    engineLabel: 'Vue 3.6 (v3.6.0-rc.19)',
    fileName: 'computed.ts',
    repoPath: 'repos/vue-3.6/packages/reactivity/src/computed.ts',
    summary: 'Vue 3.6 的 ComputedRefImpl：告别内部 new Dep()，自身就是纯粹的 Mutable ReactiveNode，完美融合 Push-Pull 脏检查与作用域自动回收。',
    rawContent: vue36ComputedRaw,
    landmarks: [
      { label: 'class ComputedRefImpl implements ReactiveNode', line: 56, summary: '初始 flags = Mutable | Dirty，自身同时拥有 deps/depsTail（向上看）与 subs/subsTail（向下看），省去额外 Dep 实例。' },
      { label: 'get value() (Push-Pull 核心出口)', line: 138, summary: '只有处于 Dirty 或 (Pending && checkDirty 为真) 时才调用 this.update() 重算，重算值改变则 shallowPropagate 标记直接订阅者为 Dirty。' },
      { label: 'update()', line: 203, summary: '通过 startTracking/endTracking 收集最新依赖，并用 hasChanged 判断新旧值是否真的变化。' },
    ],
  },
  {
    id: 'vue36-ref',
    engine: 'vue36',
    engineLabel: 'Vue 3.6 (v3.6.0-rc.19)',
    fileName: 'ref.ts',
    repoPath: 'repos/vue-3.6/packages/reactivity/src/ref.ts',
    summary: 'Vue 3.6 的 RefImpl：自身直接实现 ReactiveNode，不再额外 new Dep()，内存占用显著降低，创建百万级 Ref 更快更轻！',
    rawContent: vue36RefRaw,
    landmarks: [
      { label: 'class RefImpl implements ReactiveNode', line: 125, summary: '直接内联 subs、subsTail、flags = Mutable，对比 3.5 每个 ref 少分配一个 Dep 对象！' },
      { label: 'get value / set value', line: 157, summary: 'get 调用 link(this, activeSub)；set 标记 Dirty 并调用 propagate(subs)，若不在 batch 中立即 flush()。' },
    ],
  },
  {
    id: 'vue36-watch',
    engine: 'vue36',
    engineLabel: 'Vue 3.6 (v3.6.0-rc.19)',
    fileName: 'watch.ts',
    repoPath: 'repos/vue-3.6/packages/reactivity/src/watch.ts',
    summary: 'Vue 3.6 重构后的 WatcherEffect 类：直接继承自 ReactiveEffect，消除了 Vue 3.5 watch() 中的多层闭包对象与 WeakMap 开销。',
    rawContent: vue36WatchRaw,
    landmarks: [
      { label: 'class WatcherEffect extends ReactiveEffect', line: 118, summary: '面向对象继承替代闭包工厂，把 oldValue、cbCleanups、boundCleanup 直接存为实例属性，内存布局对 V8 JIT 极度友好！' },
      { label: 'WatcherEffect.run()', line: 247, summary: '调用 super.run() 获取新值，对比变化后暂停 activeSub 追踪（setActiveSub()），执行上次清理并触发用户回调。' },
    ],
  },
  {
    id: 'vue36-apiWatch',
    engine: 'vue36',
    engineLabel: 'Vue 3.6 (v3.6.0-rc.19)',
    fileName: 'apiWatch.ts (runtime-core)',
    repoPath: 'repos/vue-3.6/packages/runtime-core/src/apiWatch.ts',
    summary: '组件级侦听器 RenderWatcherEffect：继承 WatcherEffect 并覆写 notify()，优雅实现 flush: "pre" | "post" | "sync" 三种渲染队列调度！',
    rawContent: vue36ApiWatchRaw,
    landmarks: [
      { label: 'class RenderWatcherEffect extends WatcherEffect', line: 152, summary: '将渲染器调度器（queueJob / queuePostRenderEffect）与响应式 WatcherEffect 无缝衔接。' },
      { label: 'notify() (pre / post / sync 分流)', line: 198, summary: 'post 推入 DOM 更新后队列，pre 推入组件更新前微任务队列，sync 立即同步执行 job()！' },
    ],
  },

  // ==================== alien-signals ====================
  {
    id: 'alien-system',
    engine: 'alien',
    engineLabel: 'alien-signals (v3.2.1)',
    fileName: 'system.ts',
    repoPath: 'repos/alien-signals/src/system.ts',
    summary: 'Johnson Chu 设计的 alien-signals 核心算法引擎：仅 260 行纯算法代码，定义了业界最快之一的 Push-Pull 响应式状态图传播模型（Vue 3.6 内核直接源于此文件）。',
    rawContent: alienSystemRaw,
    landmarks: [
      { label: 'ReactiveNode & Link & ReactiveFlags', line: 1, summary: '极致精简的图节点与四向指针边结构，零多余字段，最大化 CPU 缓存局部性与 V8 Hidden Class 稳定性。' },
      { label: 'link() & unlink()', line: 51, summary: '游标式依赖追踪与释放原版实现，当节点失去全部订阅者时自动触发 unwatched(dep) 回调。' },
      { label: 'propagate() (深度优先显式栈推送)', line: 118, summary: '沿着 subs 链无递归标记 Pending 并调用 notify(sub) 收集待执行 Effect。' },
      { label: 'checkDirty() & shallowPropagate()', line: 176, summary: 'Pull 阶段回溯验证 Pending 节点，按需调用 update(dep) 并用 shallowPropagate 将紧邻下游升级为 Dirty。' },
    ],
  },
  {
    id: 'alien-index',
    engine: 'alien',
    engineLabel: 'alien-signals (v3.2.1)',
    fileName: 'index.ts',
    repoPath: 'repos/alien-signals/src/index.ts',
    summary: 'alien-signals 用户层 API 实现：通过 Function.prototype.bind 将状态对象绑定到 signalOper/computedOper/effectOper 函数上，连 Class 与 Proxy 都不需要！',
    rawContent: alienIndexRaw,
    landmarks: [
      { label: 'createReactiveSystem() 注入', line: 41, summary: '向内核注入 update、notify（拓扑逆序入队）、unwatched 三大钩子。' },
      { label: 'signal() / computed() / effect()', line: 140, summary: '使用 fn.bind(node) 返回轻量级函数闭包：读值写值统一为 count() 与 count(2)！' },
      { label: '嵌套 Effect 父子自动关联 (HasChildEffect)', line: 176, summary: '创建子 effect 时直接 link(e, prevSub, 0)，父 effect 重跑时自动先销毁所有旧子 effect！' },
      { label: 'run() & flush() 队列冲刷', line: 272, summary: '在 flush 循环中逐个校验 Dirty / (Pending && checkDirty)，通过后重置 depsTail = undefined 执行 fn() 并 purgeDeps 截断旧依赖。' },
    ],
  },
]
