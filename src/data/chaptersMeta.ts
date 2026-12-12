import type { ChapterMeta } from '@/types/reactivity'
import {
  CH1_SCENARIOS,
  CH2_SCENARIOS,
  CH3_SCENARIOS,
  CH4_SCENARIOS,
} from './scenariosPart1'
import {
  CH5_SCENARIOS,
  CH6_SCENARIOS,
  CH7_SCENARIOS,
  CH8_SCENARIOS,
} from './scenariosPart2'

export const CHAPTERS: ChapterMeta[] = [
  {
    id: 'ch1-reactive-data',
    number: '01',
    title: '响应式数据揭秘：Proxy 代理与 Ref 访问器',
    shortTitle: '响应式数据 (reactive / ref)',
    levelBadge: '核心闭环',
    oneLiner: '普通变量读写悄无声息；响应式数据通过“门卫拦截（Proxy 或 getter/setter）”，让每一次读取都被登记、每一次修改都能广播。',
    metaphorTitle: '生活中的直觉比喻：明星经纪人与带感应锁的包装盒',
    metaphorStory:
      '普通对象就像明星本人，谁偷偷问他年龄、改他行程都没人记录；reactive(obj) 就像给明星配了一位全权经纪人（Proxy），任何人想读/改属性都得先过经纪人这关登记（track）和通知（trigger）。而对于数字 10、字符串 "abc" 这种没法配经纪人的“散装物品”，ref(10) 就给它装进一个带感应开关的小盒子——只要打开盒子拿东西（.value），盒盖上的传感器（get/set）就会立即响应！',
    painPoint:
      '解决了传统前端开发中最痛苦的“手动找 DOM 同步数据”问题：不用再写一堆 document.getElementById("price").innerText = newPrice，改数据即改视图。',
    keyTerms: ['reactivity', 'proxy-reflect', 'ref-value', 'target-map', 'dep', 'reactive-node'],
    engineDiffSummary: {
      vue35: 'reactive 用 Proxy + WeakMap→Map→Dep；RefImpl 内部额外持有 new Dep() 实例（双对象结构）。',
      vue36: 'reactive 保持 Proxy 三级表；RefImpl 直接实现 ReactiveNode 内联 subs 链表，省去额外 new Dep()（内存减半）！',
      alien: '无 Proxy/WeakMap 开销，采用极简函数闭包 signal(10)：无参调用 count() 即读，传参 count(20) 即写！',
    },
    scenarios: CH1_SCENARIOS,
    faqs: [
      {
        question: '为什么解构 reactive 对象（const { count } = reactive({ count: 1 })）会丢失响应式？',
        answer:
          '因为 JavaScript 解构基本类型等价于 const count = state.count，它只在解构那一瞬间触发了一次读取，把数字 1 拷贝给了普通局部变量 count。之后你读写局部变量 count，完全绕过了 Proxy 经纪人，自然无法触发 track 和 trigger！解决办法是使用 toRefs(state) 把属性转成关联原对象的 ObjectRefImpl。',
        codeTip: `const state = reactive({ count: 1 })\nlet { count } = state // ❌ count 只是普通数字 1，脱离了 Proxy\nconst { count: countRef } = toRefs(state) // ✅ countRef.value 依然指向 state.count`,
      },
      {
        question: 'Proxy 的 get 拦截里为什么一定要用 Reflect.get(target, key, receiver)，直接写 target[key] 不行吗？',
        answer:
          '真不行！假设原对象里有访问器属性：{ first: "张", get full() { return this.first + "三" } }。如果 Proxy 里直接返回 target[key]，那么 getter 里的 this 就是原始对象 target 而不是 Proxy！结果读取 this.first 时不会经过 Proxy 的 get，导致 first 漏收集！传入 receiver（即 Proxy 自身）才能让内部 this 依然保持为 Proxy。',
      },
      {
        question: 'reactive({ a: { b: { c: 1 } } }) 会在初始化时一口气把所有深层嵌套对象全递归变成 Proxy 吗？',
        answer:
          '不会！（这是 Vue 3 相比 Vue 2 Object.defineProperty 启动快得多的原因之一）。Vue 2 初始化时必须递归遍历到底；而 Vue 3 采用“懒代理（Lazy Proxy）”：只有当你真正读取到 state.a 时，在 Proxy 的 get 拦截器末尾发现返回值是对象，才按需调用 reactive(res) 包装下一层！没读到的深层分支零开销。',
      },
    ],
  },
  {
    id: 'ch2-track-trigger',
    number: '02',
    title: '副作用函数、双向链表收集与派发更新',
    shortTitle: '依赖收集与更新 (Link 链表)',
    levelBadge: '核心闭环',
    oneLiner: '靠全局指针 activeSub 锁定“谁在读”，靠四指针双向十字链表 Link 建立多对多订阅网，数据一变顺藤摸瓜精准重跑！',
    metaphorTitle: '生活中的直觉比喻：营业厅当前办理牌与双面挂钩卡片',
    metaphorStory:
      '想象响应式引擎的柜台上立着一块“当前办理人（activeSub）”电子牌。当某个副作用函数（比如渲染总价的函数）开始运行时，它先把自己的名字写到牌子上；接下来它去读单价、读数量，单价和数量抬头看一眼牌子，就用一张“双面挂钩卡（Link）”把彼此扣在一起。等以后单价涨了，顺着自己名下的挂钩卡一拉绳子，总价函数就立刻收到通知重新算账！',
    painPoint:
      '解决了 Vue 3.4 之前使用 Set 集合存储依赖导致的高频内存分配与清理成本：双向十字链表 Link 让增、删、原地复用全部达到 O(1) 时间复杂度且稳态零内存分配！',
    keyTerms: ['side-effect', 'active-sub', 'doubly-linked-link', 'track', 'trigger'],
    engineDiffSummary: {
      vue35: '首次引入双向链表 Link 类替代 Set，配合 Dep.version 与 activeLink 实现稳态零分配复用。',
      vue36: '采用 system.ts 纯对象字面量 Link，连 class 构造与 activeLink 字段都省去，直接用 depsTail 顺序游标匹配复用。',
      alien: '四指针双向十字链表 Link 算法的发源地，所有节点统一通过 link(dep, sub, cycle) 极速建边。',
    },
    scenarios: CH2_SCENARIOS,
    faqs: [
      {
        question: '为什么异步回调（比如 setTimeout / await 之后）里读取响应式变量，无法被外层 effect 自动收集？',
        answer:
          '因为 activeSub 是“同步执行期”指针！effect(() => { setTimeout(() => console.log(count.value), 100) }) 中，同步函数跑完的瞬间，finally 块就已经把 activeSub 恢复成 undefined 了。等 100 毫秒后定时器回调执行读取 count.value 时，柜台牌子 activeSub 早就空了，count 根本不知道是谁在读它！所以在 watchEffect / computed 中，所有需要追踪的数据必须在 await 之前同步读取。',
      },
      {
        question: '如果在 effect 函数内部既读取了 count.value，又立刻写了 count.value++，岂不是会无限死循环自触发？',
        answer:
          '问到了源码防爆核心！引擎早就防了这一手：当 effect 正在运行时，身上会挂着 RUNNING（Vue 3.5）或 RecursedCheck（Vue 3.6 / alien-signals）标志位。当 count.value++ 尝试通知订阅者时，引擎发现目标订阅者正在运行栈中且未开启 allowRecurse，就会直接拦截忽略这次自通知，彻底杜绝无限递归栈溢出！',
      },
    ],
  },
  {
    id: 'ch3-branch-cleanup',
    number: '03',
    title: '分支切换与过期依赖清理算法演进',
    shortTitle: '分支切换与依赖清理',
    levelBadge: '避坑机制',
    oneLiner: '条件分支改变后，曾经读过但本轮不再读取的数据必须立刻“退订”，否则废弃分支的数据变化还会不断唤醒组件做无用功！',
    metaphorTitle: '生活中的直觉比喻：换季退订冰镇西瓜',
    metaphorStory:
      '夏天（ok = true）你的食谱函数每天要吃“冰西瓜（msg）”，所以你订阅了西瓜店降价通知。到了冬天（ok = false），你的三元表达式切到了“只喝热红茶”，再也不吃西瓜了。如果系统不帮你把西瓜店的旧订阅退掉，大冬天西瓜每次调价，快递员依然会疯狂按响你家门铃把你叫醒跑一趟空流程！',
    painPoint:
      '既要彻底清除不走分支的遗留依赖，又不能像早期版本那样“每次运行前把所有 Set 清空再全部重新 new 一遍”造成巨大 GC 抖动。',
    keyTerms: ['branch-switching', 'doubly-linked-link', 'track'],
    engineDiffSummary: {
      vue35: '两遍扫描法：运行前 prepareDeps 将所有旧 Link.version 设为 -1；运行中命中的恢复正数；运行后 cleanupDeps 移除仍为 -1 的节点。',
      vue36: '游标截断法（零前置扫描）：运行前仅将 depsTail = undefined；运行中按序移动 depsTail 游标复用；运行后 endTracking 将游标之后残余节点一刀 unlink！',
      alien: '首创 depsTail 游标推进 + purgeDeps 尾部截断算法（若中途分支顺序突变则自动插入新 Link 并在尾部裁掉未用旧节点）。',
    },
    scenarios: CH3_SCENARIOS,
    faqs: [
      {
        question: '如果条件切换后，依赖没变少而是顺序颠倒了（上次读 A→B→C，这次读 A→C→B），游标法怎么处理？',
        answer:
          '源码考虑得极其周全！在 Vue 3.6 / alien-signals 的 link() 中：读 A 时命中第 1 个节点，游标停在 A；接着读 C 时，检查游标的下一个节点 nextDep 是 B（不等于 C），于是直接创建新 Link(C) 插到 A 和 B 之间，把游标移到 C；再读 B 时刚好命中 C 后面的 B，游标移到 B！若原有重复旧 C 落在最后，会在 endTracking 时被自动截断清理。稳态快如闪电，动态分支也滴水不漏！',
      },
    ],
  },
  {
    id: 'ch4-effect-cleanup',
    number: '04',
    title: '副作用善后清理：onEffectCleanup 与异步竞态',
    shortTitle: '副作用清理 (Cleanup & 竞态)',
    levelBadge: '避坑机制',
    oneLiner: '新一轮副作用开跑前，必须先把上一轮留下的定时器、事件监听或慢速过期网络请求清理作废，严防内存泄漏与异步数据串单！',
    metaphorTitle: '生活中的直觉比喻：外卖改单防送错与重新装修先铲旧墙皮',
    metaphorStory:
      '你点了一份慢吞吞的煲仔饭（请求 #1，要等 40 分钟），刚过 1 分钟你反悔了，改成点楼下快餐（请求 #2，5 分钟送到）。如果你不打电话把第一单煲仔饭取消掉（运行 cleanup），等你吃饱快餐半小时后，第一单煲仔饭送到了并强行摆上你的餐桌把桌面覆盖了——这就是前端最隐蔽的“异步竞态 Bug（Race Condition）”！',
    painPoint:
      '轻松搞定防抖定时器清理、DOM addEventListener 自动解绑、以及搜索框快速输入时的旧请求过期拦截。',
    keyTerms: ['effect-cleanup', 'side-effect', 'active-sub'],
    engineDiffSummary: {
      vue35: '推出全新全局 API onEffectCleanup(fn) 与 onWatcherCleanup(fn)，无需再把 onCleanup 一层层当参数传进工具函数！',
      vue36: '优化为 cleanups[] 数组 + cleanupsLength 计数器：支持在同一个 Effect 里多次调用 onEffectCleanup 注册多个独立清理钩子，且零重复数组分配！',
      alien: '采用函数式风格：effect(() => { ...; return () => cleanup() })，直接将返回值作为清理函数保存。',
    },
    scenarios: CH4_SCENARIOS,
    faqs: [
      {
        question: '第 3 章的 cleanupDeps 和第 4 章的 onEffectCleanup 都叫 Cleanup，初学者最容易搞混，它们到底有什么区别？',
        answer:
          '一句话分清：\n1️⃣ 依赖链表清理（cleanupDeps / endTracking）：是引擎全自动干的内部活，清理的是“不再读取的响应式变量 Link 连线”；\n2️⃣ 用户副作用清理（onEffectCleanup / onWatcherCleanup）：是你写代码注册的业务善后活，清理的是“引擎管不到的外部世界副作用”（如 setInterval、window 事件监听、fetch AbortController）！',
      },
      {
        question: '为什么三个引擎在运行用户 cleanup 函数时，全都要特意写一句 activeSub = undefined 暂停追踪？',
        answer:
          '假设你在清理函数里写了一句 console.log("清理时的配置:", extraConfig.value)。如果此时不把 activeSub 清空，因为清理函数是在 effect.run() 内部被调用的，extraConfig 就会误以为这个 effect 依赖它！以后每次改 extraConfig 都会莫名其妙触发你的主逻辑重跑。暂停追踪彻底隔离了清理代码的意外污染。',
      },
    ],
  },
  {
    id: 'ch5-nested-effects',
    number: '05',
    title: '嵌套 Effect 与 activeSub 调用栈现场保护',
    shortTitle: '嵌套 Effect (组件树渲染)',
    levelBadge: '避坑机制',
    oneLiner: '父组件渲染中途挂载子组件就是 Effect 套 Effect；用栈帧保存并还原 prevSub，才能让父组件后半段模板不丢失响应式！',
    metaphorTitle: '生活中的直觉比喻：读主线书时夹好书签再看插页小册子',
    metaphorStory:
      '你正在读一本小说第 50 页（外层父组件 Effect），看到一段注释让你先去读附赠的小册子（内层子组件 Effect）。聪明人会在第 50 页夹一张书签（const prevSub = activeSub），读完小册子合上后按书签精确翻回第 50 页继续往下读（activeSub = prevSub）。如果不夹书签直接把记忆清零（activeSub = undefined），父组件后半截就彻底失忆了！',
    painPoint:
      '支撑起整个 Vue 组件树（App → Layout → Page → Card → Button）任意深度嵌套挂载与独立细粒度局部更新！',
    keyTerms: ['nested-effect', 'active-sub', 'side-effect'],
    engineDiffSummary: {
      vue35: '摒弃了早期的全局 effectStack 数组，直接利用 JS 执行栈局部变量 const prevEffect = activeSub 在 finally 中零分配还原。',
      vue36: '通过 startTracking 返回 prevSub、endTracking(this, prevSub) 还原，并结合 EffectScope 统一用 Link 链表管理组件树销毁。',
      alien: '除栈帧恢复外，还自动建立 link(childEffect, parentEffect) 并标记 HasChildEffect，父重跑前自动递归销毁所有旧子 Effect！',
    },
    scenarios: CH5_SCENARIOS,
    faqs: [
      {
        question: '既然不用全局数组 effectStack = [] 了，只靠一个局部变量 prevSub，嵌套 10 层组件时不会把更外层的覆盖掉吗？',
        answer:
          '绝对不会！因为每次调用 run() 都会在 JS 引擎的调用栈（Call Stack）上开辟一个独立的栈帧（Stack Frame）。第 1 层 run() 的栈帧存着 undefined，第 2 层 run() 的栈帧存着 Effect1，第 3 层存着 Effect2……总共 10 个独立的局部变量各自躺在自己的函数栈帧里！当内层函数层层 return 退出时，finally 就像剥洋葱一样自动从第 10 层一路精确还原回第 1 层，而且省掉了堆内存数组的 push/pop 开销！',
      },
    ],
  },
  {
    id: 'ch6-scheduler-batch',
    number: '06',
    title: '调度执行与批量更新：把“触发”与“何时跑”解耦',
    shortTitle: '调度器与批量合并 (Scheduler)',
    levelBadge: '高阶特性',
    oneLiner: '同步连续改 100 次数据，绝不傻傻重绘 100 次 DOM！通过批处理事务与微任务去重队列，把一波修改浓缩为最终的 1 次渲染。',
    metaphorTitle: '生活中的直觉比喻：网购凑单合并发货',
    metaphorStory:
      '你在一家淘宝店每隔 5 秒拍下一件衣服，连拍了 5 件。没有调度器的憨憨店家每收到一笔订单就立刻叫一个顺丰小哥发走，付了 5 份运费；而带微任务调度器（Scheduler）的聪明店家会把你的订单号放进“今日待发货去重篮（Set 队列）”，等你这波剁手结束（当前同步 JS 跑完进入微任务），把 5 件衣服装进同一个包裹只发 1 次！',
    painPoint:
      '赋予框架掌控“执行时机（同步/微任务/DOM后）”与“执行次数（多次修改合并去重）”的超能力，是 nextTick、watch 调度与高性能渲染的核心支柱。',
    keyTerms: ['scheduler', 'bitmask-flags', 'trigger'],
    engineDiffSummary: {
      vue35: '内置 startBatch/endBatch + batchedSub 单向链表合并同步通知；配置 scheduler 时在 trigger() 分支中移交执行权。',
      vue36: '内置 notifyBuffer 紧凑数组队列；配置 scheduler 时直接覆写实例 e.notify 方法，常规路径零分支判断损耗！',
      alien: '提供 startBatch()/endBatch() 事务深度计数，入队时临时剥离 Watching 位实现零 Set 开销的极致 O(1) 原地去重！',
    },
    scenarios: CH6_SCENARIOS,
    faqs: [
      {
        question: '为什么在 Vue 组件里修改了 this.count = 2 后，紧接着下一行读 document.getElementById("num").innerText 拿到的还是旧值 1？',
        answer:
          '现在你已经彻底懂了！因为组件的渲染 Effect 配置了微任务调度器（queueJob）。你执行 count = 2 时，只是把组件渲染任务塞进了微任务队列，当前同步代码还没跑完，浏览器根本还没到微任务冲刷阶段，DOM 自然还是旧的 1！调用 await nextTick() 本质就是把自己也排到微任务队列后面，等渲染队列冲刷完 DOM 再去读。',
      },
    ],
  },
  {
    id: 'ch7-computed-lazy',
    number: '07',
    title: 'computed 计算属性、Lazy 惰性与 Push-Pull 推拉状态机',
    shortTitle: 'computed & Push-Pull 模型',
    levelBadge: '高阶特性',
    oneLiner: '不读绝不算（Lazy）、没变直接拿缓存（Cache）、重算值相同当场拦截不惊动下游（Bailout）、菱形依赖零闪烁（Glitch-Free）！',
    metaphorTitle: '生活中的直觉比喻：群发“疑似预警”与出门前按需核实的聪明管家',
    metaphorStory:
      '气象台（Signal）每次风速微调，不会逼着全市居民立刻换衣服。它先推送一条零成本预警：穿衣指数公众号（Computed）贴上 Dirty，而订阅公众号的你（Effect）只贴上 Pending（“疑似有变”）。等你真要出门前（flush / 读取 .value），才让公众号算一下：26℃ 变 27℃ 穿衣建议依然是“短袖”没变！管家立刻撕掉你的 Pending 贴纸，你连衣柜都不用开！',
    painPoint:
      '完美解决复杂派生状态中的四大难题：无订阅时的冗余计算、重复读取的缓存命中、派生结果未变时的无效渲染传导、以及菱形依赖的中间态撕裂闪烁。',
    keyTerms: ['lazy-evaluation', 'computed', 'push-pull', 'diamond-problem', 'bitmask-flags'],
    engineDiffSummary: {
      vue35: 'ComputedRefImpl 实现 Subscriber 并持有独立 Dep；利用 globalVersion 快速短路与 dep.version 版本号增量阻断无效更新。',
      vue36: '全面采用 alien-signals 的 Dirty(16) + Pending(32) Push-Pull 状态机，ComputedRefImpl 单对象既是上游又是下游，当无人订阅时自动释放上游依赖防泄漏！',
      alien: '仅用 propagate（Push 标 Pending）、checkDirty（Pull 迭代栈核验）、shallowPropagate 三个纯循环函数实现业界顶尖计算属性吞吐量。',
    },
    scenarios: CH7_SCENARIOS,
    faqs: [
      {
        question: '在 computed 的函数里面能发网络请求或者修改其他 ref 的值（产生副作用）吗？',
        answer:
          '千万不要！因为 computed 是严格纯惰性（Lazy）的：如果页面上某个条件 v-if 把用到该 computed 的区块隐藏了，那么这个 computed 就没人读取，它的函数一次都不会执行！而且 computed 的职责是“纯函数派生新值”，如果要在数据变化时发请求或改其他状态，请务必使用 watch 或 watchEffect。',
      },
      {
        question: '如果创建一个 computed 后，没有任何 effect 订阅它，只是在普通点击事件里偶尔读一次 c.value，它还能缓存吗？会内存泄漏吗？',
        answer:
          'Vue 3.5 和 3.6 处理得非常精妙！在 Vue 3.5 中利用 globalVersion（只要全局没有任何响应式数据变化，无订阅 computed 也能直接命中缓存）；在 Vue 3.6 / alien-signals 中，当一个曾被订阅的 computed 失去所有下游订阅者（unwatched）时，会自动 unlink 释放它对上游所有数据的引用，绝不会因为长期挂在全局信号上而造成内存泄漏！',
      },
    ],
  },
  {
    id: 'ch8-watch-api',
    number: '08',
    title: 'watch 与 watchEffect：数据源归一化、深度遍历与渲染时机',
    shortTitle: 'watch 与 watchEffect 全解',
    levelBadge: '高阶特性',
    oneLiner: 'watch 的本质一点都不神秘：用 ReactiveEffect 跑数据源收集依赖，用 scheduler 在合适的时机比对新旧值并无追踪地调用你的回调！',
    metaphorTitle: '生活中的直觉比喻：定向监控保险箱门锁的安防摄像头',
    metaphorStory:
      'watchEffect 像全屋动感感应灯，函数里走到哪摸到哪都会通电触发；而 watch(source, cb) 则是把镜头精准对准指定的保险箱（source getter），至于报警响起后你在处理预案（cb 回调）里翻看了多少其他抽屉，摄像头一概不纳入监控范围（回调执行期间暂停 activeSub），界限分明，绝不误报！',
    painPoint:
      '满足业务开发中“对比变化前后的新旧值（oldVal vs newVal）”、“默认首次不触发只在变化时发请求”、“控制回调在 DOM 更新前还是更新后运行”的核心诉求。',
    keyTerms: ['watch-api', 'scheduler', 'effect-cleanup', 'side-effect'],
    engineDiffSummary: {
      vue35: '首次将基础 watch 下沉至 @vue/reactivity 包（脱离组件也能独立用），新增 deep: 数字层数支持与简洁的 onWatcherCleanup()！',
      vue36: '将闭包式 watch 彻底重构为 class WatcherEffect extends ReactiveEffect 与 RenderWatcherEffect，消除闭包与 WeakMap 分配，notify() 直接分流 pre/post/sync！',
      alien: '内核保持极简不内置业务层 watch，但基于 effect() + setActiveSub(undefined) 仅需十余行即可零损耗封装出完整 watch。',
    },
    scenarios: CH8_SCENARIOS,
    faqs: [
      {
        question: '小白最常踩的坑：为什么写 watch(state.count, cb) 会报错或失效，必须写成 watch(() => state.count, cb)？',
        answer:
          '因为 state.count 在传参那一刻就已经求值算出一个死数字（比如 60）传进去了，等价于你写了 watch(60, cb)！watch 根本拿不到任何对象或函数去触发 Proxy get！包一层箭头函数 () => state.count 后，传进去的是一段“可反复执行的取数动作”，WatcherEffect 在 activeSub 激活状态下运行这个函数，才能触发 Proxy get 完成依赖收集！',
        codeTip: `const state = reactive({ count: 60 })\nwatch(state.count, cb)       // ❌ 相当于 watch(60, cb)，完全无法追踪！\nwatch(() => state.count, cb) // ✅ 传入 getter 函数，运行时触发 Proxy get！`,
      },
      {
        question: '直接 watch 一个 reactive 对象（watch(user, cb)）时，为什么回调里的 newVal 和 oldVal 打印出来一模一样？',
        answer:
          '因为直接监听同一个 reactive 对象并修改它的内部属性（user.age++）时，对象的引用地址从头到尾都是同一个 user！oldValue 和 newValue 指向内存中同一个代理对象，所以打印出来当然都是修改后的最新属性。如果你需要准确拿到变化前后的旧值与新值，请监听具体的属性 getter：watch(() => user.age, (newAge, oldAge) => ...)。',
      },
      {
        question: '什么时候该用默认的 flush: "pre"，什么时候必须改用 flush: "post"（或 watchPostEffect）？',
        answer:
          '90% 的纯数据逻辑用默认的 "pre"（在组件重新渲染 DOM 之前执行，这样如果你在 watch 里顺手改了另一个状态，可以和本次组件渲染合并成 1 次 DOM 更新！）。但如果你需要在 watch 回调里通过 ref 操作更新后的真实 DOM 元素尺寸、滚动条高度，就必须用 flush: "post"，确保等 Vue 把新 DOM 画完之后再执行你的回调！',
      },
    ],
  },
]
