// Originkit Liquid Glass Clock (adapted cleanly to Vanilla JS Canvas2D for TradingArcade Hero)
(function () {
  const host = document.getElementById("heroLiquidClock");
  if (!host) return;

  const canvas = document.createElement("canvas");
  canvas.className = "hero-clock-canvas";
  canvas.setAttribute("aria-label", "Interactive Liquid Glass Clock");
  host.appendChild(canvas);

  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const COLOR_CACHE = new Map();

  function parseColorRaw(raw) {
    let s = String(raw || "").trim();
    const v = /^var\(\s*--[^,]+,\s*(.+)\)$/.exec(s);
    if (v) s = v[1].trim();
    if (s[0] === "#") {
      const h = s.slice(1);
      const x = (a) => parseInt(a, 16);
      let r;
      let g;
      let b;
      let a = 255;
      if (h.length === 3 || h.length === 4) {
        r = x(h[0] + h[0]);
        g = x(h[1] + h[1]);
        b = x(h[2] + h[2]);
        if (h.length === 4) a = x(h[3] + h[3]);
      } else if (h.length === 6 || h.length === 8) {
        r = x(h.slice(0, 2));
        g = x(h.slice(2, 4));
        b = x(h.slice(4, 6));
        if (h.length === 8) a = x(h.slice(6, 8));
      } else {
        return null;
      }
      const out = [r / 255, g / 255, b / 255, a / 255];
      return out.every(Number.isFinite) ? out : null;
    }
    const m = /^(rgba?|hsla?)\(([^)]*)\)$/i.exec(s);
    if (!m) return null;
    const parts = m[2].split(/[\s,/]+/).filter(Boolean);
    if (parts.length < 3) return null;
    const toNum = (p, scale) => (p.endsWith("%") ? (parseFloat(p) / 100) * scale : parseFloat(p));
    const alpha = parts.length > 3 ? toNum(parts[3], 1) : 1;
    let rgb;
    if (m[1].toLowerCase().startsWith("rgb")) {
      rgb = [toNum(parts[0], 255) / 255, toNum(parts[1], 255) / 255, toNum(parts[2], 255) / 255];
    } else {
      const hh = (((parseFloat(parts[0]) % 360) + 360) % 360) / 360;
      const ss = toNum(parts[1], 1);
      const ll = toNum(parts[2], 1);
      const q = ll < 0.5 ? ll * (1 + ss) : ll + ss - ll * ss;
      const p = 2 * ll - q;
      const f = (t) => {
        const w = (t + 1) % 1;
        if (w < 1 / 6) return p + (q - p) * 6 * w;
        if (w < 1 / 2) return q;
        if (w < 2 / 3) return p + (q - p) * (2 / 3 - w) * 6;
        return p;
      };
      rgb = [f(hh + 1 / 3), f(hh), f(hh - 1 / 3)];
    }
    const out = [rgb[0], rgb[1], rgb[2], alpha];
    return out.every(Number.isFinite) ? out.map((c) => Math.min(1, Math.max(0, c))) : null;
  }

  function parseColor(input, fallback) {
    if (typeof input !== "string") return fallback;
    let hit = COLOR_CACHE.get(input);
    if (hit === undefined) {
      hit = parseColorRaw(input);
      COLOR_CACHE.set(input, hit);
    }
    return hit ?? fallback;
  }

  function roundRectPath(c, x, y, w, h, r) {
    c.beginPath();
    c.moveTo(x + r, y);
    c.arcTo(x + w, y, x + w, y + h, r);
    c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r);
    c.arcTo(x, y, x + w, y, r);
    c.closePath();
  }

  const CONFIG = {
    offsetX: 0,
    offsetY: 0,
    liquid: 56,
    markers: 12,
    timeMode: "current",
    speed: 52,
    color: "#1c2b36",
    accent: "#38bdf8",
    revolutionMs: 6700,
    sprintMs: 0,
    sprintDeg: 0,
    startAngle: 42,
    minuteAngle: 265,
    hourAngle: 82,
    minuteStep: 1,
    stepMs: 300,
    slosh: 50,
    liquidGlow: 100,
    swirl: 72,
    markerBase: 36,
    markerGlow: 28,
    trailMs: 1400,
    markerInner: 86,
    markerThick: 44,
    handInner: 17,
    minuteOuter: 74,
    minuteThick: 105,
    hourOuter: 56,
    hourThick: 100,
    needleLength: 87,
    needleTail: 21,
    needleWidth: 14,
    hubSize: 30,
    glassOpacity: 92,
    bubbles: 8,
    glassDark: "#05090D",
    rimColor: "#3D7598",
    specColor: "#7FB8D6",
    bubbleColor: "#CFE6F2",
    liquidDeep: "#0D6FC8",
    hover: 55,
  };

  const TAU = Math.PI * 2;
  const DEG = Math.PI / 180;
  const WHITE = [1, 1, 1, 1];

  const fract = (x) => x - Math.floor(x);
  const hash = (n) => fract(Math.sin(n * 127.1 + 311.7) * 43758.5453);
  const clamp01 = (x) => Math.max(0, Math.min(1, x));

  function rgba(c, a) {
    return `rgba(${Math.round(c[0] * 255)}, ${Math.round(c[1] * 255)}, ${Math.round(c[2] * 255)}, ${clamp01(a * c[3])})`;
  }

  function mixColor(a, b, t) {
    return [
      a[0] + (b[0] - a[0]) * t,
      a[1] + (b[1] - a[1]) * t,
      a[2] + (b[2] - a[2]) * t,
      a[3] + (b[3] - a[3]) * t,
    ];
  }

  function slug(s, span, from, to) {
    if (s >= span) return { u: to, a: 0 };
    const k = s / span;
    const a = Math.min(1, k / 0.12) * Math.min(1, (1 - k) / 0.2);
    return { u: from + (to - from) * k, a: clamp01(a) };
  }

  function glassTube(c, x0, x1, th, g, glow, deep, blobs, lit, seed, nBub, phase, swirl) {
    const len = x1 - x0;
    const r = th / 2;
    if (len <= 0 || th <= 0) return;
    const rr = Math.min(r, len / 2);

    roundRectPath(c, x0, -r, len, th, rr);
    const body = c.createLinearGradient(0, -r, 0, r);
    body.addColorStop(0, rgba(g.body, g.opacity));
    body.addColorStop(0.3, rgba(g.dark, g.opacity));
    body.addColorStop(0.7, rgba(g.dark, g.opacity));
    body.addColorStop(1, rgba(g.body, g.opacity));
    c.fillStyle = body;
    c.fill();

    c.save();
    roundRectPath(c, x0, -r, len, th, rr);
    c.clip();
    if (lit > 0.002) {
      c.globalCompositeOperation = "lighter";
      const core = mixColor(glow, WHITE, 0.55);
      for (let bi = 0; bi < blobs.length; bi++) {
        const b = blobs[bi];
        if (b.len <= 0.005 || b.a <= 0.002) continue;
        const center = x0 + b.u * len;
        const hl = Math.max(1, (b.len * len) / 2);
        const a = Math.min(1, b.a * lit);
        const gr = c.createLinearGradient(center - hl, 0, center + hl, 0);
        gr.addColorStop(0, rgba(deep, 0));
        gr.addColorStop(0.2, rgba(deep, a * 0.8));
        gr.addColorStop(0.5, rgba(glow, a));
        gr.addColorStop(0.8, rgba(deep, a * 0.8));
        gr.addColorStop(1, rgba(deep, 0));
        c.fillStyle = gr;
        c.fillRect(center - hl, -r, hl * 2, th);

        if (swirl > 0.01 && b.len > 0.08) {
          for (let k = 0; k < 5; k++) {
            const hs = seed * 13 + bi * 5.1 + k * 3.7;
            const sx =
              center +
              (hash(hs) - 0.5) * hl * 1.5 +
              Math.sin(phase * 3 + k * 1.9) * hl * 0.12;
            const sw = hl * (0.18 + 0.25 * hash(hs + 1.3));
            const sh = th * (0.18 + 0.22 * hash(hs + 2.9));
            const sy =
              (hash(hs + 4.1) - 0.5) * th * 0.35 + Math.cos(phase * 2 + k) * th * 0.05;
            const fall = 1 - Math.min(1, Math.abs(sx - center) / (hl * 1.05));
            const aa = a * fall * swirl;
            if (aa < 0.01) continue;
            c.save();
            c.translate(sx, sy);
            c.scale(Math.max(0.5, sw), Math.max(0.5, sh));
            const rg = c.createRadialGradient(0, 0, 0, 0, 0, 1);
            rg.addColorStop(0, rgba(core, aa));
            rg.addColorStop(0.45, rgba(glow, aa * 0.7));
            rg.addColorStop(1, rgba(glow, 0));
            c.fillStyle = rg;
            c.beginPath();
            c.arc(0, 0, 1, 0, TAU);
            c.fill();
            c.restore();
          }
        }
      }
      c.globalCompositeOperation = "source-over";
      const shade = c.createLinearGradient(0, -r, 0, r);
      shade.addColorStop(0, rgba(g.dark, 0.5));
      shade.addColorStop(0.25, rgba(g.dark, 0));
      shade.addColorStop(0.72, rgba(g.dark, 0));
      shade.addColorStop(1, rgba(g.dark, 0.55));
      c.fillStyle = shade;
      c.fillRect(x0, -r, len, th);
    }

    c.lineCap = "round";
    for (let i = 0; i < nBub; i++) {
      const s = seed * 31 + i * 7.13;
      const u = 0.08 + 0.84 * fract(hash(s) + 0.01 * Math.sin(phase + i * 1.7));
      const bx = x0 + u * len;
      const by = (hash(s + 3.1) - 0.5) * th * 0.5;
      const l = th * (0.12 + 0.2 * hash(s + 5.3));
      const ang = (hash(s + 7.7) - 0.5) * 1.2;
      c.beginPath();
      c.moveTo(bx - (Math.cos(ang) * l) / 2, by - (Math.sin(ang) * l) / 2);
      c.lineTo(bx + (Math.cos(ang) * l) / 2, by + (Math.sin(ang) * l) / 2);
      c.lineWidth = Math.max(0.6, th * 0.05);
      c.strokeStyle = rgba(g.bubble, 0.6);
      c.stroke();
    }
    c.restore();

    roundRectPath(c, x0, -r, len, th, rr);
    c.lineWidth = Math.max(1, th * 0.08);
    c.strokeStyle = rgba(g.rim, 0.95);
    c.stroke();

    c.lineCap = "round";
    if (len > th * 1.2) {
      c.beginPath();
      c.moveTo(x0 + r * 0.9, -r * 0.55);
      c.lineTo(x1 - r * 0.9, -r * 0.55);
      c.lineWidth = Math.max(0.75, th * 0.06);
      c.strokeStyle = rgba(g.spec, 0.55);
      c.stroke();
      c.beginPath();
      c.moveTo(x0 + r, r * 0.6);
      c.lineTo(x1 - r, r * 0.6);
      c.lineWidth = Math.max(0.6, th * 0.05);
      c.strokeStyle = rgba(g.spec, 0.3);
      c.stroke();
    }

    const hot = mixColor(g.spec, WHITE, 0.6);
    c.fillStyle = rgba(hot, 0.85);
    c.beginPath();
    c.arc(x1 - r * 0.8, -r * 0.4, Math.max(0.6, th * 0.07), 0, TAU);
    c.fill();
  }

  const stage = {
    ctx,
    W: 0,
    H: 0,
    dpr: 1,
    pointer: { x: 0, y: 0, over: 0, down: false },
  };

  const fx = {
    last: -1,
    leanM: 0,
    leanH: 0,
    press: 0,
    boost: 0,
  };

  const resize = () => {
    stage.W = host.offsetWidth;
    stage.H = host.offsetHeight;
    stage.dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.max(1, Math.round(stage.W * stage.dpr));
    canvas.height = Math.max(1, Math.round(stage.H * stage.dpr));
  };

  const ro = new ResizeObserver(resize);
  ro.observe(host);
  resize();

  let pointerInside = false;
  const onPointerMove = (e) => {
    stage.pointer.x = e.offsetX;
    stage.pointer.y = e.offsetY;
    pointerInside = true;
  };
  const onPointerLeave = () => {
    pointerInside = false;
    stage.pointer.down = false;
  };
  const onPointerDown = () => {
    stage.pointer.down = true;
  };
  const onPointerUp = () => {
    stage.pointer.down = false;
  };

  canvas.addEventListener("pointermove", onPointerMove);
  canvas.addEventListener("pointerenter", onPointerMove);
  canvas.addEventListener("pointerleave", onPointerLeave);
  canvas.addEventListener("pointerdown", onPointerDown);
  window.addEventListener("pointerup", onPointerUp);
  window.addEventListener("pointercancel", onPointerUp);

  function drawFrame(clock) {
    const c = stage.ctx;
    const W = stage.W;
    const H = stage.H;
    if (!W || !H) return;

    const now = typeof performance !== "undefined" ? performance.now() : 0;
    const rdt = fx.last < 0 ? 0 : Math.min(0.05, Math.max(0, (now - fx.last) / 1000));
    fx.last = now;
    const ease = 1 - Math.exp(-6 * rdt);
    const hk = Math.max(0, CONFIG.hover) / 50;

    const size = Math.max(180, Math.min(W, H) * 0.92);
    const R = size / 2;
    const cx = W / 2 + (CONFIG.offsetX / 100) * W;
    const oy = H / 2 + (CONFIG.offsetY / 100) * H;

    const d = new Date();
    const dayS = d.getHours() * 3600 + d.getMinutes() * 60 + d.getSeconds() + d.getMilliseconds() / 1000;
    const clockTime = dayS;

    const T = Math.max(1, CONFIG.revolutionMs / 1000);
    const tau = clockTime % 60;
    const needleDeg = ((tau * 6) % 360 + 360) % 360;
    const phase = (TAU * clock) / T;
    const cyc = fract(clock / T);

    const stepS = Math.max(0.01, CONFIG.stepMs / 1000);
    const e = 1 - Math.pow(1 - Math.min(1, tau / stepS), 3);
    const sloshK = (CONFIG.slosh / 100) * 0.3 * Math.sin(tau * 9) * Math.exp(-tau * 3.2);
    const minDeg = 6 * (Math.floor(clockTime / 60) - 1 + e);
    const hourDeg = (clockTime / 120) % 360;
    const slosh = sloshK;

    const pt = stage.pointer;
    const pover = pt.over * hk;
    const dx = pt.x - cx;
    const dy = pt.y - oy;
    const proj = (deg) => {
      const a = deg * DEG;
      return Math.max(-1, Math.min(1, (dx * Math.sin(a) - dy * Math.cos(a)) / Math.max(1, R)));
    };

    fx.leanM += (proj(minDeg) * 0.15 * pover - fx.leanM) * ease;
    fx.leanH += (proj(hourDeg) * 0.15 * pover - fx.leanH) * ease;
    fx.press += ((pt.down ? 1 : 0) * hk - fx.press) * ease;

    const na = needleDeg * DEG;
    const nLen = (R * CONFIG.needleLength) / 100;
    const nTail = (R * CONFIG.needleTail) / 100;
    const along = Math.max(-nTail, Math.min(nLen, dx * Math.sin(na) - dy * Math.cos(na)));
    const near = Math.max(
      0,
      1 - Math.hypot(dx - along * Math.sin(na), dy + along * Math.cos(na)) / Math.max(1, 0.3 * R)
    );
    fx.boost += (near * pover - fx.boost) * ease;

    const glass = {
      body: parseColor(CONFIG.color, [0.11, 0.169, 0.212, 1]),
      dark: parseColor(CONFIG.glassDark, [0.02, 0.035, 0.051, 1]),
      rim: parseColor(CONFIG.rimColor, [0.239, 0.459, 0.596, 1]),
      spec: parseColor(CONFIG.specColor, [0.498, 0.722, 0.839, 1]),
      bubble: parseColor(CONFIG.bubbleColor, [0.812, 0.902, 0.949, 1]),
      opacity: clamp01(CONFIG.glassOpacity / 100),
    };
    const glow = parseColor(CONFIG.accent, [0.275, 0.784, 1, 1]);
    const deep = parseColor(CONFIG.liquidDeep, [0.051, 0.435, 0.784, 1]);
    const L = Math.max(0, Math.min(100, CONFIG.liquid)) / 50;
    const swirl = clamp01(CONFIG.swirl / 100);
    const pressLift = 1 + 0.35 * fx.press;
    const handLit = clamp01(CONFIG.liquidGlow / 100) * pressLift;

    const count = Math.max(1, Math.min(60, Math.round(CONFIG.markers)));
    const mIn = (R * CONFIG.markerInner) / 100;
    const mTh = (R * CONFIG.markerThick) / 1000;
    const trail = Math.max(0.05, CONFIG.trailMs / 1000);
    const mBase = clamp01(CONFIG.markerBase / 100);
    const mGlow = clamp01(CONFIG.markerGlow / 100);
    const avgOmega = 6;

    for (let i = 0; i < count; i++) {
      const deg = (i * 360) / count;
      const age = ((((needleDeg - deg) % 360) + 360) % 360) / avgOmega;
      const a = deg * DEG;
      const mid = (mIn + R) / 2;
      const pd = Math.max(
        0,
        1 - Math.hypot(dx - Math.sin(a) * mid, dy + Math.cos(a) * mid) / Math.max(1, 0.35 * R)
      );
      const lit = mBase + mGlow * Math.exp(-age / trail) + 0.35 * pd * pover;
      c.save();
      c.translate(cx, oy);
      c.rotate(a - Math.PI / 2);
      glassTube(c, mIn, R, mTh, glass, glow, deep, [{ u: 0.5, len: 1.1, a: 1 }], lit, i + 1, 1, phase, 0);
      c.restore();
    }

    const hIn = (R * CONFIG.handInner) / 100;
    c.lineCap = "round";
    for (const deg of [hourDeg, minDeg]) {
      c.save();
      c.translate(cx, oy);
      c.rotate(deg * DEG - Math.PI / 2);
      c.beginPath();
      c.moveTo(0, 0);
      c.lineTo(hIn + 1, 0);
      c.lineWidth = Math.max(1, R * 0.009);
      c.strokeStyle = rgba(glass.rim, 0.95);
      c.stroke();
      c.restore();
    }

    const hs = fract(2 * (cyc - 0.66));
    const h1 = slug(hs, 0.6, -0.1, 1.0);
    const h2 = slug(fract(hs - 0.3), 0.6, -0.1, 1.0);
    const hourBlobs = [
      { u: h1.u + fx.leanH + slosh * 0.6, len: 0.55 * L, a: h1.a },
      { u: h2.u + fx.leanH * 0.5, len: 0.35 * L, a: h2.a * 0.45 },
      { u: 0.5, len: 1.1 * Math.min(1, L), a: 0.08 },
    ];
    c.save();
    c.translate(cx, oy);
    c.rotate(hourDeg * DEG - Math.PI / 2);
    glassTube(
      c,
      hIn,
      (R * CONFIG.hourOuter) / 100,
      (R * CONFIG.hourThick) / 1000,
      glass,
      glow,
      deep,
      hourBlobs,
      handLit,
      101,
      Math.round(CONFIG.bubbles * 0.6),
      phase,
      swirl
    );
    c.restore();

    const ms = fract(cyc - 0.66);
    const m1 = slug(ms, 0.8, -0.05, 0.97);
    const m2 = slug(fract(ms - 0.28), 0.8, -0.05, 0.97);
    const minuteBlobs = [
      { u: m1.u + fx.leanM + slosh, len: 0.45 * L, a: m1.a },
      { u: m2.u + fx.leanM * 0.6 + slosh * 0.5, len: 0.3 * L, a: m2.a * 0.45 },
      { u: 0.5, len: 1.1 * Math.min(1, L), a: 0.08 },
    ];
    c.save();
    c.translate(cx, oy);
    c.rotate(minDeg * DEG - Math.PI / 2);
    glassTube(
      c,
      hIn,
      (R * CONFIG.minuteOuter) / 100,
      (R * CONFIG.minuteThick) / 1000,
      glass,
      glow,
      deep,
      minuteBlobs,
      handLit,
      202,
      Math.round(CONFIG.bubbles),
      phase,
      swirl
    );
    c.restore();

    const nw = Math.max(1, (R * CONFIG.needleWidth) / 1000);
    const hr = Math.max(2, (R * CONFIG.hubSize) / 1000);
    c.save();
    c.translate(cx, oy);
    c.rotate(na - Math.PI / 2);
    if (fx.boost > 0.01) {
      c.shadowColor = rgba(glow, 0.7 * Math.min(1, fx.boost));
      c.shadowBlur = 14 * fx.boost;
    }
    const ng = c.createLinearGradient(-nTail, 0, nLen, 0);
    ng.addColorStop(0, rgba(glass.rim, 1));
    ng.addColorStop(1, rgba(mixColor(glass.spec, glow, Math.min(1, 0.25 + fx.boost)), 1));
    c.beginPath();
    c.moveTo(-nTail, -nw * 0.3);
    c.lineTo(0, -nw * 0.55);
    c.lineTo(nLen, -nw * 0.18);
    c.lineTo(nLen, nw * 0.18);
    c.lineTo(0, nw * 0.55);
    c.lineTo(-nTail, nw * 0.3);
    c.closePath();
    c.fillStyle = ng;
    c.fill();
    c.shadowBlur = 0;
    c.shadowColor = "transparent";

    c.beginPath();
    c.moveTo(-nTail * 0.9, -nw * 0.2);
    c.lineTo(nLen * 0.98, -nw * 0.08);
    c.lineWidth = Math.max(0.5, nw * 0.2);
    c.strokeStyle = rgba(mixColor(glass.spec, WHITE, 0.3), 0.6);
    c.stroke();

    c.beginPath();
    c.moveTo(hr * 2.4, 0);
    c.quadraticCurveTo(hr * 0.9, -hr, 0, -hr);
    c.arc(0, 0, hr, -Math.PI / 2, Math.PI / 2, true);
    c.quadraticCurveTo(hr * 0.9, hr, hr * 2.4, 0);
    c.closePath();
    const hg = c.createRadialGradient(-hr * 0.35, -hr * 0.35, hr * 0.1, 0, 0, hr * 1.4);
    hg.addColorStop(0, rgba(glass.spec, 1));
    hg.addColorStop(0.5, rgba(glass.body, 1));
    hg.addColorStop(1, rgba(glass.dark, 1));
    c.fillStyle = hg;
    c.fill();
    c.lineWidth = Math.max(1, hr * 0.15);
    c.strokeStyle = rgba(glass.rim, 1);
    c.stroke();

    c.fillStyle = rgba(mixColor(glass.spec, WHITE, 0.5), 0.8);
    c.beginPath();
    c.arc(-hr * 0.3, -hr * 0.35, Math.max(0.6, hr * 0.22), 0, TAU);
    c.fill();
    c.restore();
  }

  const reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let clock = 0;
  let raf = 0;
  let last = -1;
  let visible = true;

  const frame = (now) => {
    if (!visible) {
      raf = 0;
      return;
    }
    raf = requestAnimationFrame(frame);
    const dt = last < 0 ? 0 : Math.min((now - last) / 1000, 1 / 20);
    stage.pointer.over += ((pointerInside ? 1 : 0) - stage.pointer.over) * (1 - Math.exp(-8 * dt));
    last = now;
    const rate = (CONFIG.speed / 50) * (reduced ? 0.25 : 1);
    clock += dt * rate;
    ctx.setTransform(stage.dpr, 0, 0, stage.dpr, 0, 0);
    ctx.clearRect(0, 0, stage.W, stage.H);
    drawFrame(clock);
  };

  const io = new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    if (visible && !raf) {
      last = -1;
      raf = requestAnimationFrame(frame);
    }
  });
  io.observe(host);

  frame(performance.now());
})();
