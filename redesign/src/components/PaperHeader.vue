<script setup lang="ts">
const emit = defineEmits<{
  (e: 'openNav'): void
}>()
</script>

<template>
  <header class="site-header">
    <div class="site-header-inner">
      <a class="brand" href="#top" aria-label="回到页首">
        <svg class="brand-mark" viewBox="0 0 48 48" aria-hidden="true">
          <defs>
            <filter id="logo-rough" x="-20%" y="-20%" width="140%" height="140%">
              <feTurbulence type="fractalNoise" baseFrequency="0.06" numOctaves="2" seed="4" result="n" />
              <feDisplacementMap in="SourceGraphic" in2="n" scale="1.4" />
            </filter>
          </defs>
          <g filter="url(#logo-rough)">
            <path d="M24 4.5 42 14v20L24 43.5 6 34V14Z" fill="none" stroke="#23262b" stroke-width="2.3" stroke-linejoin="round" />
            <path d="M15 17.5 24 33l9-15.5" fill="none" stroke="#0e9f6e" stroke-width="2.7" stroke-linecap="round" stroke-linejoin="round" />
            <circle cx="24" cy="11.5" r="1.9" fill="#d92a3f" />
          </g>
        </svg>

        <span class="brand-name">
          <strong>响应式实验记录本</strong>
          <small>Reactivity Lab Notes / Vol. 01</small>
        </span>
      </a>

      <div class="header-actions">
        <a class="header-source" href="#engines">源码账本</a>
        <span class="header-chapter"><i></i>01 响应式数据</span>
        <button type="button" class="header-menu" aria-label="打开章节目录" @click="emit('openNav')">
          <svg viewBox="0 0 18 18" width="16" height="16" aria-hidden="true">
            <path d="M2 5h14M2 9h14M2 13h9" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" />
          </svg>
          目录
        </button>
      </div>
    </div>

    <svg class="hand-rule" viewBox="0 0 1000 10" preserveAspectRatio="none" aria-hidden="true">
      <path d="M0 5 Q 180 1.5 360 5 T 720 4 T 1000 5" />
    </svg>
  </header>
</template>
