<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { STORY_BEATS } from '../data/chapter1'
import ReactivitySketch from './ReactivitySketch.vue'
import FlowNotes from './FlowNotes.vue'

const emit = defineEmits<{
  (e: 'progress', payload: { current: number; total: number }): void
}>()

interface Mark {
  t: number
  title: string
}

const MARKS: Mark[] = [
  { t: 0, title: '变量' },
  { t: 1 / 8, title: 'Proxy' },
  { t: 2 / 8, title: 'get' },
  { t: 3 / 8, title: 'track' },
  { t: 4 / 8, title: 'set' },
  { t: 5 / 8, title: 'trigger' },
  { t: 6 / 8, title: 'rerun' },
  { t: 7 / 8, title: 'ref' },
]

const T_TRACK = 3 / 8
const T_SET = 4 / 8
const T_TRIGGER = 5 / 8
const T_RERUN = 6 / 8
const DURATION = 16000

const t = ref(0)
const count = ref(0)
const rendered = ref(0)
const flow = ref<{ kind: 'track' | 'trigger'; id: number } | null>(null)
const isPlaying = ref(false)
const log = ref('拖动时间轴，或点左侧播放键连续走完整个流程。')

let frame = 0
let lastTime = 0
let flowTimer: ReturnType<typeof setTimeout> | undefined
let flowSeq = 0

const sceneProgress = computed(() => 0.08 + t.value * 0.9)
const step = computed(() => {
  let index = 0
  for (let i = 1; i < MARKS.length; i += 1) {
    if (t.value >= MARKS[i].t) index = i
  }
  return index
})
const beat = computed(() => STORY_BEATS[step.value] ?? STORY_BEATS[0])
const stateLabel = computed(
  () => ['idle', 'proxied', 'reading', 'tracked', 'dirty', 'pending', 'clean', 'ref'][step.value] ?? 'idle',
)
const targetState = computed(() => {
  if (t.value < T_TRACK) return 'clean'
  if (t.value < T_SET) return 'tracked'
  if (t.value < T_RERUN) return 'dirty'
  return 'clean'
})
const effectState = computed(() => {
  if (t.value < T_TRACK) return 'idle'
  if (t.value < T_SET) return 'tracked'
  if (t.value < T_RERUN) return 'pending'
  return 'clean'
})
const depVersion = computed(() => (t.value >= T_TRIGGER ? 1 : 0))

function setFlow(kind: 'track' | 'trigger') {
  flowSeq += 1
  flow.value = { kind, id: flowSeq }
  if (flowTimer) clearTimeout(flowTimer)
  flowTimer = setTimeout(() => {
    flow.value = null
  }, 1350)
}

function clearFlow() {
  if (flowTimer) clearTimeout(flowTimer)
  flow.value = null
}

function stopPlay() {
  isPlaying.value = false
  lastTime = 0
  if (frame) {
    cancelAnimationFrame(frame)
    frame = 0
  }
}

function syncValues(value: number) {
  if (value < T_SET) {
    count.value = 0
    rendered.value = 0
    return
  }
  if (count.value === 0) count.value = 1
  rendered.value = value >= T_RERUN ? count.value : 0
}

function advanceTo(next: number, source: 'auto' | 'scrub' | 'jump') {
  const prev = t.value
  const value = Math.max(0, Math.min(1, next))

  if (value < prev) clearFlow()
  syncValues(value)

  if (prev < T_TRACK && value >= T_TRACK) {
    setFlow('track')
    log.value = `track · targetMap → Dep → Link，activeSub 被登记`
  }

  if (prev < T_SET && value >= T_SET) {
    log.value = `set · hasChanged → target.count = ${count.value}；DOM 仍是 ${rendered.value}`
  }

  if (prev < T_TRIGGER && value >= T_TRIGGER) {
    setFlow('trigger')
    log.value = `trigger · dep.version++ → scheduler 排队，effect 变成 pending`
  }

  if (prev < T_RERUN && value >= T_RERUN) {
    rendered.value = count.value
    log.value = `effect.run() → DOM 更新为 ${rendered.value}，旧依赖清理`
  }

  if (source === 'jump') {
    if (value >= T_RERUN) {
      log.value = `effect 已重跑，DOM = ${rendered.value}；ref 是同样的 Dep/Link`
    } else if (value >= T_TRIGGER) {
      setFlow('trigger')
      log.value = `trigger · dep.version++ → scheduler 排队，effect pending`
    } else if (value >= T_TRACK) {
      setFlow('track')
      log.value = `track · targetMap → Dep → Link，activeLink 已挂上`
    } else {
      log.value = '拖动时间轴可以跳跃查看任意状态。'
    }
  }

  t.value = value
}

function tick(now: number) {
  if (!isPlaying.value) return
  if (!lastTime) lastTime = now
  const delta = now - lastTime
  lastTime = now
  const next = Math.min(1, t.value + delta / DURATION)
  advanceTo(next, 'auto')

  if (next >= 1) {
    stopPlay()
    return
  }
  frame = requestAnimationFrame(tick)
}

function startPlay() {
  if (t.value >= 1) resetState(false)
  stopPlay()
  isPlaying.value = true
  lastTime = 0
  frame = requestAnimationFrame(tick)
}

