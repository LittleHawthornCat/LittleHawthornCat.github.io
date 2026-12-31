/* ============================================================
   js/index.js —— 首页（Swup 无刷新架构版）
   由 main.js 在每次进入首页时调用：window.initIndexPage(hash, signal)
   抽屉的层栈由 main.js 维护（window.__layers），本文件通过
   window.__indexApi 把层栈同步到 .panel--drawer 的 is-open / z-index
   ============================================================ */
(function () {
  'use strict';

  const DATA_URL = 'info/site.json';

  const $ = (id) => document.getElementById(id);

  /* ---------- 1. 读取数据（支持 AbortSignal） ---------- */
  async function loadSiteData(signal) {
    const res = await fetch(DATA_URL, { cache: 'no-store', signal });
    if (!res.ok) throw new Error(`无法加载 ${DATA_URL}（HTTP ${res.status}）`);
    try {
      return await res.json();
    } catch {
      throw new Error(`${DATA_URL} 不是合法的 JSON`);
    }
  }

  /* ---------- 2. 渲染工具 ---------- */
  function setText(el, value) {
    if (el) el.textContent = value == null ? '' : value;
  }

  function setField(panel, field, value) {
    if (panel) setText(panel.querySelector(`[data-field="${field}"]`), value);
  }

  /* 生成文章页链接：about.html / project.html / blog.html
     参数优先取 slug / id / no，否则用 fallback（序号） */
  function articleUrl(page, item, fallback) {
    const slug = item && (item.slug || item.id || item.no);
    const value = slug || fallback;
    return `${page}?slug=${encodeURIComponent(value)}`;
  }

  /* ---------- 3. 分区渲染 ---------- */
  function renderHero(h) {
    if (!h) return;
    const tags = $('heroTags');
    if (!tags) return;
    tags.innerHTML = '';
    (h.tags || []).forEach(t => {
      const s = document.createElement('span');
      s.className = 'tag' + (t.variant ? ' ' + t.variant : '');
      s.textContent = t.text;
      tags.appendChild(s);
    });
    setText($('heroTitleCn'), h.titleCn);
    setText($('heroTitleCy'), h.titleCy);
    setText($('heroLede'), h.lede);
    setText($('heroHint'), h.hint);
  }

  function renderArchive(a) {
    if (!a) return;
    const panel = $('archive');
    setField(panel, 'label', a.label);
    setField(panel, 'title', a.title);
    setField(panel, 'subtitle', a.subtitle);

    const stamp = $('archiveStamp');
    if (stamp) {
      stamp.innerHTML = '';
      const main = document.createElement('span');
      main.textContent = a.stamp ? a.stamp.main : '';
      const sub = document.createElement('small');
      sub.textContent = a.stamp ? a.stamp.sub : '';
      stamp.append(main, sub);
    }

    const intro = $('archiveIntro');
    if (intro) intro.innerHTML = (a.intro || []).map(p => `<p>${p}</p>`).join('');

    const grid = $('archiveGrid');
    if (!grid) return;
    grid.innerHTML = '';
    (a.cards || []).forEach((c, i) => {
      // 档案卡片 → about.html 详情页
      const card = document.createElement('a');
      card.className = 'archive-card reveal';
      card.href = articleUrl('about.html', c, String(i + 1));
      card.style.color = 'inherit';
      card.style.textDecoration = 'none';
      card.style.setProperty('--reveal-delay', (0.1 * (i + 1)).toFixed(1) + 's');
      card.innerHTML = `
        <div class="card-top"><span>${c.no}</span><span>${c.date}</span></div>
        <div class="card-body">
          <h3 class="card-title">${c.title}</h3>
          <p class="card-desc">${c.desc}</p>
        </div>
        <div class="card-foot"><span>${c.footLeft}</span><span>${c.footRight}</span></div>`;
      grid.appendChild(card);
    });
  }

  function renderWorks(w) {
    if (!w) return;
    const panel = $('works');
    setField(panel, 'label', w.label);
    setField(panel, 'title', w.title);
    setField(panel, 'subtitle', w.subtitle);
    setField(panel, 'desc', w.desc);

    const list = $('worksList');
    if (!list) return;
    list.innerHTML = '';
    (w.items || []).forEach((it, i) => {
      const a = document.createElement('a');
      a.className = 'work reveal';
      a.href = articleUrl('project.html', it, String(i + 1));
      a.setAttribute('aria-label', it.name);
      a.style.setProperty('--reveal-delay', (0.1 * (i + 1)).toFixed(1) + 's');
      a.innerHTML = `
        <span class="work-no">${it.no}</span>
        <span class="work-name">${it.name}<em>${it.nameEn || ''}</em></span>
        <span class="work-tag">${it.tag || ''}</span>
        <span class="work-year">${it.year || ''}</span>
        <span class="work-status">${it.status || ''}</span>
        <span class="work-arrow" aria-hidden="true">↗</span>`;
      list.appendChild(a);
    });
  }

  function renderJournal(j) {
    if (!j) return;
    const panel = $('journal');
    setField(panel, 'label', j.label);
    setField(panel, 'title', j.title);
    setField(panel, 'subtitle', j.subtitle);
    setField(panel, 'desc', j.desc);

    const wrap = $('journalList');
    if (!wrap) return;
    wrap.innerHTML = '';

    if (j.lead) {
      const lead = document.createElement('a');
      lead.className = 'log-lead reveal';
      lead.href = articleUrl('blog.html', j.lead, 'lead');
      lead.innerHTML = `
        <div class="ll-meta">${(j.lead.meta || []).map(m => `<span>${m}</span>`).join('')}</div>
        <h3>${j.lead.title}</h3>
        <p>${j.lead.excerpt}</p>
        <div>${(j.lead.tags || []).map(t => `<span class="tag-small">${t}</span>`).join('')}</div>`;
      wrap.appendChild(lead);
    }

    (j.items || []).forEach((it, i) => {
      const a = document.createElement('a');
      a.className = 'log-item reveal';
      a.href = articleUrl('blog.html', it, String(i + 1));
      a.style.setProperty('--reveal-delay', (0.1 * (i + 1)).toFixed(1) + 's');
      a.innerHTML = `
        <div class="li-meta"><span class="no">${it.no}</span><span>${it.date}</span></div>
        <div>
          <h4>${it.title}</h4>
          <p>${it.desc}</p>
          ${(it.tags || []).map(t => `<span class="tag-small">${t}</span>`).join('')}
        </div>`;
      wrap.appendChild(a);
    });
  }

  function renderContact(c) {
    if (!c) return;
    setText($('contactLabel'), c.label);
    setText($('contactTitle'), c.title);
    setText($('contactDesc'), c.desc);

    const email = $('contactEmail');
    if (email) {
      email.textContent = c.email || '';
      email.href = 'mailto:' + (c.email || '');
    }

    const links = $('contactLinks');
    if (!links) return;
    links.innerHTML = '';
    (c.links || []).forEach(l => {
      const a = document.createElement('a');
      a.href = l.href || '#';
      a.innerHTML = `<span>${l.label}</span><span>${l.value}</span>`;
      links.appendChild(a);
    });
  }

  function renderFooter(f) {
    const bar = $('footerBar');
    if (!bar || !f) return;
    bar.innerHTML = `
      <span>${f.left || ''}</span>
      <span>${f.center || ''}</span>
      <span class="red">${f.highlight || ''}</span>`;
  }

  function renderSite(d) {
    if (d.site) {
      if (d.site.title) document.title = d.site.title;
      if (d.site.lang) document.documentElement.lang = d.site.lang;
    }
    setText($('sidebarBrand'), d.brand);

    const nav = $('sidebarNav');
    if (nav) {
      nav.innerHTML = '';
      (d.nav || []).forEach(item => {
        const a = document.createElement('a');
        // 侧栏是持久化元素：统一用 index.html + hash，保证其它页面点击也能回到首页抽屉
        a.href = item.target === 'hero' ? 'index.html' : `index.html#${item.target}`;
        a.dataset.target = item.target;
        a.textContent = item.label;
        nav.appendChild(a);
      });
    }

    renderHero(d.hero);
    renderArchive(d.archive);
    renderWorks(d.works);
    renderJournal(d.journal);
    renderContact(d.contact);
    renderFooter(d.footer);
  }

  /* ---------- 4. 加载失败提示 ---------- */
  function showLoadError(err) {
    document.documentElement.lang = 'zh-CN';

    const box = document.createElement('div');
    box.className = 'load-error';
    box.innerHTML = `
      <div class="load-error__inner">
        <div class="load-error__label">АРХИВ / ERROR</div>
        <h1>数据加载失败</h1>
        <p>${err.message}</p>
        <p>请确认 <code>${DATA_URL}</code> 与 <code>index.html</code> 位于同一目录，且通过 HTTP 服务器访问（<code>file://</code> 下浏览器会阻止 fetch）。</p>
        <p>例如：<code>python3 -m http.server 8000</code> 或 <code>npx serve</code>。</p>
      </div>`;
    // 放进 #swup 内，切页时随内容一起销毁
    ($('swup') || document.body).appendChild(box);
    document.body.classList.add('is-ready');
  }

  /* ============================================================
     5. 首页交互（抽屉 / 进度条 / 视差）
     抽屉层栈由 main.js 的 window.__layers 驱动，本文件只负责把
     层栈渲染到 .panel--drawer 的 is-open / z-index 与浮现动画
     ============================================================ */
  let currentSignal = new AbortController().signal;
  const observers = new Map();
  const timers = new Set();
  let zTop = 10;

  function later(fn, ms) {
    const id = setTimeout(() => {
      timers.delete(id);
      fn();
    }, ms);
    timers.add(id);
    return id;
  }

  const getPanel = id => document.querySelector(`[data-panel][id="${id}"]`);

  function updateProgress() {
    const bar = $('progressBar');
    const base = $('hero');
    if (!bar || !base) return;
    const layers = window.__layers || ['hero'];
    const topId = layers[layers.length - 1];
    const el = topId === 'hero' ? base : getPanel(topId);
    const scroller = el ? el.querySelector('.panel-inner') : null;
    if (!scroller) return;
    const max = scroller.scrollHeight - scroller.clientHeight;
    const p = max > 0 ? Math.min(1, scroller.scrollTop / max) : 0;
    bar.style.transform = `scaleX(${p})`;
  }

  let progressQueued = false;
  function queueProgress() {
    if (progressQueued) return;
    progressQueued = true;
    window.pageRafId = requestAnimationFrame(() => {
      progressQueued = false;
      updateProgress();
    });
  }

  function syncObservers() {
    observers.forEach(io => io.disconnect());
    observers.clear();
    document.querySelectorAll('.panel-inner').forEach(inner => {
      const io = new IntersectionObserver((entries) => {
        let k = 0;
        const now = performance.now();
        entries.forEach(entry => {
          if (!entry.isIntersecting) return;
          const el = entry.target;
          const openedAt = el.__revealOpenAt || 0;
          if (openedAt && now - openedAt < 500) {
            // 面板刚推入时的入场错落：沿用列表序号延迟并补上原 80ms 节奏，
            // 让窗口滑入过程中条目依次弹出
            const base = el.__entryDelay || 0;
            el.style.setProperty('--reveal-delay', (base + 0.08).toFixed(2) + 's');
          } else {
            // 滚动进入视口：等真正进入视口后再错落弹出，延迟上限 0.3s，
            // 既有逐条上浮的观感，又不会在猛地下滑时卡住
            el.style.setProperty('--reveal-delay', (0.06 + Math.min(k * 0.06, 0.24)).toFixed(2) + 's');
            k += 1;
          }
          el.classList.add('in');
          io.unobserve(el);
        });
      }, { root: inner, threshold: 0.05, rootMargin: '0px 0px 30px 0px' });
      observers.set(inner, io);
      // 只观察已打开面板里尚未显示的条目（关闭的抽屉留给 resetReveals 入栈时再观察）；
      // 初始就有 .in 的（同屏首屏）不再观察
      const drawer = inner.closest('.panel--drawer');
      if (!drawer || drawer.classList.contains('is-open')) {
        inner.querySelectorAll('.reveal:not(.in)').forEach(item => io.observe(item));
      }
    });
  }

  function resetReveals(el) {
    const inner = el.querySelector('.panel-inner');
    const io = observers.get(inner);
    const reveals = el.querySelectorAll('.reveal, .stamp-reveal');
    const openedAt = performance.now();
    reveals.forEach(item => {
      item.classList.remove('in');
      if (item.classList.contains('stamp-reveal')) {
        later(() => {
          if (el.classList.contains('is-open')) item.classList.add('in');
        }, 300);
      } else if (io) {
        if (item.__entryDelay === undefined) {
          item.__entryDelay = parseFloat(item.style.getPropertyValue('--reveal-delay')) || 0;
        }
        item.style.setProperty('--reveal-delay', item.__entryDelay.toFixed(2) + 's');
        item.__revealOpenAt = openedAt;
        io.observe(item);
      }
    });
  }

  /* 瞬间就位时只点亮当前视口内的条目；下方内容留给观察器，滚动时再逐条弹出 */
  function revealVisibleNow(el) {
    const inner = el.querySelector('.panel-inner');
    const root = inner ? inner.getBoundingClientRect() : null;
    const items = el.querySelectorAll('.reveal, .stamp-reveal');
    items.forEach(item => {
      if (!root || item.classList.contains('stamp-reveal')) {
        item.classList.add('in');
        return;
      }
      const b = item.getBoundingClientRect();
      if (b.top < root.bottom && b.bottom > root.top) item.classList.add('in');
    });
  }

  /* 被 push 挤下栈的抽屉要瞬间消失：若走 is-open 的过渡，
     它会和右侧滑入的新层同时反向移动（旧层向右离开 + 新层向左进入） */
  function closePanelInstant(panel) {
    panel.style.transition = 'none';
    panel.classList.remove('is-open');
    void panel.offsetWidth;
    panel.style.transition = '';
    panel.style.zIndex = '';
  }

  /* 按当前层栈把抽屉渲染到位（动画开关由 instant 决定）
     mode: 'push' 压入新层（挤掉的旧层瞬间隐藏）
           'pop' 弹出顶层（当前层向右滑出）
           'reset' 回首页（抽屉滑出） */
  function applyStack(instant, openedId, mode) {
    const layers = window.__layers || ['hero'];
    let style = null;
    if (instant) {
      style = document.createElement('style');
      style.id = 'index-hash-instant';
      style.textContent = '.panel--drawer, .panel--base { transition: none !important; }';
      document.head.appendChild(style);
    }

    zTop = 10 + layers.length - 1;
    layers.slice(1).forEach((id, i) => {
      const el = getPanel(id);
      if (!el) return;
      el.style.zIndex = 10 + i;
      if (!el.classList.contains('is-open')) {
        el.classList.add('is-open');
        if (instant) {
          // 瞬间就位时直接点亮视口内内容，避免浮现动画留白
          revealVisibleNow(el);
        } else if (id === openedId) {
          resetReveals(el);
        } else {
          el.querySelectorAll('.reveal, .stamp-reveal').forEach(item => item.classList.add('in'));
        }
      } else if (instant) {
        // 面板已是打开状态、内容刚被 renderSite 重建：补点亮视口内的新节点，
        // 否则它们留在 opacity:0 且没人 observe（表现为空白但可点击）
        revealVisibleNow(el);
      }
    });

    // 不在栈里的抽屉一律关闭；push 时被挤掉的旧层直接隐藏，不参与滑出动画
    document.querySelectorAll('[data-panel]').forEach(panel => {
      if (panel.id === 'hero' || layers.includes(panel.id)) return;
      if (mode === 'push') {
        if (panel.classList.contains('is-open')) closePanelInstant(panel);
      } else {
        panel.classList.remove('is-open');
      }
    });

    if (instant) {
      window.pageRafId = requestAnimationFrame(() => {
        window.pageRafId = requestAnimationFrame(() => {
          if (style) style.remove();
          updateProgress();
        });
      });
    } else {
      queueProgress();
    }
  }

  /* 供 main.js 调用的层栈渲染接口 */
  window.__indexApi = {
    // 跨页抵达 index.html：按层栈瞬间就位，无动画
    sync() {
      applyStack(true);
      updateProgress();
    },
    // 压入新层：带滑入动画（挤掉的旧层瞬间隐藏）
    push(id) {
      applyStack(false, id, 'push');
    },
    // 弹出顶层：带滑出动画
    pop() {
      applyStack(false, null, 'pop');
    },
    // 一次性回退到首页：所有抽屉同时滑出
    resetToHero() {
      applyStack(false, null, 'reset');
    }
  };

  function initSite(signal) {
    currentSignal = signal;

    // 进度条滚动监听
    document.querySelectorAll('.panel-inner').forEach(inner => {
      inner.addEventListener('scroll', queueProgress, { passive: true, signal });
    });

    // Esc 等价于点击第 n-1 层入口（回退一层）
    document.addEventListener('keydown', (e) => {
      if (e.key !== 'Escape') return;
      const layers = window.__layers || ['hero'];
      if (layers.length <= 1) return;
      if (typeof window.__layerNav === 'function') window.__layerNav(layers[layers.length - 2]);
    }, { signal });

    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') {
        document.querySelectorAll('.panel--drawer.is-open').forEach(panel => {
          panel.querySelectorAll('.reveal, .stamp-reveal').forEach(item => item.classList.add('in'));
        });
      }
    }, { signal });

    /* ---- 首屏视差 ---- */
    const hero = document.querySelector('.hero');
    const heroLogo = $('heroLogo');
    if (hero && heroLogo) {
      let targetX = 0, targetY = 0, currentX = 0, currentY = 0;
      let isAnimating = false;

      function animateParallax() {
        if (signal.aborted) { isAnimating = false; return; }
        currentX += (targetX - currentX) * 0.1;
        currentY += (targetY - currentY) * 0.1;
        heroLogo.style.transform = `translate3d(${currentX}px, ${currentY}px, 0)`;
        if (Math.abs(targetX - currentX) > 0.1 || Math.abs(targetY - currentY) > 0.1) {
          window.pageRafId = requestAnimationFrame(animateParallax);
        } else {
          currentX = targetX;
          currentY = targetY;
          heroLogo.style.transform = `translate3d(${currentX}px, ${currentY}px, 0)`;
          isAnimating = false;
          window.pageRafId = null;
        }
      }

      function kickParallax() {
        if (!isAnimating && !signal.aborted) {
          isAnimating = true;
          window.pageRafId = requestAnimationFrame(animateParallax);
        }
      }

      hero.addEventListener('mousemove', (e) => {
        targetX = (e.clientX / window.innerWidth - 0.5) * 2 * 20;
        targetY = (e.clientY / window.innerHeight - 0.5) * 2 * 20;
        kickParallax();
      }, { signal });

      hero.addEventListener('mouseleave', () => {
        targetX = 0;
        targetY = 0;
        kickParallax();
      }, { signal });
    }

    /* ---- 切页清理 ---- */
    signal.addEventListener('abort', () => {
      timers.forEach(clearTimeout);
      timers.clear();
      observers.forEach(io => io.disconnect());
      observers.clear();
      cancelAnimationFrame(window.pageRafId);
      window.pageRafId = null;
      const style = $('index-hash-instant');
      if (style) style.remove();
    }, { once: true });

    syncObservers();
    updateProgress();
  }

  /* ============================================================
     6. 入口：由 main.js 调用
     ============================================================ */
  window.initIndexPage = async function (hash, signal) {
    signal = signal || new AbortController().signal;
    try {
      const data = await loadSiteData(signal);
      if (signal.aborted) return;
      renderSite(data);
      // renderSite 会重建列表节点；若当前抽屉已经打开（跨页回到 index.html#xxx），
      // 需要重新点亮新节点的 .reveal/.stamp-reveal，否则内容不可见但可点击
      if (window.__indexApi) window.__indexApi.sync(window.__layers);
      document.body.classList.add('is-ready');
      if (window.__updateSidebar) window.__updateSidebar();
      initSite(signal);
    } catch (err) {
      if (err.name === 'AbortError' || signal.aborted) return;
      console.error('[site]', err);
      showLoadError(err);
    }
  };
})();
