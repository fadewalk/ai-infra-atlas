# AI Infra Atlas

一张从 **GPU 到 Token** 的云原生 AI 基础设施地图（含 GitOps 交付层）。把 K8s 上跑模型训练与推理会用到的 **69 个组件**按七层归位，每层回答一个问题，并配端到端架构图、选型表与常问问答。每个组件的抽屉里都给出「本站专题（看懂）→ 交互课程（学懂）→ AI-Fundamentals 手册（查准）」三层入口。

线上地址：<https://fadewalk.github.io/ai-infra-atlas/>

## 这个仓库解决什么问题

单独讲一个 CRD 或一个调度器，知识是碎的。真实工作中的问题长这样：

- 卡明明有，Pod 为什么 Pending？
- 8 台机器都空着，为什么 8 卡作业排不进去？
- vLLM 吞吐很好看，为什么用户还是说慢？
- 训练跑三天，GPU 利用率只有 45%，该从哪查？

这些问题横跨算力、调度、训练、推理、存储、网络、观测七层。所以这里先给坐标系（地图），再给纵深（专题），最后才是单个组件（KubeBuilder）。

## 三层知识站怎么配合

| 站点 | 定位 | 体量 | 什么时候去 |
| --- | --- | --- | --- |
| **AI Infra Atlas**（本仓库） | 地图 / 罗盘 | 8 页 · 69 组件 · 7 张主图 | 建立坐标系、做选型判断、常问速览 |
| [ai-infra-visual-course](https://fadewalk.github.io/ai-infra-visual-course/) | 交互课程 / 教材 | 14 课 · 59 个可视化页 · 计算器与题库 | 想真正学懂某个机制，动手算、动手点 |
| [AI-Fundamentals](https://fadewalk.github.io/AI-fundamentals/) | 手册 / 字典 | 948 篇中文文档 · 800+ 架构图 | 查准确出处、源码细节、生产参数 |

三者不重复：Atlas 只负责“定位、关系、取舍”。组件抽屉里的「交互课程」覆盖 34 个组件；「AI-Fundamentals 手册」已直链全部 69 个组件的对应专章（其中 37 篇为 2026-12 新增）。首页用浅绿色卡片标出其中 39 个「常问」重点组件，并提供筛选与按层分组的清单。

## 页面结构

| 页面 | 内容 | 核心图 |
| --- | --- | --- |
| `index.html` | 七层生态地图（69 个组件，可筛选、可点开、浅绿色卡片标出「常问」重点）、常问清单、端到端主线、三个判断、学习路径 | 数据→训练→权重→网关→引擎 主线图 |
| `gpu.html` | Device Plugin 与 DRA 两条准入链路、四种共享方式、GPU 排障顺序 | 双路线准入图 |
| `scheduling.html` | 三道闸门（准入 / gang / 绑定）、四调度器分工、配额借用写法 | 闸门与回退路径图 |
| `training.html` | TrainJob → JobSet → rank 会合 → AllReduce → checkpoint → 续训 | 训练生命周期闭环图 |
| `inference.html` | 请求的 7 跳、引擎选型、容量估算、P/D 分离判断 | 推理请求路径图 |
| `platform.html` | GPU 时间去哪了、存储三问、三种网络、五个指标、成本口径 | GPU 时间分布图 |
| `gitops.html` | CI 只写 Git 的交付链路、Argo CD 对账与 Self-Heal、Argo Rollouts 金丝雀与 AnalysisRun、Argo CD / Flux / Rollouts 选型 | 交付链路图 + 对账回路图 + 渐进发布图 |
| `extend.html` | 用 KubeBuilder 写 Operator（原《KubeBuilder 实战速通》全文） | 4 张手绘 SVG + 交互模拟器 |
| `404.html` | 自定义 404 页，引导回七个页面入口 | — |
| `assets/` | 共享样式 `atlas.css`、脚本 `atlas.js`、站点图标 `favicon.svg`、分享封面 `og.png` | — |
| `robots.txt` / `sitemap.xml` | 搜索引擎收录入口 | — |

## 内容原则

1. **地图不重复课程与手册**：需要公式推导、压测数据、逐步实验的内容，链到配套课程 [ai-infra-visual-course](https://fadewalk.github.io/ai-infra-visual-course/)；需要原文细节与源码分析的内容，链到手册 [AI-Fundamentals](https://fadewalk.github.io/AI-fundamentals/)；本仓库只负责“定位、关系、取舍”。
2. **每个组件只回答三件事**：它在哪一层、它解决什么、不用它会怎样。
3. **能画出来才算懂**：每页主图都是可缩放的内联 SVG，可打印、可截图进 PPT。
4. **说法可核对**：组件归属（CNCF / SIG / 厂商 / 开源）在卡片里标注；版本相关结论（如 DRA 1.34 GA）以官方文档为准，页面内不写具体小版本号的地方默认按“当前稳定版”理解。

## 本地预览

纯静态，无需构建：

```bash
cd ai-infra-atlas
python3 -m http.server 8080
# 打开 http://localhost:8080/
```

## 如何加一个组件

编辑 `index.html` 里的 `window.ATLAS_DATA`，追加一项即可，地图与筛选会自动更新：

```js
{id:'my-comp', name:'组件名', layer:'L2', tags:['sched','train'], rel:'cncf', org:'CNCF 孵化',
 desc:'一句话说清它做什么。', why:'一句话说清不用它会怎样。',
 link:'https://…/课程页.html', linkText:'看某节课',
 doc:'https://fadewalk.github.io/AI-fundamentals/docs/…/', docText:'手册专章标题'}
```

`layer` 取 `L1`–`L7`（决定抽屉里的“本站专题”自动指向哪一页）；`tags` 取 `train` / `serve` / `sched` / `data` / `infra`；`rel` 取 `cncf` / `k8s` / `vendor` / `oss` / `infra`；重点组件加 `hot:true`（首页地图用浅绿色卡片标出，并进入常问清单）。`link`（交互课程）与 `doc`（AI-Fundamentals 手册）都可选；两者都没有时，抽屉会给出本站专题 + 手册检索提示。

## 技术说明

- 零依赖：无框架、无 CDN、无构建步骤，单个 HTML 可直接双击打开。
- 主题：跟随系统 `prefers-color-scheme`，可手动切换并记忆。
- 可访问性：地图项是真按钮，抽屉支持 Esc 关闭、Tab 焦点循环与关闭后焦点归还，交互元素有 `:focus-visible` 样式，`prefers-reduced-motion` 下关闭动效；图表带 `role="img"` 与文字描述。
- 分享与收录：每页带 canonical 与 Open Graph 元信息（`assets/og.png` 为分享封面），并配 `sitemap.xml`、`robots.txt`、`404.html`。
- 打印：`@media print` 隐藏导航与交互元素，保留正文与图。

## 许可

文字与图表原创，转载注明出处。组件名称与商标归各自项目与公司所有。