function togglePlay() {
  if (isPlaying.value) stopPlay()
  else startPlay()
}

function resetState(updateLog = true) {
  stopPlay()
  clearFlow()
  t.value = 0
  count.value = 0
  rendered.value = 0
  if (updateLog) log.value = '已重置：target.count = 0，DOM = 0，时间轴回到开头。'
}

function onScrub(event: Event) {
  stopPlay()
  const value = Number((event.target as HTMLInputElement).value)
  advanceTo(value, 'scrub')
}

function jumpToMark(index: number) {
  stopPlay()
  advanceTo(MARKS[index]?.t ?? 0, 'jump')
}

function readNow() {
  stopPlay()
  t.value = T_TRACK + 0.02
  count.value = 0
  rendered.value = 0
  setFlow('track')
  log.value = 'track · 读取 count，登记一条 Link'
}

function writeNow() {
  stopPlay()
  t.value = T_RERUN + 0.02
  count.value = Math.min(9, Math.max(1, count.value + 1))
  rendered.value = count.value
  setFlow('trigger')
  log.value = `set → trigger → effect.run() · DOM 更新为 ${rendered.value}`
}

function onNodeClick(node: 'gate' | 'user' | 'ref' | 'reader' | 'ledger') {
  if (node === 'user') {
    writeNow()
    return
  }
  if (node === 'ref') {
    if (t.value < T_RERUN - 0.02) return
    writeNow()
    return
  }
  if (node === 'reader') {
    if (t.value < T_TRACK) return
    readNow()
    return
  }
  if (node === 'ledger') {
    if (t.value < T_TRACK) return
    setFlow('track')
    log.value = '账本 · targetMap → Dep → Link，一条订阅已经登记'
    return
  }
  stopPlay()
  t.value = 0.3
  log.value = 'Proxy 经纪人 · get 进入 handler，set 也先经过它'
}

function formatBody(text: string) {
  return text.replace(/`([^`]+)`/g, '<code>$1</code>')
}

watch(step, (value) => {
  emit('progress', { current: value + 1, total: STORY_BEATS.length })
})

onMounted(() => {
  emit('progress', { current: 1, total: STORY_BEATS.length })
})

onBeforeUnmount(() => {
  stopPlay()
  if (flowTimer) clearTimeout(flowTimer)
})
</script>

<template>
  <section id="lab" class="lab-section">
    <div class="lab-card">
      <header class="lab-head">
        <div>
          <p class="lab-kicker">Interactive walkthrough · 01</p>
          <h2 class="lab-title">分镜实验台</h2>
        </div>
        <div class="lab-head-meta">
          <span class="lab-state" :class="stateLabel">STATE · {{ stateLabel }}</span>
          <span class="lab-count">{{ step + 1 }} / {{ STORY_BEATS.length }}</span>
        </div>
      </header>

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
            :key="mark.title"
            type="button"
            class="timeline-mark"
            :class="{ active: i === step, done: i < step, first: i === 0, last: i === MARKS.length - 1 }"
            :style="{ left: `${mark.t * 100}%` }"
            :aria-label="`跳到 ${mark.title}`"
            @click="jumpToMark(i)"
          >
            <span class="timeline-dot"></span>
            <span class="timeline-label"><b>0{{ i + 1 }}</b>{{ mark.title }}</span>
          </button>

          <span class="timeline-playhead" :style="{ left: `${t * 100}%` }"></span>

          <input
            class="timeline-range"
            type="range"
            min="0"
            max="1"
            step="0.001"
            :value="t"
            aria-label="流程时间轴"
            @pointerdown="stopPlay"
            @input="onScrub"
          />
        </div>
      </div>

      <div class="lab-body">
        <div class="lab-stage-wrap">
          <div class="lab-stage">
            <ReactivitySketch
              :progress="sceneProgress"
              :beat="step"
              :count="count"
              :rendered="rendered"
              :target-state="targetState"
              :effect-state="effectState"
              :dep-version="depVersion"
              :flow="flow"
              @node-click="onNodeClick"
            />
          </div>
          <FlowNotes />
        </div>

        <aside class="lab-panel">
          <div class="lab-copy">
            <p class="beat-kicker">{{ beat.kicker }}</p>
            <h3 class="beat-title" v-html="beat.title"></h3>
            <p class="beat-body" v-html="formatBody(beat.body)"></p>
            <p v-if="beat.note" class="beat-note">{{ beat.note }}</p>
          </div>

          <div class="lab-tools">
            <pre class="beat-code"><code>{{ beat.code }}</code></pre>

            <div class="data-state">
              <span>target.count <b>{{ count }}</b></span>
              <span>DOM <b>{{ rendered }}</b></span>
              <span>effect <b>{{ effectState }}</b></span>
            </div>

            <p class="panel-hint">图中的角色也可以直接点</p>
            <div class="flow-palette">
              <button type="button" class="flow-chip track" @click="readNow">读取 count</button>
              <button type="button" class="flow-chip trigger" @click="writeNow">写入 count++</button>
              <button type="button" class="flow-chip reset" @click="resetState(true)">重置</button>
            </div>
            <p class="flow-log">{{ log }}</p>
          </div>
        </aside>
      </div>
    </div>
  </section>
</template>
