#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""生成 Atlas 概念搜索索引 search-index.json。

覆盖：77 个组件（来自 index.html 的 window.ATLAS_DATA）+ 18 篇专题页。
索引被 Atlas 与课程站的 ⌘K 概念搜索共同加载；修改组件或专题后重跑本脚本。
"""
import html
import json
import re
import subprocess
from datetime import date
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / 'search-index.json'

LAYER_NAME = {
    'L1': '算力与设备',
    'L2': '队列与调度',
    'L3': '训练编排',
    'L4': '推理服务',
    'L5': '数据与存储',
    'L6': '高速网络',
    'L7': '平台与观测',
}
LAYER_TOPIC = {
    'L1': 'gpu.html',
    'L2': 'scheduling.html',
    'L3': 'training.html',
    'L4': 'inference.html',
    'L5': 'data.html',
    'L6': 'network.html',
    'L7': 'platform.html',
}
TAG_NAME = {'infra': '基础设施', 'train': '训练', 'serve': '推理', 'sched': '调度', 'data': '数据'}

GITOPS_IDS = {'argocd', 'flux', 'rollouts'}
STABILITY_IDS = {'loki', 'opensearch', 'ebpf', 'nsight', 'npd', 'dragonfly', 'harbor', 'nydus'}

# 组件的概念别名与中文检索词（与 desc / why 一起进入搜索索引）
COMPONENT_KW = {
    'gpu-operator': 'gpu operator 驱动安装 nvidia driver container toolkit dcgm mig 管理 节点初始化 容器运行时',
    'device-plugin': '设备插件 device plugin kubelet 扩展资源 nvidia.com/gpu 设备上报 gpu 调度入口 整卡',
    'dra': '动态资源分配 dynamic resource allocation resourceclaim deviceclass 结构化设备请求 拓扑感知 多卡拓扑 异构设备',
    'mig': 'mig 硬件切分 多实例 gpu multi-instance 显存隔离 故障隔离 切分实例 a100 h100',
    'timeslicing': '时间片 时间切片 mps 共享 gpu 显存不隔离 开发共享 多进程共享 cuda 上下文',
    'hami': 'hami 显存切分 算力百分比 vgpu gpu 虚拟化 池化 共享 gpu libvgpu 软切分',
    'nvfractions': '显存硬限制 显存上限 软件切分隔离 mps 隔离 fractioning operator',
    'ascend': '昇腾 npu 华为 cann 国产算力 异构调度 算力切分',
    'nfd': 'nfd 节点特性发现 节点标签 gpu 型号探测 cuda 版本 驱动版本 node feature discovery',
    'karpenter': '节点弹性 自动扩缩容 节点组 云 api 开节点 pending pod 伸缩',
    'kube-scheduler': '默认调度器 过滤打分绑定 调度框架 节点选择 亲和性 污点容忍',
    'kueue': '作业队列 队列 配额 clusterqueue localqueue 优先级 抢占 借用 批作业 准入',
    'volcano': '批调度 批调度器 gang 成组调度 公平分享 binpack 拓扑感知 多队列',
    'kai': 'kai scheduler 大规模调度 层级队列 gpu 共享 gang 弹性 高吞吐',
    'koordinator': '混部 qos 超卖 干扰检测 资源分级 gpu 共享',
    'yunikorn': 'yunikorn 批处理调度 层级队列 公平调度 大数据调度',
    'descheduler': '重调度 碎片整理 驱逐 热点打散 资源碎片',
    'keda': 'keda 事件驱动扩缩 队列长度扩缩 kafka 指标扩缩 hpa',
    'ca': 'cluster autoscaler 节点组扩容 自动扩缩容 节点空闲缩容 节点池',
    'trainer': 'kubeflow trainer trainjob trainingruntime 训练作业 分布式训练 pytorchjob 训练编排',
    'jobset': 'jobset 多 job 编排 依赖 headless dns coordinator rank-0 多模板 训练作业',
    'mpi-operator': 'mpi operator mpijob mpirun rank launcher worker 分布式训练',
    'kuberay': 'kuberay ray raycluster rayjob head worker 分布式计算',
    'katib': 'katib 超参搜索 hyperparameter 早停 贝叶斯 自动调参 实验',
    'kfp': 'kubeflow pipelines kfp dag 流水线 训练流水线 实验追踪',
    'argo': 'argo workflows 工作流 dag 容器化工作流 分支 循环 产物传递',
    'flyte': 'flyte 强类型工作流 版本化 可复现 ml 工作流',
    'torchrun': 'torchrun pytorch distributed ddp rank world_size master 地址 启动训练',
    'nccl': 'nccl 集合通信 allreduce allgather reducescatter ring tree 多机通信 带宽',
    'deepspeed': 'deepspeed zero offload 混合精度 lora qlora torchtune 微调 显存优化',
    'vllm': 'vllm pagedattention 连续批处理 continuous batching kv cache 推理引擎 openai 兼容 吞吐',
    'sglang': 'sglang radixattention 前缀缓存 prefix caching 结构化输出 推理引擎 复用',
    'triton': 'nvidia triton 多框架推理 ensemble 动态批处理 tensorrt onnx pytorch 后端',
    'tensorrtllm': 'tensorrt-llm trt-llm 算子融合 fp8 int4 量化 in-flight batching 编译优化',
    'kserve': 'kserve inferenceservice 模型部署 灰度 缩容到零 多运行时 推理平台',
    'gie': 'gateway api inference extension inferencepool inferencemodel epp ext_proc 网关路由 kv 感知 推理网关',
    'llmd': 'llm-d 分布式推理 kv 感知路由 前缀路由 p/d 分离 pd 分离 wide ep 推理路由',
    'dynamo': 'nvidia dynamo 推理运行时 kv 感知路由 planner 容量规划 nixl kv 传输',
    'aibrix': 'aibrix 推理控制面 分布式 kv 缓存 llm 自动扩缩 模型分发',
    'mooncake': 'mooncake kvcache 池化 pd 分离 前缀复用 分布式 kv 推理架构',
    'knative': 'knative serving serverless 缩容到零 流量切分 版本管理 请求驱动扩缩',
    'rayserve': 'ray serve 模型服务 副本路由 批处理 python 服务 多模型编排',
    'csi': 'csi 容器存储接口 存储挂载 块存储 文件存储 对象存储 动态供给',
    'fluid': 'fluid dataset 数据缓存 缓存加速 alluxio juicefs 数据亲和性',
    'juicefs': 'juicefs posix 对象存储底座 元数据引擎 分布式缓存 文件系统',
    'fs3': '3fs 并行文件系统 高吞吐存储 rdma 存储 链式复制 数据读写',
    'ceph': 'ceph 分布式存储 块存储 文件存储 对象存储 cephfs rbd',
    'minio': 'minio s3 对象存储 模型权重 数据集 兼容 s3',
    'registry': 'model registry 模型仓库 模型版本 模型血缘 部署状态 模型注册',
    'hf': 'huggingface hugging face 模型下载 权重缓存 断点续传 私有仓库',
    'multus': 'multus 多网卡 管理网 高速网 网络插件 pod 多网络',
    'sriov': 'sr-iov sriov cni vf 虚拟功能 网卡直通 内核旁路',
    'rdma': 'rdma roce rocev2 infiniband ib 无损网络 pfc ecn dcqcn 零拷贝 内核旁路',
    'gpudirect': 'gpudirect gds gpudirect storage gpudirect rdma 数据直通 绕开 cpu',
    'cilium': 'cilium ebpf networkpolicy 网络策略 服务负载均衡 网络可观测',
    'nixl': 'nixl kv 传输 kv transfer 跨节点传输 推理通信 高速搬运',
    'kubeflow': 'kubeflow ml 平台 notebook pipelines trainer kserve katib 端到端平台',
    'mlflow': 'mlflow 实验跟踪 参数记录 指标记录 模型注册 experiment tracking',
    'feast': 'feast 特征存储 特征平台 离线特征 在线特征 特征一致性',
    'milvus': 'milvus 向量数据库 向量检索 索引 相似度检索 rag',
    'dcgm': 'dcgm dcgm exporter gpu 监控 利用率 显存 温度 功耗 ecc xid nvlink',
    'prometheus': 'prometheus promql 指标采集 拉模式 告警 时序数据库',
    'otel': 'opentelemetry otel trace traces metrics logs 链路追踪 可观测',
    'grafana': 'grafana 监控面板 仪表盘 告警路由 多数据源',
    'karmada': 'karmada 多集群调度 多集群容灾 成员集群 工作负载分发 多集群',
    'kaito': 'kaito ai toolchain operator 模型部署 自动选机型 推理部署 一条命令',
    'argocd': 'argocd argo cd gitops 持续交付 对账 漂移自愈 self-heal application sync 多集群交付 声明式',
    'flux': 'flux flux cd gitops toolkit kustomize helm 持续对账 gitops',
    'rollouts': 'argo rollouts 金丝雀 canary 蓝绿 blue-green 渐进发布 analysisrun 自动回滚 灰度发布',
    'loki': 'loki 日志 日志聚合 logql 标签索引 对象存储 promtail fluent bit 可观测 日志保留',
    'opensearch': 'opensearch elasticsearch elk 全文检索 日志分析 索引 审计 聚合查询',
    'ebpf': 'ebpf bpftrace bcc kprobe tracepoint uprobe xdp cgroup off-cpu 系统调用 内核 观测 profiling 性能剖析',
    'nsight': 'nsight nsys ncu nvidia nsight systems nsight compute 时间线 kernel 微架构 性能剖析 cuda',
    'npd': 'npd node problem detector 节点问题 检测 node condition 内核日志 硬件巡检 自愈',
    'dragonfly': 'dragonfly p2p 镜像分发 种子 peer 镜像加速 节点分发 大集群',
    'harbor': 'harbor 镜像仓库 registry 镜像扫描 签名 复制 供应链 多租户',
    'nydus': 'nydus estargz 懒加载 按需加载 镜像加速 冷启动 镜像层',
}

# 专题页检索词与副标题
TOPIC_META = {
    'landscape.html': (
        'CNCF AI 版图',
        'CNCF, Landscape, 版图, 成熟度, Sandbox, Incubating, Graduated, TAG AI, AI Conformance, Kueue, Volcano, DRA, 调度',
    ),
    'gpu.html': (
        'L1 · 算力接入',
        'gpu 显卡 gpu 共享 显存切分 整卡 时间片 mps mig hami device plugin dra nfd gpu operator cuda 调度失败 pending 四种共享',
    ),
    'scheduling.html': (
        'L2 · 队列与调度',
        '调度 队列 配额 优先级 抢占 gang 成组调度 拓扑感知 kueue volcano kai koordinator yunikorn descheduler keda cluster autoscaler 弹性扩缩 三道闸门',
    ),
    'training.html': (
        'L3 · 训练编排',
        '训练 trainjob jobset mpi kuberay katib kubeflow argo workflows flyte torchrun nccl allreduce deepspeed checkpoint 断点续训 续训 生命周期',
    ),
    'inference.html': (
        'L4 · 推理服务',
        '推理 vllm sglang tensorrt-llm triton kserve gateway api inferencepool epp llm-d dynamo mooncake p/d 分离 pd 分离 kv cache 批处理 ttft tpot 推理栈 7 跳',
    ),
    'platform.html': (
        'L5–L7 · 平台底座',
        '平台 观测 存储 网络 gpu 利用率 监控 dcgm prometheus grafana 成本 数据管道 checkpoint 写入 存储三问',
    ),
    'network.html': (
        'L6 · 高速互联',
        '网络 nvlink nvswitch infiniband ib roce rocev2 pfc ecn dcqcn rdma gpudirect nccl allreduce busbw 拓扑 胖树 leaf-spine kv 传输 无损网络 机内互联',
    ),
    'gitops.html': (
        'L7 · GitOps 交付',
        'gitops argo cd argocd argo rollouts flux flux cd 金丝雀 蓝绿 自动回滚 self-heal 漂移 对账 声明式 ci/cd 渐进发布 交付链路',
    ),
    'data.html': (
        '补篇 · 数据供给',
        '数据供给 语料 清洗 去重 去污染 tokenizer token 预算 血缘 数据版本 dataloader 数据饥饿 数据缓存 回流',
    ),
    'parallel.html': (
        '补篇 · 并行策略',
        '并行 dp tp pp ep cp 数据并行 张量并行 流水线并行 专家并行 上下文并行 显存 mfu fsdp megatron deepspeed zero sft dpo grpo rlhf 后训练',
    ),
    'eval.html': (
        '补篇 · 评测闭环',
        '评测 评测闭环 llm-as-judge 质量门禁 发布 灰度 回滚 registry tracing opentelemetry slo ttft tpot 幻觉 回归测试 mlops 可观测',
    ),
    'agentops.html': (
        '补篇 · Agent',
        'agent rag llm gateway runtime 工具沙箱 mcp 记忆 guardrails 检索 tracing 上下文工程 向量检索 智能体',
    ),
    'governance.html': (
        '补篇 · 治理',
        '多租户 隔离 rbac networkpolicy 安全 供应链 配额 gpu 成本 token 成本 finops 成本分摊 审计 权限',
    ),
    'multimodal.html': (
        '补篇 · 多模态',
        '多模态 视频生成 dit 扩散模型 vlm 语音 图像 缓存跳步 量化 并行 对象存储 cdn 异步任务 成本',
    ),
    'blueprint.html': (
        '蓝图 · 复盘',
        '蓝图 能力矩阵 复盘 验收 capstone 学习路线 掌握 六层 实验 检查清单',
    ),
    'sre.html': (
        '跨层 · 运维',
        'sre 运维 规模治理 1000 节点 控制面 etcd apiserver 多集群 联邦 sli slo 错误预算 燃烧率 多窗口 告警 降噪 分级 分路 静默 值班 应急 响应 定级 止血 根因 复盘 无责 巡检 自愈 dry-run runbook 变更冻结 稳定性',
    ),
    'stability.html': (
        'L7–L8 · 稳定性',
        '稳定性 sre 巡检 自愈 告警治理 降噪 分组 抑制 去重 静默 事故 oncall 复盘 xid ecc dcgm npd ebpf nsight loki elk opensearch 1000 节点 镜像分发 dragonfly harbor nydus 规模 控制面 etcd apiserver 可观测',
    ),
    'extend.html': (
        'EXT · KubeBuilder',
        'kubebuilder operator crd controller reconcile ownerreference 自定义资源 控制器 开发 扩展 kubebuilder 实战',
    ),
}

ASCII_WORD = re.compile(r'[A-Za-z][A-Za-z0-9_./:-]{1,30}')


def clean_text(s):
    s = re.sub(r'<script\b[^>]*>.*?</script>', ' ', s, flags=re.S | re.I)
    s = re.sub(r'<style\b[^>]*>.*?</style>', ' ', s, flags=re.S | re.I)
    s = re.sub(r'<[^>]+>', ' ', s)
    s = re.sub(r'\s+', ' ', html.unescape(s)).strip()
    s = re.sub(r'\s+([，。：；！？、）])', r'\1', s)
    s = re.sub(r'([，。：；！？（])\s+', r'\1', s)
    s = re.sub(r'(?<=[\u4e00-\u9fff])\s+(?=[\u4e00-\u9fff])', '', s)
    return s


def unique(items):
    out, seen = [], set()
    for x in items:
        x = re.sub(r'\s+', ' ', str(x)).strip()
        if not x:
            continue
        k = x.lower()
        if k in seen:
            continue
        seen.add(k)
        out.append(x)
    return out


def split_kw(text):
    return [x for x in re.split(r'[,，、;；\n]+', text or '') if x.strip()]


def load_atlas_data():
    script = r"""
