# KubeBuilder 可视化入门

一个面向 Kubernetes Operator 初学者的中文静态教程站，用图解、代码拆解和可交互模拟帮助理解 KubeBuilder、CRD、Controller 与 Reconcile Loop。

## 本地预览

直接用浏览器打开 `index.html`，或启动任意静态文件服务器：

```bash
python3 -m http.server 8080
# 访问 http://localhost:8080
```

## 内容来源

主要参考：

- [Kubebuilder Quick Start](https://book.kubebuilder.io/quick-start)
- [Kubebuilder Getting Started](https://book.kubebuilder.io/getting-started)
- [Kubebuilder Book](https://book.kubebuilder.io/)
- [Kubernetes Controller 概念](https://kubernetes.io/docs/concepts/architecture/controller/)
- [Owner References](https://kubernetes.io/docs/concepts/overview/working-with-objects/owners-dependents/)

命令和 API 字段可能随 Kubebuilder 版本变化，实际开发请以所使用版本的官方文档为准。
