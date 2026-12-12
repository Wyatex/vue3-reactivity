<script setup lang="ts">
import { computed, nextTick, reactive, ref } from 'vue'
import type { EngineId } from './types/reactivity'
import { CHAPTERS } from './data/chaptersMeta'
import SidebarNav from './components/SidebarNav.vue'
import TopHeader from './components/TopHeader.vue'
import IntroHeroChapter from './components/IntroHeroChapter.vue'
import ConceptIntroCard from './components/ConceptIntroCard.vue'
import StepLabPlayer from './components/StepLabPlayer.vue'
import DeepDiveFaqSection from './components/DeepDiveFaqSection.vue'
import LiveReactivitySandbox from './components/LiveReactivitySandbox.vue'
import EngineArenaComparison from './components/EngineArenaComparison.vue'
import GlossaryDrawer from './components/GlossaryDrawer.vue'
import { ArrowLeft, ArrowRight } from 'lucide-vue-next'

const activeViewId = ref<string>('intro')
const activeEngine = ref<EngineId>('vue36')
const visitedIds = reactive(new Set<string>())
const mobileNavOpen = ref(false)
const isDark = ref(true)

const glossaryOpen = ref(false)
const focusTermId = ref<string | undefined>(undefined)
const repoFocusFileId = ref<string | undefined>('vue36-system')

const orderedViews = [
  { id: 'intro', label: '00. 零基础破冰与演进史' },
  ...CHAPTERS.map((c) => ({ id: c.id, label: `${c.number}. ${c.shortTitle}` })),
  { id: 'live-sandbox', label: '实战 · 自由交互推拉沙盒' },
  { id: 'engine-arena', label: '09. 三代架构对比与真实源码' },
]

const currentChapter = computed(() =>
  CHAPTERS.find((c) => c.id === activeViewId.value),
)

const currentOrderIdx = computed(() =>
  orderedViews.findIndex((v) => v.id === activeViewId.value),
)

const prevView = computed(() =>
  currentOrderIdx.value > 0 ? orderedViews[currentOrderIdx.value - 1] : null,
)

const nextView = computed(() =>
  currentOrderIdx.value >= 0 && currentOrderIdx.value < orderedViews.length - 1
    ? orderedViews[currentOrderIdx.value + 1]
    : null,
)

function navigateTo(viewId: string) {
  activeViewId.value = viewId
  if (CHAPTERS.some((c) => c.id === viewId)) {
    visitedIds.add(viewId)
  }
  window.scrollTo({ top: 0, behavior: 'smooth' })
}

function openGlossary(termId?: string) {
  focusTermId.value = termId
  glossaryOpen.value = true
}

function openRepoFile(fileId: string) {
  repoFocusFileId.value = fileId
  activeViewId.value = 'engine-arena'
  nextTick(() => {
    const el = document.getElementById('real-repo-explorer')
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }
  })
}

function toggleTheme() {
  isDark.value = !isDark.value
  document.documentElement.classList.toggle('dark', isDark.value)
}
</script>

<template>
  <div class="min-h-screen flex bg-[var(--bg-app)] text-[var(--text-main)]">
    <!-- Left Learning Path Sidebar -->
    <SidebarNav
      :active-view-id="activeViewId"
      :visited-ids="visitedIds"
      :mobile-open="mobileNavOpen"
      @select="navigateTo"
      @close-mobile="mobileNavOpen = false"
    />

    <!-- Right Main Workspace -->
    <div class="flex-1 min-w-0 flex flex-col">
      <TopHeader
        v-model:active-engine="activeEngine"
        :is-dark="isDark"
        @open-glossary="openGlossary()"
        @open-repo-arena="openRepoFile(repoFocusFileId || 'vue36-system')"
        @toggle-theme="toggleTheme"
        @open-mobile-nav="mobileNavOpen = true"
      />

      <main class="flex-1 w-full max-w-[1440px] mx-auto px-4 md:px-6 py-6 space-y-6">
        <!-- View 1: Beginner Zero-to-One Intro -->
        <IntroHeroChapter
          v-if="activeViewId === 'intro'"
          @navigate="navigateTo"
          @open-glossary="openGlossary"
        />

        <!-- View 2: Interactive Concept & Source Walkthrough Chapters (01 - 08) -->
        <template v-else-if="currentChapter">
          <ConceptIntroCard
            :chapter="currentChapter"
            :active-engine="activeEngine"
            @open-term="openGlossary"
            @select-engine="(eng) => (activeEngine = eng)"
          />

          <StepLabPlayer
            :scenarios="currentChapter.scenarios"
            v-model:engine="activeEngine"
            @open-repo="openRepoFile"
          />

          <DeepDiveFaqSection :faqs="currentChapter.faqs" />
        </template>

        <!-- View 3: Free Interactive Push-Pull Sandbox -->
        <LiveReactivitySandbox v-else-if="activeViewId === 'live-sandbox'" />

        <!-- View 4: 3-Engine Architecture Arena & Real Repo Source Explorer -->
        <EngineArenaComparison
          v-else-if="activeViewId === 'engine-arena'"
          :initial-file-id="repoFocusFileId"
        />

        <!-- Bottom Chapter Pagination Footer -->
        <footer
          class="pt-4 mt-6 border-t border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3"
        >
          <button
            v-if="prevView"
            type="button"
            class="inline-flex items-center gap-2 px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 hover:border-emerald-500/50 text-xs md:text-sm font-bold text-slate-700 dark:text-slate-200 transition cursor-pointer"
            @click="navigateTo(prevView.id)"
          >
            <ArrowLeft class="w-4 h-4 text-emerald-500" />
            <span>上一节：{{ prevView.label }}</span>
          </button>
          <div v-else />

          <button
            v-if="nextView"
            type="button"
            class="inline-flex items-center justify-end gap-2 px-5 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-xs md:text-sm font-bold text-white shadow-xs transition cursor-pointer"
            @click="navigateTo(nextView.id)"
          >
            <span>下一节：{{ nextView.label }}</span>
            <ArrowRight class="w-4 h-4" />
          </button>
        </footer>
      </main>
    </div>

    <!-- Global Searchable Vocabulary & Principle Encyclopedia Drawer -->
    <GlossaryDrawer
      :open="glossaryOpen"
      :focus-term-id="focusTermId"
      @close="glossaryOpen = false"
    />
  </div>
</template>
