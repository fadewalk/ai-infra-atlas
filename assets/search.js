/* AI Infra 概念搜索 — 共享脚本（零依赖）
   使用：<script src="assets/search.js" data-site="atlas|course"></script>
   跨站加载各自根目录下的 search-index.json。与课程站 assets/search.js 保持同一份实现。
*/
(function () {
  'use strict';
  var script = document.currentScript;
  if (!script) {
    var ss = document.getElementsByTagName('script');
    for (var i = ss.length - 1; i >= 0; i--) {
      if (/assets\/search\.js/.test(ss[i].src || '')) { script = ss[i]; break; }
    }
  }
  var CURRENT = (script && script.getAttribute('data-site')) || (window.ATLAS_DATA ? 'atlas' : 'course');
  var ROOT = (script && script.src) ? script.src.replace(/assets\/search\.js(?:\?.*)?$/, '') : (location.origin + '/');
  if (!/\/$/.test(ROOT)) ROOT += '/';
  var PROD = {
    atlas: 'https://fadewalk.github.io/ai-infra-atlas/',
    course: 'https://fadewalk.github.io/ai-infra-visual-course/'
  };
  var BASES = window.AI_SEARCH_BASES || {};

  function baseFor(site) {
    if (BASES[site]) return String(BASES[site]).replace(/\/?$/, '/');
    if (site === CURRENT) return ROOT;
    return PROD[site] || '';
  }
  function entryUrl(e) {
    if (e.url) return e.url;
    return baseFor(e.site || CURRENT) + String(e.path || '').replace(/^\//, '');
  }
  function linkUrl(l) {
    if (l.url) return l.url;
    return baseFor(l.site || 'atlas') + String(l.path || '').replace(/^\//, '');
  }

  var TYPE_LABEL = { component: '组件', topic: '专题', term: '术语', lesson: '课程' };
  var TYPE_ORDER = { component: 3, topic: 2, term: 1, lesson: 0 };
  var ALLOWED = { component: 1, topic: 1, term: 1, lesson: 1 };
  var MAX_RESULTS = 18;
  var QUICK = ['PagedAttention', 'KV Cache', 'Gang 调度', 'MIG', 'P/D 分离', '断点续训', 'Argo CD', 'FinOps', '投机解码', 'AllReduce', 'RAG', 'MCP'];

  /* 常见同义词 / 中英文 / 缩写映射：查询命中任一项时扩展到整组，用于复核匹配与关键词加权 */
  var SYN_RAW = [
    '显存|vram|hbm|gpu memory|gpu 内存|显存容量',
    '推理|inference|serving|服务化',
    '训练|training|train|微调|fine-tune|finetune',
    '调度|scheduling|scheduler|队列|queue|排队',
    '显存碎片|fragmentation|碎片',
    'k8s|kubernetes|kube|容器编排',
    'pd 分离|p/d 分离|pd分离|p/d分离|prefill decode|prefill/decode|prefill decode disaggregation|prefill/decode 分离',
    'prefill|前置填充|预填充|首 token',
    'decode|解码|逐 token',
    'kv cache|kvcache|kv 缓存|kv缓存|缓存',
    'continuous batching|连续批处理|连续 batching|动态批处理',
    'pagedattention|paged attention|分页注意力|分页 kv',
    'gang|gang scheduling|成组调度|全上或全不上',
    'mig|multi-instance gpu|硬件切分|实例切分',
    'mps|multi-process service|多进程服务',
    'dra|dynamic resource allocation|动态资源分配',
    'rdma|远程直接内存访问|infiniband|ib|roce|rocev2',
    'gpudirect|gds|gpudirect storage|gpudirect rdma|数据直通',
    'nccl|集合通信|allreduce|all-reduce|all reduce|allgather|reducescatter',
    'gitops|argo cd|argocd|flux|flux cd|持续交付|声明式交付|对账',
    'rollouts|argo rollouts|金丝雀|canary|蓝绿|blue-green|渐进发布|灰度',
    'finops|成本|成本分摊|费用|账单|token 成本',
    '评测|eval|evaluation|llm-as-judge|质量门禁|回归测试',
    'rag|检索增强|检索|向量数据库|embedding|重排|rerank',
    'agent|智能体|mcp|工具调用|tool use|guardrails|工具沙箱',
    'checkpoint|检查点|断点续训|续训',
    'quantization|量化|fp8|int8|int4|w4a16',
    'speculative decoding|投机解码|草稿模型|speculative',
    'lora|低秩适配|qlora',
    'dpo|grpo|rlhf|ppo|对齐|后训练',
    'fsdp|数据并行|dp|ddp',
    'tensor parallel|张量并行|tp',
    'pipeline parallel|流水线并行|pp',
    'expert parallel|专家并行|ep',
    'moe|混合专家',
    'mfu|模型算力利用率|算力利用率',
    'ttft|首 token|首字延迟|首 token 延迟',
    'tpot|吐字速度|每 token 延迟|decode 延迟',
    'slo|服务等级目标|服务等级',
    'dcgm|gpu 监控|监控指标|gpu 指标',
    'prometheus|promql|指标采集|时序数据库',
    'opentelemetry|otel|trace|traces|链路追踪|可观测',
    '多租户|多租户隔离|tenant|namespace 隔离',
    'quota|配额|资源配额',
    'kueue|作业队列',
    'volcano|批调度|批调度器',
    'kai|kai scheduler',
    'koordinator|混部',
    'yunikorn|公平分享',
    'karpenter|节点扩缩容|自动扩缩|扩缩容',
    'cluster autoscaler|ca|节点组|节点池',
    'keda|事件驱动扩缩容|事件驱动扩缩',
    'triton|多框架推理|ensemble',
    'tensorrt-llm|tensorrt llm|trt-llm',
    'sglang|radixattention|前缀缓存|prefix caching',
    'vllm|pagedattention',
    'kserve|inferenceservice',
    'knative|缩容到零|scale to zero',
    'ray serve|rayserve',
    'fluid|数据缓存|dataset 缓存|数据亲和性',
    'juicefs|3fs|ceph|minio|s3|对象存储|分布式文件系统',
    'model registry|模型仓库|模型版本|模型注册|模型血缘',
    'hugging face|huggingface|hf|模型下载|权重缓存',
    'multus|多网卡',
    'sr-iov|sriov|vf|虚拟功能',
    'nixl|kv transfer|kv 传输|kv 传输库',
    'nvlink|nvswitch|机内互联',
    'roce|rocev2|pfc|ecn|dcqcn|无损网络',
    'busbw|带宽测试|allreduce 带宽',
    'gpu|显卡|加速卡|图形处理器',
    '显卡|gpu|加速卡',
    '算子|operator|op|kernel',
    '延迟|latency|时延',
    '吞吐|throughput|tps|吞吐量',
    '并发|concurrency|并发数',
    '容量|capacity|显存容量',
    '监控|monitoring|observability|可观测',
    '日志|logging|log',
    '告警|alert|alerting',
    '安全|security|权限|rbac|最小权限',
    '隔离|isolation|多租户',
    '发布|release|deploy|部署|上线',
    '回滚|rollback|自动回滚',
    '弹性|autoscaling|弹性伸缩|扩缩容',
    '缓存|cache|caching',
    '带宽|bandwidth|总线带宽|显存带宽',
    '通信|communication|collective|集合通信',
    '存储|storage|文件系统|对象存储',
    '数据|data|数据集|dataset',
    '评测|evaluation|评测集|benchmark',
    '幻觉|hallucination',
    '对齐|alignment|偏好对齐',
    '推理框架|inference engine|推理引擎',
    '调度器|scheduler|调度框架',
    '分布式训练|distributed training|多机训练',
    '分布式推理|distributed inference|多机推理',
    '模型服务|model serving|模型部署',
    '模型压缩|model compression|量化|剪枝|蒸馏',
    '慢|很慢|变慢|太慢|性能|延迟|latency|吞吐|throughput|瓶颈|bottleneck|ttft|tpot|耗时|卡顿',
    '显存不足|oom|out of memory|爆显存|显存溢出'
  ];
  var SYN = SYN_RAW.map(function (s) { return s.split('|').map(norm).filter(function (x) { return x.length >= 2 || x === '慢'; }); }).filter(function (g) { return g.length > 1; });
  var SYN_TERMS = uniq(SYN.reduce(function (acc, g) { return acc.concat(g); }, [])).sort(function (a, b) { return b.length - a.length; });

  var state = {
    loaded: false,
    loading: null,
    entries: [],
    stats: { atlas: null, course: null, failed: [] },
    query: '',
    activeType: 'all',
    hits: [],
    allHits: [],
    sel: 0,
    open: false,
    qTerms: [],
    qVariants: [],
    lastFocus: null
  };

  function norm(s) {
    return String(s == null ? '' : s).normalize('NFKC').toLowerCase().replace(/\s+/g, ' ').trim();
  }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function escRe(s) { return String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }
  function uniq(arr) {
    var out = [], seen = {};
    arr.forEach(function (x) { if (x && !seen[x]) { seen[x] = 1; out.push(x); } });
    return out;
  }
  function isTyping(t) {
    if (!t) return false;
    var tag = (t.tagName || '').toUpperCase();
    return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || t.isContentEditable;
  }
  function storageGet(key, fallback) {
    try { var v = localStorage.getItem(key); return v ? JSON.parse(v) : fallback; } catch (e) { return fallback; }
  }
  function storageSet(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) {}
  }

  /* ---------- 索引加载 ---------- */
  function prepare(e) {
    e._t = norm(e.title);
    e._s = norm(e.sub);
    e._d = norm(e.def);
    e._w = norm(e.why || '');
    e._kwN = (e.kw || []).map(norm);
    e._k = e._kwN.join(' ');
    e._h = norm([e.title, e.sub, e.def, e.why || '', (e.kw || []).join(' ')].join(' '));
    e._tc = e._t.replace(/\s+/g, '');
    e._sc = e._s.replace(/\s+/g, '');
    e._dc = e._d.replace(/\s+/g, '');
    e._kc = e._k.replace(/\s+/g, '');
    e._hc = e._h.replace(/\s+/g, '');
    return e;
  }
  function indexUrl(site) {
    if (BASES[site]) return String(BASES[site]).replace(/\/?$/, '/') + 'search-index.json';
    if (site === CURRENT) return ROOT + 'search-index.json';
    return PROD[site] + 'search-index.json';
  }
  function fetchIndex(site) {
    return fetch(indexUrl(site), { cache: 'no-cache' }).then(function (r) {
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return r.json();
    }).then(function (data) {
      if (!data || !Array.isArray(data.entries)) throw new Error('bad index');
      state.stats[site] = data.stats || { entries: data.entries.length };
      data.entries.forEach(function (e) {
        if (!e.site) e.site = site;
        e._site = site;
        state.entries.push(prepare(e));
      });
      return data;
    }).catch(function (err) {
      state.stats.failed.push(site);
      return null;
    });
  }
  function loadIndexes() {
    if (state.loading) return state.loading;
    state.loading = Promise.all([fetchIndex('atlas'), fetchIndex('course')]).then(function () {
      state.loaded = true;
      updateSourceStatus();
      if (state.open) render();
      return state.entries;
    });
    return state.loading;
  }
  function preload() {
    if ('requestIdleCallback' in window) {
      try { window.requestIdleCallback(function () { loadIndexes(); }, { timeout: 2200 }); return; } catch (e) {}
    }
    setTimeout(loadIndexes, 900);
  }

  /* ---------- 查询与排序 ---------- */
  function isAsciiVariant(v) {
    return /^[a-z0-9][a-z0-9 ._\/:+-]*$/.test(v);
  }
  function boundaryHas(hay, v) {
    if (!v) return false;
    var i = 0;
    while ((i = hay.indexOf(v, i)) >= 0) {
      var before = i === 0 ? '' : hay.charAt(i - 1);
      var after = hay.charAt(i + v.length);
      if (!/[a-z0-9]/.test(before) && !/[a-z0-9]/.test(after)) return true;
      i += v.length;
    }
    return false;
  }
  function hasText(hay, compact, v) {
    if (!v) return false;
    if (isAsciiVariant(v)) {
      return boundaryHas(hay, v) || boundaryHas(compact, v.replace(/\s+/g, ''));
    }
    return hay.indexOf(v) >= 0 || compact.indexOf(v.replace(/\s+/g, '')) >= 0;
  }
  function groupFor(tok) {
    for (var i = 0; i < SYN.length; i++) {
      if (SYN[i].indexOf(tok) >= 0) return SYN[i];
    }
    return null;
  }
  function extractConcepts(tok) {
    var remaining = tok;
    var found = [];
    SYN_TERMS.forEach(function (term) {
      if (term === '慢') {
        if (remaining.indexOf('慢') >= 0) { found.push(term); remaining = remaining.split('慢').join(' '); }
        return;
      }
      if (term.length >= 2 && remaining.indexOf(term) >= 0) {
        found.push(term);
        remaining = remaining.split(term).join(' ');
      }
    });
    // 把剩余的英文/型号词保留为独立概念（如「GPU调度」里的 GPU）
    var asciiLeft = remaining.match(/[a-z0-9][a-z0-9.+\/-]{1,}/g) || [];
    return uniq(found.concat(asciiLeft).filter(function (x) { return x.length >= 2 || x === '慢'; }));
  }
  function analyzeQuery(qn) {
    var fullGroup = groupFor(qn);
    if (fullGroup) {
      return { tokens: [qn], variantsList: [uniq([qn].concat(fullGroup))], nl: false };
    }
    var rawTokens = qn.split(/[\s,，。;；、?!？!]+/).filter(Boolean);
    var tokens = [], variantsList = [], nl = false;
    rawTokens.forEach(function (tok) {
      var g = groupFor(tok);
      if (g) {
        tokens.push(tok);
        variantsList.push(uniq([tok].concat(g)));
        return;
      }
      if (/[\u4e00-\u9fff]/.test(tok) && tok.length >= 3) {
        var found = extractConcepts(tok);
        if (found.length) {
          nl = true;
          found.forEach(function (c) {
            var cg = groupFor(c) || [c];
            tokens.push(c);
            variantsList.push(uniq([c].concat(cg)));
          });
          return;
        }
      }
      tokens.push(tok);
      variantsList.push([tok]);
    });
    return { tokens: tokens, variantsList: variantsList, nl: nl };
  }
  function entryMatches(e, variantsList) {
    for (var i = 0; i < variantsList.length; i++) {
      var vars = variantsList[i], ok = false;
      for (var j = 0; j < vars.length; j++) {
        if (hasText(e._h, e._hc, vars[j])) { ok = true; break; }
      }
      if (!ok) return false;
    }
    return true;
  }
  function fieldScore(e, tok, variants) {
    var s = 0;
    if (hasText(e._t, e._tc, tok)) s += 24;
    else if (hasText(e._k, e._kc, tok)) s += 16;
    else if (hasText(e._s, e._sc, tok)) s += 9;
    else if (hasText(e._d, e._dc, tok)) s += 5;
    else if (hasText(e._w, e._w.replace(/\s+/g, ''), tok)) s += 4;
    for (var i = 0; i < variants.length; i++) {
      var v = variants[i];
      if (v === tok) continue;
      if (hasText(e._t, e._tc, v)) { s += 9; break; }
      if (hasText(e._k, e._kc, v)) { s += 7; break; }
      if (hasText(e._h, e._hc, v)) { s += 3; break; }
    }
    return s;
  }
  function scoreEntry(e, qn, tokens, variantsList) {
    var s = 0;
    if (e._t === qn) s += 150;
    else if (e._t.indexOf(qn) === 0) s += 84;
    else if (hasText(e._t, e._tc, qn)) s += 58;
    if (hasText(e._h, e._hc, qn)) s += 22;
    for (var k = 0; k < e._kwN.length; k++) {
      var kw = e._kwN[k];
      if (kw === qn) { s += 46; break; }
      if (kw.indexOf(qn) === 0) { s += 20; break; }
    }
    tokens.forEach(function (tok, idx) {
      s += fieldScore(e, tok, variantsList[idx]);
    });
    if (e.hot) s += 7;
    s += (e._boost || 1) * 5;
    if (e.type === 'term') s += 6;
    if (e.type === 'topic') s += 3;
    return s;
  }
  function fuzzySearch(qn) {
    var cjk = qn.replace(/[^\u4e00-\u9fff]/g, '');
    var grams = [];
    if (cjk.length >= 3) {
      var stop = { '怎么': 1, '什么': 1, '如何': 1, '为什': 1, '么是': 1, '哪些': 1, '区别': 1, '多少': 1, '为啥': 1, '怎样': 1, '很慢': 1 };
      for (var i = 0; i < cjk.length - 1; i++) {
        var g = cjk.slice(i, i + 2);
        if (!stop[g]) grams.push(g);
      }
    }
    if (!grams.length) return [];
    var out = [];
    state.entries.forEach(function (e) {
      var c = 0;
      grams.forEach(function (g) { if (e._h.indexOf(g) >= 0) c++; });
      if (c > 0) out.push({ e: e, score: c * 14 + (e._boost || 1) * 5 });
    });
    out.sort(function (a, b) { return b.score - a.score || TYPE_ORDER[b.e.type] - TYPE_ORDER[a.e.type]; });
    return out;
  }
  function search(raw) {
    var qn = norm(raw);
    if (!qn) return [];
    var aq = analyzeQuery(qn);
    if (!aq.tokens.length) return [];
    var hits = [];
    state.entries.forEach(function (e) {
      if (!entryMatches(e, aq.variantsList)) return;
      hits.push({ e: e, score: scoreEntry(e, qn, aq.tokens, aq.variantsList) });
    });
    if (!hits.length) hits = fuzzySearch(qn);
    hits.sort(function (a, b) {
      return b.score - a.score || TYPE_ORDER[b.e.type] - TYPE_ORDER[a.e.type] || a.e._t.localeCompare(b.e._t);
    });
    return hits;
  }

  /* ---------- DOM 构建 ---------- */
  var overlay, panel, input, body, list, emptyBox, countEl, srcEl, chipsBox, startBox;
  var triggerBtns = [];

  function injectCSS() {
    if (document.getElementById('cs-style')) return;
    var st = document.createElement('style');
    st.id = 'cs-style';
    st.textContent = [
      '.cs-overlay{--cs-bg:#fff;--cs-soft:#f3f6fb;--cs-line:#dce4ef;--cs-ink:#162033;--cs-ink2:#37445a;--cs-muted:#6a788d;--cs-accent:#0b62c4;--cs-accent-soft:#eaf2ff;--cs-green:#15803d;--cs-green-soft:#e8f6ed;--cs-violet:#6d3ad6;--cs-violet-soft:#f1eaff;--cs-amber:#a25a06;--cs-amber-soft:#fff4e2;--cs-mono:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;position:fixed;inset:0;z-index:100000;background:rgba(6,12,22,.48);backdrop-filter:blur(4px);display:flex;align-items:flex-start;justify-content:center;padding:9vh 16px 16px;font-family:system-ui,-apple-system,"PingFang SC","Microsoft YaHei",sans-serif;color:var(--cs-ink);box-sizing:border-box}',
      '.cs-overlay[hidden]{display:none}',
      '.cs-overlay *{box-sizing:border-box}',
      'html[data-theme="dark"] .cs-overlay,html[data-bs-theme="dark"] .cs-overlay,html[data-aivc-theme="dark"] .cs-overlay{--cs-bg:#131c29;--cs-soft:#1b2738;--cs-line:#2b3b50;--cs-ink:#e9eff8;--cs-ink2:#c1cfe2;--cs-muted:#91a3b9;--cs-accent:#7ea6ff;--cs-accent-soft:#1c2c47;--cs-green:#6ee7a0;--cs-green-soft:#172a20;--cs-violet:#b79cff;--cs-violet-soft:#261f42;--cs-amber:#f2b45f;--cs-amber-soft:#322516}',
      '.cs-panel{width:min(780px,100%);max-height:80vh;display:flex;flex-direction:column;background:var(--cs-bg);border:1px solid var(--cs-line);border-radius:16px;box-shadow:0 26px 80px rgba(4,12,28,.34);overflow:hidden}',
      '.cs-head{display:flex;align-items:center;gap:10px;padding:13px 15px;border-bottom:1px solid var(--cs-line)}',
      '.cs-ico{width:22px;height:22px;display:grid;place-items:center;color:var(--cs-accent);font-size:18px;flex:none}',
      '.cs-input{flex:1;min-width:0;border:0;outline:0;background:transparent;color:var(--cs-ink);font:650 15px/1.4 system-ui,-apple-system,"PingFang SC","Microsoft YaHei",sans-serif}',
      '.cs-input::placeholder{color:var(--cs-muted);font-weight:500}',
      '.cs-kbd{font:700 10px var(--cs-mono);color:var(--cs-muted);border:1px solid var(--cs-line);background:var(--cs-soft);border-radius:5px;padding:2px 6px;white-space:nowrap}',
      '.cs-chips{display:flex;align-items:center;gap:6px;flex-wrap:wrap;padding:9px 14px;border-bottom:1px dashed var(--cs-line);background:var(--cs-soft)}',
      '.cs-chip{border:1px solid var(--cs-line);background:var(--cs-bg);color:var(--cs-ink2);border-radius:999px;padding:4px 10px;font:700 11.5px system-ui,-apple-system,"PingFang SC","Microsoft YaHei",sans-serif;cursor:pointer;line-height:1.35}',
      '.cs-chip:hover{border-color:var(--cs-accent);color:var(--cs-accent)}',
      '.cs-chip.on{background:var(--cs-ink);border-color:var(--cs-ink);color:var(--cs-bg)}',
      '.cs-chip:disabled{opacity:.4;cursor:default}',
      '.cs-chip i{font-style:normal;font-family:var(--cs-mono);font-size:10px;opacity:.7;margin-left:3px}',
      '.cs-count{margin-left:auto;font:600 10.5px var(--cs-mono);color:var(--cs-muted)}',
      '.cs-body{overflow:auto;padding:8px 8px 10px;min-height:160px}',
      '.cs-list{display:grid;gap:2px}',
      '.cs-item{border:1px solid transparent;border-radius:11px;padding:9px 10px;transition:background .12s,border-color .12s}',
      '.cs-item.on{background:var(--cs-soft);border-color:var(--cs-line)}',
      '.cs-item-main{display:block;color:inherit;text-decoration:none;min-width:0}',
      '.cs-item-main:hover{text-decoration:none}',
      '.cs-top{display:flex;align-items:center;gap:7px;flex-wrap:wrap}',
      '.cs-badge{font:800 10px var(--cs-mono);letter-spacing:.02em;padding:2px 6px;border-radius:5px;flex:none}',
      '.cs-b-component{background:var(--cs-accent-soft);color:var(--cs-accent)}',
      '.cs-b-topic{background:var(--cs-violet-soft);color:var(--cs-violet)}',
      '.cs-b-term{background:var(--cs-green-soft);color:var(--cs-green)}',
      '.cs-b-lesson{background:var(--cs-amber-soft);color:var(--cs-amber)}',
      '.cs-title{font-size:14px;font-weight:800;color:var(--cs-ink);line-height:1.4}',
      '.cs-hot{font:800 9.5px var(--cs-mono);padding:1px 5px;border-radius:4px;color:var(--cs-green);background:var(--cs-green-soft);border:1px solid color-mix(in srgb,var(--cs-green) 28%,var(--cs-line))}',
      '.cs-sub{font-size:10.5px;color:var(--cs-muted);line-height:1.4}',
      '.cs-def{margin:4px 0 0;font-size:12.5px;line-height:1.6;color:var(--cs-ink2);display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}',
      '.cs-why{margin:3px 0 0;font-size:11.5px;line-height:1.55;color:var(--cs-muted);display:-webkit-box;-webkit-line-clamp:1;-webkit-box-orient:vertical;overflow:hidden}',
      '.cs-links{display:flex;flex-wrap:wrap;gap:6px;margin-top:7px}',
      '.cs-links a{font-size:10.5px;font-weight:750;color:var(--cs-accent);background:var(--cs-bg);border:1px solid var(--cs-line);border-radius:6px;padding:2px 7px;text-decoration:none}',
      '.cs-links a:hover{border-color:var(--cs-accent);background:var(--cs-accent-soft);text-decoration:none}',
      '.cs-mark,.cs-def mark,.cs-title mark,.cs-sub mark{background:var(--cs-green-soft);color:var(--cs-green);border-radius:3px;padding:0 1px}',
      '.cs-start{padding:8px 6px 4px}',
      '.cs-block{margin-bottom:16px}',
      '.cs-k{font:800 10px var(--cs-mono);letter-spacing:.1em;color:var(--cs-muted);margin:0 0 8px}',
      '.cs-quick{display:flex;flex-wrap:wrap;gap:7px}',
      '.cs-quick button{border:1px solid var(--cs-line);background:var(--cs-bg);color:var(--cs-ink2);border-radius:8px;padding:5px 9px;font:650 12px system-ui,-apple-system,"PingFang SC","Microsoft YaHei",sans-serif;cursor:pointer}',
      '.cs-quick button:hover{border-color:var(--cs-accent);color:var(--cs-accent);background:var(--cs-accent-soft)}',
      '.cs-tip{margin:10px 0 0;font-size:11.5px;color:var(--cs-muted);line-height:1.6}',
      '.cs-empty{padding:34px 16px;text-align:center;color:var(--cs-muted);font-size:13px;line-height:1.7}',
      '.cs-foot{display:flex;align-items:center;gap:11px;flex-wrap:wrap;padding:8px 14px;border-top:1px solid var(--cs-line);background:var(--cs-soft);font-size:10.5px;color:var(--cs-muted)}',
      '.cs-foot kbd{font:700 9.5px var(--cs-mono);border:1px solid var(--cs-line);background:var(--cs-bg);border-radius:4px;padding:0 4px;color:var(--cs-muted)}',
      '.cs-src{margin-left:auto;font-family:var(--cs-mono);font-size:9.5px;text-align:right}',
      '.cs-trigger{display:inline-flex;align-items:center;gap:6px;border:1px solid var(--line,#dbe2ec);background:var(--panel,#fff);color:var(--muted,#5d6b80);border-radius:9px;padding:6px 9px;font:650 12px/1 var(--font-sans,system-ui,-apple-system,"PingFang SC","Microsoft YaHei",sans-serif);cursor:pointer;flex:none;height:32px;white-space:nowrap}',
      '.cs-trigger:hover{border-color:#0b62c4;color:#0b62c4;background:var(--blue-soft,#eaf2ff)}',
      '.cs-trigger .cs-tico{font-size:14px;line-height:1}',
      '.cs-trigger kbd{font:700 9.5px var(--font-mono,var(--cs-mono));border:1px solid var(--line,#dbe2ec);border-radius:4px;padding:1px 4px;color:inherit;opacity:.75}',
      'html.cs-lock,html.cs-lock body{overflow:hidden!important}',
      '@media(max-width:760px){.cs-overlay{padding:8px}.cs-panel{max-height:88vh;border-radius:13px}.cs-head{padding:11px 12px}.cs-input{font-size:14px}.cs-chips{padding:8px 11px;gap:5px}.cs-chip{padding:4px 8px;font-size:11px}.cs-count{width:100%;margin-left:0;text-align:right}.cs-body{padding:6px}.cs-item{padding:8px}.cs-title{font-size:13.5px}.cs-def{-webkit-line-clamp:2}.cs-foot{gap:8px;padding:7px 11px}.cs-src{width:100%;margin-left:0;text-align:left}.cs-trigger{padding:6px 7px}.cs-trigger .tx,.cs-trigger kbd{display:none}.cs-trigger{width:32px;justify-content:center}}',
      '@media (prefers-reduced-motion:reduce){.cs-item{transition:none}}'
    ].join('\n');
    document.head.appendChild(st);
  }

  function buildModal() {
    injectCSS();
    overlay = document.createElement('div');
    overlay.className = 'cs-overlay';
    overlay.hidden = true;
    overlay.innerHTML =
      '<div class="cs-panel" role="dialog" aria-modal="true" aria-label="AI Infra 概念搜索">' +
        '<div class="cs-head">' +
          '<span class="cs-ico" aria-hidden="true">⌕</span>' +
          '<input class="cs-input" id="csInput" type="search" autocomplete="off" spellcheck="false" ' +
            'placeholder="搜概念 / 组件 / 专题 / 课程：如 显存、PagedAttention、Gang、断点续训" aria-label="搜索概念">' +
          '<kbd class="cs-kbd">Esc</kbd>' +
        '</div>' +
        '<div class="cs-chips" id="csChips">' +
          '<button type="button" class="cs-chip on" data-t="all">全部</button>' +
          '<button type="button" class="cs-chip" data-t="component">组件</button>' +
          '<button type="button" class="cs-chip" data-t="topic">专题</button>' +
          '<button type="button" class="cs-chip" data-t="term">术语</button>' +
          '<button type="button" class="cs-chip" data-t="lesson">课程</button>' +
          '<span class="cs-count" id="csCount"></span>' +
        '</div>' +
        '<div class="cs-body" id="csBody">' +
          '<div class="cs-start" id="csStart"></div>' +
          '<div class="cs-list" id="csList" role="listbox" aria-label="搜索结果"></div>' +
          '<div class="cs-empty" id="csEmpty" hidden></div>' +
        '</div>' +
        '<div class="cs-foot">' +
          '<span><kbd>↑</kbd> <kbd>↓</kbd> 选择</span><span><kbd>↵</kbd> 打开</span><span><kbd>Esc</kbd> 关闭</span>' +
          '<span class="cs-src" id="csSrc">索引准备中…</span>' +
        '</div>' +
      '</div>';
    document.body.appendChild(overlay);
    panel = overlay.querySelector('.cs-panel');
    input = overlay.querySelector('#csInput');
    body = overlay.querySelector('#csBody');
    list = overlay.querySelector('#csList');
    emptyBox = overlay.querySelector('#csEmpty');
    countEl = overlay.querySelector('#csCount');
    srcEl = overlay.querySelector('#csSrc');
    chipsBox = overlay.querySelector('#csChips');
    startBox = overlay.querySelector('#csStart');

    overlay.addEventListener('mousedown', function (e) {
      if (e.target === overlay) closeSearch();
    });
    input.addEventListener('input', function () {
      state.query = input.value;
      state.sel = 0;
      runSearch();
    });
    input.addEventListener('keydown', function (e) {
      if (e.key === 'Enter') { e.preventDefault(); openCurrent(e.metaKey || e.ctrlKey); }
    });
    chipsBox.addEventListener('click', function (e) {
      var b = e.target.closest ? e.target.closest('.cs-chip') : null;
      if (!b || b.disabled) return;
      state.activeType = b.getAttribute('data-t') || 'all';
      renderHits(true);
    });
    startBox.addEventListener('click', function (e) {
      var b = e.target.closest ? e.target.closest('button[data-q]') : null;
      if (!b) return;
      var q = b.getAttribute('data-q');
      input.value = q;
      state.query = q;
      state.activeType = 'all';
      state.sel = 0;
      runSearch();
      input.focus();
    });
    list.addEventListener('click', function (e) {
      var a = e.target.closest ? e.target.closest('a') : null;
      if (!a) return;
      saveRecent();
      if (a.target !== '_blank' && !e.metaKey && !e.ctrlKey && !e.shiftKey) closeSearch();
    });
    list.addEventListener('mousemove', function (e) {
      var item = e.target.closest ? e.target.closest('.cs-item') : null;
      if (!item) return;
      var idx = Number(item.getAttribute('data-idx'));
      if (!isNaN(idx) && idx !== state.sel) { state.sel = idx; paintSel(false); }
    });
  }

  function buildTrigger() {
    if (document.querySelector('.cs-trigger')) return;
    if (document.querySelector('[data-td-shell-search-open]') || document.querySelector('#aivc-sbtn')) return;
    var host = document.querySelector('.topbar-in') || document.querySelector('.nav-in');
    if (!host) return;
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'cs-trigger';
    b.setAttribute('aria-label', '打开概念搜索');
    b.innerHTML = '<span class="cs-tico" aria-hidden="true">⌕</span><span class="tx">搜索</span><kbd>⌘K</kbd>';
    var ref = host.querySelector('.theme-btn') || host.querySelector('.tbtn') || host.querySelector('.pbar');
    if (ref && ref.parentNode === host) host.insertBefore(b, ref);
    else host.appendChild(b);
    triggerBtns.push(b);
  }

  /* ---------- 渲染 ---------- */
  function saveRecent() {
    var raw = String(state.query || '').trim();
    if (!raw) return;
    var nq = norm(raw);
    var list = storageGet('ai-infra-search-recent', []);
    if (!Array.isArray(list)) list = [];
    list = list.filter(function (x) { return norm(x) !== nq; });
    list.unshift(raw);
    storageSet('ai-infra-search-recent', list.slice(0, 6));
  }
  function highlight(text, terms) {
    var raw = String(text == null ? '' : text);
    var safe = esc(raw);
    if (!terms || !terms.length) return safe;
    var ts = terms.map(function (t) { return String(t || '').trim(); }).filter(function (t) { return t.length >= 1; });
    ts = uniq(ts).sort(function (a, b) { return b.length - a.length; }).slice(0, 8);
    if (!ts.length) return safe;
    var pat = ts.map(function (t) { return escRe(esc(t)); }).join('|');
    if (!pat) return safe;
    try { return safe.replace(new RegExp('(' + pat + ')', 'gi'), '<mark>$1</mark>'); } catch (e) { return safe; }
  }
  function hitTerms(q, variants) {
    var ts = q.split(/[\s,，。;；、?!？!]+/).filter(Boolean);
    (variants || []).forEach(function (v) {
      if (v.length >= 2 && v.length <= 24) ts.push(v);
    });
    return uniq(ts.map(norm).filter(function (x) { return x.length >= 2; }));
  }
  function renderStart() {
    var recent = storageGet('ai-infra-search-recent', []);
    if (!Array.isArray(recent)) recent = [];
    var html = '<div class="cs-block"><p class="cs-k">常搜概念 · QUICK START</p><div class="cs-quick">' +
      QUICK.map(function (q) { return '<button type="button" data-q="' + esc(q) + '">' + esc(q) + '</button>'; }).join('') +
      '</div></div>';
    if (recent.length) {
      html += '<div class="cs-block"><p class="cs-k">最近搜索 · RECENT</p><div class="cs-quick">' +
        recent.map(function (q) { return '<button type="button" data-q="' + esc(q) + '">' + esc(q) + '</button>'; }).join('') +
        '</div></div>';
    }
    html += '<p class="cs-tip">支持中文、英文、缩写与常见别名：例如搜「显存」同时命中 VRAM / HBM / KV Cache 相关概念；搜「PD 分离」「k8s」「断点续训」也会展开同义表达。结果里的组件可直接打开 Atlas 抽屉，术语可直接定位到术语图鉴卡片。</p>';
    startBox.innerHTML = html;
  }
  function statusText() {
    var parts = [];
    var a = state.stats.atlas, c = state.stats.course;
    if (a) parts.push('Atlas ' + (a.components || 0) + ' 组件 / ' + (a.topics || 0) + ' 专题');
    if (c) parts.push('课程 ' + (c.lessons || 0) + ' 页 / 术语 ' + (c.terms || 0) + ' 条');
    if (!state.loaded) return '索引加载中…';
    if (state.stats.failed.length) parts.push('（' + state.stats.failed.map(function (x) { return x === 'atlas' ? 'Atlas' : '课程'; }).join('、') + '索引暂不可用）');
    return parts.join(' · ') || '索引为空';
  }
  function updateSourceStatus() {
    if (srcEl) srcEl.textContent = statusText();
  }
  function renderChips() {
    var counts = { all: state.allHits.length, component: 0, topic: 0, term: 0, lesson: 0 };
    state.allHits.forEach(function (h) { counts[h.e.type] = (counts[h.e.type] || 0) + 1; });
    Array.prototype.forEach.call(chipsBox.querySelectorAll('.cs-chip'), function (b) {
      var t = b.getAttribute('data-t');
      var n = counts[t] || 0;
      var label = t === 'all' ? '全部' : TYPE_LABEL[t];
      b.innerHTML = label + (state.query.trim() ? ' <i>' + n + '</i>' : '');
      b.classList.toggle('on', t === state.activeType);
      b.disabled = !!state.query.trim() && t !== 'all' && n === 0;
    });
    if (!state.query.trim()) countEl.textContent = '';
  }
  function renderHits(scrollTop) {
    var q = norm(state.query);
    if (!q) { renderStartState(); return; }
    var filtered = state.allHits.filter(function (h) { return state.activeType === 'all' || h.e.type === state.activeType; });
    var total = filtered.length;
    var hits = total > MAX_RESULTS ? filtered.slice(0, MAX_RESULTS) : filtered;
    state.hits = hits;
    state.sel = Math.min(state.sel, Math.max(0, hits.length - 1));
    renderChips();
    countEl.textContent = (state.activeType === 'all'
      ? '找到 ' + state.allHits.length + ' 条'
      : '当前 ' + total + ' 条 / 全部 ' + state.allHits.length + ' 条')
      + (total > hits.length ? ' · 显示前 ' + hits.length + ' 条' : '');
    startBox.hidden = true;
    if (!hits.length) {
      list.innerHTML = '';
      emptyBox.hidden = false;
      emptyBox.innerHTML = state.loaded
        ? '没有找到“' + esc(state.query.trim()) + '”。<br>试试更短的关键词（如“显存 / 调度 / 推理 / GitOps”），或切换上方分类。'
        : '索引还在加载，请稍等片刻再试。';
      return;
    }
    emptyBox.hidden = true;
    var terms = hitTerms(q, state.qVariants);
    list.innerHTML = hits.map(function (h, i) {
      var e = h.e;
      var href = entryUrl(e);
      var badges = '<span class="cs-badge cs-b-' + esc(e.type) + '">' + esc(TYPE_LABEL[e.type] || e.type) + '</span>';
      if (e.hot) badges += '<span class="cs-hot">重点</span>';
      var kwShown = '';
      if (q) {
        var nt = norm(e.title || '');
        var matched = (e.kw || []).filter(function (k) {
          var nk = norm(k);
          if (nk.length < 2 || nk.length > 20) return false;
          if (/[，。；：！？、]|\.html?/i.test(k) || /^[一二三四五六七八九十0-9]+[、.．]/.test(k)) return false;
          if (nt && (nt.indexOf(nk) >= 0 || nk.indexOf(nt) >= 0)) return false;
          if (norm(e.sub || '').indexOf(nk) >= 0) return false;
          if (q.indexOf(nk) >= 0) return false;
          return terms.some(function (t) { return nk.indexOf(t) >= 0; });
        }).slice(0, 3);
        if (matched.length) kwShown = '<div class="cs-sub" style="margin-top:4px">命中：' + matched.map(function (k) { return esc(k); }).join(' · ') + '</div>';
      }
      var links = '';
      if (e.links && e.links.length) {
        links = '<div class="cs-links">' + e.links.slice(0, 5).map(function (l) {
          var u = linkUrl(l);
          var ext = /^https?:/i.test(u) ? ' target="_blank" rel="noopener"' : '';
          return '<a href="' + esc(u) + '"' + ext + '>' + esc(l.label) + ' ↗</a>';
        }).join('') + '</div>';
      }
      return '<div class="cs-item' + (i === state.sel ? ' on' : '') + '" role="option" aria-selected="' + (i === state.sel ? 'true' : 'false') + '" data-idx="' + i + '" data-href="' + esc(href) + '">' +
        '<a class="cs-item-main" href="' + esc(href) + '">' +
          '<div class="cs-top">' + badges +
            '<span class="cs-title">' + highlight(e.title, terms) + '</span>' +
            '<span class="cs-sub">' + highlight(e.sub || '', terms) + '</span>' +
          '</div>' +
          '<p class="cs-def">' + highlight(e.def || '', terms) + '</p>' +
          (e.why ? '<p class="cs-why">' + highlight(e.why, terms) + '</p>' : '') +
          kwShown +
        '</a>' + links +
      '</div>';
    }).join('');
    if (scrollTop !== false) { body.scrollTop = 0; }
  }
  function renderStartState() {
    state.allHits = [];
    state.hits = [];
    renderChips();
    list.innerHTML = '';
    emptyBox.hidden = true;
    startBox.hidden = false;
    renderStart();
    updateSourceStatus();
  }
  function render() {
    if (!overlay) return;
    var q = norm(state.query);
    if (!q) { renderStartState(); return; }
    if (!state.loaded) {
      startBox.hidden = true;
      list.innerHTML = '';
      emptyBox.hidden = false;
      emptyBox.textContent = '正在加载 Atlas 与课程索引…';
      countEl.textContent = '';
      srcEl.textContent = statusText();
      return;
    }
    var aq = analyzeQuery(q);
    state.qTerms = aq.tokens;
    state.qVariants = uniq(aq.variantsList.reduce(function (acc, vars) { return acc.concat(vars); }, []));
    state.allHits = search(q);
    renderHits(true);
  }
  function runSearch() {
    state.sel = 0;
    render();
  }
  function paintSel(scroll) {
    var items = list.querySelectorAll('.cs-item');
    state.hits.forEach(function (h, i) {
      var el = items[i];
      if (!el) return;
      var on = i === state.sel;
      el.classList.toggle('on', on);
      el.setAttribute('aria-selected', on ? 'true' : 'false');
      if (on && scroll !== false && el.scrollIntoView) {
        try { el.scrollIntoView({ block: 'nearest' }); } catch (e) {}
      }
    });
  }
  function openCurrent(newTab) {
    var hit = state.hits[state.sel];
    if (!hit) return;
    saveRecent();
    var url = entryUrl(hit.e);
    closeSearch();
    if (newTab) window.open(url, '_blank', 'noopener');
    else window.location.href = url;
  }

  /* ---------- 开关 ---------- */
  function openSearch() {
    if (!overlay) buildModal();
    overlay.hidden = false;
    state.open = true;
    state.lastFocus = document.activeElement;
    document.documentElement.classList.add('cs-lock');
    if (!state.loaded) loadIndexes();
    else updateSourceStatus();
    render();
    setTimeout(function () {
      try { input.focus(); input.select(); } catch (e) {}
    }, 0);
  }
  function closeSearch() {
    if (!overlay || overlay.hidden) return;
    overlay.hidden = true;
    state.open = false;
    document.documentElement.classList.remove('cs-lock');
    if (state.lastFocus && state.lastFocus.focus) {
      try { state.lastFocus.focus(); } catch (e) {}
    }
  }
  function toggleSearch() {
    if (state.open) closeSearch(); else openSearch();
  }

  /* ---------- 事件：搜索入口、快捷键 ---------- */
  function bindEvents() {
    window.addEventListener('click', function (e) {
      var t = e.target;
      if (!t || !t.closest) return;
      if (t.closest('.cs-trigger') || t.closest('[data-td-shell-search-open]') || t.closest('#aivc-sbtn')) {
        e.preventDefault();
        e.stopPropagation();
        if (e.stopImmediatePropagation) e.stopImmediatePropagation();
        openSearch();
      }
    }, true);

    window.addEventListener('keydown', function (e) {
      var key = (e.key || '').toLowerCase();
      var mod = e.metaKey || e.ctrlKey;
      if (mod && !e.altKey && !e.shiftKey && key === 'k') {
        e.preventDefault();
        e.stopPropagation();
        if (e.stopImmediatePropagation) e.stopImmediatePropagation();
        toggleSearch();
        return;
      }
      if (key === '/' && !mod && !e.altKey && !e.shiftKey && !isTyping(e.target) && !state.open) {
        e.preventDefault();
        e.stopPropagation();
        if (e.stopImmediatePropagation) e.stopImmediatePropagation();
        openSearch();
        return;
      }
      if (!state.open) return;
      if (key === 'escape') {
        e.preventDefault();
        e.stopPropagation();
        if (e.stopImmediatePropagation) e.stopImmediatePropagation();
        closeSearch();
      } else if (key === 'arrowdown') {
        if (state.hits.length) { e.preventDefault(); state.sel = Math.min(state.sel + 1, state.hits.length - 1); paintSel(true); }
      } else if (key === 'arrowup') {
        if (state.hits.length) { e.preventDefault(); state.sel = Math.max(state.sel - 1, 0); paintSel(true); }
      } else if (key === 'tab') {
        var f = panel.querySelectorAll('a[href],button:not([disabled]),input');
        if (!f.length) return;
        var first = f[0], last = f[f.length - 1];
        if (e.shiftKey && (document.activeElement === first || document.activeElement === input)) {
          e.preventDefault(); last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault(); first.focus();
        }
      }
    }, true);
  }

  function init() {
    buildModal();
    buildTrigger();
    bindEvents();
    preload();
    // 页面内可能异步插入搜索按钮（比如主题脚本晚于本脚本），稍后再补一次
    setTimeout(buildTrigger, 800);
  }

  // 暴露调试/扩展接口
  window.AIInfraSearch = {
    open: openSearch,
    close: closeSearch,
    load: loadIndexes,
    search: function (q) { return search(q); }
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
