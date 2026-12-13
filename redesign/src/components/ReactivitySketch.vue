<script setup lang="ts">
import { computed } from 'vue'

const props = defineProps<{
  progress?: number
  beat: number
  count?: number
  rendered?: number
  targetState?: string
  effectState?: string
  depVersion?: number
  flow?: { kind: 'track' | 'trigger'; id: number } | null
}>()

const emit = defineEmits<{
  (e: 'node-click', node: 'gate' | 'user' | 'reader' | 'ledger'): void
}>()

const isRef = computed(() => props.beat >= 7)
const readGet = computed(() => props.beat >= 2)
const readTrack = computed(() => props.beat >= 3)
const writeSet = computed(() => props.beat >= 4)
const writeTrigger = computed(() => props.beat >= 5)
const writeRerun = computed(() => props.beat >= 6)

const domActive = computed(() => [0, 2, 6].includes(props.beat))
const proxyActive = computed(() => [1, 2, 4, 7].includes(props.beat))
const mapActive = computed(() => props.beat === 3 && !isRef.value)
const depActive = computed(() => [3, 5, 7].includes(props.beat))
const effectActive = computed(() => [3, 5, 6].includes(props.beat))
const userActive = computed(() => props.beat === 4)
</script>

<template>
  <svg
    class="sketch"
    viewBox="0 0 1040 560"
    role="img"
    aria-label="一张手绘数据流图：DOM 渲染函数调用 Proxy 的 get，track 通过 targetMap 找到 Dep，Dep 通过 Link 通知 effect；写入时用户事件经过 Proxy 的 set，trigger 让 Dep 派发，effect 重跑后更新 DOM；ref 用自带的 Dep 走同一条链路。"
  >
    <defs>
      <filter id="rough" filterUnits="userSpaceOnUse" x="-80" y="-80" width="1200" height="720">
        <feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="2" seed="7" result="noise" />
        <feDisplacementMap in="SourceGraphic" in2="noise" scale="2.4" />
      </filter>
      <marker id="arrow-green" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto-start-reverse">
        <path d="M0 0 L10 5 L0 10 Z" fill="#0e9f6e" />
      </marker>
      <marker id="arrow-red" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto-start-reverse">
        <path d="M0 0 L10 5 L0 10 Z" fill="#d92a3f" />
      </marker>
      <marker id="arrow-ink" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
        <path d="M0 0 L10 5 L0 10 Z" fill="#23262b" />
      </marker>
    </defs>

    <g filter="url(#rough)">
      <!-- EDGES: read loop -->
      <path
        id="e-dom-proxy"
        d="M260 280 H320"
        class="edge green"
        :class="{ live: readGet && beat === 2, done: readGet && beat > 2 }"
        marker-end="url(#arrow-green)"
      />
      <path
        id="e-proxy-map"
        d="M600 210 Q665 170 730 130"
        class="edge green"
        :class="{ live: readTrack && !isRef && beat === 3, done: readTrack && !isRef && beat > 3 }"
        marker-end="url(#arrow-green)"
      />
      <path
        id="e-map-dep"
        d="M865 170 V240"
        class="edge green"
        :class="{ live: readTrack && !isRef && beat === 3, done: readTrack && !isRef && beat > 3 }"
        marker-end="url(#arrow-green)"
      />
      <path
        id="e-dep-effect"
        d="M800 370 Q740 405 652 435"
        class="edge green"
        :class="{ live: readTrack && beat === 3, done: readTrack && beat > 3 }"
        marker-end="url(#arrow-green)"
      />
      <path
        id="e-effect-dom"
        d="M350 435 Q300 400 260 340"
        class="edge green"
        :class="{ live: readTrack && beat === 3, done: readTrack && beat > 3 }"
        marker-end="url(#arrow-green)"
      />

      <!-- EDGES: write loop -->
      <path
        id="e-user-proxy"
        d="M260 450 Q300 420 320 340"
        class="edge red"
        :class="{ live: writeSet && beat === 4, done: writeSet && beat > 4 }"
        marker-end="url(#arrow-red)"
      />
      <path
        id="e-proxy-dep"
        d="M620 300 H760"
        class="edge red"
        :class="{ live: writeTrigger && beat === 5, done: writeTrigger && beat > 5 }"
        marker-end="url(#arrow-red)"
      />
      <path
        id="e-trigger-dep-effect"
        d="M790 380 Q730 418 645 452"
        class="edge red"
        :class="{ live: writeTrigger && beat === 5, done: writeTrigger && beat > 5 }"
        marker-end="url(#arrow-red)"
      />
      <path
        id="e-trigger-effect-dom"
        d="M360 460 Q300 430 260 355"
        class="edge red"
        :class="{ live: writeRerun && beat === 6, done: writeRerun && beat > 6 }"
        marker-end="url(#arrow-red)"
      />

      <!-- ref replaces targetMap with its own Dep -->
      <path
        id="e-ref-dep"
        d="M620 260 Q690 245 760 275"
        class="edge green"
        :class="{ live: isRef, done: isRef }"
        marker-end="url(#arrow-green)"
      />

      <!-- NODES -->
      <g
        class="node"
        :class="{ active: domActive, visible: true }"
        @click.stop="emit('node-click', 'reader')"
      >
        <title>DOM / renderEffect：点击读取 count</title>
        <rect class="node-glow" x="18" y="198" width="254" height="164" rx="22" />
        <rect class="node-card" x="30" y="210" width="230" height="140" rx="16" />
        <text x="145" y="244" text-anchor="middle" class="node-title">DOM</text>
        <text x="145" y="265" text-anchor="middle" class="node-sub">renderEffect · 调用方</text>
        <text x="145" y="314" text-anchor="middle" class="node-value">{{ props.rendered ?? 0 }}</text>
        <text x="145" y="337" text-anchor="middle" class="node-state">{{ props.effectState ?? 'idle' }}</text>
      </g>

      <g
        class="node"
        :class="{ active: proxyActive, visible: beat >= 1 }"
        @click.stop="emit('node-click', 'gate')"
      >
        <title>{{ isRef ? 'RefImpl：点击查看 ref' : 'Proxy 经纪人：点击查看 get / set' }}</title>
        <rect class="node-glow" x="308" y="168" width="324" height="174" rx="22" />
        <rect class="node-card" x="320" y="180" width="300" height="150" rx="16" />
        <text x="470" y="215" text-anchor="middle" class="node-title">{{ isRef ? 'RefImpl' : 'Proxy 经纪人' }}</text>
        <text x="470" y="237" text-anchor="middle" class="node-sub">{{ isRef ? 'dep = new Dep()' : 'get / set handler' }}</text>
        <text x="470" y="286" text-anchor="middle" class="node-value">{{ isRef ? '.value' : 'state.count' }} = {{ props.count ?? 0 }}</text>
        <text x="470" y="312" text-anchor="middle" class="node-state">{{ props.targetState ?? 'clean' }}</text>
      </g>

      <g
        class="node"
        :class="{ active: mapActive, visible: beat >= 3 && !isRef }"
        @click.stop="emit('node-click', 'ledger')"
      >
        <title>targetMap：点击查看 track 账本</title>
        <rect class="node-glow" x="718" y="28" width="294" height="154" rx="20" />
        <rect class="node-card" x="730" y="40" width="270" height="130" rx="14" />
        <text x="865" y="73" text-anchor="middle" class="node-title">targetMap</text>
        <text x="865" y="95" text-anchor="middle" class="node-sub">WeakMap&lt;target, Map&gt;</text>
        <text x="865" y="116" text-anchor="middle" class="node-sub">Map: 'count' → Dep</text>
        <text x="865" y="146" text-anchor="middle" class="node-state">Dep v{{ props.depVersion ?? 0 }}</text>
      </g>

      <g
        class="node"
        :class="{ active: depActive, visible: beat >= 3 }"
        @click.stop="emit('node-click', 'ledger')"
      >
        <title>Dep：点击查看订阅账本</title>
        <rect class="node-glow" x="748" y="228" width="254" height="154" rx="20" />
        <rect class="node-card" x="760" y="240" width="230" height="130" rx="14" />
        <text x="875" y="273" text-anchor="middle" class="node-title">{{ isRef ? 'own Dep' : 'Dep "count"' }}</text>
        <text x="875" y="296" text-anchor="middle" class="node-sub">subs · v{{ props.depVersion ?? 0 }}</text>
        <text x="875" y="326" text-anchor="middle" class="node-sub">Link → effect</text>
        <text x="875" y="351" text-anchor="middle" class="node-state">{{ isRef ? 'ref 自带' : 'targetMap 中的 key' }}</text>
      </g>

      <g
        class="node"
        :class="{ active: effectActive, visible: beat >= 3 }"
        @click.stop="emit('node-click', 'reader')"
      >
        <title>effect / scheduler：点击读取 count</title>
        <rect class="node-glow" x="338" y="378" width="324" height="154" rx="20" />
        <rect class="node-card" x="350" y="390" width="300" height="130" rx="14" />
        <text x="500" y="424" text-anchor="middle" class="node-title">effect</text>
        <text x="500" y="446" text-anchor="middle" class="node-sub">renderEffect / scheduler</text>
        <text x="500" y="482" text-anchor="middle" class="node-state">{{ props.effectState ?? 'idle' }}</text>
        <text
          v-if="props.effectState === 'pending'"
          x="500"
          y="502"
          text-anchor="middle"
          class="node-sub"
          fill="#d92a3f"
        >
          queue: [effect]
        </text>
      </g>

      <g
        class="node write"
        :class="{ active: userActive, visible: beat >= 4 }"
        @click.stop="emit('node-click', 'user')"
      >
        <title>用户事件：点击写入 count</title>
        <rect class="node-glow" x="28" y="398" width="244" height="124" rx="20" />
        <rect class="node-card" x="40" y="410" width="220" height="110" rx="14" />
        <text x="150" y="442" text-anchor="middle" class="node-title">用户事件</text>
        <text x="150" y="466" text-anchor="middle" class="node-sub">state.count = {{ props.count ?? 0 }}</text>
        <text x="150" y="495" text-anchor="middle" class="node-state">set</text>
      </g>

      <!-- EDGE LABELS -->
      <text x="290" y="262" text-anchor="middle" class="edge-label" :class="{ live: readGet }">
        {{ isRef ? 'get .value' : 'get("count")' }}
      </text>
      <text x="665" y="165" text-anchor="middle" class="edge-label" :class="{ live: readTrack && !isRef }">
        track(GET)
      </text>
      <text x="908" y="210" text-anchor="middle" class="edge-label" :class="{ live: readTrack && !isRef }">
        Map → Dep
      </text>
      <text x="690" y="252" text-anchor="middle" class="edge-label" :class="{ live: isRef }">
        own Dep
      </text>
      <text x="718" y="405" text-anchor="middle" class="edge-label" :class="{ live: readTrack }">
        Link
      </text>
      <text x="298" y="388" text-anchor="middle" class="edge-label" :class="{ live: readTrack }">
        render({{ props.rendered ?? 0 }})
      </text>
      <text x="292" y="405" text-anchor="middle" class="edge-label" :class="{ live: writeSet }">
        set count = 1
      </text>
      <text x="690" y="322" text-anchor="middle" class="edge-label" :class="{ live: writeTrigger }">
        trigger()
      </text>
      <text x="712" y="440" text-anchor="middle" class="edge-label" :class="{ live: writeTrigger }">
        notify()
      </text>
      <text x="315" y="438" text-anchor="middle" class="edge-label" :class="{ live: writeRerun }">
        DOM 0 → 1
      </text>

      <!-- FLOW DOTS -->
      <circle v-if="readGet && beat === 2" r="6" class="flow-dot green">
        <animateMotion dur="1.15s" repeatCount="indefinite">
          <mpath href="#e-dom-proxy" />
        </animateMotion>
      </circle>

      <template v-if="readTrack && beat === 3">
        <circle r="5" class="flow-dot green">
          <animateMotion dur="1.25s" repeatCount="indefinite">
            <mpath href="#e-proxy-map" />
          </animateMotion>
        </circle>
        <circle r="5" class="flow-dot green">
          <animateMotion dur="1.1s" repeatCount="indefinite">
            <mpath href="#e-map-dep" />
          </animateMotion>
        </circle>
        <circle r="5" class="flow-dot green">
          <animateMotion dur="1.2s" repeatCount="indefinite">
            <mpath href="#e-dep-effect" />
          </animateMotion>
        </circle>
        <circle r="5" class="flow-dot green">
          <animateMotion dur="1.3s" repeatCount="indefinite">
            <mpath href="#e-effect-dom" />
          </animateMotion>
        </circle>
      </template>

      <circle v-if="writeSet && beat === 4" r="6" class="flow-dot red">
        <animateMotion dur="1.1s" repeatCount="indefinite">
          <mpath href="#e-user-proxy" />
        </animateMotion>
      </circle>

      <template v-if="writeTrigger && beat === 5">
        <circle r="6" class="flow-dot red">
          <animateMotion dur="1.1s" repeatCount="indefinite">
            <mpath href="#e-proxy-dep" />
          </animateMotion>
        </circle>
        <circle r="5" class="flow-dot red">
          <animateMotion dur="1.2s" repeatCount="indefinite">
            <mpath href="#e-trigger-dep-effect" />
          </animateMotion>
        </circle>
      </template>

      <circle v-if="writeRerun && beat === 6" r="6" class="flow-dot red">
        <animateMotion dur="1.2s" repeatCount="indefinite">
          <mpath href="#e-trigger-effect-dom" />
        </animateMotion>
      </circle>

      <template v-if="isRef">
        <circle r="5" class="flow-dot green">
          <animateMotion dur="1.2s" repeatCount="indefinite">
            <mpath href="#e-dom-proxy" />
          </animateMotion>
        </circle>
        <circle r="5" class="flow-dot green">
          <animateMotion dur="1.2s" repeatCount="indefinite">
            <mpath href="#e-ref-dep" />
          </animateMotion>
        </circle>
      </template>
    </g>
  </svg>
</template>
