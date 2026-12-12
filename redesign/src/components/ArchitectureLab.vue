<script setup lang="ts">
import { computed, onBeforeUnmount, ref } from 'vue'
import ArchitectureSketch from './ArchitectureSketch.vue'

type Engine = 'vue35' | 'vue36'

interface StageInfo {
  title: string
  body: string
  code: string
}

const MARKS = ['建图', '读取', '写入', '重跑', '清理', '结算']
const DURATION = 12000

const engine = ref<Engine>('vue35')
const t = ref(0)
const isPlaying = ref(false)

let frame = 0
let lastTime = 0

const stage = computed(() => Math.min(MARKS.length - 1, Math.floor(t.value * (MARKS.length - 1))))

const INFO: Record<Engine, StageInfo[]> = {
  vue35: [
    {
      title: '两个对象：RefImpl + Dep',
      body:
        'Vue 3.5 的 RefImpl 内部额外持有一个 Dep；依赖关系用 Link 类表示，带 prevDep / nextDep / prevSub / nextSub 四个指针和一个 version。effect 通过 deps / depsTail 串起一条 Link 链。',
      code: `class RefImpl {
  _value; _rawValue
  dep = new Dep()
}
class Link {
  prevDep; nextDep
  prevSub; nextSub
  version
}`,
    },
    {
      title: 'track：activeLink + version',
      body:
        '读取时 dep.track() 检查 Dep.activeLink 是否已经指向当前 activeSub；没有就新建 Link，有就复用并同步 version。Link 同时挂到 Dep 的 subs 链和 effect 的 deps 链上。',
      code: `dep.track()
// activeLink === activeSub ?
//   复用旧 Link + 同步 version
//   : new Link(activeSub, dep)`,
    },
    {
      title: 'trigger：dep.version++ / notify',
      body:
        '写入后 dep.trigger() 递增 dep.version 和 globalVersion，再 notify() 遍历 subs。computed 只标 DIRTY，effect 交给 scheduler 排队；下游通过 version 比对判断是否真的需要重算。',
      code: `this.version++
globalVersion++
this.notify()
// computed: DIRTY
// effect: scheduler()`,
    },
    {
      title: 'prepareDeps：全部 version = -1',
      body:
        'effect 重跑前，prepareDeps 把 deps 链上所有 Link.version 置为 -1。运行期间重新读到的 Link 会同步成当前 Dep.version；没读到的仍然保持 -1。',
      code: `for (let link = sub.deps; link; link = link.nextDep) {
  link.version = -1
}`,
    },
    {
      title: 'cleanupDeps：扫描 -1，摘掉过期依赖',
      body:
        '运行结束后从 depsTail 往回扫描：version 仍为 -1 的 Link 就是分支切换后不再使用的依赖，从 Dep.subs 和 effect.deps 两边同时摘除。B 在这一步消失。',
      code: `if (link.version === -1) {
  removeSub(link)
  // 从 dep.subs 与 sub.deps 双向摘除
}`,
    },
    {
      title: 'isDirty：version 比对决定是否重算',
      body:
        'computed / effect 通过 link.dep.version !== link.version 判断上游是否真的变了；globalVersion 提供快速通道。值没变时直接返回缓存，避免下游无效重算。',
      code: `if (link.dep.version !== link.version) return true
if (globalVersion === link.dep.version) return false
// hasChanged(old, new) 再决定 bailout`,
    },
  ],
  vue36: [
    {
      title: '一个对象：RefImpl implements ReactiveNode',
      body:
        'Vue 3.6 把 Dep / Subscriber / Effect 统一成 ReactiveNode：deps、depsTail、subs、subsTail、flags。RefImpl 自己就是节点，subs 直接内联在对象上，不再额外 new Dep()。Link 也从 class 变成普通对象。',
      code: `class RefImpl implements ReactiveNode {
  subs; subsTail
  flags: ReactiveFlags
  get dep() { return this }
}
interface Link {
  version; dep; sub
  prevDep; nextDep
  prevSub; nextSub
}`,
    },
    {
      title: 'link：depsTail 顺序游标',
      body:
        '读取时 link(dep, activeSub) 用 depsTail 游标按访问顺序建边：先看 depsTail.nextDep 是不是同一个 dep，是就复用；否则创建普通对象 Link，version 直接记 globalVersion。',
      code: `const prevDep = sub.depsTail
const nextDep = prevDep?.nextDep ?? sub.deps
if (nextDep?.dep === dep) {
  nextDep.version = globalVersion
  sub.depsTail = nextDep
}`,
    },
    {
      title: 'propagate：flags 推 Pending',
      body:
        '写入时 setter 先 flags |= Dirty，再 propagate(subs)。propagate 用显式栈迭代，把下游 Mutable 节点标成 Pending，Watching 的 effect 进 notifyBuffer；没有 dep.version++ 和递归 notify。',
      code: `this.flags |= ReactiveFlags.Dirty
propagate(this.subs)
// 下游: flags |= Pending
// Watching: notifyBuffer[...]`,
    },
    {
      title: 'startTracking：depsTail 归零',
      body:
        'effect / computed 重跑前调用 startTracking：globalVersion++，depsTail = undefined，清掉 Dirty / Pending / RecursedCheck 等状态位，再把 activeSub 指向自己。重建依赖完全依赖访问顺序。',
      code: `++globalVersion
sub.depsTail = undefined
sub.flags = (sub.flags & ~(Dirty | Pending | Recursed)) | RecursedCheck`,
    },
    {
      title: 'endTracking：从尾部一刀截断',
      body:
        '运行结束后，depsTail 停在最后一个真正读到的 Link 上。depsTail.nextDep 之后的所有 Link 都是过期分支，endTracking 直接从尾部 unlink，不需要再给整条链打 -1 再扫描。',
      code: `let toRemove = depsTail?.nextDep ?? sub.deps
while (toRemove !== undefined) {
  unlink(toRemove, sub)
  toRemove = depsTail?.nextDep ?? sub.deps
}`,
    },
    {
      title: 'checkDirty / walkDirty：Pending 按需转 Dirty',
      body:
        'effect 被通知后先 checkDirty：walkDirty 沿 deps 向上检查 Pending 的 computed，必要时 update；只有值真的变了才转成 Dirty 并重跑。值没变就清掉 Pending，回到 clean。',
      code: `checkDirty(link, sub)
// walkDirty(): Pending → Dirty
// computed.update() 值没变 → 清 Pending`,
    },
  ],
}

