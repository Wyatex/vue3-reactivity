import type { ScenarioLab } from '@/types/reactivity'

// ============================================================================
// CHAPTER 1: 响应式数据揭秘 (reactive Proxy vs ref Accessor vs signal Closure)
// ============================================================================
export const CH1_SCENARIOS: ScenarioLab[] = [
  {
    id: 'ch1-reactive-proxy',
    title: '场景 A：reactive() 与 Proxy + targetMap 三级账本',
    badge: '对象拦截',
    description: '揭秘普通对象如何变身 Proxy 智能前台，以及 WeakMap → Map → Dep 三级依赖档案柜是怎样按需建立的。',
    userCode: `const rawUser = { name: '小白', age: 18 }
const user = reactive(rawUser)

// 1. 在副作用中读取 user.name（触发 Proxy get）
effect(() => {
  console.log('你好，' + user.name)
})

// 2. 修改 user.name（触发 Proxy set）
user.name = '响应式大师'`,
    steps: [
      {
        id: 'ch1-a-1',
        title: '第 1 步：创建 Proxy 代理包装原始对象',
        phase: 'init',
        plainSummary: '调用 reactive(rawUser) 时，Vue 并不会遍历改写原对象的属性，而是给 rawUser 配备了一位“全权经纪人（ES6 Proxy）”。此时全局账本 targetMap 还是空的，零多余内存消耗！',
        technicalDetail: 'createReactiveObject() 检查目标是否为普通对象，创建 new Proxy(target, mutableHandlers) 并存入 reactiveMap 缓存（同一个原对象重复调用 reactive 会返回同一个 Proxy）。',
        activeSubStack: [],
        consoleOutput: [],
        userHighlightLines: [1, 2],
        nodes: [
          { id: 'raw', label: 'rawUser (原对象)', subLabel: "{ name: '小白', age: 18 }", kind: 'target', x: 130, y: 120, status: 'idle', details: { 类型: '普通 JS Object', 自身能力: '读写不会通知任何人' } },
          { id: 'proxy', label: 'user (Proxy 代理)', subLabel: 'BaseReactiveHandler', kind: 'target', x: 130, y: 265, status: 'active', badge: '拦截 get / set', details: { 拦截器: 'get / set / deleteProperty / has / ownKeys', 缓存表: 'reactiveMap.set(rawUser, proxy)' } },
          { id: 'wmap', label: 'targetMap (WeakMap)', subLabel: '全局弱引用总账本 (当前为空)', kind: 'target', x: 450, y: 120, status: 'idle', details: { 为什么用WeakMap: 'rawUser 无引用时自动被 GC 垃圾回收，绝不内存泄漏' } },
        ],
        edges: [
          { id: 'e-proxy-raw', from: 'proxy', to: 'raw', label: '代理委托 Reflect', flow: 'none' },
        ],
        engineFocus: {
          vue35: {
            file: 'repos/vue-3.5/packages/reactivity/src/reactive.ts',
            repoFileId: 'vue35-baseHandlers',
            code: `function createReactiveObject(target, isReadonly, baseHandlers) {
  const existingProxy = proxyMap.get(target)
  if (existingProxy) return existingProxy
  const proxy = new Proxy(target, baseHandlers)
  proxyMap.set(target, proxy)
  return proxy
}`,
            highlightLines: [4, 5, 6],
            note: 'Vue 3.5 使用 ES6 Proxy 惰性包裹原对象，只有后续真正读取某属性时才会建 Dep。',
          },
          vue36: {
            file: 'repos/vue-3.6/packages/reactivity/src/reactive.ts',
            repoFileId: 'vue36-dep',
            code: `function createReactiveObject(target, isReadonly, baseHandlers) {
  const existingProxy = proxyMap.get(target)
  if (existingProxy) return existingProxy
  const proxy = new Proxy(target, baseHandlers)
  proxyMap.set(target, proxy)
  return proxy
}`,
            highlightLines: [4, 5, 6],
            note: 'Vue 3.6 保持完全一致的 Proxy 创建流程，但下游的 Dep 已进化为轻量级 ReactiveNode。',
          },
          alien: {
            file: 'repos/alien-signals/src/index.ts',
            repoFileId: 'alien-index',
            code: `// alien-signals 是纯粹的细粒度 Signal 内核，不内置对象 Proxy！
// 若需管理多个字段，直接为每个字段创建独立 signal 函数闭包：
const userName = signal('小白')
const userAge = signal(18)`,
            highlightLines: [3, 4],
            note: 'alien-signals 专注于极致原子信号（Signal），无需 Proxy 和 WeakMap 查表开销！Vue 3.6 则在保留 Proxy 便利语法的同时接入了 alien 内核。',
          },
        },
      },
      {
        id: 'ch1-a-2',
        title: '第 2 步：启动副作用并拦截 user.name 读取',
        phase: 'track',
        plainSummary: 'effect 开始执行，先把自身挂到全局牌子 activeSub 上。接着执行到 user.name，立刻撞上 Proxy 的 get 拦截器！拦截器先用 Reflect.get 取出值 "小白"，然后呼叫 track(rawUser, "name")。',
        technicalDetail: 'BaseReactiveHandler.get() 使用 Reflect.get(target, key, receiver) 保证若属性本身是 getter，其内部 this 仍指向 Proxy user 而非 rawUser。随后调用 track(target, TrackOpTypes.GET, key)。',
        activeSubStack: ['renderEffect'],
        consoleOutput: [],
        userHighlightLines: [5, 6],
        nodes: [
          { id: 'raw', label: 'rawUser (原对象)', subLabel: "{ name: '小白', age: 18 }", kind: 'target', x: 120, y: 100, status: 'idle' },
          { id: 'proxy', label: 'user (Proxy)', subLabel: '触发 get(target, "name")', kind: 'target', x: 120, y: 245, status: 'tracking', badge: 'GET "name"' },
          { id: 'eff', label: 'effect (副作用)', subLabel: 'console.log(user.name)', kind: 'effect', x: 460, y: 280, status: 'active', flags: ['ACTIVE', 'WATCHING'], badge: '当前 activeSub' },
        ],
        edges: [
          { id: 'e-eff-proxy', from: 'eff', to: 'proxy', label: '读取 user.name', flow: 'track' },
          { id: 'e-proxy-raw', from: 'proxy', to: 'raw', label: 'Reflect.get() => "小白"', flow: 'none' },
        ],
        engineFocus: {
          vue35: {
            file: 'repos/vue-3.5/packages/reactivity/src/baseHandlers.ts',
            repoFileId: 'vue35-baseHandlers',
            code: `get(target: Target, key: string | symbol, receiver: object) {
  const res = Reflect.get(target, key, isRef(target) ? target : receiver)
  if (!isReadonly) {
    track(target, TrackOpTypes.GET, key)
  }
  if (isObject(res)) return reactive(res) // 深层对象懒代理
  return res
}`,
            highlightLines: [2, 4],
            note: 'Reflect.get 拿到属性值后调用 track(target, GET, "name") 开始建账登记。',
          },
          vue36: {
            file: 'repos/vue-3.6/packages/reactivity/src/baseHandlers.ts',
            repoFileId: 'vue36-dep',
            code: `get(target: Target, key: string | symbol, receiver: object) {
  const res = Reflect.get(target, key, isRef(target) ? target : receiver)
  if (!isReadonly) {
    track(target, TrackOpTypes.GET, key)
  }
  if (isObject(res)) return reactive(res)
  return res
}`,
            highlightLines: [2, 4],
            note: 'Vue 3.6 同样通过 Proxy get 拦截并进入 dep.ts 的 track()，准备与 activeSub 建立 Link。',
          },
          alien: {
            file: 'repos/alien-signals/src/index.ts',
            repoFileId: 'alien-index',
            code: `// 读取信号时直接调用无参函数 userName()：
function signalOper<T>(this: SignalNode<T>, ...value: [T]) {
  // 无参数代表读取 (GET)
  const sub = activeSub
  if (sub !== undefined) link(this, sub, cycle)
  return this.currentValue
}`,
            highlightLines: [4, 5, 6],
            note: 'alien-signals 不经过 WeakMap/Map 查找，信号闭包自身直接与 activeSub 建立 link！',
          },
        },
      },
      {
        id: 'ch1-a-3',
        title: '第 3 步：按需构建 WeakMap → Map → Dep 三级映射并连线',
        phase: 'track',
        plainSummary: 'track() 在全局账本里按图索骥：1️⃣ 在 targetMap 里为 rawUser 开一个专属抽屉 Map；2️⃣ 在 Map 里为属性 "name" 创建专属管家 Dep（注意：没被读过的 "age" 根本不会创建 Dep！）；3️⃣ 用双向链表节点 Link 把 Dep("name") 和当前 effect 绑在一起！',
        technicalDetail: 'targetMap.get(rawUser) -> depsMap.get("name") -> new Dep()。随后创建 Link 节点将 Dep.subs 与 Effect.deps 双向串联。函数首次输出 "你好，小白"，finally 中 activeSub 恢复为 undefined。',
        activeSubStack: [],
        consoleOutput: ['你好，小白'],
        userHighlightLines: [6, 7],
        nodes: [
          { id: 'wmap', label: '1. targetMap (WeakMap)', subLabel: 'key: rawUser 对象引用', kind: 'target', x: 115, y: 95, status: 'tracking' },
          { id: 'dmap', label: '2. depsMap (Map)', subLabel: '仅含 "name" (未读 age 不建)', kind: 'target', x: 365, y: 95, status: 'tracking' },
          { id: 'dep-name', label: '3. Dep ("name")', subLabel: "属性值: '小白'", kind: 'dep', x: 365, y: 245, status: 'tracking', version: 0, badge: '已绑定 Link' },
          { id: 'eff', label: 'effect (副作用)', subLabel: '依赖收集完毕', kind: 'effect', x: 625, y: 245, status: 'clean', flags: ['ACTIVE', 'WATCHING'] },
        ],
        edges: [
          { id: 'e-wm-dm', from: 'wmap', to: 'dmap', label: 'get(rawUser)', flow: 'track' },
          { id: 'e-dm-dep', from: 'dmap', to: 'dep-name', label: 'get("name")', flow: 'track' },
          { id: 'e-dep-eff', from: 'dep-name', to: 'eff', label: 'Link 双向连接', versionTag: 'v:0', flow: 'track' },
        ],
        engineFocus: {
          vue35: {
            file: 'repos/vue-3.5/packages/reactivity/src/dep.ts',
            repoFileId: 'vue35-dep',
            code: `export function track(target: object, type: TrackOpTypes, key: unknown) {
  if (shouldTrack && activeSub) {
    let depsMap = targetMap.get(target)
    if (!depsMap) targetMap.set(target, (depsMap = new Map()))
    let dep = depsMap.get(key)
    if (!dep) {
      depsMap.set(key, (dep = new Dep()))
      dep.map = depsMap; dep.key = key
    }
    dep.track() // 创建 Link(activeSub, dep)
  }
}`,
            highlightLines: [3, 4, 5, 6, 7, 10],
            note: 'Vue 3.5 的 Dep 记录了 map 和 key，当以后订阅数 sc 归零时能自动从 depsMap 删除自身。',
          },
          vue36: {
            file: 'repos/vue-3.6/packages/reactivity/src/dep.ts',
            repoFileId: 'vue36-dep',
            code: `export function track(target: object, type: TrackOpTypes, key: unknown) {
  if (activeSub !== undefined) {
    let depsMap = targetMap.get(target)
    if (!depsMap) targetMap.set(target, (depsMap = new Map()))
    let dep = depsMap.get(key)
    if (!dep) depsMap.set(key, (dep = new Dep(depsMap, key)))
    link(dep, activeSub) // 调用 system.ts 的统一 link()
  }
}`,
            highlightLines: [3, 4, 5, 6, 7],
            note: 'Vue 3.6 的 track() 更加精炼，直接把 Dep 实例（ReactiveNode）交给 system.ts 的 link() 连线！',
          },
          alien: {
            file: 'repos/alien-signals/src/system.ts',
            repoFileId: 'alien-system',
            code: `function link(dep: ReactiveNode, sub: ReactiveNode, version: number) {
  const newLink = sub.depsTail = dep.subsTail = {
    version, dep, sub,
    prevDep, nextDep, prevSub, nextSub: undefined,
  }
  if (prevDep !== undefined) prevDep.nextDep = newLink
  else sub.deps = newLink
  if (prevSub !== undefined) prevSub.nextSub = newLink
  else dep.subs = newLink
}`,
            highlightLines: [2, 3, 4, 7, 9],
            note: '在 alien-signals 中，SignalNode 直接通过四指针 Link 节点与 EffectNode 双向互指。',
          },
        },
      },
      {
        id: 'ch1-a-4',
        title: '第 4 步：修改 user.name 触发 Proxy set → 精准通知重跑',
        phase: 'trigger',
        plainSummary: '执行 user.name = "响应式大师"！Proxy 的 set 拦截器发现新值与旧值 "小白" 不同，先用 Reflect.set 改好原对象，再从三级账本中精准揪出 Dep("name")，顺着 Link 通知 effect 重新执行，控制台自动打印出新问候语！',
        technicalDetail: 'MutableReactiveHandler.set() 比较 hasChanged(value, oldValue) 为 true，调用 trigger(target, SET, "name", newValue, oldValue)。找到 depsMap.get("name") 后广播更新并重新执行 effect.fn()。',
        activeSubStack: ['renderEffect (重跑)'],
        consoleOutput: ['你好，小白', '你好，响应式大师'],
        userHighlightLines: [10],
        nodes: [
          { id: 'wmap', label: '1. targetMap (WeakMap)', subLabel: '查找到 rawUser', kind: 'target', x: 115, y: 95, status: 'idle' },
          { id: 'dmap', label: '2. depsMap (Map)', subLabel: '精准命中 key: "name"', kind: 'target', x: 365, y: 95, status: 'triggered' },
          { id: 'dep-name', label: '3. Dep ("name")', subLabel: "新值: '响应式大师'", kind: 'dep', x: 365, y: 245, status: 'triggered', version: 1, badge: 'SET 触发更新!' },
          { id: 'eff', label: 'effect (重新运行)', subLabel: '输出最新结果', kind: 'effect', x: 625, y: 245, status: 'active', flags: ['ACTIVE', 'DIRTY -> RUN'] },
        ],
        edges: [
          { id: 'e-wm-dm', from: 'wmap', to: 'dmap', label: 'get(rawUser)', flow: 'none' },
          { id: 'e-dm-dep', from: 'dmap', to: 'dep-name', label: 'get("name")', flow: 'trigger' },
          { id: 'e-dep-eff', from: 'dep-name', to: 'eff', label: '通知订阅者重跑!', versionTag: 'v:1', flow: 'trigger' },
        ],
        engineFocus: {
          vue35: {
            file: 'repos/vue-3.5/packages/reactivity/src/dep.ts',
            repoFileId: 'vue35-dep',
            code: `// Proxy set 确认 hasChanged(value, oldValue) 后调用 trigger:
const depsMap = targetMap.get(target)
if (!depsMap) return
startBatch()
run(depsMap.get(key)) // dep.version++ -> dep.notify()
endBatch()            // 冲刷 batchedSub 链表，触发 effect.runIfDirty()`,
            highlightLines: [5, 6],
            note: 'Vue 3.5 将 dep.version 从 0 递增为 1，批量结束时 isDirty 发现 link.version(0) !== dep.version(1)，执行重跑！',
          },
          vue36: {
            file: 'repos/vue-3.6/packages/reactivity/src/dep.ts',
            repoFileId: 'vue36-dep',
            code: `const run = (dep: ReactiveNode | undefined) => {
  if (dep !== undefined && dep.subs !== undefined) {
    propagate(dep.subs)        // 推入 notifyBuffer 队列
    shallowPropagate(dep.subs) // 将直接订阅者标为 Dirty
  }
}
startBatch(); run(depsMap.get(key)); endBatch() // endBatch 调用 flush()`,
            highlightLines: [3, 4, 7],
            note: 'Vue 3.6 调用 propagate + shallowPropagate 将直接订阅的 effect 标为 Dirty，endBatch() 立即 flush 执行！',
          },
          alien: {
            file: 'repos/alien-signals/src/index.ts',
            repoFileId: 'alien-index',
            code: `// 带参数调用 userName('响应式大师') 即为写入 (SET):
if (this.pendingValue !== (this.pendingValue = value[0])) {
  this.flags = ReactiveFlags.Mutable | ReactiveFlags.Dirty
  const subs = this.subs
  if (subs !== undefined) {
    propagate(subs, !!runDepth)
    if (!batchDepth) flush()
  }
}`,
            highlightLines: [2, 3, 6, 7],
            note: 'alien-signals 比较 pendingValue 变化后直接标记 Dirty，调用 propagate 并 flush 执行队列中的 Effect！',
          },
        },
      },
    ],
  },
  {
    id: 'ch1-ref-vs-signal',
    title: '场景 B：为什么原始值要用 ref(.value)？3.5 与 3.6 的内存大瘦身',
    badge: '3.6 架构进化',
    description: '对比 Vue 3.5 的 RefImpl（额外持有 new Dep）与 Vue 3.6 / alien-signals 的内联 ReactiveNode（零额外对象分配）！',
    userCode: `const count = ref(10)

effect(() => {
  // 读取 .value 触发 getter
  console.log('计数:', count.value)
})

// 修改 .value 触发 setter
count.value = 20`,
    steps: [
      {
        id: 'ch1-b-1',
        title: '第 1 步：创建 ref(10) —— 切换上方引擎标签看底层内存结构差异！',
        phase: 'init',
        plainSummary: '因为 JS 的 Proxy 无法拦截数字 10，ref(10) 创建了一个带 get value() 和 set value() 感应门的包装盒对象 RefImpl。请点击切换【Vue 3.5】与【Vue 3.6】观察图表的惊人变化：3.5 要创建两个对象（RefImpl + Dep），而 3.6 合二为一只需一个对象！',
        technicalDetail: 'Vue 3.5 中 RefImpl 构造函数会执行 dep: Dep = new Dep()，每个 ref 实例附带一个额外的 Dep 对象开销；Vue 3.6 中 RefImpl implements ReactiveNode，自身直接内联 subs 和 subsTail 字段，减少 50% 对象分配！',
        activeSubStack: [],
        consoleOutput: [],
        userHighlightLines: [1],
        nodes: [
          { id: 'ref-node', label: 'RefImpl (ReactiveNode)', subLabel: '_value: 10 | subs: undefined', kind: 'dep', x: 370, y: 185, status: 'active', flags: ['Mutable'], badge: 'Vue 3.6 单对象内联!', details: { 内存优势: '自身即是 ReactiveNode，省去了额外 new Dep() 实例！', _value: '10' } },
        ],
        edges: [],
        engineGraphOverrides: {
          vue35: {
            nodes: [
              { id: 'ref-box', label: 'RefImpl 实例 (外壳)', subLabel: '_value: 10 | _rawValue: 10', kind: 'target', x: 220, y: 185, status: 'active', badge: '对象 #1' },
              { id: 'ref-dep', label: 'this.dep (new Dep)', subLabel: 'version: 0 | sc: 0 | subs: undefined', kind: 'dep', x: 510, y: 185, status: 'idle', version: 0, badge: '额外对象 #2' },
            ],
            edges: [
              { id: 'e-ref-dep', from: 'ref-box', to: 'ref-dep', label: '持有独立 Dep 实例', flow: 'none' },
            ],
          },
          alien: {
            nodes: [
              { id: 'sig-node', label: 'SignalNode + bound 函数', subLabel: 'currentValue: 10 | pendingValue: 10', kind: 'dep', x: 370, y: 185, status: 'active', flags: ['Mutable'], badge: 'count() 闭包读写' },
            ],
            edges: [],
          },
        },
        engineFocus: {
          vue35: {
            file: 'repos/vue-3.5/packages/reactivity/src/ref.ts',
            repoFileId: 'vue35-ref',
            code: `class RefImpl<T = any> {
  _value: T
  private _rawValue: T
  dep: Dep = new Dep() // <-- 每个 ref 都要额外创建一个 Dep 实例

  constructor(value: T, isShallow: boolean) {
    this._rawValue = isShallow ? value : toRaw(value)
    this._value = isShallow ? value : toReactive(value)
  }
}`,
            highlightLines: [4, 7, 8],
            note: 'Vue 3.5 中创建 10 万个 ref 会分配 10 万个 RefImpl + 10 万个 Dep = 20 万个对象。',
          },
          vue36: {
            file: 'repos/vue-3.6/packages/reactivity/src/ref.ts',
            repoFileId: 'vue36-ref',
            code: `class RefImpl<T = any> implements ReactiveNode {
  subs: Link | undefined = undefined     // <-- 直接内联订阅链表头
  subsTail: Link | undefined = undefined // <-- 直接内联订阅链表尾
  flags: ReactiveFlags = ReactiveFlags.Mutable
  _value: T
  // 彻底消灭了 new Dep()！get dep() 直接 return this
}`,
            highlightLines: [1, 2, 3, 4],
            note: 'Vue 3.6 让 RefImpl 直接实现 ReactiveNode，创建 10 万个 ref 少分配 10 万个对象，GC 压力骤降！',
          },
          alien: {
            file: 'repos/alien-signals/src/index.ts',
            repoFileId: 'alien-index',
            code: `export function signal<T>(initialValue?: T) {
  return signalOper.bind({
    currentValue: initialValue,
    pendingValue: initialValue,
    subs: undefined,
    subsTail: undefined,
    flags: ReactiveFlags.Mutable,
  })
}`,
            highlightLines: [2, 3, 4, 5, 6, 7],
            note: 'alien-signals 用 signalOper.bind(plainObject) 创建信号，甚至不需要 .value 属性名，直接 count() 读取！',
          },
        },
      },
      {
        id: 'ch1-b-2',
        title: '第 2 步：读取 count.value 触发 get 访问器 → 直接建立 Link',
        phase: 'track',
        plainSummary: 'effect 运行时读取 count.value，立刻触发 RefImpl 的 get value() 函数！因为不需要像 reactive 对象那样去 WeakMap 和 Map 里查两层表，Ref 的依赖收集速度比 Proxy 对象还要快！',
        technicalDetail: 'get value() 直接将自身（3.6）或 this.dep（3.5）与全局 activeSub 通过 Link 节点相连，O(1) 一步到位，零哈希表查询！',
        activeSubStack: ['countEffect'],
        consoleOutput: ['计数: 10'],
        userHighlightLines: [3, 5],
        nodes: [
          { id: 'ref-node', label: 'count (RefImpl)', subLabel: '_value: 10 (GET .value)', kind: 'dep', x: 210, y: 185, status: 'tracking', flags: ['Mutable'], badge: 'O(1) 直连，免查表!' },
          { id: 'eff', label: 'effect (副作用)', subLabel: 'console.log(count.value)', kind: 'effect', x: 540, y: 185, status: 'active', flags: ['Watching'], badge: 'activeSub' },
        ],
        edges: [
          { id: 'e-r-e', from: 'ref-node', to: 'eff', label: 'link(count, effect)', flow: 'track' },
        ],
        engineGraphOverrides: {
          vue35: {
            nodes: [
              { id: 'ref-box', label: 'count (RefImpl)', subLabel: 'get value() -> this.dep.track()', kind: 'target', x: 135, y: 185, status: 'tracking' },
              { id: 'ref-dep', label: 'count.dep (Dep)', subLabel: 'version: 0 | sc: 1', kind: 'dep', x: 375, y: 185, status: 'tracking', version: 0 },
              { id: 'eff', label: 'effect', subLabel: 'activeSub', kind: 'effect', x: 615, y: 185, status: 'active', flags: ['ACTIVE', 'TRACKING'] },
            ],
            edges: [
              { id: 'e1', from: 'ref-box', to: 'ref-dep', label: 'this.dep.track()', flow: 'track' },
              { id: 'e2', from: 'ref-dep', to: 'eff', label: 'Link (v:0)', versionTag: 'v:0', flow: 'track' },
            ],
          },
        },
        engineFocus: {
          vue35: {
            file: 'repos/vue-3.5/packages/reactivity/src/ref.ts',
            repoFileId: 'vue35-ref',
            code: `get value() {
  this.dep.track()
  return this._value
}`,
            highlightLines: [2, 3],
            note: 'Vue 3.5 委托内部的 this.dep.track() 建立 Link，无需经过 targetMap。',
          },
          vue36: {
            file: 'repos/vue-3.6/packages/reactivity/src/ref.ts',
            repoFileId: 'vue36-ref',
            code: `get value(): T {
  if (activeSub !== undefined) {
    link(this, activeSub) // 直接将 RefImpl 自身与 activeSub 连线！
  }
  if (this.flags & ReactiveFlags.Dirty && this.update()) {
    if (this.subs !== undefined) shallowPropagate(this.subs)
  }
  return this._value
}`,
            highlightLines: [2, 3, 8],
            note: 'Vue 3.6 直接调用 link(this, activeSub)，连 this.dep 这层属性跳转都省了！',
          },
          alien: {
            file: 'repos/alien-signals/src/index.ts',
            repoFileId: 'alien-index',
            code: `// count() 无参读取：
if (this.flags & ReactiveFlags.Dirty) {
  if (updateSignal(this) && this.subs !== undefined) {
    shallowPropagate(this.subs)
  }
}
if (activeSub !== undefined) link(this, activeSub, cycle)
return this.currentValue`,
            highlightLines: [7, 8],
            note: 'alien-signals 检查若有 activeSub 直接 link(this, activeSub, cycle) 并返回 currentValue。',
          },
        },
      },
      {
        id: 'ch1-b-3',
        title: '第 3 步：赋值 count.value = 20 触发 set 访问器 → Object.is 校验并更新',
        phase: 'trigger',
        plainSummary: '执行 count.value = 20 触发 set value(20)。引擎先用 Object.is 判断 20 和旧值 10 确实不相等（如果相等会直接忽略不触发！），随后更新内部 _value 并顺着 subs 链表唤醒 effect 输出 "计数: 20"！',
        technicalDetail: 'hasChanged(newValue, oldValue) 使用 !Object.is(value, oldValue)（能正确处理 NaN === NaN 不重复触发，以及 +0 与 -0）。值变更后在 3.6 中标记 Dirty -> propagate(subs) -> flush() 重跑 effect。',
        activeSubStack: [],
        consoleOutput: ['计数: 10', '计数: 20'],
        userHighlightLines: [9],
        nodes: [
          { id: 'ref-node', label: 'count (RefImpl)', subLabel: '_value: 20 (SET .value)', kind: 'dep', x: 210, y: 185, status: 'triggered', flags: ['Mutable'], badge: '10 → 20 已变更' },
          { id: 'eff', label: 'effect (已重跑)', subLabel: '输出: 计数: 20', kind: 'effect', x: 540, y: 185, status: 'clean', flags: ['Watching'] },
        ],
        edges: [
          { id: 'e-r-e', from: 'ref-node', to: 'eff', label: 'propagate() -> flush()', flow: 'trigger' },
        ],
        engineFocus: {
          vue35: {
            file: 'repos/vue-3.5/packages/reactivity/src/ref.ts',
            repoFileId: 'vue35-ref',
            code: `set value(newValue) {
  const oldValue = this._rawValue
  newValue = this.__v_isShallow ? newValue : toRaw(newValue)
  if (hasChanged(newValue, oldValue)) {
    this._rawValue = newValue
    this._value = toReactive(newValue)
    this.dep.trigger() // version++ 并通知订阅者
  }
}`,
            highlightLines: [4, 5, 6, 7],
            note: 'hasChanged 确保赋相同值（count.value = 10）绝不会浪费性能触发重跑。',
          },
          vue36: {
            file: 'repos/vue-3.6/packages/reactivity/src/ref.ts',
            repoFileId: 'vue36-ref',
            code: `set value(newValue) {
  const oldValue = this._rawValue
  newValue = useDirectValue ? newValue : toRaw(newValue)
  if (hasChanged(newValue, oldValue)) {
    this.flags |= ReactiveFlags.Dirty
    this._rawValue = newValue
    this._value = this._wrap ? this._wrap(newValue) : newValue
    if (this.subs !== undefined) {
      propagate(this.subs)
      if (!batchDepth) flush()
    }
  }
}`,
            highlightLines: [4, 5, 8, 9, 10],
            note: 'Vue 3.6 标记 Dirty 后直接调用 propagate(this.subs) + flush() 驱动下游更新！',
          },
          alien: {
            file: 'repos/alien-signals/src/index.ts',
            repoFileId: 'alien-index',
            code: `// count(20) 写入新值到 pendingValue：
if (this.pendingValue !== (this.pendingValue = value[0])) {
  this.flags = ReactiveFlags.Mutable | ReactiveFlags.Dirty
  if (this.subs !== undefined) {
    propagate(this.subs, !!runDepth)
    if (!batchDepth) flush()
  }
}`,
            highlightLines: [2, 3, 5, 6],
            note: 'alien-signals 甚至把新值暂存在 pendingValue，直到下次被真正读取或 checkDirty 时才通过 updateSignal 同步给 currentValue！',
          },
        },
      },
    ],
  },
]

