/* カード演出 WebGL版（2026-12-02）
 * カードの見た目（表・裏・レア度の光・傾き・回転・着地の演出）を1枚の WebGL の canvas に描く。
 * 文字とキャラは DOM のカード（#card）が並べた位置・大きさ・色を読み取り、Canvas2D で一度だけ絵にして使う。
 * WebGL が使えない・失われたときは、今までの DOM のカード（window.__cardDomFx に預けた4つの処理）に戻す。
 * 外への窓口は今までと同じ名前：cardSpin / cardSpinState / whenCardSettled / bigfive:card-spin-start・-land・-end
 */
(function () {
  'use strict';
  var Q = new URLSearchParams(location.search);
  var wrapper = document.querySelector('.card-wrapper');
  var card = document.getElementById('card');
  var tiltEl = document.getElementById('cardTilt');
  var backEl = document.getElementById('cardBack');
  var charImg = document.getElementById('charImg');
  var info = window.__cardGLInfo = { mode: 'init', draws: 0, rebuilds: 0, scale: 0, renderer: '', errors: [] };

  // ---------- 元の画面に戻す ----------
  var domStarted = false;
  function startDom(why) {
    if (domStarted) return;
    domStarted = true;
    info.mode = 'dom'; info.why = why || '';
    document.body.classList.remove('card-gl');
    var list = window.__cardDomFx || [];
    for (var i = 0; i < list.length; i++) { try { list[i](); } catch (e) { info.errors.push(String(e)); } }
  }
  if (!wrapper || !card || !tiltEl) { startDom('no-card'); return; }

  // ---------- WebGL が使えるか ----------
  var cv = document.createElement('canvas');
  cv.className = 'card-gl-cv';
  cv.setAttribute('aria-hidden', 'true');
  var gl = null;
  var CTX_OPT = { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false,
    preserveDrawingBuffer: false, failIfMajorPerformanceCaveat: true };
  if (Q.get('gl') !== '0') {
    try { gl = cv.getContext('webgl', CTX_OPT) || cv.getContext('experimental-webgl', CTX_OPT); } catch (e) { gl = null; }
  }
  if (gl) {
    var hp = gl.getShaderPrecisionFormat && gl.getShaderPrecisionFormat(gl.FRAGMENT_SHADER, gl.HIGH_FLOAT);
    if (!hp || hp.precision < 20) gl = null;          // 細かい計算ができない古いGPUは元の画面にする
  }
  if (!gl) { startDom('no-webgl'); return; }
  try {
    var dbg = gl.getExtension('WEBGL_debug_renderer_info');
    info.renderer = dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER);
  } catch (e) {}
  var DERIV = !!gl.getExtension('OES_standard_derivatives');
  document.body.classList.add('card-gl');
  info.mode = 'gl';

  // ---------- レア度 ----------
  var rar = 0;
  card.className.split(' ').forEach(function (c) { var m = /^rarity-r(\d)$/.exec(c); if (m) rar = +m[1]; });
  var reduce = !!window.cardReduceMotion;
  var FCOL = { O: '#8b5cf6', C: '#3b82f6', E: '#f97316', A: '#f472b6', N: '#14b8a6' };
  var factorColor = [212 / 255, 190 / 255, 140 / 255], hasFactor = false;
  if (rar === 2 && typeof window.getMaxFactor === 'function') {
    try { var mf = window.getMaxFactor(); if (mf && FCOL[mf]) { factorColor = hex3(FCOL[mf]); hasFactor = true; } } catch (e) {}
  }
  function hex3(h) { return [parseInt(h.slice(1, 3), 16) / 255, parseInt(h.slice(3, 5), 16) / 255, parseInt(h.slice(5, 7), 16) / 255]; }
  function hsl3(h, s, l) {  // h度, s,l 0..1
    var a = s * Math.min(l, 1 - l);
    function f(n) { var k = (n + h / 30) % 12; return l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)); }
    return [f(0), f(8), f(4)];
  }
  // 虹の帯の色（基準の --fx-p1..p4 と同じ）
  var PRISM = {
    3: [[160, .9, .5], [200, .95, .55], [270, .85, .62], [320, .85, .58]],
    4: [[40, .95, .5], [52, 1, .65], [28, .95, .5], [56, .9, .75]],
    5: [[205, .95, .5], [188, .95, .62], [228, .9, .6], [178, .8, .7]],
    6: [[0, .9, .58], [58, .95, .55], [160, .9, .5], [262, .9, .64]]
  };
  PRISM[7] = PRISM[6];
  var prismCols = (PRISM[rar] || PRISM[3]).map(function (c) { return hsl3(c[0], c[1], c[2]); });
  var prismOp = rar >= 6 ? .62 : .55;
  // 共通グロー（R3以上）
  var GLOW = { 3: [255, 215, 0, .05, .4], 4: [255, 200, 50, .12, .7], 5: [59, 130, 246, .05, .5], 6: [139, 92, 246, .06, .6], 7: [180, 180, 220, .05, .5] };
  // 着地の光の色（基準の段階2と同じ）
  var COLORS = {
    1: [[220, 235, 255, .9], [170, 200, 255, .35]], 2: [[150, 200, 255, .95], [190, 120, 255, .4]],
    3: [[110, 255, 200, .95], [120, 150, 255, .45]], 4: [[255, 220, 110, 1], [255, 160, 40, .5]],
    5: [[140, 210, 255, 1], [40, 120, 255, .5]], 6: [[255, 180, 240, 1], [140, 110, 255, .55]],
    7: [[255, 255, 255, 1], [160, 140, 255, .55]]
  };
  var col = COLORS[rar] || null;
  function pm(c) { return [c[0] / 255 * c[3], c[1] / 255 * c[3], c[2] / 255 * c[3], c[3]]; }
  // 回転中の光の帯（虹の帯なしのときの色。基準のCSSと同じ並び）
  var T0 = [0, 0, 0, 0];
  var GLARE = {
    0: [[.44, T0], [.47, [255, 255, 255, .05]], [.492, [255, 246, 224, .38]], [.50, [255, 255, 255, .92]], [.508, [255, 246, 224, .38]], [.53, [255, 255, 255, .05]], [.56, T0]],
    1: [[.42, T0], [.46, [200, 225, 255, .18]], [.49, [235, 245, 255, .55]], [.50, [255, 255, 255, 1]], [.51, [235, 245, 255, .55]], [.54, [200, 225, 255, .18]], [.58, T0]],
    2: [[.41, T0], [.45, [80, 220, 255, .22]], [.48, [170, 120, 255, .45]], [.50, [255, 255, 255, 1]], [.52, [255, 140, 220, .45]], [.55, [80, 220, 255, .22]], [.59, T0]],
    3: [[.39, T0], [.43, [60, 255, 170, .28]], [.465, [60, 200, 255, .5]], [.50, [255, 255, 255, 1]], [.535, [170, 110, 255, .5]], [.57, [255, 110, 210, .28]], [.61, T0]],
    4: [[.39, T0], [.43, [255, 170, 40, .3]], [.465, [255, 215, 90, .6]], [.50, [255, 251, 232, 1]], [.535, [255, 215, 90, .6]], [.57, [255, 170, 40, .3]], [.61, T0]],
    5: [[.39, T0], [.43, [40, 130, 255, .3]], [.465, [120, 200, 255, .6]], [.50, [242, 250, 255, 1]], [.535, [120, 200, 255, .6]], [.57, [40, 130, 255, .3]], [.61, T0]],
    6: [[.37, T0], [.41, [255, 80, 80, .3]], [.44, [255, 200, 60, .45]], [.47, [90, 255, 140, .5]], [.50, [255, 255, 255, 1]], [.53, [70, 190, 255, .5]], [.56, [160, 100, 255, .45]], [.59, [255, 90, 200, .3]], [.63, T0]]
  };
  GLARE[7] = GLARE[6];

  // ---------- 窓口（他のスクリプトが使う） ----------
  var state = window.cardSpinState = { active: false, angle: 0, wobble: false, wobbleDeg: 0 };
  var settled = false, settleCbs = [];
  function settle() {
    if (settled) return; settled = true;
    setTimeout(function () { settleCbs.splice(0).forEach(function (f) { try { f(); } catch (e) {} }); }, 300);
  }
  window.whenCardSettled = function (f) { if (settled) f(); else settleCbs.push(f); };
  setTimeout(settle, 4000);   // 裏面の画像が読めないときなどの保険
  window.cardSpin = function (dir) { spin(dir); };

  // ---------- 入力（傾き・光の位置・払って回す） ----------
  var tRx = 0, tRy = 0, cRx = 0, cRy = 0, interacting = false;
  var isTouch = 'ontouchstart' in window;
  var LERP = isTouch ? 0.15 : 0.08;
  var mx = .5, my = .5, hovered = false, mouseOver = false;
  var hasGyroTilt = false, gyroTRx = 0, gyroTRy = 0, betaBase = null, gammaBase = null, gyroSamples = [];
  var hasGyro = false, gyroX = .5, gyroY = .5;
  var inputDirty = true;
  function wrapRect() { return wrapper.getBoundingClientRect(); }
  function updateTarget(cx, cy) {
    var r = wrapRect();
    tRy = ((cx - r.left) / r.width - .5) * 18;
    tRx = -((cy - r.top) / r.height - .5) * 12;
  }
  function setLight(cx, cy, clamp) {
    var r = wrapRect();
    mx = (cx - r.left) / r.width; my = (cy - r.top) / r.height;
    if (clamp) { mx = Math.max(0, Math.min(1, mx)); my = Math.max(0, Math.min(1, my)); }
  }
  function poke() { inputDirty = true; wake(); }
  wrapper.addEventListener('mousemove', function (e) {
    interacting = true; updateTarget(e.clientX, e.clientY); setLight(e.clientX, e.clientY, false);
    feed(e.clientX, e.clientY); poke();
  });
  wrapper.addEventListener('mouseenter', function () { hovered = true; mouseOver = true; poke(); });
  wrapper.addEventListener('mouseleave', function () {
    interacting = false; tRx = 0; tRy = 0; mx = .5; my = .5; hovered = false; mouseOver = false; hist = []; poke();
  });
  wrapper.addEventListener('touchstart', function () { hovered = true; poke(); }, { passive: true });
  wrapper.addEventListener('touchmove', function (e) {
    e.preventDefault();   // 基準と同じ：カードの上で指を動かしたらページは動かさず、カードを傾ける
    interacting = true;
    var t = e.touches[0];
    if (t) { updateTarget(t.clientX, t.clientY); setLight(t.clientX, t.clientY, true); feed(t.clientX, t.clientY); }
    poke();
  }, { passive: false });
  wrapper.addEventListener('touchend', function () { interacting = false; tRx = 0; tRy = 0; hovered = false; hist = []; poke(); });

  window.addEventListener('deviceorientation', function (e) {
    if (e.gamma === null || window.cardReduceMotion) return;
    // 傾き（基準の傾きの処理と同じ：最初の10回を平均して基準にする）
    if (betaBase === null) {
      gyroSamples.push([e.beta || 0, e.gamma]);
      if (gyroSamples.length >= 10) {
        betaBase = 0; gammaBase = 0;
        gyroSamples.forEach(function (s) { betaBase += s[0] / gyroSamples.length; gammaBase += s[1] / gyroSamples.length; });
      }
    } else {
      hasGyroTilt = true;
      var db = Math.max(-30, Math.min(30, (e.beta || 0) - betaBase));
      var dg = Math.max(-45, Math.min(45, e.gamma - gammaBase));
      var nx = -db * 0.4, ny = dg * 0.4;
      if (Math.abs(nx - gyroTRx) + Math.abs(ny - gyroTRy) > 0.02) inputDirty = true;
      gyroTRx = nx; gyroTRy = ny;
    }
    // 光の位置（基準の光の処理と同じ cardGyroNorm）
    var g = window.cardGyroNorm ? window.cardGyroNorm(e) : null;
    if (g) {
      if (Math.abs(g[0] - gyroX) + Math.abs(g[1] - gyroY) > 0.001) inputDirty = true;
      hasGyro = true; gyroX = g[0]; gyroY = g[1];
    }
    if (inputDirty) wake();
  }, { passive: true });

  // 勢いよく払ったら回す（基準と同じ判定）
  var FLICK_SPEED = 3.0, FLICK_DIST = 110, WINDOW_MS = 110, hist = [];
  function feed(x, y) {
    var now = performance.now();
    hist.push({ x: x, y: y, t: now });
    while (hist.length > 1 && now - hist[0].t > WINDOW_MS) hist.shift();
    if (hist.length < 3) return;
    var a = hist[0], b = hist[hist.length - 1];
    var dt = b.t - a.t, dx = b.x - a.x, dy = b.y - a.y;
    if (dt < 25) return;
    if (Math.abs(dx) < FLICK_DIST) return;
    if (Math.abs(dx) < Math.abs(dy) * 1.8) return;
    if (Math.abs(dx) / dt < (window.cardFlickSpeed || FLICK_SPEED)) return;
    hist = [];
    spin(dx > 0 ? 1 : -1);
  }

  // ---------- 回転（基準と同じ動き） ----------
  var SPIN_MS = 1250, PHASE = 0.52, OVER = 16;
  var spinning = false, spinT0 = 0, spinDir = 1, spinDur = SPIN_MS, ready = false, landT = -1, sparks = [];
  var glareLocal = -1, glareOp = 0, glareBack = false;
  function spinAngle(t) {
    if (t < PHASE) { var u = t / PHASE; return (360 + OVER) * (1 - Math.pow(1 - u, 2.6)); }
    var v = (t - PHASE) / (1 - PHASE);
    return 360 + OVER * Math.exp(-2.6 * v) * Math.cos(v * 2 * Math.PI * 1.25);
  }
  function spin(dir) {
    if (!ready || spinning || domStarted || !running) return;
    spinDir = dir === -1 ? -1 : 1;
    spinning = true; state.active = true; state.wobble = false; state.wobbleDeg = 0;
    spinT0 = performance.now(); spinDur = window.cardSpinMs || SPIN_MS;
    window.__cardGLSpun = true;
    window.dispatchEvent(new Event('bigfive:card-spin-start'));
    wake();
  }
  function stepSpin(now) {
    if (!spinning) return;
    var t = Math.min(1, (now - spinT0) / spinDur);
    var a = spinAngle(t) * spinDir;
    state.angle = a;
    if (t >= PHASE && !state.wobble) {
      state.wobble = true;
      state.wobbleDeg = (a - 360 * spinDir) * spinDir;
      onLand(now);
      window.dispatchEvent(new Event('bigfive:card-spin-land'));
    }
    state.wobble = t >= PHASE;
    state.wobbleDeg = t >= PHASE ? (a - 360 * spinDir) * spinDir : 0;
    var m = ((a % 360) + 360) % 360;
    glareLocal = -1; glareBack = false;
    if (t >= PHASE) {
      var u = (t - PHASE) / (1 - PHASE), from = (OVER + 90) / 180;
      var local = from + (1 - from) * Math.min(1, u / 0.35);
      glareLocal = local >= 1 ? -1 : local;
    } else if (m > 90 && m < 270) {
      glareLocal = (m - 90) / 180; glareBack = true;
    } else {
      glareLocal = ((m <= 90 ? m : m - 360) + 90) / 180;
    }
    glareOp = glareLocal < 0 ? 0 : 0.10 + 0.90 * Math.sin(glareLocal * Math.PI);
    if (t >= 1) {
      spinning = false;
      state.active = false; state.angle = 0; state.wobble = false; state.wobbleDeg = 0;
      glareLocal = -1; glareOp = 0;
      window.dispatchEvent(new Event('bigfive:card-spin-end'));
      settle();
    }
  }

  // ---------- 着地の決め（少し大きくなって戻る・光の輪・表面の光・R3以上の粒） ----------
  function bez(x1, y1, x2, y2) {   // CSS の cubic-bezier
    return function (x) {
      if (x <= 0) return 0; if (x >= 1) return 1;
      var t = x;
      for (var i = 0; i < 8; i++) {
        var cx = 3 * x1 * t * (1 - t) * (1 - t) + 3 * x2 * t * t * (1 - t) + t * t * t - x;
        var d = 3 * x1 * (1 - t) * (1 - t) + 6 * (x2 - x1) * t * (1 - t) + 3 * (1 - x2) * t * t;
        if (Math.abs(cx) < 1e-5) break;
        if (Math.abs(d) < 1e-6) break;
        t -= cx / d; t = Math.max(0, Math.min(1, t));
      }
      return 3 * y1 * t * (1 - t) * (1 - t) + 3 * y2 * t * t * (1 - t) + t * t * t;
    };
  }
  var EASE_POP = bez(.2, .9, .25, 1.25), EASE_OUT = bez(0, 0, .58, 1), EASE_SPARK = bez(.15, .7, .3, 1);
  function onLand(now) {
    if (reduce) return;
    landT = now; sparks = [];
    if (!col || rar < 3) return;
    var n = 10 + (rar - 3) * 4, w = wrapper.clientWidth;
    for (var i = 0; i < n; i++) {
      var a = (i / n) * Math.PI * 2 + Math.random() * 0.4;
      sparks.push({ a: a, d0: w * (0.18 + Math.random() * 0.2), d1: w * (0.42 + Math.random() * 0.12),
        sc: 0.8 + Math.random() * 1.1, dur: 650 + Math.random() * 250 });
    }
  }
  function popScale(now) {
    if (landT < 0) return 1;
    var e = (now - landT) / 460;
    if (e >= 1 || e < 0) return 1;
    if (e < .38) return 1 + .045 * EASE_POP(e / .38);
    return 1.045 - .045 * EASE_POP((e - .38) / .62);
  }
  function fxActive(now) { return landT >= 0 && now - landT < 950; }

  // ---------- シェーダー ----------
  var VS_CARD = [
    'attribute vec2 aP;',
    'uniform vec2 uSize; uniform vec3 uCX; uniform vec3 uCY; uniform vec2 uOrg; uniform vec2 uCv; uniform float uPersp;',
    'varying vec2 vP;',
    'void main(){',
    '  vec2 c = aP - uSize*0.5;',
    '  vec3 p = uCX*c.x + uCY*c.y;',
    '  float w = (uPersp - p.z)/uPersp;',
    '  vec2 s = uOrg + uSize*0.5 + p.xy/w;',
    '  vec2 n = s/uCv*2.0 - 1.0;',
    '  gl_Position = vec4(n.x*w, -n.y*w, 0.0, w);',
    '  vP = aP;',
    '}'].join('\n');

  var FS_CARD = [
    DERIV ? '#extension GL_OES_standard_derivatives : enable' : '',
    'precision highp float;',
    'varying vec2 vP;',
    'uniform vec2 uSize; uniform float uBW; const float uRar = ' + rar + '.0; uniform float uBack; uniform float uAA;',
    'uniform float uT; uniform float uSec; uniform float uSeed;',
    'uniform vec4 uL; uniform vec4 uL2; uniform vec4 uPr; uniform vec4 uPrOn; uniform vec4 uGlow;',
    'uniform vec4 uEdge; uniform vec4 uBA; uniform vec4 uBWd; uniform vec4 uBk;',
    'uniform vec4 uGl; uniform vec4 uGS[9]; uniform vec4 uGC[9]; uniform float uGN;',
    'uniform vec4 uFl; uniform vec4 uFlC1; uniform vec4 uFlC2;',
    'uniform vec3 uP1; uniform vec3 uP2; uniform vec3 uP3; uniform vec3 uP4; uniform vec3 uFC; uniform float uHasFC;',
    'uniform sampler2D uShT; uniform float uShM;',
    'uniform vec4 uTex; uniform vec2 uTexSize; uniform vec4 uDesc; uniform vec4 uDB; uniform vec2 uBlurTx; uniform sampler2D uBlur;',
    'uniform sampler2D uChar; uniform sampler2D uUI; uniform sampler2D uImg; uniform sampler2D uBackImg;',
    'const float PI = 3.14159265;',
    'float aaw(){',
    DERIV ? '  return max(1e-3, length(vec2(length(dFdx(vP)), length(dFdy(vP))))*0.7071);' : '  return uAA;',
    '}',
    'vec3 C(float r,float g,float b){ return vec3(r,g,b)/255.0; }',
    'vec3 hsl(float h,float s,float l){ vec3 k = clamp(abs(mod(h/60.0 + vec3(0.0,4.0,2.0), 6.0) - 3.0) - 1.0, 0.0, 1.0); return l + s*(k-0.5)*(1.0-abs(2.0*l-1.0)); }',
    'vec3 ovr(vec4 s, vec3 d){ return s.rgb + d*(1.0-s.a); }',
    'vec4 ovr4(vec4 s, vec4 d){ return s + d*(1.0-s.a); }',
    'vec3 scr(vec3 d, vec3 s){ return d + s*(1.0-d); }',
    'float wrapA(float x){ return mod(x + PI, 2.0*PI) - PI; }',
    'float sdRB(vec2 p, vec2 b, float r){ vec2 q = abs(p) - b + r; return length(max(q,0.0)) + min(max(q.x,q.y),0.0) - r; }',
    'vec4 h42(vec2 p){ vec4 p4 = fract(vec4(p.xyxy) * vec4(.1031, .1030, .0973, .1099)); p4 += dot(p4, p4.wzxy+33.33); return fract((p4.xxyz+p4.yzzw)*p4.zywx); }',
    'vec2 h22(vec2 p){ vec3 p3 = fract(vec3(p.xyx) * vec3(.1031, .1030, .0973)); p3 += dot(p3, p3.yzx+33.33); return fract((p3.xx+p3.yz)*p3.zy); }',
    'float linT(vec2 u, vec2 s, float a){ a = radians(a); vec2 d = vec2(sin(a), -cos(a)); float L = abs(s.x*d.x) + abs(s.y*d.y); return clamp((dot(u - s*0.5, d) + L*0.5)/L, 0.0, 1.0); }',
    'vec4 radE(vec2 u, vec2 s, vec2 c, vec2 r, float e, vec4 cl){ float t = length((u - c*s)/(r*s)); float a = cl.a*clamp(1.0 - t/e, 0.0, 1.0); return vec4(cl.rgb*a, a); }',
    // 背景
    'vec3 bgCol(vec2 u, vec2 s){',
    '  float t = linT(u, s, 160.0);',
    '  if (uRar < 0.5) return t < 0.5 ? mix(C(253.,246.,236.), C(245.,230.,204.), t/0.5) : mix(C(245.,230.,204.), C(234.,216.,180.), (t-0.5)/0.5);',
    '  if (uRar > 4.5 && uRar < 5.5) {',
    '    vec3 c = t < 0.35 ? mix(C(7.,28.,40.), C(10.,37.,64.), t/0.35) : t < 0.7 ? mix(C(10.,37.,64.), C(6.,30.,48.), (t-0.35)/0.35) : mix(C(6.,30.,48.), C(4.,14.,24.), (t-0.7)/0.3);',
    '    c = ovr(radE(u, s, vec2(.75,.7), vec2(.5,.35), .55, vec4(C(59.,130.,246.), .18)), c);',
    '    c = ovr(radE(u, s, vec2(.3,.3), vec2(.6,.4), .6, vec4(C(14.,184.,166.), .22)), c);',
    '    return c; }',
    '  vec3 c = t < 0.4 ? mix(C(10.,14.,39.), C(26.,10.,62.), t/0.4) : mix(C(26.,10.,62.), C(15.,23.,42.), (t-0.4)/0.6);',
    '  if (uRar > 1.5 && uRar < 2.5 && uHasFC > 0.5) { float a = t < 0.5 ? mix(.314, .439, t/0.5) : mix(.439, .251, (t-0.5)/0.5); return mix(c, uFC, a); }',
    '  c = ovr(radE(u, s, vec2(.6,.4), vec2(.4,.3), .7, vec4(C(26.,10.,62.), .8)), c);',
    '  c = ovr(radE(u, s, vec2(.8,.75), vec2(.7,.5), .55, vec4(C(59.,130.,246.), .25)), c);',
    '  c = ovr(radE(u, s, vec2(.25,.2), vec2(.8,.6), .6, vec4(C(139.,92.,246.), .35)), c);',
    '  return c; }',
    // カードの中の星（30個）
    'vec4 stars(vec2 u, vec2 s){',
    '  vec2 cs = s/vec2(6.0,5.0); vec2 id = floor(u/cs); vec4 h = h42(id + uSeed);',
    '  vec2 c = (id + 0.15 + 0.7*h.xy)*cs; float r = 0.5 + h.z; float o = 0.2 + 0.5*h.w;',
    '  float a = o*clamp(1.0 - length(u - c)/r, 0.0, 1.0);',
    '  float ph = mod(uSec, 8.0)/4.0; ph = ph > 1.0 ? 2.0 - ph : ph; a *= 0.7 + 0.3*(ph*ph*(3.0-2.0*ph));',
    '  return vec4(vec3(a), a); }',
    // R1/R2 グリッター（基準の70+18+10+6個と同じ割合）
    'float star4(vec2 d, float R, float aa){ vec2 a = abs(d); if (a.y > a.x) a = a.yx; float ri = 0.22*R;',
    '  vec2 A = vec2(R, 0.0), e = vec2(ri*0.7071, ri*0.7071) - A; float cr = (e.x*(a.y - A.y) - e.y*(a.x - A.x))/length(e);',
    '  return clamp(cr/aa + 0.5, 0.0, 1.0); }',
    'vec4 glitter(vec2 u, vec2 s, float aa){',
    '  vec2 cs = s/10.0; vec2 id0 = floor(u/cs); vec4 acc = vec4(0.0); vec3 W = vec3(1.0, 1.0, 240.0/255.0);',
    '  for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {',
    '    vec2 id = id0 + vec2(float(i), float(j));',
    '    if (id.x < 0.0 || id.y < 0.0 || id.x > 9.0 || id.y > 9.0) continue;',
    '    vec4 h = h42(id*1.7 + uSeed + 3.1);',
    '    vec2 c = (id + 0.1 + 0.8*h.xy)*cs; float k = h.z;',
    '    if (length(u - c) > (k < 0.673 ? 3.6 : k < 0.846 ? 4.9 : k < 0.942 ? 8.2 : 12.2) + aa) continue;',
    '    vec4 h2 = h42(id*2.3 + uSeed + 7.7); float sz, cA, cW, it;',
    '    float r2 = fract(h2.w*7.31);',
    '    if (k < 0.673) { bool nd = h2.x > 0.65; sz = h2.y*1.2 + 0.4; cA = nd ? 0.4 + (h2.z-0.5)*0.5 : h2.z*6.2832; cW = h2.w*0.6 + 0.3; it = nd ? r2*0.3 + 0.7 : r2*0.5 + 0.3; }',
    '    else if (k < 0.846) { bool nd = h2.x > 0.5; sz = h2.y + 1.2; cA = nd ? 0.4 + (h2.z-0.5)*0.4 : h2.z*6.2832; cW = h2.w*0.4 + 0.2; it = nd ? 1.0 : r2*0.4 + 0.5; }',
    '    else if (k < 0.942) { sz = h2.y*1.5 + 2.2; cA = 0.4 + (h2.z-0.5)*0.3; cW = h2.w*0.25 + 0.15; it = 1.0; }',
    '    else { sz = h2.y*2.0 + 3.5; cA = 0.4 + (h2.z-0.5)*0.25; cW = h2.w*0.2 + 0.12; it = 1.0; }',
    '    float dr = max(0.0, cos(wrapA(uL.z - cA)/cW))*it;',
    '    float b = min(1.0, 0.2 + it*0.15 + dr*uL2.x + 0.06*sin(uT*0.012*it + cA*3.0));',
    '    if (b < 0.04) continue;',
    '    float r = sz*(0.5 + b*0.5); vec2 d = u - c; float L = length(d);',
    '    if (L > r*2.3 + 1.0) continue;',
    '    float ca = b*clamp((max(0.3, r*0.5) - L)/aa + 0.5, 0.0, 1.0);',
    '    acc = ovr4(vec4(W*ca, ca), acc);',
    '    if (sz > 0.8) { float sa = b*0.35*star4(d, r + b*r*1.2, aa); acc = ovr4(vec4(W*sa, sa), acc); }',
    '  }',
    '  return acc; }',
    // R2 金属箔
    'vec4 g5(float t, vec4 a, vec4 b, vec4 c, vec4 d, vec4 e, float pb, float pc, float pd){',
    '  t = clamp(t, 0.0, 1.0); vec4 r;',
    '  if (t < pb) r = mix(a, b, t/pb); else if (t < pc) r = mix(b, c, (t-pb)/(pc-pb)); else if (t < pd) r = mix(c, d, (t-pc)/(pd-pc)); else r = mix(d, e, (t-pd)/(1.0-pd));',
    '  return r; }',
    'vec4 pmc(vec4 c){ return vec4(c.rgb*c.a, c.a); }',
    'vec4 foil(vec2 q, vec2 Wq){',
    '  float br = uL2.y; vec3 fc = uFC;',
    '  float t = clamp(dot(q, Wq)/dot(Wq, Wq), 0.0, 1.0);',
    '  vec4 b0 = pmc(vec4(fc, br*0.12)), b1 = pmc(vec4(min(fc + 20.0/255.0, 1.0), br*0.18)), b2 = pmc(vec4(fc*0.8, br*0.10));',
    '  vec4 acc = t < 0.5 ? mix(b0, b1, t/0.5) : mix(b1, b2, (t-0.5)/0.5);',
    '  vec3 f5 = min(fc + 50.0/255.0, 1.0), f4 = min(fc + 40.0/255.0, 1.0);',
    '  vec2 d = q - uL2.zw; float th = radians(-25.0);',
    '  float xl = cos(th)*d.x + sin(th)*d.y;',
    '  vec4 g1 = g5((xl + Wq.x)/(2.0*Wq.x), vec4(0.0), pmc(vec4(f5, br*0.15)), pmc(vec4(1.0, 1.0, 1.0, br*0.35)), pmc(vec4(f5, br*0.15)), vec4(0.0), 0.3, 0.5, 0.7);',
    '  acc = ovr4(g1, acc);',
    '  d = q - uL2.zw*vec2(0.6, 1.3); th = radians(40.0);',
    '  xl = cos(th)*d.x + sin(th)*d.y; float yl = -sin(th)*d.x + cos(th)*d.y;',
    '  if (abs(xl) <= Wq.x*0.5 && abs(yl) <= Wq.y) {',
    '    vec4 g2 = g5((xl + 0.5*Wq.x)/Wq.x, vec4(0.0), pmc(vec4(f4, br*0.10)), pmc(vec4(1.0, 1.0, 1.0, br*0.25)), pmc(vec4(f4, br*0.10)), vec4(0.0), 0.35, 0.5, 0.65);',
    '    acc = ovr4(g2, acc); }',
    '  return acc; }',
    // R3 オーロラ
    'vec4 aurora(vec2 q, vec2 Wq, float aa){',
    '  vec2 sm = uL.xy; float hov = uL.w; vec4 acc = vec4(0.0);',
    '  for (int ii = 0; ii < 5; ii++) { float i = float(ii);',
    '    float baseX = Wq.x/6.0*(i + 1.0); float hb = 120.0 + i*50.0;',
    '    float w1 = sin(sm.x*PI*3.0 + i*1.3)*45.0, w2 = sin(sm.y*PI*2.0 + i*2.1)*28.0, xs = (sm.x - 0.5)*80.0;',
    '    for (int ll = 2; ll >= 0; ll--) { float l = float(ll);',
    '      float sp = 30.0 + l*25.0;',
    '      float y = q.y;',
    '      float wl = sin(y*0.008 + sm.x*PI*4.0 + i)*(15.0 + l*5.0) + sin(y*0.015 + sm.y*PI*3.0 + i*2.0)*8.0;',
    '      float wr = sin(y*0.009 + sm.x*PI*3.0 + i + 1.0)*(15.0 + l*5.0) + sin(y*0.013 + sm.y*PI*2.0 + i*3.0)*8.0;',
    '      float xL = baseX + w1 + wl - sp + xs, xR = baseX + w2 + wr + sp + xs;',
    '      float lo = min(xL, xR), hi = max(xL, xR);',
    '      float cov = clamp((q.x - lo)/aa + 0.5, 0.0, 1.0)*clamp((hi - q.x)/aa + 0.5, 0.0, 1.0);',
    '      if (cov <= 0.0) continue;',
    '      float hue = mod(hb + l*15.0 + sm.x*90.0 + sm.y*45.0, 360.0);',
    '      float al = (0.20 - l*0.02)*(hov > 0.5 ? 1.2 : 1.0);',
    '      vec2 P0 = vec2(baseX - sp + xs, 0.0), D = vec2(2.0*sp, Wq.y);',
    '      float t = clamp(dot(q - P0, D)/dot(D, D), 0.0, 1.0);',
    '      vec4 c0 = pmc(vec4(hsl(hue, .85, .55), al)), c1 = pmc(vec4(hsl(hue + 20.0, .9, .6), al*1.3)), c2 = pmc(vec4(hsl(hue + 40.0, .8, .5), al)), c3 = pmc(vec4(hsl(hue + 30.0, .85, .45), al*0.6));',
    '      vec4 cc = t < 0.3 ? mix(c0, c1, t/0.3) : t < 0.6 ? mix(c1, c2, (t-0.3)/0.3) : mix(c2, c3, (t-0.6)/0.4);',
    '      acc = ovr4(cc*cov, acc); } }',
    '  for (int ii = 0; ii < 3; ii++) { float i = float(ii);',
    '    vec2 g = vec2(Wq.x*(0.2 + i*0.3) + (sm.x - 0.5)*80.0, Wq.y*(0.3 + i*0.2) + (sm.y - 0.5)*60.0);',
    '    float gh = mod(140.0 + i*80.0 + sm.x*120.0 + sm.y*60.0, 360.0);',
    '    float a = (hov > 0.5 ? 0.14 : 0.09)*clamp(1.0 - length(q - g)/100.0, 0.0, 1.0);',
    '    acc = ovr4(vec4(hsl(gh, 1.0, .75)*a, a), acc); }',
    '  if (hov > 0.5) { float t = length(q - sm*Wq)/90.0; float a = t < 0.5 ? mix(0.12, 0.04, t/0.5) : mix(0.04, 0.0, clamp((t-0.5)/0.5, 0.0, 1.0)); acc = ovr4(vec4(vec3(a), a), acc); }',
    '  return acc; }',
    // R4 金の四角錐
    'vec3 diamond(vec3 under, vec2 q, vec2 Wq, float aa){',
    '  float CELL = 18.0; vec2 cr = floor(q/CELL); vec2 f = q - cr*CELL;',
    '  vec2 nn = vec2(ceil(Wq.x/CELL) + 1.0, ceil(Wq.y/CELL) + 1.0); vec2 xy = cr/nn;',
    '  float t = uT;',
    '  float wave = sin(xy.x*6.28 + xy.y*2.09 + t*0.00025)*0.35 + sin(xy.x*3.71 - xy.y*5.13 + t*0.00035)*0.28 + sin((xy.x - xy.y)*4.97 + t*0.00020)*0.22 + sin(xy.x*2.33 + xy.y*7.81 + t*0.00030)*0.15;',
    '  vec2 ap = vec2(9.0, 9.0 - CELL*0.42*0.2); vec2 d = f - ap;',
    '  vec2 tl = -ap, tr = vec2(CELL, 0.0) - ap, bl = vec2(0.0, CELL) - ap, br = vec2(CELL) - ap;',
    '  float ctl = tl.x*d.y - tl.y*d.x, ctr = d.x*tr.y - d.y*tr.x;',
    '  float ctr2 = tr.x*d.y - tr.y*d.x, cbr = d.x*br.y - d.y*br.x;',
    '  float cbr2 = br.x*d.y - br.y*d.x, cbl = d.x*bl.y - d.y*bl.x;',
    '  float fL; vec2 lp = uL.xy; float dx = (lp.x - 0.5)*2.0, dy = (lp.y - 0.5)*2.0;',
    '  float e1, e2;',  // 面の境目までの距離（継ぎ目の細い影）
    '  if (ctl >= 0.0 && ctr >= 0.0) { fL = 55.0 + max(0.0, -dy)*38.0; e1 = ctl/length(tl); e2 = ctr/length(tr); }',
    '  else if (ctr2 >= 0.0 && cbr >= 0.0) { fL = 22.0 + max(0.0, dx)*32.0; e1 = ctr2/length(tr); e2 = cbr/length(br); }',
    '  else if (cbr2 >= 0.0 && cbl >= 0.0) { fL = 12.0 + max(0.0, dy)*28.0; e1 = cbr2/length(br); e2 = cbl/length(bl); }',
    '  else { fL = 35.0 + max(0.0, -dx)*32.0; e1 = -cbl/length(bl); e2 = -ctl/length(tl); }',
    '  float hue = 38.0 + wave*18.0, sat = clamp((85.0 + wave*12.0)/100.0, 0.0, 1.0), lit = max(4.0, fL + wave*8.0)/100.0;',
    '  vec3 c = hsl(hue, sat, lit);',
    '  float seam = clamp(min(e1, e2)/aa + 0.5, 0.0, 1.0);',   // 斜めの継ぎ目（基準の描き方で出る細い隙間）
    '  c = mix(under, c, 0.82 + 0.18*seam);',
    '  float dg = min(min(f.x, CELL - f.x), min(f.y, CELL - f.y));',
    '  float ln = clamp((0.25 + 0.5*aa - dg)/aa, 0.0, 1.0)*min(1.0, 0.5/aa);',
    '  return mix(c, vec3(0.0), 0.25*ln); }',
    // R5 砂のホログラム
    'vec3 sand(vec3 c, vec2 q, vec2 Wq, float aa){',
    '  c = mix(c, texture2D(uImg, q/Wq).rgb, 0.55);',
    '  float G = sqrt(Wq.x*Wq.y/5000.0); vec2 id0 = floor(q/G);',
    '  float hs = (uL.x - 0.5)*40.0 + (uL.y - 0.5)*20.0;',
    '  for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {',
    '    vec2 id = id0 + vec2(float(i), float(j));',
    '    vec4 h = h42(id + uSeed*1.3 + 17.0);',
    '    vec2 c0 = (id + h.xy)*G; float L = length(q - c0);',
    '    if (L > 4.0 + aa) continue;',
    '    vec2 h2 = h22(id*1.31 + uSeed + 3.0); float r = h2.x*3.5 + 0.5;',
    '    float cov = clamp((r - L)/aa + 0.5, 0.0, 1.0);',
    '    if (cov <= 0.0) continue;',
    '    float cb = max(0.0, cos(wrapA(uL.z - h.z*6.2832)/(fract(h.w*13.7)*0.5 + 0.25)))*(fract(h.w*5.3)*0.5 + 0.5);',
    '    if (cb < 0.03) continue;',
    '    vec3 pc = hsl(mod(h2.y*360.0 + hs + 360.0, 360.0), 0.8, (50.0 + cb*50.0)/100.0);',
    '    c = scr(c, pc*cb*0.9*cov); }',
    '  return c; }',
    // R6/R7 ランダムの結晶
    'vec2 vtx(vec2 rc, vec2 cell){ vec2 j = (h22(rc*1.91 + uSeed + 5.5) - 0.5)*cell*0.55;',
    '  if (rc.x <= 0.0 || rc.x >= 22.0) j.x = 0.0; if (rc.y <= 0.0 || rc.y >= 32.0) j.y = 0.0; return rc*cell + j; }',
    'float edgeD(vec2 p, vec2 a, vec2 b, float o){ vec2 e = b - a; return o*(e.x*(p.y - a.y) - e.y*(p.x - a.x))/length(e); }',
    'float triC(vec2 p, vec2 a, vec2 b, vec2 c, float aa){ float o = sign((b.x-a.x)*(c.y-a.y) - (b.y-a.y)*(c.x-a.x));',
    '  float d = min(min(edgeD(p, a, b, o), edgeD(p, b, c, o)), edgeD(p, c, a, o)); return clamp(d/aa + 0.5, 0.0, 1.0); }',
    'vec3 crystal(vec2 q, vec2 Wq, float aa){',
    '  vec3 c = texture2D(uImg, q/Wq).rgb;',
    '  vec2 cell = Wq/vec2(22.0, 32.0); vec2 g = q/cell; vec2 id0 = floor(g); vec2 fr = g - id0;',
    '  vec2 sd = vec2(fr.x < 0.5 ? -1.0 : 0.0, fr.y < 0.5 ? -1.0 : 0.0);',
    '  bool dark = uRar > 6.5; float hs = (uL.x - 0.5)*60.0 + (uL.y - 0.5)*30.0;',
    '  for (int j = 0; j <= 1; j++) for (int i = 0; i <= 1; i++) {',
    '    vec2 id = id0 + sd + vec2(float(i), float(j));',
    '    if (id.x < 0.0 || id.y < 0.0 || id.x > 21.0 || id.y > 31.0) continue;',
    '    vec4 h = h42(id*1.37 + uSeed + 11.3);',
    '    float b = max(0.0, cos(wrapA(uL.z - h.y*6.2832)/(h.z*0.4 + 0.2)))*(h.w*0.5 + 0.5);',
    '    if (b < 0.04) continue;',
    '    vec2 tl = vtx(id, cell), tr = vtx(id + vec2(1.0, 0.0), cell), bl = vtx(id + vec2(0.0, 1.0), cell), br = vtx(id + vec2(1.0, 1.0), cell);',
    '    float cov = max(triC(q, tl, tr, bl, aa), triC(q, tr, br, bl, aa));',
    '    if (cov <= 0.0) continue;',
    '    float hue = dark ? h.x*60.0 + 200.0 : h.x*360.0;',
    '    float sat = dark ? (25.0 + b*45.0)/100.0 : 0.85; float lt = (15.0 + b*(dark ? 40.0 : 65.0))/100.0;',
    '    c = scr(c, hsl(mod(hue + hs + 360.0, 360.0), sat, lt)*(b*0.85*cov)); }',
    '  return c; }',
    // 虹の帯（color-dodge）
    'float cdg(float b, float s){ if (b <= 0.0) return 0.0; if (s >= 1.0) return 1.0; return min(1.0, b/(1.0 - s)); }',
    'vec3 stripe4(float f){ return f < 1.0 ? mix(uP1, uP2, f) : f < 2.0 ? mix(uP2, uP3, f - 1.0) : f < 3.0 ? mix(uP3, uP4, f - 2.0) : mix(uP4, uP1, f - 3.0); }',
    'vec3 prism(vec3 dst, vec2 u, vec2 s){',
    '  float g = 0.5 + uPr.y*0.45 + uPr.z; float t = linT(u, s, 115.0);',
    '  float m = clamp((t - (g - 0.26))/0.2, 0.0, 1.0)*clamp(((g + 0.26) - t)/0.2, 0.0, 1.0);',
    '  if (m <= 0.0) return dst;',
    '  float bandA = 0.55*max(0.0, 1.0 - abs(t - g)/0.1);',
    '  float a = radians(118.0 + uPr.x*12.0); vec2 dd = vec2(sin(a), -cos(a)); float L = abs(s.x*dd.x) + abs(s.y*dd.y);',
    '  float pos = dot(u - vec2(uPr.w, 0.0) - s*0.5, dd) + L*0.5;',
    '  vec3 src = mix(stripe4(mod(pos, 28.0)/7.0), vec3(1.0), bandA);',
    '  vec3 dg = vec3(cdg(dst.r, src.r), cdg(dst.g, src.g), cdg(dst.b, src.b));',
    '  return mix(dst, dg, uPrOn.y*m); }',
    // 回転中の光の帯（screen）
    'vec4 stopsAt(float t){ vec4 res = uGC[0]; float pp = uGS[0].x; vec4 pc = uGC[0]; bool done = t <= pp;',
    '  for (int i = 1; i < 9; i++) { if (done || float(i) >= uGN) break; vec4 cc = uGC[i]; float p2 = uGS[i].x;',
    '    if (t <= p2) { res = mix(pc, cc, (t - pp)/max(1e-5, p2 - pp)); done = true; } else { res = cc; pp = p2; pc = cc; } }',
    '  return res; }',
    'vec3 glare(vec3 c, vec2 u, vec2 s){',
    '  vec2 es = vec2(1.5*s.x, 1.3*s.y); float T = (-0.4 + 0.8*uGl.x)*es.x;',
    '  vec2 ue = u - vec2(-0.25*s.x + T, -0.15*s.y);',
    '  float a = radians(100.0); vec2 d = vec2(sin(a), -cos(a)); float L = abs(es.x*d.x) + abs(es.y*d.y);',
    '  float t = (dot(ue - es*0.5, d) + L*0.5)/L; vec4 src;',
    '  if (uGl.w < 0.5) src = stopsAt(t);',
    '  else { float wa = 0.95*max(0.0, 1.0 - abs(t - 0.5)/0.025);',
    '    float m = clamp((t - 0.39)/0.075, 0.0, 1.0)*clamp((0.61 - t)/0.075, 0.0, 1.0);',
    '    float a2 = radians(10.0); vec2 d2 = vec2(sin(a2), -cos(a2)); float L2 = abs(es.x*d2.x) + abs(es.y*d2.y);',
    '    float pos = dot(ue - vec2(0.0, uGl.z) - es*0.5, d2) + L2*0.5;',
    '    vec3 cl = mix(stripe4(mod(pos, 56.0)/14.0), vec3(1.0), wa); src = vec4(cl*m, m); }',
    '  return scr(c, src.rgb*uGl.y); }',
    // 表の面
    'vec3 under(vec2 p, float aa){',
    '  vec2 u = p - vec2(uBW); vec2 s = uSize - 2.0*uBW;',
    '  vec3 c = bgCol(u, s);',
    '  c = ovr(stars(u, s), c);',
    '  vec2 q = u + 100.0; vec2 Wq = uSize + 200.0;',
    '  if (uRar > 2.5) {',
    '    if (uRar < 3.5) c = ovr(aurora(q, Wq, aa), c);',
    '    else if (uRar < 4.5) c = diamond(c, q, Wq, aa);',
    '    else if (uRar < 5.5) c = sand(c, q, Wq, aa);',
    '    else c = crystal(q, Wq, aa);',
    '  } else if (uRar > 1.5) c = ovr(foil(q, Wq), c);',
    '  if (uEdge.z > 0.001) { float t = length(u - uEdge.xy*s)/160.0; float a = t < 0.45 ? mix(0.13, 0.04, t/0.45) : mix(0.04, 0.0, clamp((t - 0.45)/0.25, 0.0, 1.0)); a *= uEdge.z; c = ovr(vec4(vec3(a), a), c); }',
    '  if (uRar > 0.5 && uRar < 2.5) c = ovr(glitter(u, uSize, aa), c);',
    '  if (uRar > 2.5 && uPrOn.x > 0.5) c = prism(c, u, s);',
    '  if (uRar > 2.5) { float t = length(u - s*0.5)/length(s*0.5); float a = uGlow.w*clamp(1.0 - t/0.7, 0.0, 1.0); c = ovr(vec4(uGlow.rgb*a, a), c); }',
    '  return ovr(texture2D(uChar, (p*uTex.x + uTex.yz)/uTexSize), c); }',
    // 表の面：説明の帯の後ろは基準と同じく少しぼかす（backdrop-filter: blur(4px) と同じくらい）
    'float bw5(int i){ return i == 0 ? 6.0 : (i == 1 || i == -1) ? 4.0 : 1.0; }',
    'vec3 front(vec2 p, float aa){',
    '  vec2 u = p - vec2(uBW); vec2 s = uSize - 2.0*uBW; vec3 c;',
    '  float dd = uDesc.z > 0.0 ? sdRB(p - (uDesc.xy + uDesc.zw*0.5), uDesc.zw*0.5, 8.0) : 1e3;',
    '  c = under(p, aa);',
    '  if (dd < aa) {',
    '    vec2 uv = (p - uDB.xy)/uDB.zw; vec3 acc = vec3(0.0);',
    '    for (int j = -2; j <= 2; j++) for (int i = -2; i <= 2; i++) {',
    '      acc += texture2D(uBlur, uv + vec2(float(i), float(j))*1.5*uBlurTx).rgb*(bw5(i)*bw5(j)/256.0); }',
    '    c = mix(c, acc, clamp(0.5 - dd/aa, 0.0, 1.0));',
    '  }',
    '  vec2 tuv = (p*uTex.x + uTex.yz)/uTexSize;',
    '  c = ovr(texture2D(uUI, tuv), c);',
    '  if (uGl.y > 0.0) c = glare(c, u, s);',
    '  if (uFl.x > 0.0) { vec2 fc = vec2(0.5, 0.4)*s; float t = length(u - fc)/length(vec2(0.5*s.x, 0.6*s.y));',
    '    vec4 f = t < 0.55 ? mix(uFlC1, uFlC2, t/0.55) : mix(uFlC2, vec4(0.0), clamp((t - 0.55)/0.3, 0.0, 1.0)); c = ovr(f*uFl.x, c); }',
    '  return c; }',
    'vec3 backside(vec2 p){',
    '  vec2 pb = vec2(uSize.x - p.x, p.y); vec2 u = pb - vec2(uBW); vec2 s = uSize - 2.0*uBW;',
    '  vec3 c = texture2D(uBackImg, clamp(u/s, 0.0, 1.0)).rgb;',
    '  if (uGl.y > 0.0) c = glare(c, u, s);',
    '  return c; }',
    '#ifdef UNDER',
    'void main(){ vec2 p = vP;',
    '  vec3 c = 0.25*(under(p + vec2(-0.5, -0.5), 0.5) + under(p + vec2(0.5, -0.5), 0.5) + under(p + vec2(-0.5, 0.5), 0.5) + under(p + vec2(0.5, 0.5), 0.5));',
    '  gl_FragColor = vec4(c, 1.0); }',
    '#else',
    'void main(){',
    '  vec2 p = vP; float aa = aaw();',
    '  float dO = sdRB(p - uSize*0.5, uSize*0.5, 8.0);',
    '  float covO = clamp(0.5 - dO/aa, 0.0, 1.0);',
    '  vec4 sh = covO < 1.0 ? texture2D(uShT, (p + uShM)/(uSize + 2.0*uShM)) : vec4(0.0);',
    '  if (covO <= 0.0) { gl_FragColor = sh; return; }',
    '  vec4 bw = uBack > 0.5 ? vec4(uBW) : uBWd;',
    '  vec2 i0 = vec2(bw.w, bw.x), i1 = uSize - vec2(bw.y, bw.z);',
    '  float dI = sdRB(p - (i0 + i1)*0.5, (i1 - i0)*0.5, max(0.0, 8.0 - min(min(bw.x, bw.y), min(bw.z, bw.w))));',
    '  float covI = clamp(0.5 - dI/aa, 0.0, 1.0);',
    '  vec4 ring;',
    '  if (uBack > 0.5) ring = uBk;',
    '  else { vec4 dd = vec4(p.y/max(bw.x, 0.01), (uSize.x - p.x)/max(bw.y, 0.01), (uSize.y - p.y)/max(bw.z, 0.01), p.x/max(bw.w, 0.01));',
    '    float a = dd.x < dd.y && dd.x < dd.z && dd.x < dd.w ? uBA.x : (dd.y < dd.z && dd.y < dd.w ? uBA.y : (dd.z < dd.w ? uBA.z : uBA.w));',
    '    ring = vec4(vec3(a), a); }',
    '  vec3 face = covI > 0.0 ? (uBack > 0.5 ? backside(p) : front(p, aa)) : vec3(0.0);',
    '  vec4 cc = vec4(face, 1.0)*covI + ring*(1.0 - covI);',
    '  gl_FragColor = cc*covO + sh*(1.0 - covO);',
    '}',
    '#endif'].join('\n');
  var VS_UNDER = [
    'attribute vec2 aP; uniform vec4 uDB; varying vec2 vP;',
    'void main(){ vP = aP; vec2 n = (aP - uDB.xy)/uDB.zw*2.0 - 1.0; gl_Position = vec4(n, 0.0, 1.0); }'].join('\n');

  var VS_SPR = [
    'attribute vec2 aQ; uniform vec2 uC; uniform float uR; uniform vec2 uCv; varying vec2 vQ;',
    'void main(){ vQ = aQ; vec2 s = uC + aQ*uR; vec2 n = s/uCv*2.0 - 1.0; gl_Position = vec4(n.x, -n.y, 0.0, 1.0); }'].join('\n');
  var FS_SPR = [
    'precision mediump float; varying vec2 vQ; uniform vec4 uC1; uniform vec4 uC2; uniform vec3 uSt;',
    'void main(){ float t = length(vQ); vec4 c = t < uSt.x ? mix(uC1, uC2, t/uSt.x) : mix(uC2, vec4(0.0), clamp((t - uSt.x)/(uSt.y - uSt.x), 0.0, 1.0)); gl_FragColor = c*uSt.z; }'].join('\n');

  // ---------- GL の部品 ----------
  var P = null, PU = null, fbo = null, fboTex = null, fboW = 0, fboH = 0, bufDesc = null, descBig = [0, 0, 0, 0], PS = null, bufCard = null, bufQuad = null, texChar = null, texUI = null, texImg = null, texBack = null, texDummy = null;
  var U = {}, US = {};
  function compile(type, src) {
    var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error('shader: ' + gl.getShaderInfoLog(s));
    return s;
  }
  function program(vs, fs, names) {
    var p = gl.createProgram();
    gl.attachShader(p, compile(gl.VERTEX_SHADER, vs)); gl.attachShader(p, compile(gl.FRAGMENT_SHADER, fs));
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error('link: ' + gl.getProgramInfoLog(p));
    var u = {};
    names.forEach(function (n) { u[n] = gl.getUniformLocation(p, n); });
    return { p: p, u: u };
  }
  function mkTex(src, mip) {
    var t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    if (src) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
    else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([0, 0, 0, 0]));
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    if (mip) { gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); }
    else gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    return t;
  }
  function upload(t, src) {
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
  }
  var CARD_U = ['uSize', 'uCX', 'uCY', 'uOrg', 'uCv', 'uPersp', 'uBW', 'uRar', 'uBack', 'uAA', 'uT', 'uSec', 'uSeed', 'uL', 'uL2', 'uPr', 'uPrOn',
    'uGlow', 'uEdge', 'uBA', 'uBWd', 'uBk', 'uGl', 'uGS', 'uGC', 'uGN', 'uFl', 'uFlC1', 'uFlC2', 'uP1', 'uP2', 'uP3', 'uP4', 'uFC', 'uHasFC', 'uShT', 'uShM',
    'uTex', 'uTexSize', 'uDesc', 'uDB', 'uBlurTx', 'uBlur', 'uChar', 'uUI', 'uImg', 'uBackImg'];
  var seed = Math.floor(Math.random() * 1000) + 0.37;
  function initGL() {
    if (DERIV) gl.getExtension('OES_standard_derivatives');   // 失われて戻ったときは拡張も付け直す
    P = program(VS_CARD, FS_CARD, CARD_U); U = P.u;
    var fsU = FS_CARD.split('\n'); fsU.splice(DERIV ? 1 : 1, 0, '#define UNDER 1');
    PU = program(VS_UNDER, fsU.join('\n'), CARD_U); fbo = null; fboTex = null; bufDesc = gl.createBuffer();
    PS = program(VS_SPR, FS_SPR, ['uC', 'uR', 'uCv', 'uC1', 'uC2', 'uSt']); US = PS.u;
    bufCard = gl.createBuffer(); bufQuad = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, bufQuad);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]), gl.STATIC_DRAW);
    texDummy = mkTex(null); texChar = mkTex(null); texUI = mkTex(null);
    texShF = null; texShB = null;
    texImg = imgEl && imgEl.complete && imgEl.naturalWidth ? mkTex(imgEl, true) : null;
    texBack = backImg.complete && backImg.naturalWidth ? mkTex(backImg, true) : null;
    gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  }

  // ---------- 画像 ----------
  var IMG = { 5: 'images/holo/sand.jpg', 6: 'images/holo/random.jpg', 7: 'images/holo/dark_random.jpg' };
  var imgEl = null;
  if (IMG[rar]) {
    imgEl = new Image();
    imgEl.onload = function () { if (gl && !lost && P) { texImg = mkTex(imgEl, true); poke(); } };
    imgEl.src = IMG[rar];
  }
  var backImg = new Image();
  backImg.onload = function () {
    if (gl && !lost && P) texBack = mkTex(backImg, true);
    ready = true;
    if (!reduce && !spunBefore(seenId)) {
      markSpun(seenId);
      afterFirstDraw(function () { setTimeout(function () { spin(1); }, 300); });   // 表を一瞬見せてから回す
    } else settle();
  };
  backImg.onerror = settle;
  backImg.src = 'images/gacha/card-back.webp';
  function afterFirstDraw(f) { (function chk() { if (info.draws > 0) f(); else if (!domStarted) setTimeout(chk, 50); })(); }
  // 初回だけ自動で回す（同じ結果を見返すたびに回るとうるさい）
  var SEEN_KEY = 'bigfive_card_spun';
  var seenId = (Q.get('code') || Q.get('type') || '33333') + (Q.get('name') ? '_' + Q.get('name') : '');
  function spunBefore(id) { try { var l = JSON.parse(localStorage.getItem(SEEN_KEY) || '[]'); return Array.isArray(l) && l.indexOf(id) >= 0; } catch (e) { return false; } }
  function markSpun(id) {
    try {
      var l = JSON.parse(localStorage.getItem(SEEN_KEY) || '[]');
      if (l.indexOf(id) < 0) { l.push(id); while (l.length > 60) l.shift(); localStorage.setItem(SEEN_KEY, JSON.stringify(l)); }
    } catch (e) {}
  }

  // ---------- DOMのカードを絵にする（文字・点数のバー・説明の帯／キャラ） ----------
  var colorCv = document.createElement('canvas'); colorCv.width = colorCv.height = 1;
  var colorCtx = colorCv.getContext('2d', { willReadFrequently: true });
  var colorCache = {};
  function rgba(str) {
    if (colorCache[str]) return colorCache[str];
    colorCtx.clearRect(0, 0, 1, 1); colorCtx.fillStyle = '#000'; colorCtx.fillStyle = str; colorCtx.fillRect(0, 0, 1, 1);
    var d = colorCtx.getImageData(0, 0, 1, 1).data;
    return (colorCache[str] = [d[0], d[1], d[2], d[3] / 255]);
  }
  function splitTop(s) {
    var out = [], depth = 0, cur = '';
    for (var i = 0; i < s.length; i++) {
      var ch = s[i];
      if (ch === '(') depth++; else if (ch === ')') depth--;
      if (ch === ',' && depth === 0) { out.push(cur.trim()); cur = ''; } else cur += ch;
    }
    if (cur.trim()) out.push(cur.trim());
    return out;
  }
  function parseShadows(s) {
    if (!s || s === 'none') return [];
    return splitTop(s).map(function (part) {
      var cm = /(rgba?\([^)]*\)|oklch\([^)]*\)|oklab\([^)]*\)|lab\([^)]*\)|lch\([^)]*\)|color\([^)]*\)|hsla?\([^)]*\)|#[0-9a-fA-F]+)/.exec(part);
      var color = cm ? cm[1] : 'rgba(0,0,0,1)';
      var rest = cm ? part.replace(cm[1], ' ') : part;
      var nums = (rest.match(/-?[\d.]+px/g) || []).map(parseFloat);
      return { color: color, x: nums[0] || 0, y: nums[1] || 0, blur: nums[2] || 0, spread: nums[3] || 0, inset: /inset/.test(part) };
    });
  }
  function parseLinear(s, w, h) {
    var m = /^linear-gradient\((.*)\)$/.exec(s.trim()); if (!m) return null;
    var parts = splitTop(m[1]), ang = 180;
    var dm = /^(to\s+\w+(\s+\w+)?|-?[\d.]+deg)$/.exec(parts[0]);
    if (dm) {
      var d = parts.shift();
      var map = { 'to top': 0, 'to right': 90, 'to bottom': 180, 'to left': 270 };
      ang = /deg$/.test(d) ? parseFloat(d) : (map[d] !== undefined ? map[d] : 180);
    }
    var stops = parts.map(function (p, i) {
      var mm = /^(.*?)\s+(-?[\d.]+)%$/.exec(p);
      return { c: mm ? mm[1] : p, p: mm ? parseFloat(mm[2]) / 100 : (parts.length > 1 ? i / (parts.length - 1) : 0) };
    });
    // CSS は透明へ向かうとき色を保つ（前掛け混ぜ）。Canvas は黒へ寄るので、透明の色を隣の色にそろえる
    var cols = stops.map(function (s) { return rgba(s.c); });
    stops.forEach(function (s, i) {
      if (cols[i][3] === 0) {
        var nb = cols[i + 1] && cols[i + 1][3] > 0 ? cols[i + 1] : (cols[i - 1] && cols[i - 1][3] > 0 ? cols[i - 1] : null);
        s.c = nb ? 'rgba(' + nb[0] + ',' + nb[1] + ',' + nb[2] + ',0)' : 'rgba(0,0,0,0)';
      }
    });
    var a = ang * Math.PI / 180, dx = Math.sin(a), dy = -Math.cos(a);
    var L = Math.abs(w * dx) + Math.abs(h * dy);
    return { x0: w / 2 - dx * L / 2, y0: h / 2 - dy * L / 2, x1: w / 2 + dx * L / 2, y1: h / 2 + dy * L / 2, stops: stops };
  }
  function rrect(ctx, x, y, w, h, r) {
    r = Math.max(0, Math.min(r, w / 2, h / 2));
    ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }
  var SKIP = /(^|\s)(card-bg|stars|holo-cv|foil-cv|glitter-cv|shimmer|glow|edge-light|fx-prism|spin-glare|char-area|fx-flash)(\s|$)/;
  function fontOf(cs) { return (cs.fontStyle || 'normal') + ' ' + cs.fontWeight + ' ' + cs.fontSize + ' ' + cs.fontFamily; }
  function paintText(ctx, node, cs, base) {
    var text = node.data; if (!text || !/\S/.test(text)) return;
    ctx.font = fontOf(cs);
    var mt = ctx.measureText('あ');
    var asc = mt.fontBoundingBoxAscent, desc = mt.fontBoundingBoxDescent;
    var range = document.createRange(), glyphs = [];
    for (var i = 0; i < text.length;) {
      var cp = text.codePointAt(i), n = cp > 0xffff ? 2 : 1, ch = text.substr(i, n);
      if (!/\s/.test(ch)) {
        range.setStart(node, i); range.setEnd(node, i + n);
        var rs = range.getClientRects();
        if (rs.length && rs[0].width > 0) {
          var r = rs[0], by;
          if (asc > 0) by = r.top - base.top + (r.height - (asc + desc)) / 2 + asc;
          else by = r.top - base.top + r.height * 0.8;
          glyphs.push([ch, r.left - base.left, by]);
        }
      }
      i += n;
    }
    if (!glyphs.length) return;
    ctx.textBaseline = 'alphabetic'; ctx.textAlign = 'left';
    var sh = parseShadows(cs.textShadow).reverse(), S = scale;
    sh.forEach(function (s) {
      ctx.save();
      ctx.fillStyle = s.color;
      if (s.blur > 0) { ctx.shadowColor = s.color; ctx.shadowBlur = s.blur * S; ctx.shadowOffsetX = s.x * S; ctx.shadowOffsetY = s.y * S; }
      glyphs.forEach(function (g) { ctx.fillText(g[0], g[1] + (s.blur > 0 ? 0 : s.x), g[2] + (s.blur > 0 ? 0 : s.y)); });
      ctx.restore();
    });
    ctx.fillStyle = cs.color;
    glyphs.forEach(function (g) { ctx.fillText(g[0], g[1], g[2]); });
  }
  function paintBox(ctx, el, base) {
    var cs = getComputedStyle(el);
    if (cs.display === 'none' || cs.visibility === 'hidden') return;
    var op = parseFloat(cs.opacity); if (op <= 0) return;
    var r = el.getBoundingClientRect(), x = r.left - base.left, y = r.top - base.top, w = r.width, h = r.height;
    var rad = parseFloat(cs.borderTopLeftRadius) || 0;
    ctx.save();
    ctx.globalAlpha *= op;
    var bgc = rgba(cs.backgroundColor);
    if (bgc[3] > 0) { ctx.fillStyle = cs.backgroundColor; rrect(ctx, x, y, w, h, rad); ctx.fill(); }
    if (cs.backgroundImage && cs.backgroundImage !== 'none') {
      splitTop(cs.backgroundImage).reverse().forEach(function (bi) {
        var g = parseLinear(bi, w, h); if (!g) return;
        var gr = ctx.createLinearGradient(x + g.x0, y + g.y0, x + g.x1, y + g.y1);
        g.stops.forEach(function (s) { try { gr.addColorStop(Math.max(0, Math.min(1, s.p)), s.c); } catch (e) {} });
        ctx.fillStyle = gr; rrect(ctx, x, y, w, h, rad); ctx.fill();
      });
    }
    var bw = parseFloat(cs.borderTopWidth) || 0;
    if (bw > 0 && cs.borderTopStyle !== 'none' && rgba(cs.borderTopColor)[3] > 0) {
      ctx.strokeStyle = cs.borderTopColor; ctx.lineWidth = bw; rrect(ctx, x + bw / 2, y + bw / 2, w - bw, h - bw, Math.max(0, rad - bw / 2)); ctx.stroke();
    }
    var clip = cs.overflowX !== 'visible';
    if (clip) { rrect(ctx, x + bw, y + bw, w - 2 * bw, h - 2 * bw, Math.max(0, rad - bw)); ctx.clip(); }
    for (var c = el.firstChild; c; c = c.nextSibling) {
      if (c.nodeType === 3) paintText(ctx, c, cs, base);
      else if (c.nodeType === 1) paintBox(ctx, c, base);
    }
    ctx.restore();
  }
  function uiElements() {
    var list = [];
    for (var c = card.firstElementChild; c; c = c.nextElementSibling) {
      if (SKIP.test(c.className || '')) continue;
      var z = parseInt(getComputedStyle(c).zIndex, 10); list.push([isNaN(z) ? 0 : z, list.length, c]);
    }
    list.sort(function (a, b) { return a[0] - b[0] || a[1] - b[1]; });
    return list.map(function (x) { return x[2]; });
  }
  function textOf(el) { return (el.textContent || '').replace(/\s+/g, ''); }
  function fontsFor() {
    var ps = [];
    if (!document.fonts || !document.fonts.load) return Promise.resolve();
    card.querySelectorAll('*').forEach(function (el) {
      if (el.closest('.char-area')) return;
      var t = Array.prototype.filter.call(el.childNodes, function (n) { return n.nodeType === 3; }).map(function (n) { return n.data; }).join('').replace(/\s+/g, '');
      if (!t) return;
      ps.push(document.fonts.load(fontOf(getComputedStyle(el)), t).catch(function () {}));
    });
    return Promise.all(ps);
  }
  var uiCv = document.createElement('canvas'), chCv = document.createElement('canvas');
  var descRect = [0, 0, 0, 0];
  var texW = 1, texH = 1, fracX = 0, fracY = 0;
  function buildTextures() {
    var base = card.getBoundingClientRect();
    var W = card.offsetWidth, H = card.offsetHeight, S = scale;
    texW = Math.ceil(W * S + 2); texH = Math.ceil(H * S + 2);
    [uiCv, chCv].forEach(function (c) { if (c.width !== texW || c.height !== texH) { c.width = texW; c.height = texH; } });
    var ctx = uiCv.getContext('2d');
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, texW, texH);
    ctx.setTransform(S, 0, 0, S, fracX, fracY);
    uiElements().forEach(function (el) { try { paintBox(ctx, el, base); } catch (e) { info.errors.push('ui:' + e); } });
    var cx = chCv.getContext('2d');
    cx.setTransform(1, 0, 0, 1, 0, 0); cx.clearRect(0, 0, texW, texH);
    cx.setTransform(S, 0, 0, S, fracX, fracY);
    if (charImg && charImg.complete && charImg.naturalWidth > 0 && getComputedStyle(charImg).display !== 'none') {
      var area = charImg.parentElement, ar = area.getBoundingClientRect(), ir = charImg.getBoundingClientRect();
      cx.save();
      if (getComputedStyle(area).overflowX !== 'visible') { cx.beginPath(); cx.rect(ar.left - base.left, ar.top - base.top, ar.width, ar.height); cx.clip(); }
      cx.shadowColor = 'rgba(0,0,0,1)'; cx.shadowOffsetX = 0; cx.shadowOffsetY = 8 * S; cx.shadowBlur = 12 * S;
      cx.imageSmoothingEnabled = true; cx.imageSmoothingQuality = 'high';
      // object-fit（contain/cover）と object-position を守って描く（縦長の絵を枠いっぱいに伸ばさない）
      var ics = getComputedStyle(charImg), fit = ics.objectFit, nw = charImg.naturalWidth, nh = charImg.naturalHeight;
      var dw = ir.width, dh = ir.height;
      if (fit === 'contain' || fit === 'cover' || fit === 'scale-down') {
        var k = (fit === 'cover') ? Math.max(ir.width / nw, ir.height / nh) : Math.min(ir.width / nw, ir.height / nh);
        if (fit === 'scale-down') k = Math.min(k, 1);
        dw = nw * k; dh = nh * k;
      } else if (fit === 'none') { dw = nw; dh = nh; }
      var op = (ics.objectPosition || '50% 50%').split(' ');
      function posOf(v, free) { if (!v) return free / 2; if (/%$/.test(v)) return free * parseFloat(v) / 100; if (/px$/.test(v)) return parseFloat(v); if (v === 'left' || v === 'top') return 0; if (v === 'right' || v === 'bottom') return free; return free / 2; }
      var dx = posOf(op[0], ir.width - dw), dy = posOf(op[1] || op[0], ir.height - dh);
      cx.drawImage(charImg, ir.left - base.left + dx, ir.top - base.top + dy, dw, dh);
      cx.restore();
    }
    // 基準で後ろをぼかしている帯（説明）の位置
    var de = document.getElementById('desc');
    if (de && getComputedStyle(de).display !== 'none') { var dr = de.getBoundingClientRect(); descRect = [dr.left - base.left, dr.top - base.top, dr.width, dr.height]; }
    else descRect = [0, 0, 0, 0];
    prepareBlur();
    upload(texUI, uiCv); upload(texChar, chCv);
    info.rebuilds++;
  }

  function prepareBlur() {
    if (!(descRect[2] > 0)) return;
    var w = Math.ceil((descRect[2] + 16) / 2), h = Math.ceil((descRect[3] + 16) / 2);
    descBig = [descRect[0] - 8, descRect[1] - 8, w * 2, h * 2];
    if (!fbo || w !== fboW || h !== fboH) {
      fboW = w; fboH = h;
      if (!fboTex) fboTex = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, fboTex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      if (!fbo) fbo = gl.createFramebuffer();
      gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, fboTex, 0);
      if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) { fbo = null; info.errors.push('fbo'); }
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    }
    var x0 = descBig[0], y0 = descBig[1], x1 = x0 + descBig[2], y1 = y0 + descBig[3];
    gl.bindBuffer(gl.ARRAY_BUFFER, bufDesc);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([x0, y0, x1, y0, x0, y1, x0, y1, x1, y0, x1, y1]), gl.STATIC_DRAW);
  }

  // ---------- 影の絵（box-shadow と同じぼかし。カードの真下は CSS と同じく描かない。形が変わらないので一度だけ作る） ----------
  var shKey = '', texShF = null, texShB = null, shCv = document.createElement('canvas');
  function shadowTex(list, tex) {
    var M = marginPx, w = Math.ceil(cardW + 2 * M), h = Math.ceil(cardH + 2 * M);
    shCv.width = w; shCv.height = h;
    var x = shCv.getContext('2d'); x.clearRect(0, 0, w, h);
    list.slice().reverse().forEach(function (s) {
      x.save();
      x.shadowColor = 'rgba(' + Math.round(s.c[0] / Math.max(s.c[3], 1e-6) * 255) + ',' + Math.round(s.c[1] / Math.max(s.c[3], 1e-6) * 255) + ',' + Math.round(s.c[2] / Math.max(s.c[3], 1e-6) * 255) + ',' + s.c[3] + ')';
      x.shadowBlur = s.sg * 2; x.shadowOffsetX = s.x; x.shadowOffsetY = s.y;
      x.fillStyle = '#000'; rrect(x, M, M, cardW, cardH, 8); x.fill();
      x.restore();
    });
    x.globalCompositeOperation = 'destination-out'; x.fillStyle = '#000'; rrect(x, M, M, cardW, cardH, 8); x.fill();
    x.globalCompositeOperation = 'source-over';
    if (!tex) tex = mkTex(shCv); else upload(tex, shCv);
    return tex;
  }

  // ---------- canvas の置き場所と大きさ ----------
  var scale = 1, cvW = 1, cvH = 1, orgX = 0, orgY = 0, cardW = 0, cardH = 0, lastPageX = null, lastPageY = null;
  var shadowsF = [], shadowsB = [], marginPx = 40;
  var scaleCap = 3;
  function readShadows(el) {
    return parseShadows(getComputedStyle(el).boxShadow).filter(function (s) { return !s.inset; }).slice(0, 4).map(function (s) {
      var c = rgba(s.color); return { x: s.x, y: s.y, sg: s.blur / 2, c: [c[0] / 255 * c[3], c[1] / 255 * c[3], c[2] / 255 * c[3], c[3]] };
    });
  }
  function layout() {
    var r = wrapRect();
    cardW = card.offsetWidth; cardH = card.offsetHeight;
    if (!cardW || !cardH) return false;
    scale = Math.min(scaleCap, Math.max(1, window.devicePixelRatio || 1));
    info.scale = scale;
    var S = scale;
    shadowsF = readShadows(card); shadowsB = backEl ? readShadows(backEl) : [];
    marginPx = 12;
    shadowsF.concat(shadowsB).forEach(function (s) { marginPx = Math.max(marginPx, s.sg * 3 + Math.max(Math.abs(s.x), Math.abs(s.y)) + 4); });
    var pad = Math.ceil(Math.max(marginPx, cardW * 0.3) + 12);
    var pageX = r.left + window.pageXOffset, pageY = r.top + window.pageYOffset;
    var vw = document.documentElement.clientWidth || window.innerWidth;
    var left = Math.max(pageX - pad, window.pageXOffset), right = Math.min(pageX + cardW + pad, window.pageXOffset + vw);
    if (right - left < cardW) { left = pageX - pad; right = pageX + cardW + pad; }
    left = Math.floor(left * S) / S;
    var top = Math.floor((pageY - pad) * S) / S;
    var bottom = pageY + cardH + pad;
    var wDev = Math.ceil((right - left) * S), hDev = Math.ceil((bottom - top) * S);
    cvW = wDev / S; cvH = hDev / S;
    cv.style.left = (left - pageX) + 'px'; cv.style.top = (top - pageY) + 'px';
    cv.style.width = cvW + 'px'; cv.style.height = cvH + 'px';
    if (cv.width !== wDev || cv.height !== hDev) { cv.width = wDev; cv.height = hDev; }
    orgX = pageX - left; orgY = pageY - top;
    fracX = orgX * S - Math.floor(orgX * S); fracY = orgY * S - Math.floor(orgY * S);
    lastPageX = pageX; lastPageY = pageY;
    // カードの面＋影の範囲の四角（カードの座標）
    var M = marginPx;
    gl.bindBuffer(gl.ARRAY_BUFFER, bufCard);
    var x0 = -M, y0 = -M, x1 = cardW + M, y1 = cardH + M;
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([x0, y0, x1, y0, x0, y1, x0, y1, x1, y0, x1, y1]), gl.STATIC_DRAW);
    var sk = JSON.stringify([cardW, cardH, marginPx, shadowsF, shadowsB]);
    if (sk !== shKey || !texShF) { shKey = sk; texShF = shadowTex(shadowsF, texShF); texShB = shadowTex(shadowsB, texShB); }
    return true;
  }

  // 文字とキャラの絵に関わる値（スクロールでアドレスバーが出入りするだけの resize では作り直さない）
  function texKey() { return [cardW, cardH, scale, fracX.toFixed(3), fracY.toFixed(3)].join('|'); }

  // ---------- 1コマ描く ----------
  var clockT = 0, clockSec = 0, prismClock = 0, edgeW = [2, 2, 2, 2], edgeA = [.08, .08, .08, .08], foilBright = .55;
  var bwBase = 2, backBorder = [0, 0, 0, 0];
  var GS = new Float32Array(36), GC = new Float32Array(36);
  function setGlareStops() {
    var list = GLARE[rar] || GLARE[0];
    for (var i = 0; i < 9; i++) {
      var s = list[Math.min(i, list.length - 1)], c = s[1];
      GS[i * 4] = s[0];
      var a = c[3]; GC[i * 4] = c[0] / 255 * a; GC[i * 4 + 1] = c[1] / 255 * a; GC[i * 4 + 2] = c[2] / 255 * a; GC[i * 4 + 3] = a;
    }
    return list.length;
  }
  var glareN = setGlareStops();
  var lastSpinNow = 0;
  function setFace(U, view, back) {
    var S = scale;
    gl.uniform2f(U.uSize, cardW, cardH);
    gl.uniform2f(U.uOrg, orgX, orgY);
    gl.uniform2f(U.uCv, cvW, cvH);
    gl.uniform1f(U.uPersp, 1000);
    gl.uniform1f(U.uBW, bwBase);
    gl.uniform1f(U.uRar, rar);
    gl.uniform1f(U.uBack, back ? 1 : 0);
    gl.uniform1f(U.uAA, 1 / S);
    gl.uniform1f(U.uT, clockT);
    gl.uniform1f(U.uSec, clockSec);
    gl.uniform1f(U.uSeed, seed);
    gl.uniform4fv(U.uL, view.L);
    gl.uniform4fv(U.uL2, view.L2);
    gl.uniform4fv(U.uPr, view.Pr);
    gl.uniform4f(U.uPrOn, view.prismOn ? 1 : 0, prismOp, 0, 0);
    var gw = GLOW[rar];
    if (gw) { var gop = mouseOver ? 1 : gw[4], ga = gw[3] * gop; gl.uniform4f(U.uGlow, gw[0] / 255, gw[1] / 255, gw[2] / 255, ga); }
    else gl.uniform4f(U.uGlow, 0, 0, 0, 0);
    gl.uniform4fv(U.uEdge, view.edge);
    gl.uniform4fv(U.uBA, edgeA); gl.uniform4fv(U.uBWd, edgeW);
    gl.uniform4fv(U.uBk, backBorder);
    var gOn = view.glareOp > 0 && (back === view.glareBack);
    gl.uniform4f(U.uGl, view.glareLocal, gOn ? view.glareOp : 0, view.glareAng, (rar >= 3 && view.prismOn) ? 1 : 0);
    gl.uniform4fv(U.uGS, GS); gl.uniform4fv(U.uGC, GC); gl.uniform1f(U.uGN, glareN);
    gl.uniform4f(U.uFl, view.flash, 0, 0, 0);
    if (col) { gl.uniform4fv(U.uFlC1, pm(col[0])); gl.uniform4fv(U.uFlC2, pm(col[1])); }
    gl.uniform3fv(U.uP1, prismCols[0]); gl.uniform3fv(U.uP2, prismCols[1]); gl.uniform3fv(U.uP3, prismCols[2]); gl.uniform3fv(U.uP4, prismCols[3]);
    gl.uniform3fv(U.uFC, factorColor); gl.uniform1f(U.uHasFC, hasFactor ? 1 : 0);
    gl.activeTexture(gl.TEXTURE4); gl.bindTexture(gl.TEXTURE_2D, back ? texShB : texShF); gl.uniform1i(U.uShT, 4);
    gl.uniform1f(U.uShM, marginPx);
    gl.uniform4f(U.uTex, S, fracX, fracY, 0);
    gl.uniform2f(U.uTexSize, texW, texH);
    gl.uniform4fv(U.uDesc, descRect);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, texChar); gl.uniform1i(U.uChar, 0);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, texUI); gl.uniform1i(U.uUI, 1);
    gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, texImg || texDummy); gl.uniform1i(U.uImg, 2);
    gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, texBack || texDummy); gl.uniform1i(U.uBackImg, 3);
  }
  function render(now, view) {
    var S = scale;
    var a = view.rx * Math.PI / 180, b = view.ry * Math.PI / 180, sc = view.scale;
    var ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b);
    var back = ca * cb < 0;
    // 説明の帯の後ろ（基準ではぼかして見せる部分）を小さな絵に描く
    if (!back && fbo && descRect[2] > 0) {
      gl.activeTexture(gl.TEXTURE5); gl.bindTexture(gl.TEXTURE_2D, texDummy);   // 描き込む絵を読む側に残さない
      gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.viewport(0, 0, fboW, fboH); gl.disable(gl.BLEND);
      gl.useProgram(PU.p); setFace(PU.u, view, back); gl.uniform4fv(PU.u.uDB, descBig);
      gl.bindBuffer(gl.ARRAY_BUFFER, bufDesc);
      var lu = gl.getAttribLocation(PU.p, 'aP'); gl.enableVertexAttribArray(lu); gl.vertexAttribPointer(lu, 2, gl.FLOAT, false, 0, 0);
      gl.drawArrays(gl.TRIANGLES, 0, 6); gl.disableVertexAttribArray(lu);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.enable(gl.BLEND);
    }
    gl.viewport(0, 0, cv.width, cv.height);
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    // オーラ（カードの後ろ・傾かない）
    var aura = view.aura;
    if (aura && aura.op > 0.002) {
      gl.useProgram(PS.p); bindQuad(PS.p);
      gl.uniform2f(US.uCv, cvW, cvH);
      gl.uniform2f(US.uC, orgX + cardW / 2, orgY + cardH / 2);
      gl.uniform1f(US.uR, cardW * 0.64 * aura.sc);
      gl.uniform4fv(US.uC1, pm(col[0])); gl.uniform4fv(US.uC2, pm(col[1]));
      gl.uniform3f(US.uSt, .45, .75, aura.op);
      gl.drawArrays(gl.TRIANGLES, 0, 6);
    }
    // カード
    gl.useProgram(P.p);
    gl.bindBuffer(gl.ARRAY_BUFFER, bufCard);
    var loc = gl.getAttribLocation(P.p, 'aP');
    gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    gl.uniform3f(U.uCX, sc * cb, sc * sa * sb, -sc * ca * sb);
    gl.uniform3f(U.uCY, 0, sc * ca, sc * sa);
    setFace(U, view, back);
    gl.uniform4fv(U.uDB, descBig); gl.uniform2f(U.uBlurTx, 1 / Math.max(1, fboW), 1 / Math.max(1, fboH));
    gl.activeTexture(gl.TEXTURE5); gl.bindTexture(gl.TEXTURE_2D, fboTex || texDummy); gl.uniform1i(U.uBlur, 5);
    gl.drawArrays(gl.TRIANGLES, 0, 6);
    gl.disableVertexAttribArray(loc);
    // 光の粒（R3以上・カードの上・傾かない）
    if (view.sparks.length) {
      gl.useProgram(PS.p); bindQuad(PS.p);
      gl.uniform2f(US.uCv, cvW, cvH);
      gl.uniform4f(US.uC1, 1, 1, 1, 1); gl.uniform4fv(US.uC2, pm(col[0]));
      view.sparks.forEach(function (s) {
        gl.uniform2f(US.uC, orgX + cardW / 2 + s.x, orgY + cardH / 2 + s.y);
        gl.uniform1f(US.uR, 5.5 * Math.SQRT2 * s.sc);
        gl.uniform3f(US.uSt, .45, .70, s.op);
        gl.drawArrays(gl.TRIANGLES, 0, 6);
      });
    }
    info.draws++;
  }
  function bindQuad(p) {
    gl.bindBuffer(gl.ARRAY_BUFFER, bufQuad);
    var l = gl.getAttribLocation(p, 'aQ'); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 2, gl.FLOAT, false, 0, 0);
  }

  // ---------- 毎コマの計算（基準の傾き・光の処理と同じ式） ----------
  function compute(now, dt) {
    stepSpin(now);
    var sp = state, flipping = spinning;
    var wob = sp.wobble ? sp.wobbleDeg : null;
    var flipRx = wob === null ? -7 : (wob > 0 ? -wob * 0.85 : -wob * 2.1);
    var targetRx = flipping ? flipRx : (interacting ? tRx : hasGyroTilt ? gyroTRx : tRx);
    var targetRy = flipping ? 0 : (interacting ? tRy : hasGyroTilt ? gyroTRy : tRy);
    var k = 1 - Math.pow(1 - (flipping ? 0.18 : LERP), dt / 16.667);
    cRx += (targetRx - cRx) * k; cRy += (targetRy - cRy) * k;
    var moving = Math.abs(targetRx - cRx) > 0.01 || Math.abs(targetRy - cRy) > 0.01;

    var lightRy = cRy, spinLocal = -1;
    if (sp.active) {
      var m = ((sp.angle % 360) + 360) % 360;
      if (m <= 90 || m >= 270) { var app = m <= 90 ? m : m - 360; spinLocal = (app + 90) / 180; lightRy = Math.max(-18, Math.min(18, app)); }
      else lightRy = 0;
    }
    // 縁の光
    var edge = [.5, .5, 0, 0];
    if (!(sp.active && spinLocal < 0)) {
      edge[0] = (-lightRy / 18 + 1) / 2;
      edge[1] = sp.active ? .34 : (-cRx / 12 + 1) / 2;
      edge[2] = Math.max(0, Math.min(1, (Math.abs(cRx) + Math.abs(lightRy) - 0.4) / 3));
    }
    // 枠（手前を明るく太く。基準は 0.15秒で移り変わる）
    var topI = Math.max(0, -cRx / 12), botI = Math.max(0, cRx / 12), leftI = Math.max(0, lightRy / 18), rightI = Math.max(0, -lightRy / 18);
    var tgtA = [.08 + topI * .32, .08 + rightI * .32, .08 + botI * .32, .08 + leftI * .32];
    var tot = (Math.abs(cRx) + Math.abs(lightRy)) / 30, thick = 2 + tot * 3.2, thin = Math.max(.5, 2 - tot);
    var tgtW = [cRx < -.5 ? thick : cRx > .5 ? thin : 2, lightRy < -.5 ? thick : lightRy > .5 ? thin : 2,
      cRx > .5 ? thick : cRx < -.5 ? thin : 2, lightRy > .5 ? thick : lightRy < -.5 ? thin : 2];
    var kb = 1 - Math.exp(-dt / 60);
    for (var i = 0; i < 4; i++) {
      edgeA[i] += (tgtA[i] - edgeA[i]) * kb; edgeW[i] += (tgtW[i] - edgeW[i]) * kb;
      if (Math.abs(tgtA[i] - edgeA[i]) > .002 || Math.abs(tgtW[i] - edgeW[i]) > .02) moving = true;
    }
    // 回転中は光の位置もカードの角度で動かす（基準の syncSpinLight）
    var hov = hovered, lmx = mx, lmy = my;
    if (sp.active) {
      var m2 = ((sp.angle % 360) + 360) % 360;
      var app2 = m2 <= 90 ? m2 : (m2 >= 270 ? m2 - 360 : null);
      if (app2 !== null) { hov = true; lmx = Math.max(0, Math.min(1, 0.5 + app2 / 36)); lmy = 0.34; }
    }
    // 時計（動きを減らす設定では、触っている間だけ進める＝基準と同じ）
    var animOk = !reduce || hov;
    if (animOk) { clockT += dt * 0.03; clockSec += dt / 1000; }
    if (!spinning) prismClock += reduce ? 0 : dt / 1000;
    // レア度ごとの光源
    var L = [.5, .5, 0, 0], L2 = [1.4, foilBright, 0, 0];
    var act = hov || hasGyro;
    if (rar === 1 || rar === 2) {
      L[2] = hov ? Math.atan2(lmy - .5, lmx - .5) : hasGyro ? Math.atan2(gyroY - .5, gyroX - .5) : clockT * 0.002;
      L2[0] = act ? 1.4 : 0.9;
    }
    if (rar === 2) {
      var kf = 1 - Math.pow(1 - .05, dt / 33.3);
      foilBright += ((hov ? 1 : .55) - foilBright) * kf;
      if (Math.abs((hov ? 1 : .55) - foilBright) > .003) moving = true;
      var smx = hov ? lmx : hasGyro ? gyroX : (.5 + Math.sin(clockT * .008) * .05);
      var smy = hov ? lmy : hasGyro ? gyroY : (.5 + Math.cos(clockT * .006) * .04);
      L2[1] = foilBright; L2[2] = smx * cardW + 100; L2[3] = smy * cardH + 100;
    }
    if (rar === 3) { L[0] = hov ? lmx : hasGyro ? gyroX : .5; L[1] = hov ? lmy : hasGyro ? gyroY : .5; L[3] = hov ? 1 : 0; }
    if (rar === 4) {
      if (hov) { L[0] = lmx; L[1] = lmy; } else if (hasGyro) { L[0] = gyroX; L[1] = gyroY; }
      else { var a4 = clockT * 0.003; L[0] = .5 + Math.sin(a4) * .4; L[1] = .5 + Math.cos(a4 * .7) * .3; }
    }
    if (rar >= 5) {
      L[0] = hov ? lmx : hasGyro ? gyroX : .5; L[1] = hov ? lmy : hasGyro ? gyroY : .5;
      L[2] = act ? Math.atan2(L[1] - .5, L[0] - .5) : clockT * 0.002;
    }
    // 虹の帯（基準：角度10秒で一周・左右の揺れ6秒で往復）
    var ang = (prismClock % 10) / 10 * 360;
    var dr = (prismClock % 12) / 6; dr = dr > 1 ? 2 - dr : dr; dr = EASE_IO(dr);
    var drift = -0.22 + 0.44 * dr;
    var Pr = [cRx / 12, cRy / 18, drift, (cRy / 18) * 40 + ang / 6];
    // 着地の演出
    var aura = null, flash = 0, sparkList = [], sc = 1;
    if (!reduce) {
      sc = popScale(now);
      if (col) {
        if (landT >= 0 && now - landT < 700) {
          var e = (now - landT) / 700;
          var op = e < .2 ? EASE_OUT(e / .2) : 1 - EASE_OUT((e - .2) / .8);
          aura = { op: op, sc: .9 + .3 * EASE_OUT(e) };
        } else if (spinning) {
          var m3 = ((sp.angle % 360) + 360) % 360;
          var bk = m3 > 90 && m3 < 270 ? Math.sin((m3 - 90) / 180 * Math.PI) : 0;
          if (!sp.wobble) aura = { op: bk * .55, sc: .85 + bk * .12 };
        }
        if (landT >= 0 && now - landT < 340) {
          var ef = (now - landT) / 340;
          flash = ef < .25 ? .28 * EASE_OUT(ef / .25) : .28 * (1 - EASE_OUT((ef - .25) / .75));
        }
        sparks.forEach(function (s) {
          var te = (now - landT) / s.dur; if (te < 0 || te >= 1) return;
          var p = EASE_SPARK(te), d = s.d0 + (s.d1 - s.d0) * p;
          sparkList.push({ x: Math.cos(s.a) * d, y: Math.sin(s.a) * d, sc: s.sc + (s.sc * .3 - s.sc) * p, op: p < .2 ? p / .2 : 1 - (p - .2) / .8 });
        });
      }
    }
    var gAng = spinning ? ((now - spinT0) % 2400) / 2400 * 360 : 0;
    return {
      rx: cRx, ry: cRy + (spinning ? state.angle : 0), scale: sc, moving: moving,
      L: L, L2: L2, Pr: Pr, prismOn: !document.body.classList.contains('fx-noprism'), edge: edge,
      glareLocal: glareLocal, glareOp: glareOp, glareBack: glareBack, glareAng: gAng / 360 * 112,
      aura: aura, flash: flash, sparks: sparkList
    };
  }
  var EASE_IO = bez(.42, 0, .58, 1);

  // ---------- ループ（静止中で入力も無ければ止める。光がゆっくり動くレア度は1秒30回まで） ----------
  var raf = 0, lastNow = 0, lastDraw = -1e9, running = false, lost = false, texDirty = true, layoutDirty = true, onScreen = true;
  var animated = rar >= 1 && !reduce;
  var slowFrames = [], downgraded = 0, wasActive = false;
  function wake() { if (!raf && running && !lost) raf = requestAnimationFrame(tick); }
  function tick(now) {
    raf = 0;
    if (!running || lost) return;
    var dt = lastNow ? Math.min(100, Math.max(0, now - lastNow)) : 16.7;
    lastNow = now;
    var view = compute(now, dt);
    var active = spinning || fxActive(now) || view.moving || inputDirty || texDirty || layoutDirty;
    var draw = onScreen && (active || (animated && now - lastDraw >= 30));
    if (draw) {
      if (layoutDirty) { var key0 = texKey(); if (!layout()) { schedule(); return; } layoutDirty = false; if (texKey() !== key0) texDirty = true; }
      else checkMoved();
      if (texDirty) { buildTextures(); texDirty = false; }
      render(now, view);
      if (active && wasActive && now - lastDraw < 250) watchSpeed(now - lastDraw);
      wasActive = active; lastDraw = now; inputDirty = false;
    }
    if (active || (animated && onScreen)) schedule();
    else lastNow = 0;
  }
  function schedule() { if (!raf) raf = requestAnimationFrame(tick); }
  // ページの中でカードの位置が端数ぶん動いたら（上に案内が入った等）、ピクセルの格子に合わせ直す
  function checkMoved() {
    var r = wrapRect(), px = r.left + window.pageXOffset, py = r.top + window.pageYOffset;
    if (Math.abs(px - lastPageX) > 0.01 || Math.abs(py - lastPageY) > 0.01) {
      var S = scale, fx = (px - lastPageX) * S, fy = (py - lastPageY) * S;
      if (Math.abs(fx - Math.round(fx)) > 0.01 || Math.abs(fy - Math.round(fy)) > 0.01) { layout(); texDirty = true; buildTextures(); texDirty = false; }
      else { lastPageX = px; lastPageY = py; }
    }
  }
  // 重い端末では細かさを1段落とす（1回だけ。行ったり来たりしない）
  // 1段目：3倍→2倍（平均24ms超）。2段目：2倍→1.5倍（平均30ms超＝1秒33コマ未満のときだけ）
  function watchSpeed(iv) {
    if (downgraded >= 2 || scale <= 1.5) return;
    slowFrames.push(iv); if (slowFrames.length > 40) slowFrames.shift();
    if (slowFrames.length === 40) {
      var avg = slowFrames.reduce(function (a, b) { return a + b; }, 0) / 40;
      if (scale > 2 && avg > 24) { downgraded = 1; scaleCap = 2; layoutDirty = true; slowFrames = []; info.downgraded = downgraded; }
      else if (scale <= 2 && avg > 30) { downgraded = 2; scaleCap = 1.5; layoutDirty = true; slowFrames = []; info.downgraded = downgraded; }
    }
  }

  window.__cardGLBench = function (n) {
    if (!running || lost) return null;
    var now = performance.now(), v = compute(now, 0);
    var px = new Uint8Array(4);
    render(now, v); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
    var t0 = performance.now();
    for (var i = 0; i < n; i++) render(now, v);
    gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);   // GPU が描き終わるまで待つ
    return (performance.now() - t0) / n;
  };

  // ---------- 起動 ----------
  function start() {
    try { initGL(); } catch (e) { info.errors.push(String(e)); teardown(); startDom('init-failed'); return; }
    if (!cv.parentNode) wrapper.appendChild(cv);
    bwBase = parseFloat(getComputedStyle(card).borderTopWidth) || 2;
    if (backEl) { var bc = rgba(getComputedStyle(backEl).borderTopColor); backBorder = [bc[0] / 255 * bc[3], bc[1] / 255 * bc[3], bc[2] / 255 * bc[3], bc[3]]; }
    running = true; layoutDirty = true; texDirty = true; inputDirty = true;
    wake();
  }
  function teardown() {
    running = false; if (raf) cancelAnimationFrame(raf); raf = 0;
    if (cv.parentNode) cv.parentNode.removeChild(cv);
  }
  function fallback(why) {
    teardown();
    var pend = settleCbs.splice(0);
    if (spinning) { spinning = false; state.active = false; }
    startDom(why);
    pend.forEach(function (f) { (window.whenCardSettled || function (g) { g(); })(f); });
  }
  // コンテキストが失われたら：戻るのを待つ（3秒戻らなければ元の画面）
  var lostTimer = 0;
  cv.addEventListener('webglcontextlost', function (e) {
    e.preventDefault(); lost = true; info.lost = (info.lost || 0) + 1;
    lostTimer = setTimeout(function () { fallback('context-lost'); }, 3000);
  });
  cv.addEventListener('webglcontextrestored', function () {
    clearTimeout(lostTimer); lost = false;
    try { initGL(); } catch (e) { info.errors.push('restore:' + e); fallback('restore-failed'); return; }
    layoutDirty = true; texDirty = true; inputDirty = true; wake();
  });

  // 大きさ・中身が変わったら絵を作り直す
  function markTex() { texDirty = true; wake(); }
  if (window.ResizeObserver) new ResizeObserver(function () { layoutDirty = true; wake(); }).observe(card);
  window.addEventListener('resize', function () { layoutDirty = true; wake(); });
  if (window.MutationObserver) {
    new MutationObserver(function (ms) {
      for (var i = 0; i < ms.length; i++) { var t = ms[i].target; if (t === cv) continue; markTex(); return; }
    }).observe(card, { attributes: true, childList: true, subtree: true, characterData: true, attributeFilter: ['style', 'src', 'class'] });
  }
  if (charImg) { charImg.addEventListener('load', markTex); charImg.addEventListener('error', markTex); }
  window.addEventListener('load', markTex);
  if (document.fonts && document.fonts.addEventListener) document.fonts.addEventListener('loadingdone', markTex);
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (es) {
      es.forEach(function (e) { onScreen = e.isIntersecting; }); if (onScreen) { inputDirty = true; wake(); }
    }, { rootMargin: '120px' }).observe(wrapper);
  }
  document.addEventListener('visibilitychange', function () { if (!document.hidden) { lastNow = 0; inputDirty = true; wake(); } });

  // 文字のフォントが届くのを少し待ってから最初の絵を出す（待ちすぎない）
  var started = false;
  function go() { if (started) return; started = true; start(); }
  fontsFor().then(function () { go(); markTex(); });
  setTimeout(go, 800);
})();
