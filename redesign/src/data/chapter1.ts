export interface StoryBeat {
  id: string
  kicker: string
  title: string
  body: string
  code: string
  note?: string
}

export const STORY_BEATS: StoryBeat[] = [
  {
    id: 'quiet-value',
    kicker: '01 / 起点',
    title: '一个<em>安静</em>的变量',
    body:
      '`let count = 0` 只是内存里的一个数字。没有 Proxy 拦截，读取不会登记，写入不会通知。页面和变量之间，隔着一道沉默的墙。',
    code: `let count = 0
count = 1
// 页面：毫无反应`,
    note: '没有 activeSub，也没有 targetMap。',
  },
  {
    id: 'reactive-proxy',
    kicker: '02 / 入口',
    title: 'reactive 创建 <em>Proxy</em>',
    body:
      '`reactive(target)` 返回 `new Proxy(target, mutableHandlers)`。对象本身没变，但 `get / set / has / deleteProperty / ownKeys` 都会先进入 handler。深层对象只有在被读取时才递归 `reactive`——懒代理。',
    code: `const state = reactive({ count: 0 })
// 内部：new Proxy(target, mutableHandlers)`,
    note: 'target 是原始对象，Proxy 是你看得见的门卫。',
  },
  {
    id: 'get-trap',
    kicker: '03 / 读',
    title: 'get：先 <em>Reflect.get</em>，再 track',
    body:
      '读取 `state.count` 触发 `get(target, "count", receiver)`：先用 `Reflect.get` 取值，再调用 `track(target, GET, "count")`。如果返回值是对象，还会 `reactive(res)` 做惰性代理，让下一层属性也能被追踪。',
    code: `get(target, key, receiver) {
  const res = Reflect.get(target, key, receiver)
  track(target, TrackOpTypes.GET, key)
  return isObject(res) ? reactive(res) : res
}`,
    note: '这一笔读取，开始建立依赖关系。',
  },
  {
    id: 'track-map',
    kicker: '04 / 登记',
    title: 'track：<em>targetMap</em> 登记',
    body:
      '`track` 用 `WeakMap<target, Map<key, Dep>>` 找到属性对应的 `Dep`，没有就新建。当前 `activeSub`（renderEffect）通过 `dep.track()` 生成一个 `Link`，分别挂到 Dep 的订阅链和 effect 的依赖链上；再读一次会复用旧 Link，并同步 `version`。',
    code: `let depsMap = targetMap.get(target)
let dep = depsMap.get(key) ?? new Dep()
dep.track() // activeSub → new Link(activeSub, dep)`,
    note: 'targetMap → Map → Dep → Link，这就是三级账本。',
  },
  {
    id: 'set-trap',
    kicker: '05 / 写',
    title: 'set：<em>hasChanged</em> 才 trigger',
    body:
      '写入 `state.count = 1` 触发 `set`：先用 `hasChanged(value, oldValue)`（本质是 `Object.is`）比较；只有真的变了才更新 target，并调用 `trigger(target, SET, key, newValue, oldValue)`。新增属性走 `ADD`，删除属性走 `DELETE`。',
    code: `set(target, key, value, receiver) {
  const oldValue = target[key]
  const result = Reflect.set(target, key, value, receiver)
  if (hasChanged(value, oldValue)) {
    trigger(target, TriggerOpTypes.SET, key, value, oldValue)
  }
  return result
}`,
    note: '值没变，就不摇铃。',
  },
  {
    id: 'trigger-version',
    kicker: '06 / 派发',
    title: 'trigger：<em>version++</em> 派发',
    body:
      '`trigger` 从 `targetMap` 找到 Dep，执行 `dep.trigger()`：`dep.version++`、`globalVersion++`，再 `startBatch()` 遍历订阅者。computed 先标记 `DIRTY / PENDING`，普通 effect 交给 scheduler 排队，而不是立刻执行。',
    code: `trigger(target, TriggerOpTypes.SET, key) {
  const dep = targetMap.get(target).get(key)
  dep.trigger() // version++, globalVersion++, notify()
}`,
    note: '同一轮里的多次写入，会在最外层事务结束时只冲刷一次队列。',
  },
  {
    id: 'effect-rerun',
    kicker: '07 / 冲刷',
    title: 'effect 重跑，<em>旧依赖</em> 清理',
    body:
      '调度器在微任务里执行 effect：`prepareDeps` 把旧 Link 的 version 置为 -1，运行期间重新 track，运行后用 `cleanupDeps` 删除仍为 -1 的过期依赖。`depsTail` 游标保证稳态下复用 Link、零分配；DOM 这时才真正更新。',
    code: `effect.run()
// prepareDeps(): link.version = -1
// run(): track() 重新同步 version
// cleanupDeps(): 移除仍为 -1 的 Link`,
    note: '分支切换时，没再读到的依赖会在这一刀被剪掉。',
  },
  {
    id: 'ref-box',
    kicker: '08 / 对比',
    title: 'ref：同一套账本，<em>换成盒子</em>',
    body:
      '`ref(0)` 创建 `RefImpl`：`_value` 存值，`_rawValue` 存原始值，`dep = new Dep()` 就是它的账本。读取 `.value` 调 `this.dep.track()`，写入先 `hasChanged`，再 `this.dep.trigger()`；如果传入对象，`toReactive` 会把它变成 reactive 对象。它不经过 targetMap，因为每个 ref 自带一个 Dep。',
    code: `class RefImpl {
  _value; _rawValue; dep = new Dep()
  get value() { this.dep.track(); return this._value }
  set value(v) {
    if (hasChanged(v, this._rawValue)) {
      this._rawValue = v
      this._value = toReactive(v)
      this.dep.trigger()
    }
  }
}`,
    note: 'reactive 的账本按 target + key 存；ref 的账本直接挂在盒子上。',
  },
]