// ============================================================================
// CHAPTER 2: 副作用函数、双向链表依赖收集 (Track) 与派发更新 (Trigger)
// ============================================================================
export const CH2_SCENARIOS: ScenarioLab[] = [
  {
    id: 'ch2-doubly-linked-closed-loop',
    title: '多对多双向十字链表（Link）完整闭环拆解',
    badge: '核心闭环',
    description: '一步步看清一个 Effect 同时读取两个数据（price 与 quantity）时，四指针双向十字链表是如何像拉链一样严丝合缝扣上的！',
    userCode: `const price = ref(25)
const quantity = ref(2)
let total = 0

effect(() => {
  // 依次读取 price 和 quantity
  total = price.value * quantity.value
  console.log('总价:', total)
})

// 修改单价，观察自动更新闭环
price.value = 30`,
    steps: [
      {
        id: 'ch2-1',
        title: '第 1 步：初始化两个数据源 price(25) 与 quantity(2)',
        phase: 'init',
        plainSummary: '我们先准备了单价 price = 25 和数量 quantity = 2 两个响应式数据源。此时还没有任何副作用函数运行，它们的订阅者链表（subs）都是空的，全局指针 activeSub 也是空的。',
        technicalDetail: '创建两个独立的响应式源节点，subs = undefined, subsTail = undefined。全局变量 activeSub = undefined。',
        activeSubStack: [],
        consoleOutput: [],
        userHighlightLines: [1, 2, 3],
        nodes: [
          { id: 'price', label: 'price (单价)', subLabel: 'value: 25 | subs: 空', kind: 'dep', x: 165, y: 120, status: 'idle', value: '25' },
          { id: 'qty', label: 'quantity (数量)', subLabel: 'value: 2 | subs: 空', kind: 'dep', x: 165, y: 280, status: 'idle', value: '2' },
          { id: 'total-box', label: '外部变量 total', subLabel: 'total = 0', kind: 'queue', x: 545, y: 200, status: 'idle' },
        ],
        edges: [],
        engineFocus: {
          vue35: {
            file: 'repos/vue-3.5/packages/reactivity/src/effect.ts',
            repoFileId: 'vue35-effect',
            code: `export let activeSub: Subscriber | undefined = undefined
// price.dep.subs = undefined
// quantity.dep.subs = undefined`,
            highlightLines: [1],
            note: 'Vue 3.5 全局维护 activeSub 指针，初始为 undefined。',
          },
          vue36: {
            file: 'repos/vue-3.6/packages/reactivity/src/system.ts',
            repoFileId: 'vue36-system',
            code: `export let activeSub: ReactiveNode | undefined = undefined
// price.subs = price.subsTail = undefined
// quantity.subs = quantity.subsTail = undefined`,
            highlightLines: [1],
            note: 'Vue 3.6 在 system.ts 中维护全局 activeSub 指针。',
          },
          alien: {
            file: 'repos/alien-signals/src/index.ts',
            repoFileId: 'alien-index',
            code: `let activeSub: ReactiveNode | undefined = undefined
const price = signal(25)
const quantity = signal(2)`,
            highlightLines: [1, 2, 3],
            note: 'alien-signals 同样通过模块级变量 activeSub 追踪当前运行节点。',
          },
        },
      },
      {
        id: 'ch2-2',
        title: '第 2 步：创建 ReactiveEffect 并挂牌上岗（activeSub = effect）',
        phase: 'track',
        plainSummary: '调用 effect(fn) 时，引擎创建了 ReactiveEffect 实例，并在真正执行你的函数之前，郑重地把全局号码牌 activeSub 指向这个 effect：“接下来谁被读取，都记在我账上！”',
        technicalDetail: 'new ReactiveEffect(fn) 立即调用 e.run()。run() 保存旧的 prevSub（undefined），将 activeSub 设为当前 effect 实例，并开启 RecursedCheck / RUNNING 标志位防止死循环自触发。',
        activeSubStack: ['totalEffect'],
        consoleOutput: [],
        userHighlightLines: [5],
        nodes: [
          { id: 'price', label: 'price (单价)', subLabel: 'value: 25', kind: 'dep', x: 160, y: 120, status: 'idle' },
          { id: 'qty', label: 'quantity (数量)', subLabel: 'value: 2', kind: 'dep', x: 160, y: 280, status: 'idle' },
          { id: 'eff', label: 'totalEffect', subLabel: 'deps: 空 | depsTail: 空', kind: 'effect', x: 540, y: 200, status: 'active', flags: ['Watching', 'RecursedCheck'], badge: '★ 当前 activeSub' },
        ],
        edges: [],
        engineFocus: {
          vue35: {
            file: 'repos/vue-3.5/packages/reactivity/src/effect.ts',
            repoFileId: 'vue35-effect',
            code: `run(): T {
  this.flags |= EffectFlags.RUNNING
  cleanupEffect(this)
  prepareDeps(this)
  const prevEffect = activeSub
  activeSub = this // <-- 挂牌上岗！
  try { return this.fn() }
  finally { ... }
}`,
            highlightLines: [5, 6, 7],
            note: 'Vue 3.5 设置 RUNNING 标志并将 activeSub = this，随后进入 this.fn()。',
          },
          vue36: {
            file: 'repos/vue-3.6/packages/reactivity/src/effect.ts',
            repoFileId: 'vue36-effect',
            code: `run(): T {
  cleanup(this)
  const prevSub = startTracking(this) // ++globalVersion, activeSub = this
  try {
    return this.fn()
  } finally {
    endTracking(this, prevSub)
  }
}`,
            highlightLines: [3, 5],
            note: 'Vue 3.6 调用 startTracking(this) 将 activeSub 设为当前 effect，准备构建依赖链表。',
          },
          alien: {
            file: 'repos/alien-signals/src/index.ts',
            repoFileId: 'alien-index',
            code: `export function effect(fn: () => void) {
  const e: EffectNode = {
    fn, cleanup: undefined, deps: undefined, depsTail: undefined,
    flags: ReactiveFlags.Watching | ReactiveFlags.RecursedCheck,
  }
  const prevSub = setActiveSub(e) // activeSub = e
  try { e.cleanup = e.fn() } finally { activeSub = prevSub }
}`,
            highlightLines: [6, 7],
            note: 'alien-signals 创建 EffectNode 字面量并调用 setActiveSub(e) 立即运行首次收集。',
          },
        },
      },
      {
        id: 'ch2-3',
        title: '第 3 步：读取 price.value → 创建第 1 个双向链表节点 Link #1',
        phase: 'track',
        plainSummary: '表达式先算左边的 price.value（得到 25）。price 抬头一看：当前 activeSub 是 totalEffect！于是创建桥梁节点 Link #1：横向放进 totalEffect 的依赖清单头（deps），纵向放进 price 的粉丝清单头（subs）。',
        technicalDetail: 'link(price, totalEffect) 创建 Link #1：{ dep: price, sub: totalEffect }。此时 totalEffect.deps = totalEffect.depsTail = Link#1；price.subs = price.subsTail = Link#1。',
        activeSubStack: ['totalEffect'],
        consoleOutput: [],
        userHighlightLines: [7],
        nodes: [
          { id: 'price', label: 'price (单价: 25)', subLabel: 'subs ──▶ Link #1', kind: 'dep', x: 150, y: 120, status: 'tracking', badge: '1. 读取触发 track' },
          { id: 'link1', label: 'Link #1 (桥梁节点)', subLabel: 'dep: price ↔ sub: effect', kind: 'target', x: 365, y: 135, status: 'tracking', details: { prevDep: 'undefined', nextDep: 'undefined', prevSub: 'undefined', nextSub: 'undefined' } },
          { id: 'qty', label: 'quantity (数量: 2)', subLabel: 'subs: 空 (尚未读取)', kind: 'dep', x: 150, y: 285, status: 'idle' },
          { id: 'eff', label: 'totalEffect', subLabel: 'deps: Link#1 | depsTail: Link#1', kind: 'effect', x: 590, y: 200, status: 'active', flags: ['Watching', 'RecursedCheck'], badge: 'activeSub' },
        ],
        edges: [
          { id: 'e-p-l1', from: 'price', to: 'link1', label: 'price.subs', flow: 'track' },
          { id: 'e-l1-eff', from: 'link1', to: 'eff', label: 'effect.deps (头&尾)', isCursorTail: true, flow: 'track' },
        ],
        engineFocus: {
          vue35: {
            file: 'repos/vue-3.5/packages/reactivity/src/dep.ts',
            repoFileId: 'vue35-dep',
            code: `link = this.activeLink = new Link(activeSub, this)
if (!activeSub.deps) {
  activeSub.deps = activeSub.depsTail = link // 成为首个依赖节点
}
addSub(link) // price.dep.subs = link`,
            highlightLines: [1, 2, 3, 5],
            note: 'Link #1 既是 activeSub.deps 链表的头和尾，也是 price.dep.subs 的尾指针。',
          },
          vue36: {
            file: 'repos/vue-3.6/packages/reactivity/src/system.ts',
            repoFileId: 'vue36-system',
            code: `const newLink = (sub.depsTail = dep.subsTail = {
  version: globalVersion, dep, sub,
  prevDep: undefined, nextDep: undefined,
  prevSub: undefined, nextSub: undefined,
})
sub.deps = newLink
dep.subs = newLink`,
            highlightLines: [1, 6, 7],
            note: '在 system.ts 中用纯对象字面量创建 Link #1（比 class 实例更快），同时更新 sub.deps 和 dep.subs。',
          },
          alien: {
            file: 'repos/alien-signals/src/system.ts',
            repoFileId: 'alien-system',
            code: `const newLink = sub.depsTail = dep.subsTail = {
  version, dep, sub, prevDep, nextDep, prevSub, nextSub: undefined,
}
sub.deps = newLink
dep.subs = newLink`,
            highlightLines: [1, 4, 5],
            note: '完全相同的 O(1) 头尾指针直连。',
          },
        },
      },
      {
        id: 'ch2-4',
        title: '第 4 步：读取 quantity.value → 创建 Link #2 串成双向依赖链，首次运行结束',
        phase: 'track',
        plainSummary: '接着算乘号右边的 quantity.value（得到 2），创建桥梁节点 Link #2！看图中间：Link #1 和 Link #2 用 nextDep / prevDep 首尾相扣，让 totalEffect 清楚记得“我依次依赖了 price 和 quantity”！算出 25 * 2 = 50 后，activeSub 牌子摘下归零。',
        technicalDetail: 'Link#1.nextDep = Link#2，Link#2.prevDep = Link#1，totalEffect.depsTail 移至 Link#2。finally 块执行 endTracking()，将 activeSub 恢复为 undefined。控制台打印 "总价: 50"。',
        activeSubStack: [],
        consoleOutput: ['总价: 50'],
        userHighlightLines: [7, 8, 9],
        nodes: [
          { id: 'price', label: 'price (25)', subLabel: 'subs ──▶ Link #1', kind: 'dep', x: 140, y: 115, status: 'clean' },
          { id: 'link1', label: 'Link #1', subLabel: 'nextDep ──▶ Link #2', kind: 'target', x: 365, y: 115, status: 'clean' },
          { id: 'qty', label: 'quantity (2)', subLabel: 'subs ──▶ Link #2', kind: 'dep', x: 140, y: 285, status: 'tracking' },
          { id: 'link2', label: 'Link #2', subLabel: 'prevDep ──▶ Link #1', kind: 'target', x: 365, y: 285, status: 'tracking' },
          { id: 'eff', label: 'totalEffect (总价: 50)', subLabel: 'deps: Link#1 → Link#2 (Tail)', kind: 'effect', x: 610, y: 200, status: 'clean', flags: ['Watching'] },
        ],
        edges: [
          { id: 'e-p-l1', from: 'price', to: 'link1', label: 'subs', flow: 'none' },
          { id: 'e-q-l2', from: 'qty', to: 'link2', label: 'subs', flow: 'track' },
          { id: 'e-l1-l2', from: 'link1', to: 'link2', label: 'nextDep ⇅ prevDep', flow: 'track' },
          { id: 'e-l1-eff', from: 'link1', to: 'eff', label: 'deps (Head)', flow: 'none' },
          { id: 'e-l2-eff', from: 'link2', to: 'eff', label: 'depsTail', isCursorTail: true, flow: 'track' },
        ],
        engineFocus: {
          vue35: {
            file: 'repos/vue-3.5/packages/reactivity/src/dep.ts',
            repoFileId: 'vue35-dep',
            code: `} else {
  link.prevDep = activeSub.depsTail      // Link#2.prevDep = Link#1
  activeSub.depsTail!.nextDep = link     // Link#1.nextDep = Link#2
  activeSub.depsTail = link              // 尾指针推进到 Link#2
}`,
            highlightLines: [2, 3, 4],
            note: 'Link #1 与 Link #2 通过 prevDep / nextDep 构成有序双向链表，严格保持访问顺序！',
          },
          vue36: {
            file: 'repos/vue-3.6/packages/reactivity/src/system.ts',
            repoFileId: 'vue36-system',
            code: `const prevDep = sub.depsTail // 拿到刚才的 Link#1
const newLink = (sub.depsTail = dep.subsTail = {
  version: globalVersion, dep, sub, prevDep, ...
})
if (prevDep !== undefined) {
  prevDep.nextDep = newLink  // Link#1.nextDep = Link#2
}`,
            highlightLines: [1, 2, 6],
            note: 'sub.depsTail 就像一个游标指针，随着读取顺序一步步向链表尾部推进！',
          },
          alien: {
            file: 'repos/alien-signals/src/system.ts',
            repoFileId: 'alien-system',
            code: `if (prevDep !== undefined) {
  prevDep.nextDep = newLink // Link#1 <-> Link#2 双向挂接完成
} else {
  sub.deps = newLink
}`,
            highlightLines: [1, 2],
            note: '十字双向链表构建完成，整个过程零数组分配、零 Set 哈希开销。',
          },
        },
      },
      {
        id: 'ch2-5',
        title: '第 5 步：修改 price.value = 30 → 沿 Link #1 广播触发重跑并零分配复用链表！',
        phase: 'trigger',
        plainSummary: '单价涨到 30 了！price 顺着自己的 subs 找到 Link #1，一眼定位到 totalEffect 并唤醒它重跑。更妙的是：totalEffect 重跑依次再读 price 和 quantity 时，发现 Link #1 和 Link #2 已经躺在链表上了，直接原地复用，连 1 个字节的新内存都不用申请，瞬间算出最新总价 60！',
        technicalDetail: 'price setter 调用 propagate(price.subs) 将 totalEffect 标为 Dirty 并调用 flush() -> effect.run()。重跑时 link() 命中已有的 nextDep 节点直接推进 depsTail 复用，计算 30 * 2 = 60！',
        activeSubStack: [],
        consoleOutput: ['总价: 50', '总价: 60'],
        userHighlightLines: [12],
        nodes: [
          { id: 'price', label: 'price (30)', subLabel: '单价变更 25 → 30', kind: 'dep', x: 140, y: 115, status: 'triggered', badge: '触发源' },
          { id: 'link1', label: 'Link #1 (原地复用)', subLabel: '零新内存分配 ✓', kind: 'target', x: 365, y: 115, status: 'triggered' },
          { id: 'qty', label: 'quantity (2)', subLabel: '未变更，读取复用', kind: 'dep', x: 140, y: 285, status: 'clean' },
          { id: 'link2', label: 'Link #2 (原地复用)', subLabel: '零新内存分配 ✓', kind: 'target', x: 365, y: 285, status: 'clean' },
          { id: 'eff', label: 'totalEffect (总价: 60)', subLabel: '重算 30 * 2 = 60', kind: 'effect', x: 610, y: 200, status: 'active', flags: ['Watching'], badge: '已自动同步!' },
        ],
        edges: [
          { id: 'e-p-l1', from: 'price', to: 'link1', label: '1. propagate 推送', flow: 'trigger' },
          { id: 'e-l1-eff', from: 'link1', to: 'eff', label: '2. 唤醒重跑', flow: 'trigger' },
          { id: 'e-q-l2', from: 'qty', to: 'link2', label: '复用旧连线', flow: 'reuse' },
          { id: 'e-l1-l2', from: 'link1', to: 'link2', label: 'nextDep 复用', flow: 'reuse' },
          { id: 'e-l2-eff', from: 'link2', to: 'eff', label: 'depsTail', isCursorTail: true, flow: 'reuse' },
        ],
        engineFocus: {
          vue35: {
            file: 'repos/vue-3.5/packages/reactivity/src/dep.ts',
            repoFileId: 'vue35-dep',
            code: `// 重跑时 dep.track() 发现 activeLink 已存在且 version === -1：
} else if (link.version === -1) {
  // 直接同步最新版本号复用，绝不 new Link()！
  link.version = this.version
}`,
            highlightLines: [2, 4],
            note: 'Vue 3.5 利用 prepareDeps 预置的 activeLink 和 version === -1 实现原地 Link 复用。',
          },
          vue36: {
            file: 'repos/vue-3.6/packages/reactivity/src/system.ts',
            repoFileId: 'vue36-system',
            code: `// 重跑时 startTracking 仅把 sub.depsTail = undefined：
const nextDep = prevDep !== undefined ? prevDep.nextDep : sub.deps
if (nextDep !== undefined && nextDep.dep === dep) {
  nextDep.version = globalVersion
  sub.depsTail = nextDep // <-- 顺序完全一致，移动游标直接返回！
  return
}`,
            highlightLines: [2, 3, 4, 5, 6],
            note: '这就是 alien-signals / Vue 3.6 最惊艳的快路径：只要重跑访问依赖顺序不变，连遍历置 -1 都不需要，每次只对比下一个节点并推进游标即可！',
          },
          alien: {
            file: 'repos/alien-signals/src/system.ts',
            repoFileId: 'alien-system',
            code: `const nextDep = prevDep !== undefined ? prevDep.nextDep : sub.deps
if (nextDep !== undefined && nextDep.dep === dep) {
  nextDep.version = version
  sub.depsTail = nextDep // O(1) 游标命中直接复用！
  return
}`,
            highlightLines: [1, 2, 3, 4, 5],
            note: '稳态重渲染（99% 的组件更新场景）仅需几次指针比较，吞吐量达到极致。',
          },
        },
      },
    ],
  },
]

