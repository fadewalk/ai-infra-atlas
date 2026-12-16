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

  /* 生态地图 */
  var strata = document.getElementById('strata');
  if (strata && window.ATLAS_DATA) {
    var data = window.ATLAS_DATA;
    var byLayer = {};
    data.forEach(function (d) { (byLayer[d.layer] = byLayer[d.layer] || []).push(d); });

    Object.keys(byLayer).forEach(function (ln) {
      var box = document.querySelector('[data-chips="' + ln + '"]');
      if (!box) return;
      byLayer[ln].forEach(function (d) {
        var el = document.createElement('button');
        el.type = 'button';
        el.className = 'chip';
        el.setAttribute('data-id', d.id);
        el.setAttribute('data-tags', (d.tags || []).join(' '));
        el.setAttribute('data-rel', d.rel || 'oss');
        if (d.hot) el.setAttribute('data-hot', '1');
        el.innerHTML = '<span class="st"></span><span class="nm">' + d.name + '</span>' + (d.hot ? '<span class="hot">常问</span>' : '');
        el.addEventListener('click', function () { openDrawer(d); });
        box.appendChild(el);
      });
    });

    var filters = [].slice.call(document.querySelectorAll('.fbtn'));
    filters.forEach(function (f) {
      f.addEventListener('click', function () {
        filters.forEach(function (x) { x.classList.toggle('on', x === f); });
        var tag = f.getAttribute('data-filter');
        [].slice.call(document.querySelectorAll('.chip')).forEach(function (c) {
          var hit = tag === 'all' ||
            (tag === 'hot' ? c.hasAttribute('data-hot') : (c.getAttribute('data-tags') || '').indexOf(tag) >= 0);
          c.classList.toggle('hide', !hit);
        });
        [].slice.call(document.querySelectorAll('.stratum')).forEach(function (s) {
          var vis = s.querySelectorAll('.chip:not(.hide)').length;
          s.classList.toggle('dim', vis === 0);
        });
      });
    });

    var drawer = document.getElementById('drawer');
    var dBody = document.getElementById('drawerBody');
    var lastFocus = null;
    var TOPIC = {
      L1: { href: 'gpu.html', name: 'L1 · 一块 GPU 怎么被 K8s 用起来' },
      L2: { href: 'scheduling.html', name: 'L2 · 调度是三道闸门' },
      L3: { href: 'training.html', name: 'L3 · 一个 TrainJob 的完整生命周期' },
      L4: { href: 'inference.html', name: 'L4 · 一个请求穿过推理栈的 7 跳' },
      L5: { href: 'platform.html', name: 'L5–L7 · 数据、网络、观测' },
      L6: { href: 'platform.html', name: 'L5–L7 · 数据、网络、观测' },
      L7: { href: 'platform.html', name: 'L5–L7 · 数据、网络、观测' }
    };
    function learnBlock(d) {
      var t = TOPIC[d.layer] || TOPIC.L1;
      var out = '<div class="learn" aria-label="延伸学习入口">' +
        '<a class="learn-link topic" href="' + t.href + '">' +
          '<span class="lk">本站专题</span><span class="lt">' + t.name + '</span><span class="la">看懂 →</span></a>';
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
    function openDrawer(d) {
      if (!drawer) return;
      lastFocus = document.activeElement;
      var layerName = (document.querySelector('[data-layer="' + d.layer + '"] h3') || {}).textContent || '';
      dBody.innerHTML =
        '<div class="meta"><span class="pill b">' + layerName + '</span>' +
        (d.hot ? '<span class="pill a">常问</span>' : '') +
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
      if (lastFocus && lastFocus.focus) lastFocus.focus();
    }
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

    /* 常问清单：按层分组渲染，点击同样打开抽屉 */
    var hotBox = document.getElementById('hotList');
    if (hotBox) {
      var layers = [
        ['L1', '算力与设备'], ['L2', '队列与调度'], ['L3', '训练编排'], ['L4', '推理服务'],
        ['L5', '数据与存储'], ['L6', '高速网络'], ['L7', '平台与观测']
      ];
      var hotData = data.filter(function (d) { return d.hot; });
      var hc = document.getElementById('hotCount');
      if (hc) hc.textContent = hotData.length;
      layers.forEach(function (L) {
        var items = hotData.filter(function (d) { return d.layer === L[0]; });
        if (!items.length) return;
        var g = document.createElement('div');
        g.className = 'hot-group';
        var h = document.createElement('p');
        h.className = 'hot-layer';
        h.innerHTML = '<span>' + L[0] + '</span>' + L[1];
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