export interface EngineCard {
  id: 'vue35' | 'vue36' | 'alien'
  engine: string
  version: string
  headline: string
  detail: string
  code: string
  badge: string
  href: string
  tone: 'ink' | 'green' | 'violet'
}

export const ENGINE_CARDS: EngineCard[] = [
  {
    id: 'vue35',
    engine: 'Vue 3.5',
    version: 'v3.5.47',
    headline: '双对象账本',
    detail: 'RefImpl 内部额外持有一个 new Dep()。值一个对象，账本一个对象。',
    code: 'this.dep = new Dep()',
    badge: '2 个对象',
    href: 'https://github.com/vuejs/core/blob/v3.5.47/packages/reactivity/src/ref.ts',
    tone: 'ink',
  },
  {
    id: 'vue36',
    engine: 'Vue 3.6',
    version: 'v3.6.0-rc.19',
    headline: '单对象内联',
    detail: 'RefImpl 直接实现 ReactiveNode，账本长在自己身上，省去额外对象分配。',
    code: 'class RefImpl implements ReactiveNode',
    badge: '1 个对象 · 省 50%',
    href: 'https://github.com/vuejs/core/blob/v3.6.0-rc.19/packages/reactivity/src/ref.ts',
    tone: 'green',
  },
  {
    id: 'alien',
    engine: 'alien-signals',
    version: 'v3.2.1',
    headline: '函数闭包',
    detail: '没有 class，也没有 Proxy。signalOper.bind() 把状态和订阅链表收进一个闭包。',
    code: 'signalOper.bind({ currentValue, subs, flags })',
    badge: '0 个 class',
    href: 'https://github.com/stackblitz/alien-signals/blob/v3.2.1/src/index.ts',
    tone: 'violet',
  },
]

export interface GlossaryNote {
  term: string
  en: string
  text: string
}

export const GLOSSARY_NOTES: GlossaryNote[] = [
  {
    term: 'Proxy',
    en: '代理',
    text: '拦在对象前面的一层处理器。get / set 等操作都会先经过它。',
  },
  {
    term: 'track',
    en: '依赖收集',
    text: '读取数据时，把“当前正在运行的副作用”记到数据的订阅表里。',
  },
  {
    term: 'trigger',
    en: '派发更新',
    text: '数据变化时，把订阅表里的副作用逐个叫醒。',
  },
  {
    term: 'activeSub',
    en: '当前订阅者',
    text: '一个全局指针，指向此刻正在执行的副作用函数。',
  },
]