// ============================================================================
// CHAPTER 3: 分支切换与依赖清理 (Branch Switching: version=-1 vs depsTail 游标截断)
// ============================================================================
export const CH3_SCENARIOS: ScenarioLab[] = [
  {
    id: 'ch3-branch-cleanup',
    title: '三元表达式分支切换：3.5 (version=-1 标记法) vs 3.6/alien (depsTail 游标截断法)',
    badge: '必考精髓',
    description: '当 ok 从 true 变为 false 后，为什么必须斩断 msg 的旧订阅？切换上方 3.5 与 3.6 标签，直观对比两代精妙绝伦的链表清理算法！',
    userCode: `const ok = ref(true)
const msg = ref('敏感机密内容')

effect(() => {
  // 当 ok 为 false 时，根本不会读取 msg.value！
  const text = ok.value ? msg.value : '【内容已隐藏】'
  console.log('页面渲染:', text)
})

// 1. 切换分支：隐藏内容
ok.value = false

// 2. 此时修改 msg，effect 绝不应该再被无辜触发！
msg.value = '修改机密内容'`,
    steps: [
      {
        id: 'ch3-1',
        title: '第 1 步：初始 ok = true，走真分支 → 同时订阅 ok 和 msg',
        phase: 'track',
        plainSummary: '首次运行 effect 时，ok.value 是 true，所以三元表达式接着读取了 msg.value。结果：effect 的依赖链上先后串起了两条连线：Link#1(ok) → Link#2(msg)。',
        technicalDetail: '首次执行完后，effect.deps 指向 Link#1(ok)，Link#1.nextDep 指向 Link#2(msg)，effect.depsTail 指向 Link#2(msg)。ok 和 msg 的 subs 链表中均登记了该 effect。',
        activeSubStack: [],
        consoleOutput: ['页面渲染: 敏感机密内容'],
        userHighlightLines: [5, 6, 7],
        nodes: [
          { id: 'ok', label: 'ok (开关)', subLabel: 'value: true', kind: 'dep', x: 145, y: 115, status: 'clean' },
          { id: 'msg', label: 'msg (消息)', subLabel: "value: '敏感机密内容'", kind: 'dep', x: 145, y: 285, status: 'clean' },
          { id: 'eff', label: 'branchEffect', subLabel: '依赖链: [ ok ──▶ msg ]', kind: 'effect', x: 560, y: 200, status: 'clean', flags: ['Watching'], badge: '当前拥有 2 个依赖' },
        ],
        edges: [
          { id: 'e-ok', from: 'ok', to: 'eff', label: 'Link #1 (Head)', versionTag: 'v:0', flow: 'track' },
          { id: 'e-msg', from: 'msg', to: 'eff', label: 'Link #2 (Tail)', versionTag: 'v:0', isCursorTail: true, flow: 'track' },
        ],
        engineFocus: {
          vue35: {
            file: 'repos/vue-3.5/packages/reactivity/src/dep.ts',
            repoFileId: 'vue35-dep',
            code: `// 首次执行后 effect 的依赖双向链表：
// effect.deps -> Link#1(dep: ok, version: 0)
//                  ↓ nextDep
// effect.depsTail -> Link#2(dep: msg, version: 0)`,
            highlightLines: [2, 4],
            note: 'Vue 3.5 中两条 Link 的 version 均等于各自 dep 的初始版本号 0。',
          },
          vue36: {
            file: 'repos/vue-3.6/packages/reactivity/src/system.ts',
            repoFileId: 'vue36-system',
            code: `// 首次执行后 effect 的依赖双向链表：
// effect.deps     -> Link#1(dep: ok)
//                      ↓ nextDep
// effect.depsTail -> Link#2(dep: msg)`,
            highlightLines: [2, 4],
            note: 'Vue 3.6 中 deps 指向 Link#1，depsTail 指向末尾的 Link#2。',
          },
          alien: {
            file: 'repos/alien-signals/src/system.ts',
            repoFileId: 'alien-system',
            code: `// 首次执行后 EffectNode 的依赖双向链表：
// e.deps     -> Link#1(dep: ok)
//                 ↓ nextDep
// e.depsTail -> Link#2(dep: msg)`,
            highlightLines: [2, 4],
            note: 'alien-signals 依赖结构与 Vue 3.6 完全一致。',
          },
        },
      },
      {
        id: 'ch3-2',
        title: '第 2 步：ok.value = false 触发重跑前的准备 —— 切换 3.5 / 3.6 看算法分水岭！',
        phase: 'cleanup',
        plainSummary: '现在把 ok 改成 false，effect 即将重跑！怎么知道待会儿重跑完哪些旧依赖没用了呢？\n• 【Vue 3.5】：运行前先扫一遍链表，把所有旧连线都打上“待淘汰记号 version = -1”；\n• 【Vue 3.6 / alien】：根本不扫链表！只把尾游标 depsTail 轻轻拨回 undefined（起点之前），省下一整趟循环！',
        technicalDetail: '点击引擎切换标签观察图表连线标签变化：Vue 3.5 调用 prepareDeps(this) 将 Link#1 和 Link#2 的 version 设为 -1；Vue 3.6 调用 startTracking(this) 仅执行 sub.depsTail = undefined（O(1) 常数操作）！',
        activeSubStack: ['branchEffect'],
        consoleOutput: ['页面渲染: 敏感机密内容'],
        userHighlightLines: [11],
        nodes: [
          { id: 'ok', label: 'ok (已变更为 false)', subLabel: 'value: false', kind: 'dep', x: 145, y: 115, status: 'triggered' },
          { id: 'msg', label: 'msg (消息)', subLabel: "value: '敏感机密内容'", kind: 'dep', x: 145, y: 285, status: 'idle' },
          { id: 'eff', label: 'branchEffect (准备重跑)', subLabel: 'depsTail 游标已归零 (undefined)', kind: 'effect', x: 560, y: 200, status: 'active', flags: ['Watching', 'RecursedCheck'], badge: '3.6: 零遍历重置游标!' },
        ],
        edges: [
          { id: 'e-ok', from: 'ok', to: 'eff', label: 'Link #1 (等待游标核验)', versionTag: '待命中', dashed: true, flow: 'none' },
          { id: 'e-msg', from: 'msg', to: 'eff', label: 'Link #2 (等待游标核验)', versionTag: '待命中', dashed: true, flow: 'none' },
        ],
        engineGraphOverrides: {
          vue35: {
            nodes: [
              { id: 'ok', label: 'ok (已变更为 false)', subLabel: 'dep.version = 1', kind: 'dep', x: 145, y: 115, status: 'triggered', version: 1 },
              { id: 'msg', label: 'msg (消息)', subLabel: 'dep.version = 0', kind: 'dep', x: 145, y: 285, status: 'idle', version: 0 },
              { id: 'eff', label: 'branchEffect (prepareDeps)', subLabel: '已遍历将所有旧 Link 置为 -1', kind: 'effect', x: 560, y: 200, status: 'active', flags: ['ACTIVE', 'RUNNING'], badge: '3.5: 预遍历置 v:-1' },
            ],
            edges: [
              { id: 'e-ok', from: 'ok', to: 'eff', label: 'Link #1 (预标待淘汰)', versionTag: 'v: -1', dashed: true, flow: 'none' },
              { id: 'e-msg', from: 'msg', to: 'eff', label: 'Link #2 (预标待淘汰)', versionTag: 'v: -1', dashed: true, flow: 'none' },
            ],
          },
        },
        engineFocus: {
          vue35: {
            file: 'repos/vue-3.5/packages/reactivity/src/effect.ts',
            repoFileId: 'vue35-effect',
            code: `function prepareDeps(sub: Subscriber) {
  // 运行前遍历整条旧依赖链表，全部置为 -1
  for (let link = sub.deps; link; link = link.nextDep) {
    link.version = -1
    link.prevActiveLink = link.dep.activeLink
    link.dep.activeLink = link
  }
}`,
            highlightLines: [3, 4, 6],
            note: 'Vue 3.5 需要在每次 run() 前做一次 O(N) 线性遍历，把所有旧 Link 标为 version = -1。',
          },
          vue36: {
            file: 'repos/vue-3.6/packages/reactivity/src/system.ts',
            repoFileId: 'vue36-system',
            code: `export function startTracking(sub: ReactiveNode) {
  ++globalVersion
  sub.depsTail = undefined // <-- 仅仅把尾游标置空！O(1) 零循环！
  sub.flags = (sub.flags & ~(Recursed | Dirty | Pending)) | RecursedCheck
  return setActiveSub(sub)
}`,
            highlightLines: [2, 3],
            note: 'Vue 3.6 无需任何前置循环！只要把 depsTail 设为 undefined，旧链表头 sub.deps 原封不动留着待命。',
          },
          alien: {
            file: 'repos/alien-signals/src/index.ts',
            repoFileId: 'alien-index',
            code: `// alien-signals 的 run(e) 中：
e.depsTail = undefined // <-- 同样仅把尾游标置空！
e.flags = ReactiveFlags.Watching | ReactiveFlags.RecursedCheck
const prevSub = setActiveSub(e)`,
            highlightLines: [2, 3, 4],
            note: 'alien-signals 首创的这一游标技巧，当一个组件依赖上百个信号时省去了整趟前置遍历开销。',
          },
        },
      },
      {
        id: 'ch3-3',
        title: '第 3 步：重跑三元表达式 —— 只读取了 ok.value，跳过 msg.value！',
        phase: 'track',
        plainSummary: '执行 ok.value ? msg.value : "【内容已隐藏】"：因为 ok.value 是 false，代码直接走了冒号后面的 "【内容已隐藏】"，根本没有碰 msg.value！\n此时只有 Link #1(ok) 被复活/推进游标，而 Link #2(msg) 孤零零地落在了游标后面（3.5 中它的 version 依然停留在 -1）！',
        technicalDetail: '读取 ok.value 时：3.6 发现 nextDep (即 sub.deps = Link#1) 的 dep 恰好就是 ok，于是将 sub.depsTail 推进指向 Link#1。随后 fn() 返回，msg 从未被访问，因此 depsTail 停留在 Link#1，而 Link#1.nextDep (Link#2) 暴露在游标尾部之外！',
        activeSubStack: ['branchEffect'],
        consoleOutput: ['页面渲染: 敏感机密内容', '页面渲染: 【内容已隐藏】'],
        userHighlightLines: [6, 7],
        nodes: [
          { id: 'ok', label: 'ok (false)', subLabel: '本轮已读取 ✓', kind: 'dep', x: 145, y: 115, status: 'tracking' },
          { id: 'msg', label: 'msg (本轮未读取!)', subLabel: '被三元分支跳过', kind: 'dep', x: 145, y: 285, status: 'disposed' },
          { id: 'eff', label: 'branchEffect', subLabel: 'depsTail 停在 Link#1!', kind: 'effect', x: 560, y: 200, status: 'active', flags: ['Watching', 'RecursedCheck'], badge: '游标停在 Link #1' },
        ],
        edges: [
          { id: 'e-ok', from: 'ok', to: 'eff', label: 'Link #1 (游标命中复用 ✓)', versionTag: 'depsTail ★', isCursorTail: true, flow: 'reuse' },
          { id: 'e-msg', from: 'msg', to: 'eff', label: 'Link #2 (落在游标后，即将截断!)', versionTag: '未访问!', stale: true, dashed: true, flow: 'none' },
        ],
        engineGraphOverrides: {
          vue35: {
            edges: [
              { id: 'e-ok', from: 'ok', to: 'eff', label: 'Link #1 (已同步复活 ✓)', versionTag: 'v: 1', flow: 'reuse' },
              { id: 'e-msg', from: 'msg', to: 'eff', label: 'Link #2 (依然是 -1，即将清除!)', versionTag: 'v: -1 ✗', stale: true, dashed: true, flow: 'none' },
            ],
          },
        },
        engineFocus: {
          vue35: {
            file: 'repos/vue-3.5/packages/reactivity/src/dep.ts',
            repoFileId: 'vue35-dep',
            code: `// 读取 ok.value 时：Link#1.version 从 -1 更新为 1
} else if (link.version === -1) {
  link.version = this.version // Link#1 变为 1，而未读的 Link#2 仍为 -1！
}`,
            highlightLines: [2, 3],
            note: '在 Vue 3.5 中，被访问过的 Link#1 版本号恢复为 1，没被访问的 Link#2 版本号依然是 -1。',
          },
          vue36: {
            file: 'repos/vue-3.6/packages/reactivity/src/system.ts',
            repoFileId: 'vue36-system',
            code: `// 读取 ok.value 时 prevDep 为 undefined，所以 nextDep 取头节点 sub.deps (Link#1):
const nextDep = prevDep !== undefined ? prevDep.nextDep : sub.deps
if (nextDep !== undefined && nextDep.dep === dep) {
  nextDep.version = globalVersion
  sub.depsTail = nextDep // <-- 游标推进到 Link#1！之后函数结束，Link#2 留在后面
  return
}`,
            highlightLines: [2, 3, 5],
            note: 'depsTail 游标精准停在了本轮最后一个被访问的节点 Link#1 上！',
          },
          alien: {
            file: 'repos/alien-signals/src/system.ts',
            repoFileId: 'alien-system',
            code: `const nextDep = prevDep !== undefined ? prevDep.nextDep : sub.deps
if (nextDep !== undefined && nextDep.dep === dep) {
  nextDep.version = version
  sub.depsTail = nextDep // <-- 游标停在 Link#1
  return
}`,
            highlightLines: [1, 4],
            note: '游标推进到位，所有未被本轮执行覆盖到的旧依赖自然全部排在 depsTail.nextDep 之后。',
          },
        },
      },
      {
        id: 'ch3-4',
        title: '第 4 步：finally 收尾清理 —— 斩断遗留的 Link #2 (msg ↔ effect)！',
        phase: 'cleanup',
        plainSummary: '函数体刚跑完，finally 里的清理器立刻出手！\n• 【Vue 3.5】cleanupDeps 从后往前查，发现 Link#2 的 version 还是 -1，当场摘除！\n• 【Vue 3.6 / alien】endTracking / purgeDeps 直接把游标 depsTail(Link#1) 屁股后面的所有多余节点（Link#2）一刀剪断 unlink()！',
        technicalDetail: 'unlink(Link#2) 同时把 Link#2 从 branchEffect 的依赖链表和 msg 的订阅者链表（msg.subs 变为空）双向解绑！在 Vue 3.5/3.6 中若 msg 是对象属性且订阅归零，还会自动从 depsMap 删除该 key 释放内存。',
        activeSubStack: [],
        consoleOutput: ['页面渲染: 敏感机密内容', '页面渲染: 【内容已隐藏】'],
        userHighlightLines: [8],
        nodes: [
          { id: 'ok', label: 'ok (false)', subLabel: '唯一活跃依赖', kind: 'dep', x: 145, y: 115, status: 'clean' },
          { id: 'msg', label: 'msg (已退订!)', subLabel: 'subs: undefined (无任何订阅者)', kind: 'dep', x: 145, y: 285, status: 'idle', badge: '已彻底解绑 ✓' },
          { id: 'eff', label: 'branchEffect', subLabel: '依赖链仅剩: [ ok ]', kind: 'effect', x: 560, y: 200, status: 'clean', flags: ['Watching'], badge: '瘦身完成: 仅 1 个依赖' },
        ],
        edges: [
          { id: 'e-ok', from: 'ok', to: 'eff', label: 'Link #1 (保留)', isCursorTail: true, flow: 'none' },
          { id: 'e-msg', from: 'msg', to: 'eff', label: '✂ Link #2 已从双向链表彻底剪断 unlink!', stale: true, dashed: true, flow: 'unlink' },
        ],
        engineFocus: {
          vue35: {
            file: 'repos/vue-3.5/packages/reactivity/src/effect.ts',
            repoFileId: 'vue35-effect',
            code: `function cleanupDeps(sub: Subscriber) {
  let link = sub.depsTail
  while (link) {
    const prev = link.prevDep
    if (link.version === -1) {
      removeSub(link) // 从 msg.dep.subs 中移除
      removeDep(link) // 从 effect.deps 中移除
    }
    link = prev
  }
}`,
            highlightLines: [5, 6, 7],
            note: 'Vue 3.5 倒序扫描整条链表，把所有 version === -1 的废弃分支节点摘除。',
          },
          vue36: {
            file: 'repos/vue-3.6/packages/reactivity/src/system.ts',
            repoFileId: 'vue36-system',
            code: `export function endTracking(sub: ReactiveNode, prevSub?: ReactiveNode) {
  activeSub = prevSub
  const depsTail = sub.depsTail
  // 直接从游标的下一个节点 (Link#1.nextDep 即 Link#2) 开始全部剪断！
  let toRemove = depsTail !== undefined ? depsTail.nextDep : sub.deps
  while (toRemove !== undefined) {
    unlink(toRemove, sub)
    toRemove = depsTail !== undefined ? depsTail.nextDep : sub.deps
  }
}`,
            highlightLines: [5, 6, 7],
            note: 'Vue 3.6 如果没有废弃依赖，toRemove 直接就是 undefined，循环 0 次！有废弃依赖也只遍历废弃的那几个尾部节点！',
          },
          alien: {
            file: 'repos/alien-signals/src/index.ts',
            repoFileId: 'alien-index',
            code: `function purgeDeps(sub: ReactiveNode) {
  const depsTail = sub.depsTail
  let dep = depsTail !== undefined ? depsTail.nextDep : sub.deps
  while (dep !== undefined) {
    dep = unlink(dep, sub) // 一刀截断游标之后所有过期依赖！
  }
}`,
            highlightLines: [2, 3, 4, 5],
            note: 'alien-signals 的 purgeDeps 仅用 6 行代码就完成了极致优雅的分支依赖截断清理。',
          },
        },
      },
      {
        id: 'ch3-5',
        title: '第 5 步：验证成果 —— 修改 msg.value，branchEffect 纹丝不动（0 次无效重跑）！',
        phase: 'complete',
        plainSummary: '现在执行 msg.value = "修改机密内容"！因为上一步已经把 msg 和 branchEffect 之间的 Link #2 剪得干干净净，msg 的 subs 是空的，branchEffect 根本不会被惊动！直到未来哪天 ok.value 重新变回 true，它才会再次按需订阅 msg。',
        technicalDetail: 'msg setter 检查 this.subs 为 undefined，直接跳过 propagate 和 flush，CPU 开销为零！彻底消灭了“遗留副作用空转”问题。',
        activeSubStack: [],
        consoleOutput: ['页面渲染: 敏感机密内容', '页面渲染: 【内容已隐藏】', '// ✅ msg 已修改，但 effect 0 次触发，安静如鸡！'],
        userHighlightLines: [14],
        nodes: [
          { id: 'ok', label: 'ok (false)', subLabel: '持续监听开关变化', kind: 'dep', x: 145, y: 115, status: 'clean' },
          { id: 'msg', label: "msg ('修改机密内容')", subLabel: 'subs 为空 -> 无人需要通知!', kind: 'dep', x: 145, y: 285, status: 'triggered', badge: 'subs === undefined' },
          { id: 'eff', label: 'branchEffect (安然休眠)', subLabel: '完全不受 msg 变化打扰 ✓', kind: 'effect', x: 560, y: 200, status: 'clean', flags: ['Watching'], badge: '0 次无效渲染 🎉' },
        ],
        edges: [
          { id: 'e-ok', from: 'ok', to: 'eff', label: 'Link #1 (仅监听 ok)', flow: 'none' },
        ],
        engineFocus: {
          vue35: {
            file: 'repos/vue-3.5/packages/reactivity/src/dep.ts',
            repoFileId: 'vue35-dep',
            code: `// msg.dep.subs 已经是 undefined：
for (let link = this.subs; link; link = link.prevSub) {
  // 循环 0 次，直接退出！
}`,
            highlightLines: [2, 3],
            note: '没有任何订阅者，notify 瞬间结束。',
          },
          vue36: {
            file: 'repos/vue-3.6/packages/reactivity/src/ref.ts',
            repoFileId: 'vue36-ref',
            code: `const subs = this.subs
if (subs !== undefined) { // <-- subs 为 undefined，连 propagate 都不进！
  propagate(subs)
  if (!batchDepth) flush()
}`,
            highlightLines: [1, 2],
            note: '一句 if (subs !== undefined) 短路退出，零性能损耗。',
          },
          alien: {
            file: 'repos/alien-signals/src/index.ts',
            repoFileId: 'alien-index',
            code: `const subs = this.subs
if (subs !== undefined) { // <-- false，直接跳过！
  propagate(subs, !!runDepth)
}`,
            highlightLines: [1, 2],
            note: 'alien-signals 同样在无订阅者时立即返回。',
          },
        },
      },
    ],
  },
]

