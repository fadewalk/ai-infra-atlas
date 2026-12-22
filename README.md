# AI Infra Atlas

一张从 **GPU 到 Token** 的云原生 AI 基础设施地图（含 GitOps 交付层）。把 K8s 上跑模型训练与推理会用到的 **77 个组件**按七层归位，每层回答一个问题，并配 18 篇专题（架构图、选型表、核心问答）与 AI Infra 掌握蓝图。每个组件的抽屉里都给出「本站专题（看懂）→ 交互课程（学懂）→ AI-Fundamentals 手册（查准）」三层入口。

线上地址：<https://fadewalk.github.io/ai-infra-atlas/>

## 这个仓库解决什么问题

单独讲一个 CRD 或一个调度器，知识是碎的。真实工作中的问题长这样：

- 卡明明有，Pod 为什么 Pending？
- 8 台机器都空着，为什么 8 卡作业排不进去？
- vLLM 吞吐很好看，为什么用户还是说慢？
- 训练跑三天，GPU 利用率只有 45%，该从哪查？

这些问题横跨算力、调度、训练、推理、存储、网络、观测七层。所以这里先给坐标系（地图），再给纵深（18 篇专题覆盖高速网络、数据供给、并行训练、评测闭环、Agent/RAG、多租户治理、多模态、SRE 运维体系与 GPU 集群稳定性），最后才是单个组件（KubeBuilder）与端到端 Capstone 蓝图。

## 三层知识站怎么配合

