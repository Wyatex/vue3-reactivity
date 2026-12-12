<script setup lang="ts">
import { computed } from 'vue'

const props = defineProps<{
  engine: 'vue35' | 'vue36'
  stage: number
}>()

const is35 = computed(() => props.engine === 'vue35')
const building = computed(() => props.stage === 0)
const reading = computed(() => props.stage === 1)
const writing = computed(() => props.stage === 2)
const tracking = computed(() => props.stage === 3)
const cleaning = computed(() => props.stage === 4)
const settled = computed(() => props.stage === 5)

const version = computed(() => (props.stage >= 2 ? 1 : 0))
const stale = computed(() => props.stage >= 3 && props.stage < 5)
const removed = computed(() => props.stage >= 4)
</script>

<template>
  <svg
    class="sketch arch-sketch"
    viewBox="0 0 1000 360"
    role="img"
    :aria-label="
      is35
        ? 'Vue 3.5 架构：RefImpl 和 Dep 两个对象，Link 类用四个指针和 version 维护依赖，分支清理通过扫描 version 为 -1 的 Link。'
        : 'Vue 3.6 架构：RefImpl 直接实现 ReactiveNode，Link 是普通对象，使用 depsTail 游标和 flags 位标记；分支清理从尾部截断。'
    "
  >
    <defs>
      <filter id="arch-rough" filterUnits="userSpaceOnUse" x="-40" y="-40" width="1100" height="440">
        <feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="2" seed="11" result="noise" />
        <feDisplacementMap in="SourceGraphic" in2="noise" scale="2.2" />
      </filter>
      <marker id="arch-green" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto-start-reverse">
        <path d="M0 0 L10 5 L0 10 Z" fill="#0e9f6e" />
      </marker>
      <marker id="arch-red" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto-start-reverse">
        <path d="M0 0 L10 5 L0 10 Z" fill="#d92a3f" />
      </marker>
      <marker id="arch-ink" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
        <path d="M0 0 L10 5 L0 10 Z" fill="#23262b" />
      </marker>
    </defs>

    <g filter="url(#arch-rough)">
      <!-- ================= Vue 3.5 ================= -->
      <g v-if="is35">
        <path
          d="M825 72 Q550 2 230 45"
          class="edge green"
          :class="{ live: reading, done: stage > 1 }"
          marker-end="url(#arch-green)"
        />
        <path
          d="M230 240 H320"
          class="edge green"
          :class="{ live: reading, done: stage > 1 }"
          marker-end="url(#arch-green)"
        />
        <path
          d="M610 185 H700"
          class="edge green"
          :class="{ live: reading, done: stage > 1 }"
          marker-end="url(#arch-green)"
        />
        <path
          d="M230 240 H320"
          class="edge red"
          :class="{ live: writing, done: stage > 2 }"
          marker-end="url(#arch-red)"
        />
        <path
          d="M610 185 H700"
          class="edge red"
          :class="{ live: writing, done: stage > 2 }"
          marker-end="url(#arch-red)"
        />
        <path d="M135 135 V195" class="edge" style="opacity: 0.45" marker-end="url(#arch-ink)" />

        <text x="530" y="22" text-anchor="middle" class="edge-label" :class="{ live: reading }">
          effect 读取 .value
        </text>
        <text x="160" y="170" class="edge-label" style="opacity: 0.7">new Dep()</text>
        <text x="275" y="228" text-anchor="middle" class="edge-label" :class="{ live: reading }">
          track / subs
        </text>
        <text x="655" y="173" text-anchor="middle" class="edge-label" :class="{ live: reading }">
          Link
        </text>

        <!-- RefImpl -->
        <g class="node visible" :class="{ active: stage <= 2 || settled }">
          <rect class="node-glow" x="28" y="33" width="214" height="114" rx="18" />
          <rect class="node-card" x="40" y="45" width="190" height="90" rx="12" />
          <text x="135" y="75" text-anchor="middle" class="node-title">RefImpl</text>
          <text x="135" y="97" text-anchor="middle" class="node-sub">_value / _rawValue</text>
          <text x="135" y="120" text-anchor="middle" class="node-state">对象 1</text>
        </g>

        <!-- Dep -->
        <g class="node visible" :class="{ active: stage <= 2 || settled }">
          <rect class="node-glow" x="28" y="183" width="214" height="114" rx="18" />
          <rect class="node-card" x="40" y="195" width="190" height="90" rx="12" />
          <text x="135" y="225" text-anchor="middle" class="node-title">Dep</text>
          <text x="135" y="247" text-anchor="middle" class="node-sub">version = {{ version }}</text>
          <text x="135" y="270" text-anchor="middle" class="node-state">对象 2</text>
        </g>

        <!-- Link class -->
        <g class="node" :class="{ visible: stage >= 1, active: reading || writing || tracking || cleaning }">
          <rect class="node-glow" x="308" y="58" width="314" height="254" rx="20" />
          <rect class="node-card" x="320" y="70" width="290" height="230" rx="14" />
          <text x="465" y="100" text-anchor="middle" class="node-title">Link class</text>
          <text x="465" y="122" text-anchor="middle" class="node-sub">prevDep / nextDep</text>
          <text x="465" y="138" text-anchor="middle" class="node-sub">prevSub / nextSub</text>

          <g :opacity="1">
            <rect x="338" y="155" width="254" height="44" rx="7" class="node-card" />
            <text x="350" y="174" class="node-sub">Link A · showSecret</text>
            <text x="350" y="190" class="node-sub">dep / sub</text>
            <text x="578" y="182" text-anchor="end" class="node-state">{{ stage >= 3 ? 'v = 1' : 'v = 0' }}</text>
          </g>

          <g :opacity="removed ? 0.18 : 1">
            <rect x="338" y="220" width="254" height="44" rx="7" class="node-card" />
            <text x="350" y="239" class="node-sub">Link B · count</text>
            <text x="350" y="255" class="node-sub">dep / sub</text>
            <text x="578" y="247" text-anchor="end" class="node-state">{{ removed ? '—' : stale ? 'v = -1' : 'v = 0' }}</text>
          </g>

          <text v-if="reading" x="465" y="286" text-anchor="middle" class="node-state">activeLink</text>
          <text v-if="cleaning" x="465" y="286" text-anchor="middle" class="node-state" fill="#d92a3f">
            cleanupDeps() 扫描 v = -1
          </text>

          <g v-if="removed" class="edge red" style="opacity: 1">
            <path d="M340 242 L590 242" stroke-dasharray="7 6" />
            <path d="M560 232 L582 252 M582 232 L560 252" />
          </g>
        </g>

        <!-- effect -->
        <g class="node" :class="{ visible: stage >= 1, active: reading || writing || tracking || cleaning || settled }">
          <rect class="node-glow" x="688" y="58" width="274" height="254" rx="20" />
          <rect class="node-card" x="700" y="70" width="250" height="230" rx="14" />
          <text x="825" y="100" text-anchor="middle" class="node-title">effect</text>
          <text x="825" y="122" text-anchor="middle" class="node-sub">deps / depsTail</text>
          <text x="825" y="146" text-anchor="middle" class="node-state">flags: ACTIVE | TRACKING</text>
          <text x="825" y="176" text-anchor="middle" class="node-sub">deps: Link A{{ removed ? '' : ' → Link B' }}</text>
          <text v-if="tracking" x="825" y="202" text-anchor="middle" class="node-state">prepareDeps(): 全部 v = -1</text>
          <text v-if="cleaning" x="825" y="202" text-anchor="middle" class="node-state" fill="#d92a3f">
            B 被 cleanupDeps 摘除
          </text>
          <text v-if="settled" x="825" y="202" text-anchor="middle" class="node-state">v 比对通过 · dirty = false</text>
          <text x="825" y="240" text-anchor="middle" class="node-sub">depsTail → Link A</text>
        </g>

        <circle v-if="reading" r="5" class="flow-dot green">
          <animateMotion dur="1.3s" repeatCount="indefinite">
            <mpath href="#arch35-read" />
          </animateMotion>
        </circle>
        <circle v-if="writing" r="5" class="flow-dot red">
          <animateMotion dur="1.1s" repeatCount="indefinite">
            <mpath href="#arch35-write" />
          </animateMotion>
        </circle>
        <path id="arch35-read" d="M825 72 Q550 2 230 45" fill="none" stroke="none" />
        <path id="arch35-write" d="M230 240 H610" fill="none" stroke="none" />
      </g>

      <!-- ================= Vue 3.6 ================= -->
      <g v-else>
        <path
          d="M825 72 Q550 2 250 45"
          class="edge green"
          :class="{ live: reading, done: stage > 1 }"
          marker-end="url(#arch-green)"
        />
        <path
          d="M250 120 H330"
          class="edge green"
          :class="{ live: reading, done: stage > 1 }"
          marker-end="url(#arch-green)"
        />
        <path
          d="M630 185 H700"
          class="edge green"
          :class="{ live: reading, done: stage > 1 }"
          marker-end="url(#arch-green)"
        />
        <path
          d="M250 120 H330"
          class="edge red"
          :class="{ live: writing, done: stage > 2 }"
          marker-end="url(#arch-red)"
        />
        <path
          d="M630 185 H700"
          class="edge red"
          :class="{ live: writing, done: stage > 2 }"
          marker-end="url(#arch-red)"
        />

        <text x="530" y="22" text-anchor="middle" class="edge-label" :class="{ live: reading }">
          effect 读取 .value
        </text>
        <text x="290" y="108" text-anchor="middle" class="edge-label" :class="{ live: reading }">
          link(dep, sub)
        </text>
        <text x="665" y="173" text-anchor="middle" class="edge-label" :class="{ live: reading }">
          notify()
        </text>

        <!-- inline RefImpl -->
        <g class="node visible" :class="{ active: stage <= 2 || settled }">
          <rect class="node-glow" x="38" y="33" width="224" height="244" rx="20" />
          <rect class="node-card" x="50" y="45" width="200" height="220" rx="14" />
          <text x="150" y="75" text-anchor="middle" class="node-title">RefImpl</text>
          <text x="150" y="97" text-anchor="middle" class="node-sub">implements ReactiveNode</text>
          <path d="M70 110 H230" class="edge" style="opacity: 0.35" />
          <text x="150" y="134" text-anchor="middle" class="node-sub">subs / subsTail</text>
          <text x="150" y="158" text-anchor="middle" class="node-sub">_value = 1</text>
          <text x="150" y="188" text-anchor="middle" class="node-state">flags: Mutable{{ writing ? ' | Dirty | Pending' : '' }}</text>
          <text x="150" y="218" text-anchor="middle" class="node-state">对象 1 · 无额外 Dep</text>
          <text x="150" y="244" text-anchor="middle" class="node-sub">dep → this</text>
        </g>

        <!-- plain Link -->
        <g class="node" :class="{ visible: stage >= 1, active: reading || writing || tracking || cleaning }">
          <rect class="node-glow" x="318" y="58" width="324" height="254" rx="20" />
          <rect class="node-card" x="330" y="70" width="300" height="230" rx="14" />
          <text x="480" y="100" text-anchor="middle" class="node-title">Link 普通对象</text>
          <text x="480" y="122" text-anchor="middle" class="node-sub">dep / sub</text>
          <text x="480" y="138" text-anchor="middle" class="node-sub">prevDep / nextDep</text>

          <g :opacity="1">
            <rect x="348" y="155" width="264" height="44" rx="7" class="node-card" />
            <text x="360" y="174" class="node-sub">Link A · showSecret</text>
            <text x="360" y="190" class="node-sub">version = globalVersion</text>
            <text x="598" y="182" text-anchor="end" class="node-state">{{ stage >= 3 ? '1' : '0' }}</text>
          </g>

          <g :opacity="removed ? 0.18 : 1">
            <rect x="348" y="220" width="264" height="44" rx="7" class="node-card" />
            <text x="360" y="239" class="node-sub">Link B · count</text>
            <text x="360" y="255" class="node-sub">version = globalVersion</text>
            <text x="598" y="247" text-anchor="end" class="node-state">{{ removed ? '—' : stale ? 'stale' : '0' }}</text>
          </g>

          <text v-if="tracking" x="480" y="286" text-anchor="middle" class="node-state">depsTail → A</text>
          <text v-if="cleaning" x="480" y="286" text-anchor="middle" class="node-state" fill="#d92a3f">
            endTracking(): 从 depsTail.next 截断
          </text>

          <g v-if="removed" class="edge red" style="opacity: 1">
            <path d="M350 242 L600 242" stroke-dasharray="7 6" />
            <path d="M570 232 L592 252 M592 232 L570 252" />
          </g>
        </g>

        <!-- effect -->
        <g class="node" :class="{ visible: stage >= 1, active: reading || writing || tracking || cleaning || settled }">
          <rect class="node-glow" x="688" y="58" width="274" height="254" rx="20" />
          <rect class="node-card" x="700" y="70" width="250" height="230" rx="14" />
          <text x="825" y="100" text-anchor="middle" class="node-title">effect</text>
          <text x="825" y="122" text-anchor="middle" class="node-sub">deps / depsTail</text>
          <text x="825" y="146" text-anchor="middle" class="node-state">flags: Watching{{ writing ? ' | Pending' : '' }}</text>
          <text x="825" y="176" text-anchor="middle" class="node-sub">deps: A{{ removed ? '' : ' → B' }}</text>
          <text v-if="tracking" x="825" y="202" text-anchor="middle" class="node-state">startTracking(): tail = A</text>
          <text v-if="cleaning" x="825" y="202" text-anchor="middle" class="node-state" fill="#d92a3f">
            B 被尾部截断
          </text>
          <text v-if="settled" x="825" y="202" text-anchor="middle" class="node-state">checkDirty() → clean</text>
          <text x="825" y="240" text-anchor="middle" class="node-sub">depsTail → Link A</text>
        </g>

        <circle v-if="reading" r="5" class="flow-dot green">
          <animateMotion dur="1.3s" repeatCount="indefinite">
            <mpath href="#arch36-read" />
          </animateMotion>
        </circle>
        <circle v-if="writing" r="5" class="flow-dot red">
          <animateMotion dur="1.1s" repeatCount="indefinite">
            <mpath href="#arch36-write" />
          </animateMotion>
        </circle>
        <path id="arch36-read" d="M825 72 Q550 2 250 45" fill="none" stroke="none" />
        <path id="arch36-write" d="M250 120 H630" fill="none" stroke="none" />
      </g>
    </g>
  </svg>
</template>