const info = computed(() => INFO[engine.value][stage.value] ?? INFO[engine.value][0])

const diffs = [
  { label: '节点模型', a: 'Dep + Subscriber + Link class', b: '统一 ReactiveNode + 普通 Link' },
  { label: 'Ref 内存', a: 'RefImpl + new Dep()', b: 'RefImpl 内联 subs / flags' },
  { label: '分支清理', a: 'version = -1 全量扫描', b: 'depsTail 尾部截断' },
  { label: '脏检查', a: 'dep.version / globalVersion', b: 'Dirty / Pending + walkDirty' },
]

function stopPlay() {
  isPlaying.value = false
  if (frame) {
    cancelAnimationFrame(frame)
    frame = 0
  }
  lastTime = 0
}

function tick(now: number) {
  if (!isPlaying.value) return
  if (!lastTime) lastTime = now
  const delta = now - lastTime
  lastTime = now
  t.value = Math.min(1, t.value + delta / DURATION)
  if (t.value >= 1) {
    stopPlay()
    return
  }
  frame = requestAnimationFrame(tick)
}

function togglePlay() {
  if (isPlaying.value) {
    stopPlay()
    return
  }
  if (t.value >= 1) t.value = 0
  isPlaying.value = true
  lastTime = 0
  frame = requestAnimationFrame(tick)
}

function jumpTo(index: number) {
  stopPlay()
  t.value = Math.min(1, index / (MARKS.length - 1))
}