const fs = require('fs');
const h = fs.readFileSync(process.argv[1], 'utf8');
const marker = 'window.ATLAS_DATA = ';
const start = h.indexOf(marker) + marker.length;
const end = h.indexOf('\n];', start) + 2;
const data = new Function('return ' + h.slice(start, end))();
process.stdout.write(JSON.stringify(data));
"""
    out = subprocess.run(['node', '-e', script, str(ROOT / 'index.html')], capture_output=True, text=True, check=True)
    return json.loads(out.stdout)


def build_component_entries(data):
    entries = []
    for d in data:
        layer = d['layer']
        topic = LAYER_TOPIC.get(layer, 'platform.html')
        if d['id'] in GITOPS_IDS:
            topic = 'gitops.html'
        if d['id'] in STABILITY_IDS:
            topic = 'stability.html'
        kws = split_kw(COMPONENT_KW.get(d['id'], ''))
        kws += [d.get('name', ''), d.get('org', ''), LAYER_NAME.get(layer, ''), layer]
        kws += [TAG_NAME.get(t, t) for t in (d.get('tags') or [])]
        # 从描述中抽取英文技术名词，补充别名命中
        kws += ASCII_WORD.findall(d.get('desc', ''))
        kws += ASCII_WORD.findall(d.get('why', ''))
        links = [{'label': '专题', 'site': 'atlas', 'path': topic}]
        if d.get('link'):
            links.append({'label': '课程', 'url': d['link']})
        if d.get('doc'):
            links.append({'label': '手册', 'url': d['doc']})
        entries.append({
            'id': 'atlas:component:' + d['id'],
            'site': 'atlas',
            'type': 'component',
            'title': d['name'],
            'sub': layer + ' ' + LAYER_NAME.get(layer, '') + ' · ' + d.get('org', ''),
            'def': d.get('desc', ''),
            'why': d.get('why', ''),
            'kw': unique(kws),
            'hot': bool(d.get('hot')),
            'layer': layer,
            'path': 'index.html#c-' + d['id'],
            'links': links,
            '_boost': 1.0 + (0.15 if d.get('hot') else 0),
        })
    return entries


def build_topic_entries():
    entries = []
    for path in sorted(TOPIC_META):
        f = ROOT / path
        if not f.exists():
            continue
        raw = f.read_text(encoding='utf-8')
        title_m = re.search(r'<title>(.*?)</title>', raw, re.S | re.I)
        h1_m = re.search(r'<h1[^>]*>(.*?)</h1>', raw, re.S | re.I)
        desc_m = re.search(r'<meta\s+name="description"\s+content="([^"]*)"', raw, re.I)
        h1 = clean_text(h1_m.group(1)) if h1_m else ''
        title = h1 or clean_text(title_m.group(1)).split('|')[0].strip()
        desc = clean_text(desc_m.group(1)) if desc_m else ''
        sub, manual_kw = TOPIC_META[path]
        body = re.sub(r'<script\b[^>]*>.*?</script>', ' ', raw, flags=re.S | re.I)
        body = re.sub(r'<style\b[^>]*>.*?</style>', ' ', body, flags=re.S | re.I)
        heads = [clean_text(x) for x in re.findall(r'<h[23][^>]*>(.*?)</h[23]>', body, re.S | re.I)]
        pills = [clean_text(x) for x in re.findall(r'<span class="pill[^"]*">(.*?)</span>', body, re.S | re.I)]
        kws = split_kw(manual_kw) + [path, path.replace('.html', '')] + heads + pills
        entries.append({
            'id': 'atlas:topic:' + path.replace('.html', ''),
            'site': 'atlas',
            'type': 'topic',
            'title': title,
            'sub': sub + ' · 专题',
            'def': desc,
            'kw': unique(kws),
            'path': path,
            '_boost': 1.05,
        })
    return entries


def main():
    data = load_atlas_data()
    comps = build_component_entries(data)
    topics = build_topic_entries()
    index = {
        'version': 1,
        'site': 'atlas',
        'generated': date.today().isoformat(),
        'stats': {'components': len(comps), 'topics': len(topics), 'hot': sum(1 for x in comps if x.get('hot'))},
        'entries': comps + topics,
    }
    OUT.write_text(json.dumps(index, ensure_ascii=False, separators=(',', ':')), encoding='utf-8')
    print('wrote %s: %d components, %d topics, %.0f KB' % (
        OUT.relative_to(ROOT), len(comps), len(topics), OUT.stat().st_size / 1024))


if __name__ == '__main__':
    main()
