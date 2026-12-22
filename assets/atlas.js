/* AI Infra Atlas — 共享脚本（零依赖） */
(function () {
  'use strict';
  var root = document.documentElement;

  /* 主题 */
  var btn = document.getElementById('themeBtn');
  try {
    var saved = localStorage.getItem('atlas-theme');
    if (saved) root.setAttribute('data-theme', saved);
    else if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) root.setAttribute('data-theme', 'dark');
  } catch (e) {}
  function syncTheme() {
    if (!btn) return;
    var dark = root.getAttribute('data-theme') === 'dark';
    btn.textContent = dark ? '☀' : '◐';
    btn.setAttribute('aria-label', dark ? '切换到浅色' : '切换到深色');
  }
  syncTheme();
  if (btn) btn.addEventListener('click', function () {
    var next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    root.setAttribute('data-theme', next);
    try { localStorage.setItem('atlas-theme', next); } catch (e) {}
    syncTheme();
  });

  /* 阅读进度 */
  var bar = document.getElementById('pbar');
  if (bar) {
    var onScroll = function () {
      var el = document.documentElement;
      var max = el.scrollHeight - el.clientHeight;
      bar.style.width = (max > 0 ? (el.scrollTop / max) * 100 : 0) + '%';
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  /* 复制 */
  document.addEventListener('click', function (ev) {
    var b = ev.target.closest ? ev.target.closest('.copy') : null;
    if (!b) return;
    var block = b.closest('.code');
    var code = block && block.querySelector('code');
    if (!code) return;
    var text = code.innerText.replace(/\u00a0/g, ' ');
    function ok() {
      var old = b.textContent;
      b.textContent = '已复制'; b.classList.add('done');
      setTimeout(function () { b.textContent = old; b.classList.remove('done'); }, 1200);
    }
    function fb() {
      var ta = document.createElement('textarea');
      ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select();
      try { document.execCommand('copy'); } catch (e) {}
      document.body.removeChild(ta); ok();
    }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(ok, fb);
    else fb();
  });

  /* 生态地图：交互架构图 + 图层组件面板 */
  var flowmap = document.getElementById('flowmap');
  if (flowmap && window.ATLAS_DATA) {
    var data = window.ATLAS_DATA;
    var LAYER_META = {
      L1: { name: '算力与设备', desc: 'GPU 怎么被发现、切开、分配给训练与推理 Pod。', topic: 'gpu.html', topicLabel: '一块 GPU 怎么被 K8s 用起来' },
      L2: { name: '队列与调度', desc: '谁先拿到卡、等多久、是否整组一起上。', topic: 'scheduling.html', topicLabel: '调度是三道闸门' },
      L3: { name: '训练编排', desc: '把 N 个 Pod 编排成一个可恢复的训练作业。', topic: 'training.html', topicLabel: '一个 TrainJob 的完整生命周期' },
      L4: { name: '推理服务', desc: '把权重变成能扛流量的在线服务，控制延迟与成本。', topic: 'inference.html', topicLabel: '一个请求穿过推理栈的 7 跳' },
      L5: { name: '数据与存储', desc: '让 GPU 不因为等数据而空转：存储、缓存、版本与血缘。', topic: 'data.html', topicLabel: '数据与训练供给链' },
      L6: { name: '高速网络', desc: '让多机多卡、存储与推理 KV 看起来像一台机器。', topic: 'network.html', topicLabel: '高速互联与 RDMA 网络底座' },
      L7: { name: '平台与观测 + GitOps', desc: '发布、指标、日志、成本与回滚：平台的控制面与观测面。', topic: 'platform.html', topicLabel: '平台与观测', extra: 'gitops.html', extraLabel: 'GitOps 与 Argo CD' }
    };
    var LAYER_ORDER = ['L1', 'L2', 'L3', 'L4', 'L5', 'L6', 'L7'];
    var SCENES = {
      all: {
        title: '全景：三条流叠在一张图上',
        desc: '上面一条是“值”的流动：数据从 L5 进入 L3 训练，经评测门禁后交给 L4 推理，最后以 Token 返回业务。下面两条是“资源”和“连接”：L2 决定谁能拿卡，L1 把 GPU 切出来，L6 负责互联，L7 负责观测、发布与回滚。',
        steps: [['01', 'L5 数据与存储'], ['02', 'L3 训练编排'], ['03', '评测门禁 + Registry'], ['04', 'L4 推理服务'], ['05', 'L2 → L1 资源调度'], ['06', 'L6 网络底座'], ['07', 'L7 观测与发布']]
      },
      train: {
        title: '训练流：数据 → 训练作业 → 权重与评测',
        desc: '数据集经 L5 读入并由 DataLoader 喂给训练作业；L2 给配额与排队，L1 分配 GPU，L6 承担 AllReduce 和 checkpoint 读写。L3 产出权重与训练指标，送进评测门禁与 Registry，通过后才成为上线候选。',
        steps: [['01', 'L5 样本 / Token'], ['02', 'L2 准入 + 配额'], ['03', 'L1 分配 GPU'], ['04', 'L3 TrainJob 训练'], ['05', 'L6 AllReduce / Checkpoint'], ['06', '评测门禁 → Registry']]
      },
      infer: {
        title: '推理流：权重 → 网关 → 引擎 → Token',
        desc: 'Registry 里的版本发布到 L4：Gateway / EPP 做路由，InferencePool 选实例，vLLM / SGLang 连续批处理与 KV 复用。L1 提供推理 GPU，L6 承担 KV 传输与跨机通信，L7 用指标、trace 驱动灰度和自动回滚，L5 支撑 RAG 检索与缓存。',
        steps: [['01', 'Registry 版本'], ['02', 'Gateway / EPP 路由'], ['03', 'vLLM / SGLang 引擎'], ['04', 'L5 RAG 检索 / 缓存'], ['05', 'L7 trace + 灰度 / 回滚'], ['06', 'Token 返回业务']]
      },
      platform: {
        title: '平台流：谁批卡、谁观测、谁回滚',
        desc: 'L2 在准入层决定配额、优先级和 Gang；L1 把整卡、MIG、HAMi 切分分配给训练与推理；L6 是数据面互联底座。L7 收集指标、日志、trace 与成本，并通过 GitOps 声明期望状态、做灰度和回滚。',
        steps: [['01', 'L2 配额 / 队列 / 抢占'], ['02', 'L1 GPU 切分与分配'], ['03', 'L6 互联 / RDMA / NCCL'], ['04', 'L7 观测 + FinOps'], ['05', 'GitOps 发布 / 自愈 / 回滚']]
      }
    };

    var filter = 'all';
    var selectedLayer = 'L5';
    var scene = 'all';
    var drawer = document.getElementById('drawer');
    var dBody = document.getElementById('drawerBody');
    var lastFocus = null;

    function matches(d) {
      if (filter === 'all') return true;
      if (filter === 'hot') return !!d.hot;
      return (d.tags || []).indexOf(filter) >= 0;
    }
    function layerData(ln) {
      return data.filter(function (d) { return d.layer === ln; });
    }
    function layerMatchCount(ln) {
      return layerData(ln).filter(matches).length;
    }

    var STABILITY_IDS = { loki: 1, opensearch: 1, ebpf: 1, nsight: 1, npd: 1, dragonfly: 1, harbor: 1, nydus: 1 };
    function learnBlock(d) {
      var t = LAYER_META[d.layer] || LAYER_META.L1;
      var topicHref = STABILITY_IDS[d.id] ? 'stability.html' : t.topic;
      var topicLabel = STABILITY_IDS[d.id] ? 'L7–L8 · 稳定性工程' : (d.layer + ' · ' + t.topicLabel);
      var out = '<div class="learn" aria-label="延伸学习入口">' +
        '<a class="learn-link topic" href="' + topicHref + '">' +
          '<span class="lk">本站专题</span><span class="lt">' + topicLabel + '</span><span class="la">看懂 →</span></a>';
      if (d.link) {
        out += '<a class="learn-link course" href="' + d.link + '" target="_blank" rel="noopener">' +
          '<span class="lk">交互课程</span><span class="lt">' + (d.linkText || '配套课程') + '</span><span class="la">学懂 →</span></a>';
      }
      if (d.doc) {
        out += '<a class="learn-link doc" href="' + d.doc + '" target="_blank" rel="noopener">' +
          '<span class="lk">AI-Fundamentals</span><span class="lt">' + (d.docText || '手册专章') + '</span><span class="la">查准 →</span></a>';
      }
      if (!d.link && !d.doc) {
        out += '<p class="learn-note">这个组件暂无课程专节或手册专章。先看本站专题建立定位，再到 <a href="https://fadewalk.github.io/AI-fundamentals/" target="_blank" rel="noopener">AI-Fundamentals 手册</a> 按关键词检索。</p>';
      }
      return out + '</div>';
    }
    function openDrawer(d, fromHash) {
      if (!drawer) return;
      if (!fromHash) {
        var wantHash = '#c-' + d.id;
        if (location.hash !== wantHash) {
          try { history.replaceState(null, '', location.pathname + location.search + wantHash); } catch (e) {}
        }
      }
      lastFocus = document.activeElement;
      var meta = LAYER_META[d.layer] || LAYER_META.L1;
      dBody.innerHTML =
        '<div class="meta"><span class="pill b">' + d.layer + ' · ' + meta.name + '</span>' +
        (d.hot ? '<span class="pill gn">重点</span>' : '') +
        '<span class="pill">' + d.org + '</span>' +
        (d.tags || []).map(function (t) { return '<span class="pill">' + t + '</span>'; }).join('') +
        '</div>' +
        '<h3>' + d.name + '</h3>' +
        '<p>' + d.desc + '</p>' +
        (d.why ? '<p><strong>为什么重要：</strong>' + d.why + '</p>' : '') +
        learnBlock(d);
      drawer.classList.add('open');
      drawer.setAttribute('aria-hidden', 'false');
      document.body.style.overflow = 'hidden';
      var card = drawer.querySelector('.drawer-card');
      if (card) card.focus();
    }
    function closeDrawer() {
      if (!drawer || !drawer.classList.contains('open')) return;
      drawer.classList.remove('open');
      drawer.setAttribute('aria-hidden', 'true');
      document.body.style.overflow = '';
      if (/^#c-/.test(location.hash)) {
        try { history.replaceState(null, '', location.pathname + location.search); } catch (e) {}
      }
      if (lastFocus && lastFocus.focus) lastFocus.focus();
    }
    function openFromHash() {
      var m = /^#c-([a-z0-9_-]+)$/i.exec(location.hash || '');
      if (!m) return;
      var hit = null;
      for (var i = 0; i < data.length; i++) { if (data[i].id === m[1]) { hit = data[i]; break; } }
      if (hit) openDrawer(hit, true);
    }
    window.addEventListener('hashchange', openFromHash);
    if (drawer) {
      drawer.addEventListener('click', function (e) {
        if (e.target === drawer || (e.target.closest && e.target.closest('.drawer-close'))) closeDrawer();
      });
      document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape') closeDrawer();
        if (e.key === 'Tab' && drawer.classList.contains('open')) {
          var f = [].slice.call(drawer.querySelectorAll('a[href],button:not([disabled])'));
          if (!f.length) return;
          var first = f[0], last = f[f.length - 1];
          if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
          else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
        }
      });
    }

    openFromHash();

    function makeChip(d) {
      var el = document.createElement('button');
      el.type = 'button';
      el.className = 'chip';
      el.setAttribute('data-id', d.id);
      el.setAttribute('data-tags', (d.tags || []).join(' '));
      el.setAttribute('data-rel', d.rel || 'oss');
      if (d.hot) { el.setAttribute('data-hot', '1'); el.title = '重点组件'; }
      el.innerHTML = '<span class="st"></span><span class="nm">' + d.name + '</span>';
      el.addEventListener('click', function () { openDrawer(d); });
      return el;
    }

    var tabsBox = document.getElementById('layerTabs');
    var chipsBox = document.getElementById('layerChips');
    var dockTitle = document.getElementById('dockTitle');
    var dockSub = document.getElementById('dockSub');
    var dockActions = document.getElementById('dockActions');
    var dockNote = document.getElementById('dockNote');

    function renderTabs() {
      if (!tabsBox) return;
      tabsBox.innerHTML = '';
      LAYER_ORDER.forEach(function (ln) {
        var meta = LAYER_META[ln];
        var total = layerData(ln).length;
        var hit = layerMatchCount(ln);
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'layer-tab' + (ln === selectedLayer ? ' on' : '') + (hit === 0 ? ' zero' : '');
        b.setAttribute('role', 'tab');
        b.setAttribute('aria-selected', ln === selectedLayer ? 'true' : 'false');
        b.setAttribute('data-layer-tab', ln);
        b.innerHTML = ln + ' ' + meta.name + '<i>' + (filter === 'all' ? total : hit + '/' + total) + '</i>';
        b.addEventListener('click', function () { selectLayer(ln); });
        tabsBox.appendChild(b);
      });
    }

    function renderDock() {
      var meta = LAYER_META[selectedLayer];
      if (dockTitle) dockTitle.textContent = selectedLayer + ' · ' + meta.name;
      if (dockSub) dockSub.textContent = meta.desc;
      if (dockActions) {
        var html = '<a class="btn-dock" href="' + meta.topic + '">打开专题 · ' + meta.topicLabel + ' →</a>';
        if (meta.extra) html += '<a class="btn-dock ghost" href="' + meta.extra + '">' + meta.extraLabel + ' →</a>';
        dockActions.innerHTML = html;
      }
      var items = layerData(selectedLayer).filter(matches);
      if (chipsBox) {
        chipsBox.innerHTML = '';
        if (!items.length) {
          var p = document.createElement('p');
          p.className = 'dock-empty';
          p.style.cssText = 'margin:4px 0;font-size:12.5px;color:var(--muted)';
          p.textContent = '当前筛选下这一层没有匹配组件；试试上方其他筛选，或点图上其他图层。';
          chipsBox.appendChild(p);
        } else {
          items.forEach(function (d) { chipsBox.appendChild(makeChip(d)); });
        }
      }
      var total = layerData(selectedLayer).length;
      if (dockNote) {
        dockNote.textContent = filter === 'all'
          ? '本层共 ' + total + ' 个组件 · 点图上的其他图层可切换；点任意组件看「专题 → 课程 → 手册」三层入口。'
          : '当前筛选匹配 ' + items.length + ' / ' + total + ' 个组件 · 筛选也会同步高亮或淡化图上的图层。';
      }
      renderTabs();
      [].slice.call(document.querySelectorAll('.fn')).forEach(function (g) {
        var ln = g.getAttribute('data-layer');
        g.classList.toggle('on', ln === selectedLayer);
        g.classList.toggle('filter-off', layerMatchCount(ln) === 0);
        var cnt = g.querySelector('[data-layer-count]');
        if (cnt) {
          var t = layerData(ln).length;
          cnt.textContent = (filter === 'all' ? '共 ' + t + ' 个组件' : '匹配 ' + layerMatchCount(ln) + ' / ' + t) + ' · 点击查看';
        }
      });
      [].slice.call(document.querySelectorAll('.fp')).forEach(function (path) {
        var ends = (path.getAttribute('data-ends') || '').split(' ');
        path.classList.toggle('hot', ends.indexOf(selectedLayer) >= 0);
      });
    }

    function selectLayer(ln) {
      if (!LAYER_META[ln]) return;
      selectedLayer = ln;
      renderDock();
      var dock = document.getElementById('layerDock');
      if (dock && window.innerWidth < 760) {
        try { dock.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); } catch (e) {}
      }
    }

    function setScene(sc) {
      if (!SCENES[sc]) sc = 'all';
      scene = sc;
      flowmap.setAttribute('data-scene', sc);
      [].slice.call(document.querySelectorAll('.scene-btn')).forEach(function (b) {
        var on = b.getAttribute('data-scene') === sc;
        b.classList.toggle('on', on);
        b.setAttribute('aria-selected', on ? 'true' : 'false');
      });
      var info = SCENES[sc];
      var t = document.getElementById('sceneTitle'), d = document.getElementById('sceneDesc'), st = document.getElementById('sceneSteps');
      if (t) t.textContent = info.title;
      if (d) d.textContent = info.desc;
      if (st) st.innerHTML = info.steps.map(function (s) {
        return '<span><b>' + s[0] + '</b>' + s[1] + '</span>';
      }).join('');
    }

    /* 绑定：场景、图层节点、筛选 */
    [].slice.call(document.querySelectorAll('.scene-btn')).forEach(function (b) {
      b.addEventListener('click', function () { setScene(b.getAttribute('data-scene')); });
    });
    [].slice.call(document.querySelectorAll('.fn')).forEach(function (g) {
      g.addEventListener('click', function () { selectLayer(g.getAttribute('data-layer')); });
      g.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          selectLayer(g.getAttribute('data-layer'));
        }
      });
    });
    [].slice.call(document.querySelectorAll('.fbtn')).forEach(function (f) {
      f.addEventListener('click', function () {
        [].slice.call(document.querySelectorAll('.fbtn')).forEach(function (x) { x.classList.toggle('on', x === f); });
        filter = f.getAttribute('data-filter') || 'all';
        renderDock();
      });
    });

    setScene('all');
    selectLayer('L5');

    /* 高频组件清单：按层分组渲染，点击同样打开抽屉 */
    var hotBox = document.getElementById('hotList');
    if (hotBox) {
      var hotData = data.filter(function (d) { return d.hot; });
      var hc = document.getElementById('hotCount');
      if (hc) hc.textContent = hotData.length;
      LAYER_ORDER.forEach(function (ln) {
        var items = hotData.filter(function (d) { return d.layer === ln; });
        if (!items.length) return;
        var g = document.createElement('div');
        g.className = 'hot-group';
        var h = document.createElement('p');
        h.className = 'hot-layer';
        h.innerHTML = '<span>' + ln + '</span>' + LAYER_META[ln].name;
        g.appendChild(h);
        items.forEach(function (d) {
          var b = document.createElement('button');
          b.type = 'button';
          b.className = 'hot-item';
          b.textContent = d.name;
          b.addEventListener('click', function () { openDrawer(d); });
          g.appendChild(b);
        });
        hotBox.appendChild(g);
      });
    }
  }

  /* 目录高亮 */
  var links = [].slice.call(document.querySelectorAll('.anchor-strip a'));
  if (links.length && 'IntersectionObserver' in window) {
    var map = {};
    links.forEach(function (a) { map[a.getAttribute('href').slice(1)] = a; });
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting && map[en.target.id]) {
          links.forEach(function (a) { a.style.borderColor = ''; a.style.color = ''; });
          map[en.target.id].style.borderColor = 'var(--blue)';
          map[en.target.id].style.color = 'var(--blue)';
        }
      });
    }, { rootMargin: '-20% 0px -70% 0px' });
    Object.keys(map).forEach(function (id) {
      var s = document.getElementById(id);
      if (s) io.observe(s);
    });
  }
})();