<script setup lang="ts">
interface NavItem {
  id: string
  num: string
  title: string
  sub: string
  soon?: boolean
}

interface NavGroup {
  label: string
  items: NavItem[]
}

const props = defineProps<{
  activeId: string
  mobileOpen: boolean
  progress: { current: number; total: number }
}>()

const emit = defineEmits<{
  (e: 'select', id: string): void
  (e: 'close'): void
}>()

const groups: NavGroup[] = [
  {
    label: '开始',
    items: [{ id: 'intro', num: '00', title: '零基础导览', sub: '变量为什么会“活”过来', soon: true }],
  },
  {
    label: '核心原理',
    items: [
      { id: 'ch1', num: '01', title: '响应式数据', sub: 'reactive / ref' },
      { id: 'ch2', num: '02', title: '依赖收集', sub: 'track / Link 链表', soon: true },
      { id: 'ch3', num: '03', title: '分支清理', sub: '过期依赖怎么剪', soon: true },
      { id: 'ch4', num: '04', title: '副作用清理', sub: 'onEffectCleanup', soon: true },
      { id: 'ch5', num: '05', title: '嵌套 Effect', sub: '调用栈保护', soon: true },
      { id: 'ch6', num: '06', title: '调度与批量', sub: 'microtask queue', soon: true },
      { id: 'ch7', num: '07', title: 'computed', sub: 'Push / Pull', soon: true },
      { id: 'ch8', num: '08', title: 'watch', sub: 'watchEffect / traverse', soon: true },
    ],
  },
  {
    label: '实验与附录',
    items: [
      { id: 'engines', num: '09', title: '三代账本', sub: 'Vue 3.5 / 3.6 / alien' },
      { id: 'arch', num: '10', title: '内核对比', sub: '3.5 vs 3.6 架构' },
      { id: 'glossary', num: '§', title: '术语便签', sub: 'pocket glossary' },
    ],
  },
]

function choose(item: NavItem) {
  if (item.soon) return
  emit('select', item.id)
}

const pct = () => {
  const total = Math.max(1, props.progress.total)
  return `${Math.min(100, Math.round((props.progress.current / total) * 100))}%`
}
</script>

<template>
  <aside class="chapter-sidebar" :class="{ open: mobileOpen }" aria-label="章节目录">
    <div class="sidebar-head">
      <span class="sidebar-brand">
        <strong>学习路径</strong>
        <small>Contents</small>
      </span>
      <button type="button" class="sidebar-close" aria-label="关闭目录" @click="emit('close')">×</button>
    </div>

    <nav class="sidebar-nav">
      <section v-for="group in groups" :key="group.label" class="sidebar-group">
        <p class="sidebar-label">{{ group.label }}</p>

        <button
          v-for="item in group.items"
          :key="item.id"
          type="button"
          class="sidebar-item"
          :class="{ active: item.id === activeId, soon: item.soon }"
          :disabled="item.soon"
          :aria-current="item.id === activeId ? 'page' : undefined"
          @click="choose(item)"
        >
          <span class="sidebar-num">{{ item.num }}</span>
          <span class="sidebar-text">
            <strong>{{ item.title }}</strong>
            <small>{{ item.sub }}</small>
          </span>
          <span v-if="item.soon" class="sidebar-soon">待写</span>
          <span v-else-if="item.id === activeId" class="sidebar-dot"></span>
        </button>
      </section>
    </nav>

    <div class="sidebar-progress">
      <p>
        本章进度
        <b>{{ props.progress.current }} / {{ props.progress.total }}</b>
      </p>
      <div class="sidebar-bar"><i :style="{ width: pct() }"></i></div>
      <small>分镜步进 · 支持自动播放</small>
    </div>
  </aside>

  <div v-if="mobileOpen" class="sidebar-backdrop" @click="emit('close')"></div>
</template>