// ============================================================================
// CHAPTER 4: 用户副作用清理 (onEffectCleanup / 异步竞态消除)
// ============================================================================
export const CH4_SCENARIOS: ScenarioLab[] = [
  {
    id: 'ch4-async-cleanup',
    title: 'onEffectCleanup 解决搜索框异步请求“竞态覆盖”与定时器泄漏',
    badge: '实战避坑',
    description: '连续输入“v”和“vue”触发两次请求，如果第一次慢请求比第二次快请求晚回来，旧结果就会覆盖新结果！看 cleanup 如何优雅拦截。',
    userCode: `const keyword = ref('v')

effect(() => {
  const query = keyword.value
  const controller = new AbortController()

  // 注册清理函数：下次重跑前（或 stop 时）自动调用！
  onEffectCleanup(() => {
    controller.abort() // 立即取消上一次未完成的过期请求！
    console.log('已取消过期请求:', query)
  })

  fetchSearch(query, { signal: controller.signal })
})

// 用户飞快接着输入，keyword 立刻变为 'vue'
keyword.value = 'vue'`,
    steps: [
      {
        id: 'ch4-1',
        title: '第 1 步：首次输入 "v" → 发起请求 #1 并在当前 Effect 上挂载清理函数',
        phase: 'track',
        plainSummary: '用户刚敲下字母 "v"，effect 首次运行：读取 keyword.value("v") 建立依赖，调用 onEffectCleanup 把“取消请求 #1（controller.abort）”打包塞进当前 effect 的锦囊（cleanup 属性）里，随后发出网络请求 #1。注意：此时清理锦囊只是存起来了，还没有执行！',
        technicalDetail: 'activeSub 指向 searchEffect。onEffectCleanup(fn) 将清理回调保存到 activeSub.cleanup（Vue 3.5）或 activeSub.cleanups[] 数组（Vue 3.6）。fetchSearch("v") 处于 Pending 请求中。',
        activeSubStack: ['searchEffect'],
        consoleOutput: ['🌐 发起请求 #1: keyword = "v" (耗时较慢...)'],
        userHighlightLines: [4, 5, 8, 9, 13],
        nodes: [
          { id: 'kw', label: 'keyword (Ref)', subLabel: "value: 'v'", kind: 'dep', x: 145, y: 185, status: 'tracking' },
          { id: 'eff', label: 'searchEffect', subLabel: '已存好锦囊: cleanup(#1)', kind: 'effect', x: 410, y: 185, status: 'active', flags: ['Watching'], badge: 'cleanup 已就绪' },
          { id: 'req1', label: '异步请求 #1 ("v")', subLabel: '⏳ 网络传输中 (预计 2000ms)', kind: 'queue', x: 650, y: 120, status: 'pending' },
        ],
        edges: [
          { id: 'e-kw-eff', from: 'kw', to: 'eff', label: '订阅 keyword', flow: 'track' },
          { id: 'e-eff-r1', from: 'eff', to: 'req1', label: '发起 fetch("v")', flow: 'track' },
        ],
        engineFocus: {
          vue35: {
            file: 'repos/vue-3.5/packages/reactivity/src/effect.ts',
            repoFileId: 'vue35-effect',
            code: `export function onEffectCleanup(fn: () => void, failSilently = false) {
  if (activeSub instanceof ReactiveEffect) {
    activeSub.cleanup = fn // 将清理函数挂载到当前活跃 Effect 实例上
  }
}`,
            highlightLines: [2, 3],
            note: 'Vue 3.5 在 ReactiveEffect 上维护单个 cleanup 槽位（后注册会覆盖前一个）。',
          },
          vue36: {
            file: 'repos/vue-3.6/packages/reactivity/src/effect.ts',
            repoFileId: 'vue36-effect',
            code: `export function onEffectCleanup(fn: () => void, failSilently = false) {
  if (activeSub instanceof ReactiveEffect) {
    const cleanup = () => cleanupEffect(fn)
    if (activeSub.cleanups !== undefined) {
      activeSub.cleanups[activeSub.cleanupsLength++] = cleanup
    } else {
      activeSub.cleanups = [cleanup]; activeSub.cleanupsLength = 1
    }
  }
}`,
            highlightLines: [4, 5, 7],
            note: 'Vue 3.6 升级为 cleanups 数组 + cleanupsLength 游标：同一个 Effect 内可调用多次 onEffectCleanup，且重跑时原地复用数组零 GC！',
          },
          alien: {
            file: 'repos/alien-signals/src/index.ts',
            repoFileId: 'alien-index',
            code: `// alien-signals 采用类似 React useEffect 的返回值语法：
effect(() => {
  const query = keyword()
  const controller = new AbortController()
  fetchSearch(query, { signal: controller.signal })
  return () => controller.abort() // <-- 返回的函数自动存入 e.cleanup！
})`,
            highlightLines: [6],
            note: '在 alien-signals 源码第 182 行：e.cleanup = e.fn()，直接把副作用函数的返回值存为清理回调。',
          },
        },
      },
      {
        id: 'ch4-2',
        title: '第 2 步：用户输入变成 "vue" → 重跑新逻辑前，先在“无追踪模式”下拆开上次清理锦囊！',
        phase: 'cleanup',
        plainSummary: '请求 #1 还没回来，用户已经敲完 "vue" 了！searchEffect 被唤醒准备第 2 次运行。重点来了：在跑第 2 次函数体之前，引擎第一件事就是先执行上一轮存好的 cleanup(#1)，当场掐断过期的请求 #1！而且执行 cleanup 时引擎会故意把 activeSub 临时设为 undefined，防止你在清理代码里不小心读了别的响应式变量导致误订阅！',
        technicalDetail: 'effect.run() 开头先调用 cleanup(this)。cleanupEffect 内部执行 const prevSub = setActiveSub(undefined)，随后调用 controller.abort() 并重置 cleanupsLength = 0，finally 中再还原 activeSub。',
        activeSubStack: ['undefined (执行 cleanup 暂停追踪!)'],
        consoleOutput: [
          '🌐 发起请求 #1: keyword = "v" (耗时较慢...)',
          '已取消过期请求: v',
        ],
        userHighlightLines: [8, 9, 10, 17],
        nodes: [
          { id: 'kw', label: 'keyword (Ref)', subLabel: "新值: 'vue'", kind: 'dep', x: 145, y: 185, status: 'triggered' },
          { id: 'eff', label: 'searchEffect (先跑 cleanup!)', subLabel: '临时将 activeSub = undefined', kind: 'effect', x: 410, y: 185, status: 'active', badge: '1. 先清理旧副作用!' },
          { id: 'req1', label: '异步请求 #1 ("v")', subLabel: '🛑 已被 AbortController 中断作废!', kind: 'queue', x: 650, y: 120, status: 'disposed' },
        ],
        edges: [
          { id: 'e-kw-eff', from: 'kw', to: 'eff', label: '触发更新', flow: 'trigger' },
          { id: 'e-eff-r1', from: 'eff', to: 'req1', label: '✂ controller.abort()', dashed: true, stale: true, flow: 'unlink' },
        ],
        engineFocus: {
          vue35: {
            file: 'repos/vue-3.5/packages/reactivity/src/effect.ts',
            repoFileId: 'vue35-effect',
            code: `function cleanupEffect(e: ReactiveEffect) {
  const { cleanup } = e
  e.cleanup = undefined
  if (cleanup) {
    const prevSub = activeSub
    activeSub = undefined // <-- 关键！无追踪模式下安全运行用户清理代码
    try { cleanup() } finally { activeSub = prevSub }
  }
}`,
            highlightLines: [3, 6, 7],
            note: '在运行 this.fn() 之前先调用 cleanupEffect(this)，清空旧槽位并无追踪执行清理。',
          },
          vue36: {
            file: 'repos/vue-3.6/packages/reactivity/src/effect.ts',
            repoFileId: 'vue36-effect',
            code: `run(): T {
  if (!this.active) return this.fn()
  cleanup(this) // <-- 每次重跑最开头先清空执行上次全部 cleanups！
  const prevSub = startTracking(this)
  try { return this.fn() } finally { endTracking(this, prevSub) }
}
// cleanupEffect 内部同样: const prevSub = setActiveSub(undefined)`,
            highlightLines: [3, 7],
            note: 'Vue 3.6 顺序执行 0..cleanupsLength 的所有清理函数，然后把 cleanupsLength 归零复用底层数组。',
          },
          alien: {
            file: 'repos/alien-signals/src/index.ts',
            repoFileId: 'alien-index',
            code: `function runCleanup(e: EffectNode): void {
  const cleanup = e.cleanup!
  e.cleanup = undefined
  const prevSub = activeSub
  activeSub = undefined // <-- 同样在执行 cleanup 时屏蔽依赖收集！
  try { cleanup() } finally { activeSub = prevSub }
}`,
            highlightLines: [5, 6],
            note: '三套引擎不约而同都在执行用户清理回调时临时清空 activeSub，这是响应式引擎的黄金安全准则！',
          },
        },
      },
      {
        id: 'ch4-3',
        title: '第 3 步：正式执行新一轮 Effect → 发出最新请求 #2 ("vue") 并装入新清理锦囊',
        phase: 'complete',
        plainSummary: '旧烂摊子收拾干净后，searchEffect 正式开启本轮追踪：读取最新的 keyword.value("vue")，注册针对 "vue" 的新清理锦囊 cleanup(#2)，并发出请求 #2。现在就算网络再颠簸，作废的请求 #1 也绝不可能覆盖 "vue" 的正确搜索结果了！',
        technicalDetail: 'startTracking(this) 重新激活 activeSub，读取 keyword("vue") 复用 Link，注册新的 cleanup(#2)，发起 fetchSearch("vue")。当将来组件卸载调用 effect.stop() 时，cleanup(#2) 也会被自动调用做最终善后！',
        activeSubStack: [],
        consoleOutput: [
          '🌐 发起请求 #1: keyword = "v" (耗时较慢...)',
          '已取消过期请求: v',
          '🚀 发起请求 #2: keyword = "vue" -> ✅ 渲染精准结果！',
        ],
        userHighlightLines: [4, 8, 13],
        nodes: [
          { id: 'kw', label: 'keyword (Ref)', subLabel: "value: 'vue'", kind: 'dep', x: 145, y: 185, status: 'clean' },
          { id: 'eff', label: 'searchEffect', subLabel: '已更新锦囊: cleanup(#2)', kind: 'effect', x: 410, y: 185, status: 'clean', flags: ['Watching'], badge: '无竞态 Bug ✓' },
          { id: 'req1', label: '旧请求 #1 ("v")', subLabel: '已安全作废', kind: 'queue', x: 650, y: 105, status: 'disposed' },
          { id: 'req2', label: '新请求 #2 ("vue")', subLabel: '✅ 唯一有效结果写回界面', kind: 'queue', x: 650, y: 260, status: 'clean' },
        ],
        edges: [
          { id: 'e-kw-eff', from: 'kw', to: 'eff', label: 'Link 复用', flow: 'reuse' },
          { id: 'e-eff-r2', from: 'eff', to: 'req2', label: 'fetch("vue") 生效', flow: 'track' },
        ],
        engineFocus: {
          vue35: {
            file: 'repos/vue-3.5/packages/reactivity/src/effect.ts',
            repoFileId: 'vue35-effect',
            code: `stop(): void {
  if (this.flags & EffectFlags.ACTIVE) {
    for (let link = this.deps; link; link = link.nextDep) removeSub(link)
    this.deps = this.depsTail = undefined
    cleanupEffect(this) // 组件卸载 stop 时也会自动触发最后一次清理！
    this.flags &= ~EffectFlags.ACTIVE
  }
}`,
            highlightLines: [5],
            note: '不仅重跑前会清理，当组件卸载（effect.stop()）时也会自动执行最后一次 cleanup，防止残留定时器或连接。',
          },
          vue36: {
            file: 'repos/vue-3.6/packages/reactivity/src/effect.ts',
            repoFileId: 'vue36-effect',
            code: `stop(): void {
  if (!this.active) return
  this.flags = EffectFlags.STOP
  let dep = this.deps
  while (dep !== undefined) dep = unlink(dep, this)
  if (this.subs !== undefined) unlink(this.subs)
  cleanup(this) // 停止时同样自动执行收尾清理！
}`,
            highlightLines: [7],
            note: 'Vue 3.6 的 stop() 解绑所有上下游连线并彻底执行 cleanup(this)。',
          },
          alien: {
            file: 'repos/alien-signals/src/index.ts',
            repoFileId: 'alien-index',
            code: `// 调用 const stop = effect(...) 返回的停止函数时：
function effectOper(this: EffectNode): void {
  effectScopeOper.call(this) // 逆序解绑所有依赖
  if (this.cleanup) {
    runCleanup(this)         // 执行最后一次用户清理回调
  }
}`,
            highlightLines: [3, 4, 5],
            note: 'alien-signals 返回的销毁闭包同样自动解绑并触发 runCleanup。',
          },
        },
      },
    ],
  },
]
