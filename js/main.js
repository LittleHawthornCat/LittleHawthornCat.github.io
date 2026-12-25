// js/main.js —— 全局生命周期 + 层栈导航控制器
//
// 层栈模型（window.__layers）：
//   · 序列存每一层是什么，栈底恒为 'hero'（首页），首页只能当第 1 层，永远不作为 n+1
//   · 最多 3 层；压入的页若已在栈里，先删掉旧的再压到栈顶
//   · 侧栏点击入口 target：
//       - target 是首页         → 一次性回退到第 1 层，中间层直接隐藏
//       - target === 第 n-1 层  → pop：第 n 层从右离开，露出底下的第 n-1 层
//       - 否则                  → push：target 成为第 n+1 层，从右进入覆盖第 n 层
//   · 专属 HTML（about / project / blog）是当前层的展开视图：
//       - 在自己页点自己入口 → 淡化回 index 的自己页（栈不变）
//       - 在自己页进入专属页 → 淡化切到专属页（栈不变）
//       - 在自己页点其他入口 → 回到层栈 push / pop 逻辑（跨页动画）
//   · 动画：push = 新层从右滑入覆盖；pop = 当前层从右滑出露出下层；fade = 淡化

window.pageAbortController = new AbortController();
window.pageRafId = null;
window.__layers = ['hero'];
window.__navMode = null; // 本次 Swup 跨页导航的动画模式：push / pop / fade

const LAYER_IDS = ['hero', 'archive', 'works', 'journal', 'contact'];
const MAX_LAYERS = 3;

