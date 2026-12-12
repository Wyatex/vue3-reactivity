<script setup lang="ts">
import { ref } from 'vue'
import type { FaqItem } from '@/types/reactivity'
import CodeHighlightBlock from './CodeHighlightBlock.vue'
import { ChevronDown, HelpCircle } from 'lucide-vue-next'

defineProps<{
  faqs: FaqItem[]
}>()

const openIndex = ref<number | null>(0)

function toggle(idx: number) {
  openIndex.value = openIndex.value === idx ? null : idx
}
</script>

<template>
  <section
    v-if="faqs.length"
    class="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/50 p-4 md:p-5 shadow-2xs space-y-3"
  >
    <div class="flex items-center gap-2">
      <HelpCircle class="w-4.5 h-4.5 text-amber-500" />
      <h3 class="text-base font-bold text-slate-900 dark:text-white">
        小白灵魂拷问 &amp; 常见误区深度拆解
      </h3>
    </div>

    <div class="space-y-2.5">
      <div
        v-for="(item, idx) in faqs"
        :key="idx"
        class="rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden bg-slate-50/60 dark:bg-slate-900/70"
      >
        <button
          type="button"
          class="w-full flex items-center justify-between gap-3 px-4 py-3 text-left hover:bg-slate-100/80 dark:hover:bg-slate-800/60 transition cursor-pointer"
          @click="toggle(idx)"
        >
          <span class="text-xs md:text-sm font-bold text-slate-800 dark:text-slate-100">
            Q{{ idx + 1 }}. {{ item.question }}
          </span>
          <ChevronDown
            class="w-4 h-4 text-slate-400 shrink-0 transition-transform duration-200"
            :class="openIndex === idx ? 'rotate-180 text-emerald-500' : ''"
          />
        </button>

        <div
          v-if="openIndex === idx"
          class="px-4 pb-4 pt-1 border-t border-slate-200/60 dark:border-slate-800/80 space-y-2.5"
        >
          <p class="text-xs md:text-[13.5px] leading-relaxed text-slate-600 dark:text-slate-300 whitespace-pre-line">
            {{ item.answer }}
          </p>
          <CodeHighlightBlock
            v-if="item.codeTip"
            title="代码正误对照"
            :code="item.codeTip"
            max-height="160px"
          />
        </div>
      </div>
    </div>
  </section>
</template>
