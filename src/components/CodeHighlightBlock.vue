<script setup lang="ts">
import { computed, ref } from 'vue'
import { Check, Copy, ExternalLink, FileCode2 } from 'lucide-vue-next'
import { highlightCodeLine } from '@/utils/highlight'

const props = withDefaults(
  defineProps<{
    code: string
    title?: string
    filePath?: string
    highlightLines?: number[]
    repoFileId?: string
    maxHeight?: string
    accentColor?: 'emerald' | 'indigo' | 'amber'
  }>(),
  {
    title: '',
    filePath: '',
    highlightLines: () => [],
    repoFileId: '',
    maxHeight: '320px',
    accentColor: 'emerald',
  },
)

const emit = defineEmits<{
  (e: 'openRepo', repoFileId: string): void
}>()

const copied = ref(false)

const renderedLines = computed(() => {
  const highlightSet = new Set(props.highlightLines)
  return props.code.split('\n').map((text, idx) => {
    const lineNumber = idx + 1
    return {
      lineNumber,
      isHighlighted: highlightSet.has(lineNumber),
      html: highlightCodeLine(text),
    }
  })
})

async function copyCode() {
  try {
    await navigator.clipboard.writeText(props.code)
    copied.value = true
    setTimeout(() => {
      copied.value = false
    }, 1600)
  } catch {
    // fallback ignored
  }
}
</script>

<template>
  <div
    class="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/90 dark:bg-[#0b1020] overflow-hidden shadow-sm flex flex-col"
  >
    <!-- Header bar -->
    <div
      class="flex items-center justify-between gap-2 px-3 py-2 border-b border-slate-200 dark:border-slate-800/90 bg-slate-100/90 dark:bg-slate-900/80 text-xs"
    >
      <div class="flex items-center gap-2 min-w-0">
        <FileCode2
          class="w-3.5 h-3.5 shrink-0"
          :class="{
            'text-emerald-500': accentColor === 'emerald',
            'text-indigo-500': accentColor === 'indigo',
            'text-amber-500': accentColor === 'amber',
          }"
        />
        <span
          v-if="title"
          class="font-semibold text-slate-700 dark:text-slate-200 shrink-0"
        >
          {{ title }}
        </span>
        <span
          v-if="filePath"
          class="font-mono text-[11px] text-slate-500 dark:text-slate-400 truncate"
          :title="filePath"
        >
          {{ filePath }}
        </span>
      </div>

      <div class="flex items-center gap-1.5 shrink-0">
        <button
          v-if="repoFileId"
          type="button"
          class="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-medium bg-indigo-500/10 text-indigo-600 dark:text-indigo-300 hover:bg-indigo-500/20 border border-indigo-500/20 transition cursor-pointer"
          @click="emit('openRepo', repoFileId)"
        >
          <span>真实仓库源码</span>
          <ExternalLink class="w-3 h-3" />
        </button>
        <button
          type="button"
          class="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200 transition cursor-pointer"
          title="复制代码"
          @click="copyCode"
        >
          <Check v-if="copied" class="w-3.5 h-3.5 text-emerald-500" />
          <Copy v-else class="w-3.5 h-3.5" />
        </button>
      </div>
    </div>

    <!-- Code lines -->
    <div
      class="overflow-auto py-2 font-mono text-[12.5px] leading-[1.65]"
      :style="{ maxHeight }"
    >
      <div
        v-for="line in renderedLines"
        :key="line.lineNumber"
        class="flex items-start px-2 transition-colors duration-200"
        :class="
          line.isHighlighted
            ? 'bg-emerald-500/15 dark:bg-emerald-500/20 border-l-3 border-emerald-500'
            : 'border-l-3 border-transparent hover:bg-slate-200/40 dark:hover:bg-slate-800/40'
        "
      >
        <span
          class="w-7 pr-2.5 text-right select-none shrink-0 text-[11px] leading-[1.85]"
          :class="
            line.isHighlighted
              ? 'text-emerald-600 dark:text-emerald-300 font-bold'
              : 'text-slate-400 dark:text-slate-600'
          "
        >
          {{ line.lineNumber }}
        </span>
        <span
          class="whitespace-pre text-slate-800 dark:text-slate-200"
          v-html="line.html"
        />
      </div>
    </div>
  </div>
</template>