function sectionOfUrl(href) {
  const u = new URL(href, window.location.origin);
  const file = u.pathname.split('/').pop() || 'index.html';
  if (file === 'about.html') return 'archive';
  if (file === 'project.html') return 'works';
  if (file === 'blog.html') return 'journal';
  const h = u.hash.replace(/^#/, '');
  return LAYER_IDS.includes(h) ? h : 'hero';
}

function isIndexUrl(href) {
  const file = new URL(href, window.location.origin).pathname.split('/').pop();
  return !file || file === 'index.html';
}

function layersFromUrl(href) {
  const s = sectionOfUrl(href);
  return s === 'hero' ? ['hero'] : ['hero', s];
}

document.addEventListener('DOMContentLoaded', () => {
  // 首屏按地址初始化层栈
  window.__layers = layersFromUrl(window.location.href);
  window.currentIndexPanel = window.__layers[window.__layers.length - 1];

  // 0. CDN 未就绪时退化为普通多页应用
  if (typeof Swup === 'undefined') {
    console.warn('[main] Swup 未加载，退化为整页跳转模式');
    initCurrentPage();
    return;
  }

  const swup = new Swup({
    containers: ['#swup'],
    animationSelector: '.transition-slide',
    // 侧栏点击全部由本控制器的全局委托处理，不让 Swup 抢先导航
    ignoreVisit: (url, { el } = {}) =>
      !!el?.closest('[data-no-swup]') || !!el?.closest('#sidebarNav')
  });
  window.__swup = swup;
  window.__layerNav = handleSidebarNav; // 供首页 Esc 回退一层调用
  window.__updateSidebar = updateSidebar; // 供 index.js 重建侧栏后回 sync 高亮

  // 2. 按动画模式施加 do-push / do-pop / do-fade
  swup.hooks.on('visit:start', (visit) => {
    // 浏览器后退/前进：优先恢复历史状态里保存的层栈
    if (visit.history && visit.history.popstate && window.history.state?.__layers) {
      window.__layers = window.history.state.__layers.slice();
    }

    const fromSec = sectionOfUrl(visit.from.url + (visit.from.hash || ''));
    const toSec = sectionOfUrl(visit.to.url + (visit.to.hash || ''));
    const mode = window.__navMode || (fromSec === toSec ? 'fade' : 'push');
    window.__navMode = null;

    const root = document.documentElement;
    root.classList.remove('do-push', 'do-pop', 'do-fade');
    root.classList.add('do-' + mode);
    console.log(`[Swup 跳转] ${fromSec} -> ${toSec} · ${mode}`);
  });

  swup.hooks.on('visit:end', () => {
    document.documentElement.classList.remove('do-push', 'do-pop', 'do-fade');
  });

  // 3. 页面即将离开，强制清理幽灵代码
  swup.hooks.on('page:load', () => {
    window.currentIndexPanel = null;
    window.pageAbortController.abort();
    window.pageAbortController = new AbortController();

    if (window.pageRafId) {
      cancelAnimationFrame(window.pageRafId);
      window.pageRafId = null;
    }
  });

  // 4. 新页面渲染完毕，挂载新逻辑
  swup.hooks.on('page:view', (visit) => {
    const to = visit && visit.to;
    const url = to ? (to.url + (to.hash || '')) : window.location.href;
    initCurrentPage(url);
    // 把当前层栈写入历史状态，供后退/前进恢复
    try {
      window.history.replaceState(
        { ...(window.history.state || {}), __layers: window.__layers.slice() },
        '',
        window.location.href
      );
    } catch (e) { /* 忽略受限环境 */ }
  });

  // 5. popstate 兜底（恢复层栈）
  window.addEventListener('popstate', () => {
    if (window.history.state?.__layers) {
      window.__layers = window.history.state.__layers.slice();
    }
    const st = window.history.state || {};
    if (st.source === 'swup') return;

    const rendered = swup.location.url;
    const now = window.location.pathname + window.location.search;
    if (rendered === now) return;

    if (st.source === 'blog-page' && rendered.includes('blog.html')) return;
    if (st.source === 'project-page' && rendered.includes('project.html')) return;
    if (st.source === 'about-page' && rendered.includes('about.html')) return;

    swup.navigate(window.location.href, { history: 'replace' });
  });

  // 6. 侧栏统一委托（常驻元素，绑一次即可）
  const sidebarNav = document.getElementById('sidebarNav');
  if (sidebarNav) {
    sidebarNav.addEventListener('click', (e) => {
      const link = e.target.closest('a');
      if (!link) return;
      e.preventDefault();
      e.stopPropagation();
      handleSidebarNav(link.dataset.target || 'hero');
    });
  }

  // 7. 包装首页抽屉接口：每次层栈变化后同步侧栏高亮与地址 hash
  const api = window.__indexApi;
  if (api) {
    ['sync', 'push', 'pop', 'resetToHero'].forEach((k) => {
      const orig = api[k].bind(api);
      api[k] = (...args) => {
        orig(...args);
        updateSidebar();
        syncHashToLayers();
      };
    });
  }

  // 8. 首次直接访问页面时执行
  initCurrentPage();
});

/* ============================================================
   侧栏导航：统一层栈决策
   ============================================================ */
function handleSidebarNav(target) {
  const layers = window.__layers;
  const top = layers[layers.length - 1];
  const below = layers.length >= 2 ? layers[layers.length - 2] : 'hero';
  const onIndex = isIndexUrl(window.location.href);
  const swup = window.__swup;

  // 在自己页专属 HTML 点自己的入口 → 淡化回 index 的自己页（栈不变）
  if (!onIndex && target === top) {
    window.__navMode = 'fade';
    swup.navigate(`index.html#${top}`);
    return;
  }

  // 首页例外：一次性回退到第 1 层，中间层直接隐藏（首页不能作为 n+1）
  if (target === 'hero') {
    layers.length = 1;
    if (onIndex) {
      window.__indexApi?.resetToHero();
    } else {
      window.__navMode = 'pop';
      swup.navigate('index.html');
    }
    return;
  }

  // 点当前顶层自己（index 上）：已经是当前层，不动
  if (onIndex && target === top) return;

  // pop：目标是第 n-1 层 → 第 n 层从右离开，露出下层
  if (target === below) {
    layers.pop();
    if (onIndex) {
      window.__indexApi?.pop();
    } else {
      window.__navMode = 'pop';
      swup.navigate(`index.html#${layers[layers.length - 1]}`);
    }
    return;
  }

  // push：target 成为第 n+1 层，从右进入覆盖第 n 层
  // 已在栈里则删掉旧的再压到栈顶；最多 3 层，超出则挤掉最旧的抽屉层
  const existing = layers.indexOf(target);
  if (existing !== -1) layers.splice(existing, 1);
  layers.push(target);
  while (layers.length > MAX_LAYERS) layers.splice(1, 1);

  if (onIndex) {
    window.__indexApi?.push(target);
  } else {
    window.__navMode = 'push';
    swup.navigate(`index.html#${target}`);
  }
}

/* ============================================================
   页面分发器：根据当前 URL 决定执行哪个页面的 JS
   ============================================================ */
function initCurrentPage(url) {
  const u = new URL(url || window.location.href, window.location.origin);
  const path = u.pathname;
  const hash = u.hash.replace('#', '');
  const signal = window.pageAbortController.signal;

  // 校准层栈：若与当前 URL 的层不一致（如直接跳转/后退），以 URL 为准
  const sec = sectionOfUrl(u.href);
  if (window.__layers[window.__layers.length - 1] !== sec) {
    window.__layers = layersFromUrl(u.href);
  }
  window.currentIndexPanel = window.__layers[window.__layers.length - 1];

  updateSidebar();

  if (path.includes('blog.html')) {
    if (typeof window.initBlogPage === 'function') window.initBlogPage(signal);
  }
  else if (path.includes('about.html')) {
    if (typeof window.initAboutPage === 'function') window.initAboutPage(signal);
  }
  else if (path.includes('project.html')) {
    if (typeof window.initProjectPage === 'function') window.initProjectPage(signal);
  }
  else {
    // 跨页抵达 index.html 时，先把抽屉按层栈瞬间就位，避免动画期露出首页
    if (window.__indexApi) window.__indexApi.sync(window.__layers);
    if (typeof window.initIndexPage === 'function') {
      window.initIndexPage(hash, signal);
    }
  }
}

/* ============================================================
   辅助：手动同步左侧导航高亮 / 地址 hash
   ============================================================ */
function updateSidebar() {
  const top = window.__layers[window.__layers.length - 1] || 'hero';
  const links = document.querySelectorAll('.sidebar-nav a');
  links.forEach(a => {
    const id = a.dataset.target;
    a.classList.toggle('active', id === top);
    a.classList.toggle('is-open', window.__layers.includes(id) && id !== top);
  });
}

function syncHashToLayers() {
  const top = window.__layers[window.__layers.length - 1] || 'hero';
  const hash = top === 'hero' ? '' : '#' + top;
  const target = location.pathname + location.search + hash;
  if (location.pathname + location.search + location.hash === target) return;
  try {
    history.replaceState({ ...(history.state || {}), __layers: window.__layers.slice() }, '', target);
  } catch (e) { /* 忽略受限环境 */ }
}
