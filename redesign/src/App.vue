<script setup lang="ts">
import { ref } from 'vue'
import PaperHeader from './components/PaperHeader.vue'
import ChapterSidebar from './components/ChapterSidebar.vue'
import ChapterHero from './components/ChapterHero.vue'
import StepLab from './components/StepLab.vue'
import ArchitectureLab from './components/ArchitectureLab.vue'
import EngineNotes from './components/EngineNotes.vue'

const sidebarOpen = ref(false)
const stepProgress = ref({ current: 1, total: 5 })

function onProgress(payload: { current: number; total: number }) {
  stepProgress.value = payload
}

function scrollToSection(id: string) {
  const el = document.getElementById(id)
  if (!el) return
  window.scrollTo({ top: el.offsetTop - 18, behavior: 'smooth' })
}

function selectNav(id: string) {
  sidebarOpen.value = false
  if (id === 'intro' || id === 'ch1') {
    window.scrollTo({ top: 0, behavior: 'smooth' })
    return
  }
  if (id === 'engines') {
    scrollToSection('engines')
    return
  }
  if (id === 'arch') {
    scrollToSection('arch')
    return
  }
  if (id === 'glossary') {
    scrollToSection('lab')
  }
}

function toTop() {
  window.scrollTo({ top: 0, behavior: 'smooth' })
}
</script>

<template>
  <div class="page">
    <PaperHeader @open-nav="sidebarOpen = true" />

    <div class="app-shell">
      <ChapterSidebar
        active-id="ch1"
        :mobile-open="sidebarOpen"
        :progress="stepProgress"
        @select="selectNav"
        @close="sidebarOpen = false"
      />

      <main class="page-main">
        <ChapterHero />
        <StepLab @progress="onProgress" />
        <ArchitectureLab />
        <EngineNotes />
      </main>
    </div>

    <footer class="site-footer">
      <div class="footer-card">
        <div class="footer-next">
          <small>Next chapter · 02</small>
          <strong>副作用函数与 Link 链表</strong>
          <span>依赖收集、分支清理，以及四指针十字链表。</span>
        </div>
        <div class="footer-actions">
          <button type="button" class="btn-sketch small" disabled>下一章 · 施工中</button>
          <button type="button" class="btn-sketch small" @click="toTop">回到顶部 ↑</button>
        </div>
      </div>
      <p class="footer-meta">
        Reactivity Lab Notes · 风格样张 v0.3 · 连续时间轴 + 数据状态流转
      </p>
    </footer>
  </div>
</template>
