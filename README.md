# KubeBuilder 实战速通

一个面向 Kubernetes Operator 学习者与面试准备者的中文静态教程站：4 张手绘图讲清 CRD / Controller / Reconcile / OwnerReference，配 26 道面试题、12 张翻转闪卡与一页速查表。单文件、零依赖、无需构建。

## 本地预览

直接用浏览器打开 `index.html`，或启动任意静态文件服务器：

```bash
python3 -m http.server 8080
# 访问 http://localhost:8080
```

## 页面结构

| 编号 | 章节 | 作用 |
| --- | --- | --- |
| 00 | 60 秒速览 | 四句话心智模型 + 餐厅类比 |
| 01 | 全景架构 | 图 1：用户 → API Server → Informer → 队列 → Reconcile → 子资源 |
| 02 | Reconcile 循环 | 图 2：五步对账流程 + 5 场景交互模拟 |
| 03 | 跑通最小闭环 | Quick Start 六步 |
| 04 | 工程结构 | 目录树与 make 目标对照 |
| 05 | 代码四处要害 | 类型 / Reconcile / Watch / RBAC 四 Tab |
| 06 | API 设计规则 | Spec-Status 边界、版本、校验取舍 |
| 07 | OwnerRef 与级联 | 图 3：回收链与事件反查 |
| 08 | 进阶高频考点 | Finalizer、Predicate、缓存、并发、Webhook、测试 |
| 09 | 排障速查 | 图 4：症状→根因→动作 + 决策树 |
| 10 | 面试题库 | 30 秒 / 2 分钟话术，26 题分组折叠，10 项自检 |
| 11 | 闪卡自测 | 12 张翻转卡，支持键盘切换与随机 |
| 12 | 一页速查 | 命令与概念对照，打印友好 |
| 13 | 学习路径 | 六站官方文档顺序 |

## 交互说明

- 右上角按钮切换深浅色，偏好写入 `localStorage`。
- 左侧目录随滚动高亮；顶部细条显示阅读进度。
- 代码块右上角可一键复制。
- 第 02 节五场景模拟、第 11 节闪卡（← → 切换）、第 10 节自检进度均为原生 JS，无外部依赖。

## 内容来源

主要参考：

- [Kubebuilder Quick Start](https://book.kubebuilder.io/quick-start)
- [Kubebuilder Getting Started](https://book.kubebuilder.io/getting-started)
- [Kubebuilder Book](https://book.kubebuilder.io/)
- [Kubebuilder Markers 参考](https://book.kubebuilder.io/reference/markers.html)
- [Kubernetes Controller 概念](https://kubernetes.io/docs/concepts/architecture/controller/)
- [Owner References](https://kubernetes.io/docs/concepts/overview/working-with-objects/owners-dependents/)

命令和 API 字段可能随 Kubebuilder 版本变化，实际开发请以所使用版本的官方文档为准。