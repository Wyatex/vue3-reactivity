<template>
  <section id="top" class="hero">
    <div class="hero-copy">
      <p class="hero-kicker">Chapter 01 · 核心闭环</p>

      <h1 class="hero-title">
        响应式<span class="accent"
          >数据<svg class="ring" viewBox="0 0 200 100" preserveAspectRatio="none" aria-hidden="true">
            <ellipse cx="100" cy="50" rx="95" ry="42" pathLength="1" class="doodle-pen red delay-2" />
          </svg></span
        >
      </h1>

      <p class="hero-sub">一个变量，什么时候会被看见？</p>

      <p class="hero-lead">
        普通变量改了，页面不会动。响应式变量一改，所有读过它的人都会收到通知。这一章，我们拆开
        Vue 的 <strong>门卫</strong> 与 <strong>感应盒</strong>，看看一次读取和一次写入之间，到底发生了什么。
      </p>

      <div class="hero-meta">
        <span><i></i>8 分钟</span>
        <span><i></i>8 个分镜</span>
        <span><i></i>3 代引擎</span>
        <span><i></i>2 份源码</span>
      </div>

      <div class="hero-actions">
        <a class="btn-sketch" href="#lab">
          开始实验
          <svg width="16" height="18" viewBox="0 0 16 18" aria-hidden="true">
            <path d="M8 1v14M2.5 10.5 8 16l5.5-5.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" />
          </svg>
        </a>
        <a class="hero-scroll" href="#engines">先看三代账本 →</a>
      </div>
    </div>

    <div class="hero-doodle">
      <div class="paper-card">
        <span class="tape tape-l"></span>
        <span class="tape tape-r"></span>

        <svg viewBox="0 0 380 330" role="img" aria-label="手绘小图：一个写着 0 的变量小人，左边有人问“读我？”，右边有人问“改我？”，但它还没有被任何人登记。">
          <!-- speech bubble -->
          <rect x="212" y="40" width="148" height="80" rx="15" class="doodle-fill" />
          <path d="M252 120 L240 142 L274 121" class="doodle-pen" pathLength="1" />
          <text x="286" y="74" class="doodle-hand" text-anchor="middle" font-size="23">我只是个</text>
          <text x="286" y="101" class="doodle-hand" text-anchor="middle" font-size="23">变量</text>

          <!-- body -->
          <rect x="90" y="138" width="156" height="150" rx="30" class="doodle-fill" />
          <circle cx="145" cy="194" r="4.8" fill="#23262b" />
          <circle cx="195" cy="194" r="4.8" fill="#23262b" />
          <path d="M128 178 q10 -6 20 -1" class="doodle-pen" pathLength="1" />
          <path d="M182 178 q10 -5 20 1" class="doodle-pen" pathLength="1" />
          <path d="M154 220 Q168 231 182 220" class="doodle-pen" pathLength="1" />
          <text x="168" y="262" class="doodle-hand" text-anchor="middle" font-size="46">0</text>

          <!-- red circle around the value -->
          <ellipse cx="168" cy="246" rx="42" ry="27" pathLength="1" class="doodle-pen red delay-2" />

          <!-- waving hand -->
          <path d="M246 205 Q286 190 300 160" class="doodle-pen" pathLength="1" />
          <circle cx="302" cy="156" r="7" class="doodle-fill" />

          <!-- read / write arrows -->
          <path d="M34 190 Q56 190 78 196" class="doodle-pen green" pathLength="1" />
          <path d="M78 196 l-9 -6 l1 12 Z" fill="#0e9f6e" />
          <text x="24" y="172" class="doodle-hand green" font-size="21" fill="#0e9f6e">读我？</text>

          <path d="M344 238 H268" class="doodle-pen red" pathLength="1" />
          <path d="M268 238 l10 -6 l-1 12 Z" fill="#d92a3f" />
          <text x="322" y="266" class="doodle-hand red" font-size="21" fill="#d92a3f">改我？</text>

          <text x="344" y="124" class="doodle-hand muted" font-size="30" fill="#747a83">?</text>
          <path d="M118 326 Q184 320 254 326" class="doodle-pen" pathLength="1" opacity="0.5" />
          <text x="186" y="318" class="doodle-hand muted" text-anchor="middle" font-size="18" fill="#747a83">还没有人登记</text>
        </svg>

        <p class="doodle-lab">Fig. 0 — a value before reactivity</p>
      </div>
    </div>
  </section>
</template>
