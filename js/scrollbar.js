// js/scrollbar.js —— 站点滚动条「六边形列车」（方案 A）
// 参数来源：plan/design/scrollbar/scrollbar-variant-a-hex-train.json（本地设计稿，不入库）
//
// 负责三件事：
//   1. 把调参台导出的最终参数写成 CSS 变量（与 css/style.css 第 20 节配套）
//   2. 生成「顶帽 / 底帽 / 星带」三张 SVG data URI —— 滚动条伪元素不认 opacity /
//      transition / filter，静止变淡只能把透明度焊进颜色（color-mix 用 --sb-a）
//      与 SVG 的 <g opacity>，所以这三张图要随透明度重绘并缓存
//   3. 静止变淡：滚动任意容器，或鼠标贴右侧边缘（≤120px）向右移动时恢复全亮；
//      静止 2 秒后淡到 10%。离开、向左、竖直移动都不打断变淡
(function () {
  'use strict';

  var SCROLLERS = '.panel-inner, .page-main, .blog-layout, .overlay-inner';

  /* 与导出的 JSON 一一对应（variant: A-hex-train-parallel-v-fixed） */
  var CFG = {
    trackW: 20,          // trackWidth 20px
    thumbW: 12,          // thumbWidth 12px
    thumbMin: 56,        // thumbMinHeight 56px
    capH: 5,             // capHeight 5px（单层 V；双层总高 10px）
    goldW: 1,            // goldStroke 1px
    starW: 5,            // starWidth 5px
    starH: 6,            // starHeight 6px
    starPos: 'center',   // starPosition center
    starColor: '#beb388',// starColor
    tickW: 3,            // tickLength 3px
    tickThick: 1,        // tickThickness 1px
    tickGap: 8,          // tickGap 8px
    tickPos: 'railLeft', // tickPosition railLeft
    longTickEvery: 5,    // longTickEvery 5
    longTickEnabled: true,
    longTickRatio: 50,   // longTickRatio 50%
    railW: 1,            // railWidth 1px
    railPos: 'center',   // railPosition center
    thumbColor: '#b32400',
    goldColor: '#c1a56b',
    trackTint: 'transparent',
    idleFade: true,      // idleFade true
    idleSeconds: 2,      // idleSeconds 2
    idleOpacity: 10,     // idleOpacity 10%
    edgeZone: 120        // edgeZone 120px
  };

  var REDUCED = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var FADE_MS = REDUCED ? 0 : 350;

  /* ---------- 1. 静态变量（尺寸 / 颜色 / 刻度坐标） ---------- */
  function tickPositions() {
    var W = CFG.trackW, rw = CFG.railW, tw = CFG.tickW;
    var lw = CFG.longTickEnabled ? tw * (1 + CFG.longTickRatio / 100) : tw;

    var railLeft;
    if (CFG.railPos === 'center') railLeft = (W - rw) / 2;
    else if (CFG.railPos === 'left') railLeft = 0;
    else railLeft = W - rw;
    var railRight = railLeft + rw;

    function leftFor(width) {
      switch (CFG.tickPos) {
        case 'left': return 1;
        case 'right': return W - 1 - width;
        case 'center': return (W - width) / 2;
        case 'railLeft': return railLeft - width;
        case 'railRight': return railRight;
      }
      return 1;
    }

    return { railLeft: railLeft, shortX: leftFor(tw), longX: leftFor(lw), longW: lw };
  }

  function applyStaticVars() {
    var s = document.documentElement.style;
    var pos = tickPositions();

    s.setProperty('--sb-track-w', CFG.trackW + 'px');
    s.setProperty('--sb-thumb-w', CFG.thumbW + 'px');
    s.setProperty('--sb-thumb-min', CFG.thumbMin + 'px');
    s.setProperty('--sb-cap-h', CFG.capH + 'px');
    s.setProperty('--sb-gold-w', CFG.goldW + 'px');
    s.setProperty('--sb-star-h', CFG.starH + 'px');
    s.setProperty('--sb-sp-n', CFG.starPos === 'center' ? '.5' : String((parseFloat(CFG.starPos) / 100) || .5));
    s.setProperty('--sb-tick-w', CFG.tickW + 'px');
    s.setProperty('--sb-tick-thick', CFG.tickThick + 'px');
    s.setProperty('--sb-tick-gap', CFG.tickGap + 'px');
    s.setProperty('--sb-long-tick-w', pos.longW + 'px');
    s.setProperty('--sb-tick-pos-x', pos.shortX + 'px');
    s.setProperty('--sb-long-tick-pos-x', pos.longX + 'px');
    s.setProperty('--sb-rail-w', CFG.railW + 'px');
    s.setProperty('--sb-rail-pos-x', pos.railLeft + 'px');
    s.setProperty('--sb-thumb-col', CFG.thumbColor);
    s.setProperty('--sb-gold-col', CFG.goldColor);
    s.setProperty('--sb-track-tint', CFG.trackTint);
  }

  /* ---------- 2. 三张 SVG（透明度焊进 <g opacity>） ---------- */
  function svgUrl(svg) {
    return 'url("data:image/svg+xml,' + encodeURIComponent(svg) + '")';
  }

  /* 顶帽：尖朝上。外轮廓 V + 内层平行 V + 左右竖边（覆盖帽侧） */
  function topCapSvg(red, gold, sw, alpha) {
    return "<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100' preserveAspectRatio='none'>" +
      "<g opacity='" + alpha + "'>" +
      "<path d='M0,100 L0,50 L50,0 L100,50 L100,100 Z' fill='" + red + "'/>" +
      "<path d='M0,50 L50,0 L100,50' fill='none' stroke='" + gold + "' stroke-width='" + sw + "' vector-effect='non-scaling-stroke' stroke-linejoin='miter' stroke-linecap='butt'/>" +
      "<path d='M0,100 L50,50 L100,100' fill='none' stroke='" + gold + "' stroke-width='" + sw + "' vector-effect='non-scaling-stroke' stroke-linejoin='miter' stroke-linecap='butt'/>" +
      "<path d='M0,50 L0,100' fill='none' stroke='" + gold + "' stroke-width='" + sw + "' vector-effect='non-scaling-stroke' stroke-linecap='butt'/>" +
      "<path d='M100,50 L100,100' fill='none' stroke='" + gold + "' stroke-width='" + sw + "' vector-effect='non-scaling-stroke' stroke-linecap='butt'/>" +
      "</g></svg>";
  }

  /* 底帽：尖朝下。外轮廓 V + 内层平行 V + 左右竖边 */
  function bottomCapSvg(red, gold, sw, alpha) {
    return "<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100' preserveAspectRatio='none'>" +
      "<g opacity='" + alpha + "'>" +
      "<path d='M0,0 L0,50 L50,100 L100,50 L100,0 Z' fill='" + red + "'/>" +
      "<path d='M0,50 L50,100 L100,50' fill='none' stroke='" + gold + "' stroke-width='" + sw + "' vector-effect='non-scaling-stroke' stroke-linejoin='miter' stroke-linecap='butt'/>" +
      "<path d='M0,0 L50,50 L100,0' fill='none' stroke='" + gold + "' stroke-width='" + sw + "' vector-effect='non-scaling-stroke' stroke-linejoin='miter' stroke-linecap='butt'/>" +
      "<path d='M0,0 L0,50' fill='none' stroke='" + gold + "' stroke-width='" + sw + "' vector-effect='non-scaling-stroke' stroke-linecap='butt'/>" +
      "<path d='M100,0 L100,50' fill='none' stroke='" + gold + "' stroke-width='" + sw + "' vector-effect='non-scaling-stroke' stroke-linecap='butt'/>" +
      "</g></svg>";
  }

  /* 星带：横跨滑块整个内宽、高度等于星高的一条 SVG。
     红底用 evenodd 挖出星形镂空，星形再填上星色，左右各补金边。
     像素尺寸用实际 thumbW / starW / starH 生成，星不会被横向拉伸。 */
  var STAR_PTS = [[50, 6], [61, 38], [96, 38], [68, 59], [78, 92], [50, 73], [22, 92], [32, 59], [4, 38], [39, 38]];

  function starBandSvg(w, h, sw, sh, red, gold, gw, starColor, alpha) {
    var hasStar = sw > 0 && sh > 0 && w > 0 && h > 0;
    var tx = (w - sw) / 2, ty = (h - sh) / 2;
    var sx = sw / 100, sy = sh / 100;
    function f(n) { return Math.round(n * 100) / 100; }
    var pts = STAR_PTS.map(function (p) { return f(tx + p[0] * sx) + ',' + f(ty + p[1] * sy); });

    var base = hasStar
      ? "<path fill-rule='evenodd' d='M0,0 H" + f(w) + " V" + f(h) + " H0 Z M" + pts.join(' L') + " Z' fill='" + red + "'/>"
      : "<rect width='" + f(w) + "' height='" + f(h) + "' fill='" + red + "'/>";
    var star = hasStar
      ? "<path d='M" + pts.join(' L') + " Z' fill='" + starColor + "'/>"
      : '';

    return "<svg xmlns='http://www.w3.org/2000/svg' width='" + f(w) + "' height='" + f(h) + "' viewBox='0 0 " + f(w) + " " + f(h) + "' preserveAspectRatio='none'>" +
      "<g opacity='" + alpha + "'>" +
      base +
      "<rect x='0' y='0' width='" + f(gw) + "' height='" + f(h) + "' fill='" + gold + "'/>" +
      "<rect x='" + f(w - gw) + "' y='0' width='" + f(gw) + "' height='" + f(h) + "' fill='" + gold + "'/>" +
      star +
      "</g></svg>";
  }

  /* ---------- 3. 透明度写入 + 静止变淡 ---------- */
  var sbAlpha = 1;
  var sbTarget = 1;
  var fadeTimer = 0;
  var idleTimer = 0;
  var FADE_STEP = 16;   /* 约 60fps 的定时步进：不依赖 rAF，后台/无帧环境也能走完 */
  var assetCache = {};

  function fmtAlpha(a) { return String(Math.round(a * 100) / 100); }

  function alphaAssets(a) {
    var key = fmtAlpha(a);
    if (assetCache[key]) return assetCache[key];
    var res = {
      top: svgUrl(topCapSvg(CFG.thumbColor, CFG.goldColor, CFG.goldW, key)),
      bottom: svgUrl(bottomCapSvg(CFG.thumbColor, CFG.goldColor, CFG.goldW, key)),
      band: svgUrl(starBandSvg(CFG.thumbW, CFG.starH, CFG.starW, CFG.starH, CFG.thumbColor, CFG.goldColor, CFG.goldW, CFG.starColor, key))
    };
    assetCache[key] = res;
    return res;
  }

  function paintAlpha(a) {
    sbAlpha = a;
    var s = document.documentElement.style;
    var key = fmtAlpha(a);
    var assets = alphaAssets(a);
    s.setProperty('--sb-a', key);
    s.setProperty('--sb-cap-top-svg', assets.top);
    s.setProperty('--sb-cap-bottom-svg', assets.bottom);
    s.setProperty('--sb-star-band-svg', assets.band);
  }

  function fadeTo(target) {
    if (sbTarget === target && (fadeTimer || sbAlpha === target)) return;
    sbTarget = target;
    if (fadeTimer) { clearTimeout(fadeTimer); fadeTimer = 0; }
    if (FADE_MS <= 0 || Math.abs(target - sbAlpha) < 0.001) { paintAlpha(target); return; }

    var from = sbAlpha, t0 = performance.now();
    function step() {
      fadeTimer = 0;
      var t = Math.min(1, Math.max(0, (performance.now() - t0) / FADE_MS));
      var e = 1 - Math.pow(1 - t, 3); /* easeOutCubic */
      paintAlpha(from + (target - from) * e);
      if (t < 1) {
        fadeTimer = setTimeout(step, FADE_STEP);
      } else {
        paintAlpha(target);
      }
    }
    fadeTimer = setTimeout(step, FADE_STEP);
  }

  function resetIdle() {
    fadeTo(1);
    if (idleTimer) clearTimeout(idleTimer);
    idleTimer = 0;
    if (CFG.idleFade && CFG.idleSeconds > 0) {
      idleTimer = setTimeout(function () {
        idleTimer = 0;
        fadeTo(CFG.idleOpacity / 100);
      }, CFG.idleSeconds * 1000);
    }
  }

  /* 鼠标唤醒：距滚动容器右缘 ≤ edgeZone 且正在向右移动（vx > 0） */
  function nearRightEdge(x, y) {
    var el = document.elementFromPoint(x, y);
    var sc = el && el.closest ? el.closest(SCROLLERS) : null;
    if (!sc) return false;
    var r = sc.getBoundingClientRect();
    return r.right - x <= CFG.edgeZone && y >= r.top && y <= r.bottom && x >= r.left;
  }

  function init() {
    applyStaticVars();
    paintAlpha(1);

    /* 任意滚动容器滚动（含代码块横向滚动）都恢复全亮 */
    document.addEventListener('scroll', resetIdle, { capture: true, passive: true });

    var lastMove = null;
    document.documentElement.addEventListener('mouseleave', function () { lastMove = null; });
    document.addEventListener('mousemove', function (e) {
      var now = performance.now();
      var prev = lastMove;
      lastMove = { x: e.clientX, t: now };
      if (!prev) return;
      var dt = now - prev.t;
      if (dt <= 0 || dt > 200) return; /* 停顿太久不算连续移动 */
      var vx = (e.clientX - prev.x) / dt;
      if (vx <= 0) return;
      if (nearRightEdge(e.clientX, e.clientY)) resetIdle();
    }, { passive: true });

    /* 在右缘感应区按下（拖滑块 / 点轨道）直接唤醒 */
    document.addEventListener('pointerdown', function (e) {
      if (nearRightEdge(e.clientX, e.clientY)) resetIdle();
    }, { capture: true, passive: true });

    resetIdle();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, { once: true });
  } else {
    init();
  }
})();
