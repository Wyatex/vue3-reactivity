# 响应式实验记录本 · 新交互风格样张

这是 `feature/new-viewer` 分支下的重设计样张。目标不是把原来的深色仪表盘换皮，而是换一套**叙事方式**：
把响应式原理讲成一页可以点击步进的手绘实验记录。

当前只实现 **第 01 章「响应式数据（reactive / ref）」**，用来验证风格是否成立。

## 运行

```bash
# 在仓库根目录
pnpm dev:redesign
```

打开 `http://localhost:5174/redesign/`。现有的 `pnpm dev` 和原应用完全不受影响。

也可以直接用原来的开发命令：`pnpm dev` 后访问 `http://localhost:5173/redesign/`。

## 构建

`redesign/index.html` 已经作为第二个入口接入根目录的 Vite 构建：

```bash
pnpm build
pnpm preview
```

产物：

- `dist/index.html` —— 原应用
- `dist/redesign/index.html` —— 新风格第 01 章
- `pnpm preview` 后访问 `http://localhost:4173/redesign/`

GitHub Pages 的 `BASE_PATH` 也已验证，构建后的资源路径会带上仓库前缀。

## 视觉语言

| 元素 | 规则 |
| --- | --- |
| 纸面 | 米白底 + 26px 浅蓝方格，固定网点，不随滚动移动 |
| 墨线 | `#23262b`，2.6px，圆头圆角，叠加 SVG 湍流置换滤镜制造手抖 |
| 手写标题 | Caveat（拉丁）+ 马善政（中文），只用在大标题、旁注、按钮 |
| 正文 | Newsreader + Noto Serif SC，保证长段中文可读 |
| 高亮 | 黄色荧光笔 `#ffe872`，只标关键词，不标整句 |
| 语义色 | 绿 = track 读取；红 = trigger 写入；紫 = computed / 第三引擎 |
| 卡片 | 纸片 + 歪斜圆角 + 3px 实心投影 + 胶带，不做玻璃拟态 |
| 动效 | 先画线、再写字、最后上色；所有动画都为“解释一个动作”服务 |

## 交互结构

1. **Hero**：手写标题 + 红笔圈词 + 一张会自己画出来的小图，不再套卡片边框。
2. **左侧目录**：笔记本风格的章节索引，01–08、实战与附录；当前只有 01 可进入，其余标记“待写”。移动端变成抽屉。
3. **Step Lab（连续时间轴）**：
   - 时间轴上有 8 个节点：变量 → Proxy → get → track → set → trigger → rerun → ref；
   - 节点可点击跳跃，整条时间轴可拖动 scrub；
   - 播放键直接嵌在时间轴左侧，“连续播放”以固定速度一次性走完 8 个阶段；
   - 动画占据整行，文字、代码和数据状态放在动画**下方**，不再从右侧挤压舞台；
   - `target.count` 与 `DOM` 分开显示：set 只改 target，effect rerun 后 DOM 才更新；
   - `读取 count` / `写入 count++` 触发绿色 track、红色 trigger 数据流；
   - 图里的 DOM、Proxy/RefImpl、targetMap/Dep、effect、用户事件都是可点击热区。
4. **流程便签**：Proxy / track / trigger / activeSub 四张带图钉的便签直接摆在动画右侧，不固定到视口；点击在便签下方展开 dropdown。移动端收进动画上方一排。
5. **Engine Cards**：三张“账本剖面”纸片，比较 Vue 3.5 / 3.6 / alien-signals 的对象数量。
6. **内核对比实验**：可切换 Vue 3.5 / 3.6 的第二条时间轴。
   - 6 个阶段：建图 → 读取 → 写入 → 重跑 → 清理 → 结算；
   - 同一阶段直接对比两套数据结构；
   - 3.5 用 RefImpl + Dep 两个对象、Link class、version=-1 扫描清理；
   - 3.6 用单对象 ReactiveNode、普通 Link、depsTail 游标、尾部截断、Dirty/Pending flags；
   - 时间轴同样支持点击跳跃、拖动 scrub 和连续播放。

> 动画仍然使用 SVG，而不是 Canvas。手绘抖动滤镜、中文手写字体、代码文字清晰度和节点点击热区都更适合 SVG；当前是时间轴驱动的连续动画，不是滚动 60fps 场景，性能足够。后续如果要做大量粒子或复杂拖拽，再加 Canvas 层。

## 数据状态线

八个阶段对应 Vue 3.5 的真实链路：

```text
普通变量
  → reactive() 创建 Proxy(get / set handler)
  → get 拦截：Reflect.get → track(target, GET, key)
  → track：targetMap(WeakMap) → Map(key) → Dep → Link(activeSub, dep)
  → set 拦截：Reflect.set → hasChanged → trigger(target, SET, key)
  → trigger：dep.version++ / globalVersion++ → notify → scheduler.queue
  → effect.run()：prepareDeps → 重新 track → cleanupDeps → DOM 更新
  → ref：RefImpl 自带 Dep，getter/setter 走同一套 track / trigger
```

## 文件结构

```
redesign/
├─ index.html
├─ src/
│  ├─ main.ts
│  ├─ style.css                  # 纸面、墨线、时间轴、图钉便签、动效
│  ├─ App.vue                    # 页头 / 目录 / 页脚
│  ├─ data/chapter1.ts           # 本章 8 个分镜、引擎卡片、术语
│  └─ components/
│     ├─ PaperHeader.vue
│     ├─ ChapterSidebar.vue      # 笔记本目录（桌面固定 / 移动抽屉）
│     ├─ ChapterHero.vue
│     ├─ StepLab.vue             # 连续时间轴、播放、读写数据流
│     ├─ ReactivitySketch.vue    # 手绘 SVG 舞台 + 点击热区 + 数据流脉冲
│     ├─ ArchitectureLab.vue     # 3.5 / 3.6 可切换时间轴与说明
│     ├─ ArchitectureSketch.vue  # 3.5 / 3.6 两套内核的手绘对比图
│     ├─ FlowNotes.vue           # 带图钉的可展开术语便签
│     └─ EngineNotes.vue
```

## 设计约束

- **不照搬原应用的深色 + 霓虹 + 仪表盘**；新风格是浅色纸面、黑墨、少量红绿语义色。
- **不照搬 Freehand 的英文论文内容**；只借它的纸面、手绘和“画出来”的节奏。
- 大区块尽量不使用卡片边框，靠留白、胶带、手绘线和便签来组织页面。
- 语义色一旦确定就不复用：绿色永远表示 track，红色永远表示 trigger。
- 正文最小 15px，行高 ≥ 1.6；手写字体只做标题和旁注。
- 时间轴是唯一的流程控制：点击节点跳跃，拖动滑块 scrub，播放按钮连续执行。

## 还差什么

- 章节 02–08 的分镜脚本（同一套 `StoryBeat` 数据结构 + 各自的 SVG 舞台）。
- 左侧目录目前只有 01、09、术语便签可点，其余是占位。
- 源码浏览器（真实 `repos/` 文件）还没有搬进新风格。
- 移动端分镜舞台目前是整体等比缩放，角色偏小；下一轮需要为窄屏单独重排 SVG 场景。
- SVG 湍流滤镜在低端手机上可能掉帧，必要时按设备关闭滤镜、只保留手绘路径。