function onScrub(event: Event) {
  stopPlay()
  t.value = Number((event.target as HTMLInputElement).value)
}

function reset() {
  stopPlay()
  t.value = 0
}

onBeforeUnmount(stopPlay)
</script>

<template>
  <section id="arch" class="arch-section">
    <div class="section-head">
      <p class="section-kicker">Same loop · Two architectures</p>
      <h2 class="section-title">同一套闭环，<em>两种内核</em></h2>
      <p class="section-sub">
        同样是读取、写入、重跑、清理，Vue 3.5 和 3.6 把账本放在了不同的数据结构里。
        切换内核，再拖动时间轴看同一阶段的两套实现。
      </p>
    </div>

    <div class="arch-lab">
      <div class="arch-head">
        <div class="arch-tabs" role="tablist" aria-label="选择 Vue 内核">
          <button
            type="button"
            class="arch-tab"
            :class="{ active: engine === 'vue35' }"
            @click="engine = 'vue35'"
          >
            <strong>Vue 3.5</strong>
            <small>Dep + Link 类 + version</small>
          </button>
          <button
            type="button"
            class="arch-tab"
            :class="{ active: engine === 'vue36' }"
            @click="engine = 'vue36'"
          >
            <strong>Vue 3.6</strong>
            <small>ReactiveNode + 游标 + flags</small>
          </button>
        </div>
        <span class="arch-count">{{ stage + 1 }} / {{ MARKS.length }}</span>
      </div>

      <div class="timeline">
        <button
          type="button"
          class="timeline-play"
          :aria-label="isPlaying ? '暂停' : '连续播放'"
          @click="togglePlay"
        >
          <span class="play-icon">{{ isPlaying ? '❚❚' : '▶' }}</span>
        </button>
        <span class="timeline-play-label">{{ isPlaying ? '暂停' : '播放' }}</span>

        <div class="timeline-main">
          <div class="timeline-track">
            <i :style="{ width: `${t * 100}%` }"></i>
          </div>

          <button
            v-for="(mark, i) in MARKS"
            :key="mark"
            type="button"
            class="timeline-mark"
            :class="{ active: i === stage, done: i < stage, first: i === 0, last: i === MARKS.length - 1 }"
            :style="{ left: `${(i / (MARKS.length - 1)) * 100}%` }"
            @click="jumpTo(i)"
          >
            <span class="timeline-dot"></span>
            <span class="timeline-label"><b>0{{ i + 1 }}</b>{{ mark }}</span>
          </button>

          <span class="timeline-playhead" :style="{ left: `${t * 100}%` }"></span>

          <input
            class="timeline-range"
            type="range"
            min="0"
            max="1"
            step="0.001"
            :value="t"
            aria-label="内核对比时间轴"
            @pointerdown="stopPlay"
            @input="onScrub"
          />
        </div>
      </div>

      <div class="arch-stage">
        <ArchitectureSketch :engine="engine" :stage="stage" />
      </div>

      <div class="arch-explain">
        <div class="arch-copy">
          <p class="beat-kicker">{{ engine === 'vue35' ? 'Vue 3.5' : 'Vue 3.6' }} · 0{{ stage + 1 }}</p>
          <h3 class="beat-title">{{ info.title }}</h3>
          <p class="beat-body">{{ info.body }}</p>
          <button type="button" class="arch-reset" @click="reset">重置时间轴</button>
        </div>

        <div class="arch-side">
          <pre class="beat-code"><code>{{ info.code }}</code></pre>
        </div>
      </div>

      <div class="arch-diffs">
        <div v-for="row in diffs" :key="row.label" class="arch-diff-row">
          <span class="arch-diff-label">{{ row.label }}</span>
          <span :class="{ current: engine === 'vue35' }">{{ row.a }}</span>
          <span :class="{ current: engine === 'vue36' }">{{ row.b }}</span>
        </div>
      </div>
    </div>
  </section>
</template>
