<script setup lang="ts">
import { ENGINE_CARDS } from '../data/chapter1'
</script>

<template>
  <section id="engines" class="section">
    <div class="section-head">
      <p class="section-kicker">Same idea · Three ledgers</p>
      <h2 class="section-title">同一件事，<em>三种账本</em></h2>
      <p class="section-sub">
        同样是“值 + 订阅表”，三代引擎把账本放在了不同的地方。本章只切开 <code>ref</code> 的内存剖面：
        Vue 3.5 是双对象，3.6 把账本内联进自己，alien-signals 干脆用闭包。
      </p>
    </div>

    <div class="engine-grid">
      <article
        v-for="card in ENGINE_CARDS"
        :key="card.id"
        class="engine-card paper-card"
        :data-tone="card.tone"
      >
        <span class="tape tape-l"></span>

        <div class="engine-head">
          <span class="engine-name">{{ card.engine }}</span>
          <span class="engine-version">{{ card.version }}</span>
        </div>

        <svg
          v-if="card.id === 'vue35'"
          class="engine-xray sketch"
          viewBox="0 0 280 156"
          role="img"
          aria-label="Vue 3.5 的 ref 由 RefImpl 和内部 Dep 两个对象组成。"
        >
          <defs>
            <filter id="engine-rough-35" x="-10%" y="-10%" width="120%" height="120%">
              <feTurbulence type="fractalNoise" baseFrequency="0.04" numOctaves="2" seed="3" result="n" />
              <feDisplacementMap in="SourceGraphic" in2="n" scale="1.8" />
            </filter>
            <marker id="engine-arrow-35" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
              <path d="M0 0 L10 5 L0 10 Z" fill="#23262b" />
            </marker>
          </defs>
          <g filter="url(#engine-rough-35)">
            <rect x="22" y="28" width="98" height="92" rx="12" class="ink-fill" />
            <text x="71" y="58" class="mono tiny" text-anchor="middle">RefImpl</text>
            <text x="71" y="82" class="label small" text-anchor="middle">.value</text>
            <text x="71" y="102" class="mono tiny" text-anchor="middle">_value</text>

            <text x="140" y="78" class="label" font-size="26" text-anchor="middle">+</text>

            <rect x="160" y="28" width="98" height="92" rx="12" class="ink-fill" />
            <text x="209" y="58" class="mono tiny" text-anchor="middle">Dep</text>
            <text x="209" y="82" class="label small" text-anchor="middle">账本</text>
            <text x="209" y="102" class="mono tiny" text-anchor="middle">subs</text>

            <path d="M120 74 H158" class="ink thin" marker-end="url(#engine-arrow-35)" />
            <text x="140" y="136" class="label small muted" text-anchor="middle">两块独立内存</text>
          </g>
        </svg>

        <svg
          v-else-if="card.id === 'vue36'"
          class="engine-xray sketch"
          viewBox="0 0 280 156"
          role="img"
          aria-label="Vue 3.6 的 RefImpl 自身实现 ReactiveNode，账本内联在同一个对象里。"
        >
          <defs>
            <filter id="engine-rough-36" x="-10%" y="-10%" width="120%" height="120%">
              <feTurbulence type="fractalNoise" baseFrequency="0.04" numOctaves="2" seed="8" result="n" />
              <feDisplacementMap in="SourceGraphic" in2="n" scale="1.8" />
            </filter>
          </defs>
          <g filter="url(#engine-rough-36)">
            <rect x="54" y="20" width="172" height="108" rx="16" class="ink-fill" />
            <text x="140" y="46" class="mono tiny" text-anchor="middle">RefImpl</text>

            <rect x="74" y="58" width="132" height="52" rx="9" class="ink-fill" style="fill: #eaf7f0" />
            <text x="140" y="80" class="mono tiny" text-anchor="middle">ReactiveNode</text>
            <text x="140" y="98" class="mono tiny" text-anchor="middle">deps / subs / flags</text>

            <text x="240" y="82" class="label green" font-size="25">−50%</text>
            <text x="140" y="146" class="label small muted" text-anchor="middle">一块内存，账本长在身上</text>
          </g>
        </svg>

        <svg
          v-else
          class="engine-xray sketch"
          viewBox="0 0 280 156"
          role="img"
          aria-label="alien-signals 用函数闭包保存当前值、订阅表和状态位。"
        >
          <defs>
            <filter id="engine-rough-alien" x="-10%" y="-10%" width="120%" height="120%">
              <feTurbulence type="fractalNoise" baseFrequency="0.04" numOctaves="2" seed="12" result="n" />
              <feDisplacementMap in="SourceGraphic" in2="n" scale="1.8" />
            </filter>
          </defs>
          <g filter="url(#engine-rough-alien)">
            <path
              d="M58 40 Q140 8 222 40 Q252 78 222 116 Q140 148 58 116 Q28 78 58 40 Z"
              class="ink"
            />
            <text x="140" y="54" class="mono tiny" text-anchor="middle">signalOper.bind</text>
            <text x="140" y="78" class="label small" text-anchor="middle">{ value, subs }</text>
            <text x="140" y="102" class="mono tiny" text-anchor="middle">currentValue · flags</text>
            <text x="140" y="140" class="label small muted" text-anchor="middle">一个闭包，没有 class</text>
          </g>
        </svg>

        <h3 class="engine-headline">{{ card.headline }}</h3>
        <p class="engine-detail">{{ card.detail }}</p>
        <pre class="engine-code"><code>{{ card.code }}</code></pre>

        <div class="engine-foot">
          <span class="engine-badge">{{ card.badge }}</span>
          <a class="engine-link" :href="card.href" target="_blank" rel="noreferrer">源码 →</a>
        </div>
      </article>
    </div>
  </section>
</template>
