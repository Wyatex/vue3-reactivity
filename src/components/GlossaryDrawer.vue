<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import { GLOSSARY_ITEMS } from '@/data/glossary'
import CodeHighlightBlock from './CodeHighlightBlock.vue'
import { BookOpen, Cpu, Search, Sparkles, X } from 'lucide-vue-next'

const props = defineProps<{
  open: boolean
  focusTermId?: string
}>()

const emit = defineEmits<{
  (e: 'close'): void
}>()

const query = ref('')
const activeCategory = ref<'全部' | '基础概念' | '核心数据结构' | '运行机制' | '高阶API与算法'>('全部')
const listRef = ref<HTMLElement | null>(null)

const categories = ['全部', '基础概念', '核心数据结构', '运行机制', '高阶API与算法'] as const

watch(
  () => [props.open, props.focusTermId],
  ([isOpen, termId]) => {
    if (isOpen && termId) {
      query.value = ''
      activeCategory.value = '全部'
      nextTick(() => {
        const el = listRef.value?.querySelector(`[data-term="${termId}"]`) as HTMLElement | null
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'center' })
        }
      })
    }
  },
)

const filteredItems = computed(() => {
  const kw = query.value.trim().toLowerCase()
  return GLOSSARY_ITEMS.filter((item) => {
    const matchCat = activeCategory.value === '全部' || item.category === activeCategory.value
    if (!matchCat) return false
    if (!kw) return true
    return (
      item.term.toLowerCase().includes(kw) ||
      item.enName.toLowerCase().includes(kw) ||
      item.shortDef.toLowerCase().includes(kw) ||
      item.detail.toLowerCase().includes(kw)
    )
  })
})
</script>

<template>
  <Teleport to="body">
    <div
      v-if="open"
      class="fixed inset-0 z-50 flex justify-end bg-slate-950/55 backdrop-blur-xs"
      @click.self="emit('close')"
    >
      <aside
        class="w-full max-w-2xl h-full bg-white dark:bg-[#0c1324] border-l border-slate-200 dark:border-slate-800 shadow-2xl flex flex-col"
      >
        <!-- Drawer Header -->
        <div class="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
          <div class="flex items-center gap-2.5">
            <div class="w-9 h-9 rounded-xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-300 flex items-center justify-center">
              <BookOpen class="w-5 h-5" />
            </div>
            <div>
              <h2 class="text-base font-extrabold text-slate-900 dark:text-white">
                响应式原理核心词汇与概念百科（{{ GLOSSARY_ITEMS.length }} 词条）
              </h2>
              <p class="text-xs text-slate-500 dark:text-slate-400">
                每个晦涩源码术语都配有“一句话定义 + 生活直觉比喻 + 三代引擎实现对照”
              </p>
            </div>
          </div>

          <button
            type="button"
            class="p-2 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition cursor-pointer"
            @click="emit('close')"
          >
            <X class="w-5 h-5" />
          </button>
        </div>

        <!-- Search & Category Filter -->
        <div class="px-5 py-3 border-b border-slate-200 dark:border-slate-800 space-y-2.5 bg-slate-50/70 dark:bg-slate-900/50">
          <div class="relative">
            <Search class="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              v-model="query"
              type="text"
              placeholder="搜索术语（如：Proxy、Link、activeSub、Pending、Lazy、分支切换...）"
              class="w-full pl-9 pr-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800/90 text-xs md:text-sm text-slate-800 dark:text-slate-100 focus:outline-none focus:border-emerald-500"
            />
          </div>

          <div class="flex flex-wrap gap-1.5">
            <button
              v-for="cat in categories"
              :key="cat"
              type="button"
              class="px-2.5 py-1 rounded-lg text-xs font-semibold transition cursor-pointer"
              :class="
                activeCategory === cat
                  ? 'bg-emerald-600 text-white'
                  : 'bg-slate-200/70 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-300/70 dark:hover:bg-slate-700'
              "
              @click="activeCategory = cat"
            >
              {{ cat }}
            </button>
          </div>
        </div>

        <!-- Terms Scroll List -->
        <div ref="listRef" class="flex-1 overflow-y-auto p-5 space-y-4">
          <div
            v-for="item in filteredItems"
            :key="item.id"
            :data-term="item.id"
            class="rounded-2xl border p-4 space-y-2.5 transition"
            :class="
              focusTermId === item.id
                ? 'border-emerald-500 bg-emerald-500/[0.06] ring-2 ring-emerald-500/30'
                : 'border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50'
            "
          >
            <div class="flex flex-wrap items-center justify-between gap-2">
              <div class="flex items-center gap-2 flex-wrap">
                <h3 class="text-base font-extrabold text-slate-900 dark:text-white">
                  {{ item.term }}
                </h3>
                <span class="font-mono text-xs px-2 py-0.5 rounded bg-slate-200/80 dark:bg-slate-800 text-emerald-700 dark:text-emerald-300">
                  {{ item.enName }}
                </span>
              </div>
              <span class="text-[11px] px-2 py-0.5 rounded-full bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 font-semibold">
                {{ item.category }}
              </span>
            </div>

            <p class="text-xs md:text-sm font-semibold text-slate-800 dark:text-slate-100 leading-relaxed">
              {{ item.shortDef }}
            </p>

            <div class="rounded-xl bg-amber-500/[0.07] border border-amber-500/20 px-3 py-2 text-xs text-slate-700 dark:text-slate-200 leading-relaxed">
              <span class="font-bold text-amber-700 dark:text-amber-300 inline-flex items-center gap-1">
                <Sparkles class="w-3.5 h-3.5" />
                直觉比喻：
              </span>
              {{ item.metaphor }}
            </div>

            <p class="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              {{ item.detail }}
            </p>

            <CodeHighlightBlock
              v-if="item.codeExample"
              :code="item.codeExample"
              max-height="155px"
            />

            <div
              v-if="item.engineNote"
              class="flex items-start gap-1.5 pt-1 text-[11.5px] text-indigo-700 dark:text-indigo-300"
            >
              <Cpu class="w-3.5 h-3.5 shrink-0 mt-0.5" />
              <span>{{ item.engineNote }}</span>
            </div>
          </div>

          <div
            v-if="!filteredItems.length"
            class="text-center py-12 text-sm text-slate-400"
          >
            没有找到匹配的术语，换个关键词试试吧
          </div>
        </div>
      </aside>
    </div>
  </Teleport>
</template>