| 站点 | 定位 | 体量 | 什么时候去 |
| --- | --- | --- | --- |
| **AI Infra Atlas**（本仓库） | 地图 / 罗盘 | 18 篇专题 · 77 组件 | 建立坐标系、做选型判断、重点速览 |
| [ai-infra-visual-course](https://fadewalk.github.io/ai-infra-visual-course/) | 交互课程 / 教材 | 17 章 · 77 个可视化课程页 · 计算器与自测练习 · 4 条 Capstone | 想真正学懂某个机制，动手算、动手点 |
| [AI-Fundamentals](https://fadewalk.github.io/AI-fundamentals/) | 手册 / 字典 | 948 篇中文文档 · 800+ 架构图 | 查准确出处、源码细节、生产参数 |

三者不重复：Atlas 只负责“定位、关系、取舍”。组件抽屉里的「交互课程」覆盖关键组件（新增 6 个专题课页）；「AI-Fundamentals 手册」已直链 69 个原有组件的对应专章（新增 8 个稳定性组件先由专题与课程承接）。首页用浅绿色卡片标出其中 43 个重点组件，并提供筛选与按层分组的清单。

## 页面结构

| 页面 | 内容 | 核心图 |
| --- | --- | --- |
| `index.html` | 可交互生产架构图（三条流、四种场景切换、点图层联动组件面板，77 个组件可点开抽屉，浅绿色卡片标出重点）、重点组件清单、端到端主线、三个判断、学习路径 | 三层生产架构图（数据/模型流 + 资源/控制流 + 网络底座）+ 数据→训练→权重→网关→引擎 主线图 |
| `landscape.html` | CNCF AI 版图：官方分类全景、组织与成熟度、调度关系、完整项目清单 | 版图全景图 |
| `gpu.html` | Device Plugin 与 DRA 两条准入链路、四种共享方式、GPU 排障顺序 | 双路线准入图 |
| `scheduling.html` | 三道闸门（准入 / gang / 绑定）、四调度器分工、配额借用写法 | 闸门与回退路径图 |
| `training.html` | TrainJob → JobSet → rank 会合 → AllReduce → checkpoint → 续训 | 训练生命周期闭环图 |
| `inference.html` | 请求的 7 跳、引擎选型、容量估算、P/D 分离判断 | 推理请求路径图 |
| `platform.html` | GPU 时间去哪了、存储三问、三种网络、五个指标、成本口径 | GPU 时间分布图 |
| `network.html` | L6 高速互联：机内 NVLink/NVSwitch 与机间 Leaf-Spine 两级拓扑、IB 与 RoCEv2（PFC/ECN/DCQCN）取舍、GPUDirect/GDS/NIXL 数据面、busbw 压测与 PFC 风暴排障 | 两级互联拓扑图 + 协议取舍图 |
| `gitops.html` | CI 只写 Git 的交付链路、Argo CD 对账与 Self-Heal、Argo Rollouts 金丝雀与 AnalysisRun、Argo CD / Flux / Rollouts 选型 | 交付链路图 + 对账回路图 + 渐进发布图 |
| `data.html` | 数据供给链：清洗去重、去污染、Tokenizer、版本血缘、DataLoader 与 Token 预算 | 数据供给与回流闭环图 |
| `parallel.html` | 分布式训练：DP/TP/PP/EP/CP 五切分、显存账、MFU、框架与后训练双引擎 | 五维切分与通信图 |
| `eval.html` | 评测、可观测与发布闭环：LLM-as-judge 校准、质量门禁、Registry、灰度与 trace | 评测发布闭环图 |
| `agentops.html` | Agent / RAG 基础设施：Gateway、Runtime、检索链、MCP 工具沙箱、记忆与 Guardrails | Agent 请求链路图 |
| `governance.html` | 多租户隔离、安全红线、Kueue 配额与 GPU FinOps 成本分摊 | 七层隔离与成本链路图 |
| `sre.html` | 跨层 SRE：千节点控制面规模治理、SLI/SLO 与错误预算、多窗口燃烧率告警、事件响应与无责复盘、巡检自愈工具骨架 | 规模治理与应急闭环图 |
| `stability.html` | 大规模 GPU 集群稳定性：DCGM/NPD 巡检、告警分组抑制与降噪、eBPF/Nsight 剖析、1000 节点控制面与镜像分发、自愈状态机与 OnCall 事故指挥 | 稳定性闭环图 + 自愈状态机图 + 规模与可观测链路图 |
| `multimodal.html` | 多模态与视频基础设施：token 暴涨、DiT 三块优化、VLM/语音/存储瓶颈 | 多模态推理与成本图 |
| `blueprint.html` | AI Infra 掌握蓝图：六层能力路线、三条 Capstone、验收标准 | 六层掌握路线图 |
| `extend.html` | 用 KubeBuilder 写 Operator（原《KubeBuilder 实战速通》全文） | 4 张手绘 SVG + 交互模拟器 |
| `404.html` | 自定义 404 页，引导回全部专题入口 | — |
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

`layer` 取 `L1`–`L7`（决定抽屉里的“本站专题”自动指向哪一页）；`tags` 取 `train` / `serve` / `sched` / `data` / `infra`；`rel` 取 `cncf` / `k8s` / `vendor` / `oss` / `infra`；重点组件加 `hot:true`（首页地图用浅绿色卡片标出，并进入重点组件清单）。`link`（交互课程）与 `doc`（AI-Fundamentals 手册）都可选；两者都没有时，抽屉会给出本站专题 + 手册检索提示。

## 概念搜索

全站支持统一搜索：按 `⌘K` / `Ctrl+K`、`/` 或点顶栏「搜索」打开，可按组件 / 专题 / 术语 / 课程筛选，支持中英文、缩写与常见别名（显存、KV Cache、PD 分离、Gang、GitOps 等）。组件条目可深链到抽屉（如 `index.html#c-vllm`），结果卡还能直达专题、课程与手册。

索引是静态文件 `search-index.json`，由脚本从 `index.html` 的 `ATLAS_DATA` 和专题页生成；改完组件或专题后重新跑一次即可：

```bash
python3 tools/build_search_index.py
```

搜索脚本在 `assets/search.js`，与课程站共用同一份，修改时两边保持同步。

## 技术说明

- 零依赖：无框架、无 CDN、无构建步骤，单个 HTML 可直接双击打开。
- 主题：跟随系统 `prefers-color-scheme`，可手动切换并记忆。
- 可访问性：地图项是真按钮，抽屉支持 Esc 关闭、Tab 焦点循环与关闭后焦点归还，交互元素有 `:focus-visible` 样式，`prefers-reduced-motion` 下关闭动效；图表带 `role="img"` 与文字描述。
- 分享与收录：每页带 canonical 与 Open Graph 元信息（`assets/og.png` 为分享封面），并配 `sitemap.xml`、`robots.txt`、`404.html`。
- 打印：`@media print` 隐藏导航与交互元素，保留正文与图。

## 许可

文字与图表原创，转载注明出处。组件名称与商标归各自项目与公司所有。