# Vue 3.5 / 3.6 & alien-signals 响应式原理交互式可视化实验室

面向零基础初学者、同时直通真实底层源码的现代交互式响应式原理学习应用。通过**生活直觉比喻 + 动态 SVG 拓扑图 + 用户侧代码与三代底层引擎源码双栏步进对照 + 实时自由推拉沙盒**，系统拆解 Vue 3.5、Vue 3.6 与 `alien-signals` 的核心实现。

## 快速启动

```bash
# 启动开发服务器（支持热更新）
pnpm dev

# 类型检查并构建生产产物
pnpm build
```

## 本地已拉取的真实对比源码仓库 (`./repos`)

应用直接通过 Vite `?raw` 加载并展示以下本地真实仓库源码及行级中文架构地标导读：

- `repos/vue-3.5` — Vue `v3.5.47` (`packages/reactivity` & `packages/runtime-core`)
- `repos/vue-3.6` — Vue `v3.6.0-rc.19` (`packages/reactivity/src/system.ts` 移植 `alien-signals` 新内核)
- `repos/alien-signals` — StackBlitz `alien-signals` `v3.2.1` (`src/system.ts` & `src/index.ts`)

## 课程与交互模块总览

- **00. 零基础破冰导览**：10 秒动手对比普通 JS 变量与响应式变量的本质差异，纵览三代响应式架构演进史。
- **01. 响应式数据 (`reactive` / `ref` / `signal`)**：`Proxy + Reflect`、`WeakMap → Map → Dep` 三级账本，以及 Vue 3.6 `RefImpl` 内联 `ReactiveNode` 内存减半优化。
- **02. 副作用函数、依赖收集与派发更新**：全局 `activeSub` 指针与四指针双向十字链表 `Link` 的建边、通知与原地零分配复用。
- **03. 分支切换与过期依赖清理**：直观对比 Vue 3.5 `version = -1` 标记扫描法 vs Vue 3.6 / `alien-signals` 的 `depsTail` 游标推进与尾部一刀截断法。
- **04. 用户副作用清理 (`onEffectCleanup`)**：解决异步搜索请求竞态覆盖与定时器泄漏，揭秘清理期间暂停 `activeSub = undefined` 的防污染机制。
- **05. 嵌套 Effect 与调用栈保护**：模拟父子组件嵌套渲染，演示 `prevSub` 栈帧现场恢复与 `HasChildEffect` 父子销毁链。
- **06. 调度执行 (`Scheduler`) 与批量合并**：微任务去重队列与 `startBatch` / `endBatch`，连续修改多次数据仅重绘 1 次 DOM。
- **07. `computed`、`Lazy` 惰性与 Push-Pull 推拉模型**：揭秘 `Dirty` 与 `Pending` 双状态机、`checkDirty` 值未变阻断传导（Bailout）及菱形依赖零闪烁（Glitch-Free）。
- **08. `watch` 与 `watchEffect` 全流程**：数据源归一化、`traverse()` 深度递归追踪、`oldVal/newVal` 对比、`flush: 'pre' | 'post' | 'sync'` 以及 Vue 3.6 `WatcherEffect` 类继承架构。
- **实战 · 自由交互实时推拉沙盒**：自由点击操作按钮实时拨动响应式图谱，观察分支剪断、缓存命中与无效渲染拦截。
- **09. 三代架构全景表、位掩码解码器与本地真实源码浏览器**：内置 6 位 `ReactiveFlags` 交互式拨码实验室与 15 个真实仓库文件对照阅读器。
- **全局核心词汇百科抽屉**：随时随地一键检索 22 个核心响应式概念与源码术语。
