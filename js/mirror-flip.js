// Mirror Flip Carousel — Originkit (adapted to vanilla WebGL2 for Inside the Arcade)
(function () {
  const root = document.getElementById("arcadeMirrorRoot");
  const captionBox = document.getElementById("arcadeMirrorCaption");
  if (!root) return;

  const SLIDES = [
    {
      src: "img/1.jpg",
      badge: "CLASSROOM",
      title: "Inside TradingArcade",
      desc: "The TradingArcade learning environment, from our existing website.",
      linkText: "Discover the academy",
      href: "https://tradingarcade.in/about-us/",
      external: true,
    },
    {
      src: "img/trading-bg.jpg",
      badge: "CLASSROOM",
      title: "Practical learning, together",
      desc: "A glimpse into the classroom experience.",
      linkText: "Meet the community",
      href: "#contact",
      external: false,
    },
    {
      src: "img/program-2.jpg",
      badge: "LIVE SESSIONS",
      title: "Live Desk & Chart Walkthrough",
      desc: "Real-time market structure breakdowns, order-flow reading, and interactive student Q&A.",
      linkText: "Watch session clip",
      href: "#inside-arcade",
      videoSrc: "video/13b13b24fa57e21b61524cfda2f613fb_720w.mp4",
    },
    {
      src: "img/program-4.jpg",
      badge: "MARKET DESK",
      title: "Live Market Analysis",
      desc: "Real-time chart walkthroughs, risk frameworks, and disciplined execution.",
      linkText: "Explore our courses",
      href: "#courses",
      external: false,
    },
  ];

  const TW = 808;
  const TH = 1024;
  const REF_ASPECT = 1200 / 800;

  const CFG = {
    scale: 102,
    speed: 19,
    autoplay: true,
    interval: 3700,
    curve: 65,
    rounded: 9,
    loop: true,
    hover: 0,
    hoverTilt: 0,
    tilt: 1,
    cardAspect: 76,
    slotGap: 116,
    sideScale: 82,
    camera: 270,
    offsetY: 6,
    flareX: 10,
    flarePower: 3,
    fadeStart: 156,
    fadeEnd: 198,
    fringe: 32,
    smear: 20,
    chroma: 20,
    settleMs: 800,
    bounce: 0,
    stepsPerBurst: 1,
    stepGapMs: 680,
    startDelayMs: 600,
    throwMs: 150,
    dragPx: 35,
  };

  const VS = `#version 300 es
in vec2 aLocal;
uniform vec2 uCardSize;
uniform float uMargin;
uniform float uYaw;
uniform float uPitch;
uniform float uRoll;
uniform vec3 uOffset;
uniform float uCam;
uniform float uAspect;
uniform float uFit;
uniform float uCurve;
uniform float uCurveX;
uniform float uPow;
out vec2 vLocal;
out float vEdge;
void main() {
  vec2 l = aLocal * (uCardSize + vec2(2.0 * uMargin));
  vLocal = l;
  vec3 p = vec3(l, 0.0);
  float cr = cos(uRoll), sr = sin(uRoll);
  p.xy = vec2(cr * p.x - sr * p.y, sr * p.x + cr * p.y);
  float cp = cos(uPitch), sp = sin(uPitch);
  p = vec3(p.x, cp * p.y - sp * p.z, sp * p.y + cp * p.z);
  float cy = cos(uYaw), sy = sin(uYaw);
  p = vec3(cy * p.x + sy * p.z, p.y, -sy * p.x + cy * p.z);
  p += uOffset;
  float s = uCam / max(uCam - p.z, 0.05);
  vec2 n = vec2(p.x * s / max(uAspect, 0.01), p.y * s);
  float e = pow(abs(n.x), uPow);
  n.y *= 1.0 + uCurve * e;
  n.x *= 1.0 + uCurveX * e;
  vEdge = uCurve * e;
  gl_Position = vec4(n.x, n.y * uFit, 0.0, 1.0);
}`;

  const FS = `#version 300 es
precision highp float;
in vec2 vLocal;
in float vEdge;
uniform sampler2D uTex;
uniform vec2 uCardSize;
uniform float uRadius;
uniform float uFringe;
uniform float uSmear;
uniform float uChroma;
uniform float uAlpha;
out vec4 outColor;
float sdr(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b + vec2(r);
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}
void main() {
  vec2 hb = uCardSize * 0.5;
  float r = min(uRadius, min(hb.x, hb.y));
  float d = sdr(vLocal, hb, r);
  float aa = max(fwidth(d), 1e-4);
  float f = uFringe * vEdge;
  float a0 = 1.0 - smoothstep(-aa, aa, d);
  float a2 = 1.0 - smoothstep(-aa, aa, d - 2.0 * f);
  if (a2 <= 0.001) discard;
  vec2 uv = vec2(vLocal.x / max(uCardSize.x, 1e-4) + 0.5, 0.5 - vLocal.y / max(uCardSize.y, 1e-4));
  if (!gl_FrontFacing) uv.x = 1.0 - uv.x;
  float sm = uSmear * vEdge;
  float ca = uChroma * vEdge;
  vec3 c = vec3(0.0);
  for (int i = 0; i < 5; i++) {
    float o = (float(i) / 4.0 - 0.5) * sm;
    c.r += texture(uTex, uv + vec2(o + ca, 0.0)).r;
    c.g += texture(uTex, uv + vec2(o, 0.0)).g;
    c.b += texture(uTex, uv + vec2(o - ca, 0.0)).b;
  }
  c /= 5.0;
  outColor = vec4(c * a0 * uAlpha, a0 * uAlpha);
}`;

  const canvas = document.createElement("canvas");
  canvas.className = "mfc-canvas";
  root.appendChild(canvas);

  // Build right-aligned prev/next controls dock (no dots)
  const dock = document.createElement("div");
  dock.className = "mfc-dock";

  const prevBtn = document.createElement("button");
  prevBtn.type = "button";
  prevBtn.className = "mfc-arrow";
  prevBtn.dataset.arrow = "prev";
  prevBtn.setAttribute("aria-label", "Previous slide");
  prevBtn.innerHTML = `<svg width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M10 3 L5 8 L10 13" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

  const nextBtn = document.createElement("button");
  nextBtn.type = "button";
  nextBtn.className = "mfc-arrow";
  nextBtn.dataset.arrow = "next";
  nextBtn.setAttribute("aria-label", "Next slide");
  nextBtn.innerHTML = `<svg width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M6 3 L11 8 L6 13" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

  dock.appendChild(prevBtn);
  dock.appendChild(nextBtn);
  root.appendChild(dock);

  prevBtn.addEventListener("click", () => go(-1));
  nextBtn.addEventListener("click", () => go(1));

  // WebGL2 Setup
  let gl = null;
  let prog = null;
  let vao = null;
  let U = {};
  let idxCount = 0;
  let aniso = null;
  const textures = [];

  try {
    gl = canvas.getContext("webgl2", { alpha: true, premultipliedAlpha: true, antialias: true });
    if (!gl) throw new Error("WebGL2 unavailable");

    const compile = (type, src) => {
      const sh = gl.createShader(type);
      gl.shaderSource(sh, src);
      gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(sh) || "shader");
      return sh;
    };

    const vs = compile(gl.VERTEX_SHADER, VS);
    const fs = compile(gl.FRAGMENT_SHADER, FS);
    prog = gl.createProgram();
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog) || "link");
    gl.deleteShader(vs);
    gl.deleteShader(fs);

    [
      "uCardSize", "uMargin", "uYaw", "uPitch", "uRoll", "uOffset", "uCam", "uAspect", "uFit",
      "uCurve", "uCurveX", "uPow", "uTex", "uRadius", "uFringe", "uSmear", "uChroma", "uAlpha",
    ].forEach((n) => {
      U[n] = gl.getUniformLocation(prog, n);
    });

    const GX = 48;
    const GY = 56;
    const verts = new Float32Array((GX + 1) * (GY + 1) * 2);
    let k = 0;
    for (let j = 0; j <= GY; j++) {
      for (let i = 0; i <= GX; i++) {
        verts[k++] = i / GX - 0.5;
        verts[k++] = j / GY - 0.5;
      }
    }

    const idx = new Uint16Array(GX * GY * 6);
    k = 0;
    for (let j = 0; j < GY; j++) {
      for (let i = 0; i < GX; i++) {
        const a = j * (GX + 1) + i;
        const b = a + 1;
        const c = a + GX + 1;
        const d = c + 1;
        idx[k++] = a;
        idx[k++] = b;
        idx[k++] = c;
        idx[k++] = b;
        idx[k++] = d;
        idx[k++] = c;
      }
    }
    idxCount = idx.length;

    vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    const vbo = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
    gl.bufferData(gl.ARRAY_BUFFER, verts, gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, "aLocal");
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    const ibo = gl.createBuffer();
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ibo);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, idx, gl.STATIC_DRAW);
    gl.bindVertexArray(null);
    aniso = gl.getExtension("EXT_texture_filter_anisotropic");
  } catch (err) {
    console.warn("MirrorFlipCarousel:", err);
    return;
  }

  // Offscreen texture painting
  const off = document.createElement("canvas");
  off.width = TW;
  off.height = TH;
  const octx = off.getContext("2d");

  const pics = new Map();
  let dirty = true;

  function getPic(src) {
    let entry = pics.get(src);
    if (!entry) {
      const img = new Image();
      entry = { img, state: 0 };
      img.onload = () => {
        entry.state = 1;
        dirty = true;
      };
      img.onerror = () => {
        entry.state = 2;
        dirty = true;
      };
      pics.set(src, entry);
      img.src = src;
    }
    return entry.state === 1 ? entry.img : null;
  }

  function paintSlide(slide, pic) {
    octx.save();
    octx.clearRect(0, 0, TW, TH);

    const gBg = octx.createLinearGradient(0, 0, 0, TH);
    gBg.addColorStop(0, "#07192c");
    gBg.addColorStop(1, "#04101d");
    octx.fillStyle = gBg;
    octx.fillRect(0, 0, TW, TH);

    if (pic) {
      const iw = pic.naturalWidth || 1;
      const ih = pic.naturalHeight || iw;
      const sc = Math.max(TW / iw, TH / ih);
      const w = iw * sc;
      const h = ih * sc;
      octx.drawImage(pic, (TW - w) / 2, (TH - h) * 0.5, w, h);
    }

    // Subtle dark bottom gradient for crisp label readability
    const shade = octx.createLinearGradient(0, TH * 0.45, 0, TH);
    shade.addColorStop(0, "rgba(4, 14, 26, 0.05)");
    shade.addColorStop(1, "rgba(4, 14, 26, 0.88)");
    octx.fillStyle = shade;
    octx.fillRect(0, 0, TW, TH);

    // Top-left category pill
    const padX = 48;
    octx.font = '600 26px "Poppins", sans-serif';
    const badgeW = octx.measureText(slide.badge).width + 40;
    octx.fillStyle = "rgba(6, 24, 42, 0.88)";
    octx.beginPath();
    octx.roundRect(padX, 46, badgeW, 48, 12);
    octx.fill();
    octx.strokeStyle = "rgba(56, 189, 248, 0.55)";
    octx.lineWidth = 2;
    octx.stroke();

    octx.fillStyle = "#bae6fd";
    octx.textBaseline = "middle";
    octx.fillText(slide.badge, padX + 20, 71);

    // Bottom title & subtle border
    octx.fillStyle = "#ffffff";
    octx.font = '700 48px "Poppins", sans-serif';
    octx.textBaseline = "alphabetic";
    octx.fillText(slide.title, padX, TH - 54, TW - padX * 2);

    if (slide.videoSrc) {
      octx.save();
      octx.fillStyle = "rgba(56, 189, 248, 0.92)";
      octx.beginPath();
      octx.arc(TW - padX - 28, 70, 30, 0, Math.PI * 2);
      octx.fill();
      octx.fillStyle = "#04101d";
      octx.beginPath();
      octx.moveTo(TW - padX - 36, 56);
      octx.lineTo(TW - padX - 14, 70);
      octx.lineTo(TW - padX - 36, 84);
      octx.closePath();
      octx.fill();
      octx.restore();
    }

    octx.strokeStyle = "rgba(148, 163, 184, 0.22)";
    octx.lineWidth = 3;
    octx.strokeRect(1.5, 1.5, TW - 3, TH - 3);

    octx.restore();
  }

  function bake() {
    const N = SLIDES.length;
    while (textures.length < N) {
      const t = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      if (aniso) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, 8);
      textures.push(t);
    }
    for (let i = 0; i < N; i++) {
      const pic = getPic(SLIDES[i].src);
      paintSlide(SLIDES[i], pic);
      gl.bindTexture(gl.TEXTURE_2D, textures[i]);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, off);
      gl.generateMipmap(gl.TEXTURE_2D);
    }
    dirty = false;
  }

  // Caption sync + video modal trigger
  const s = {
    t: 0,
    pos: 0,
    vel: 0,
    target: 0,
    stepIn: 0,
    nextAt: CFG.startDelayMs / 1000,
    dragging: false,
    dragX: 0,
    dragStart: 0,
    dragMoved: 0,
    lastMoveT: 0,
    hx: 0,
    hy: 0,
    tx: 0,
    ty: 0,
    over: 0,
    overT: 0,
    card: -1,
    cw: root.offsetWidth || 960,
    ch: root.offsetHeight || 560,
    geo: null,
  };

  function updateCaption(idx) {
    const slide = SLIDES[idx];
    if (!slide) return;

    if (!captionBox) return;
    const badgeEl = captionBox.querySelector("[data-mfc-badge]");
    const titleEl = captionBox.querySelector("[data-mfc-title]");
    const descEl = captionBox.querySelector("[data-mfc-desc]");
    const linkEl = captionBox.querySelector("[data-mfc-link]");

    if (badgeEl) badgeEl.textContent = slide.badge;
    if (titleEl) titleEl.textContent = slide.title;
    if (descEl) descEl.textContent = slide.desc;
    if (linkEl) {
      linkEl.querySelector("span").textContent = slide.linkText;
      linkEl.href = slide.href;
      if (slide.external) {
        linkEl.target = "_blank";
        linkEl.rel = "noopener noreferrer";
      } else {
        linkEl.removeAttribute("target");
        linkEl.removeAttribute("rel");
      }
      linkEl.dataset.videoSrc = slide.videoSrc || "";
    }
  }

  // Inline video modal for the Client Video slide
  const modal = document.getElementById("arcadeVideoModal");
  const modalVideo = document.getElementById("arcadeModalVideo");
  const modalClose = document.getElementById("arcadeModalClose");

  function openVideoModal(src) {
    if (!modal || !modalVideo || !src) return;
    const modalEmpty = document.getElementById("arcadeModalEmpty");
    if (modalEmpty) modalEmpty.hidden = true;
    modalVideo.hidden = false;
    modalVideo.src = src;
    modal.classList.add("is-open");
    modalVideo.play().catch(() => {});
  }

  function closeVideoModal() {
    if (!modal || !modalVideo) return;
    modalVideo.pause();
    modal.classList.remove("is-open");
  }

  if (modalClose) modalClose.addEventListener("click", closeVideoModal);
  if (modal) {
    modal.addEventListener("click", (e) => {
      if (e.target === modal) closeVideoModal();
    });
  }
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && modal?.classList.contains("is-open")) {
      closeVideoModal();
    }
  });

  if (captionBox) {
    const linkEl = captionBox.querySelector("[data-mfc-link]");
    if (linkEl) {
      linkEl.addEventListener("click", (e) => {
        const vSrc = linkEl.dataset.videoSrc;
        if (vSrc) {
          e.preventDefault();
          openVideoModal(vSrc);
        }
      });
    }
  }

  function go(dir) {
    s.target = Math.round(s.target) + dir;
    s.stepIn = 0;
    s.nextAt = s.t + CFG.interval / 1000;
  }

  function goTo(j) {
    const N = SLIDES.length;
    const cur = Math.round(s.target);
    for (let k = 0; k < N; k++) {
      for (const d of k ? [k, -k] : [0]) {
        if ((((cur + d) % N) + N) % N === j) {
          go(d);
          return;
        }
      }
    }
  }

  // No hover tilt or hover pause when cursor moves over cards

  function cardAt(clientX, clientY) {
    const g = s.geo;
    if (!g) return 0;
    const r = canvas.getBoundingClientRect();
    if (!r.width || !r.height) return 0;
    const nx = ((clientX - r.left) / r.width) * 2 - 1;
    const ny = (1 - ((clientY - r.top) / r.height) * 2) / g.fit;
    const bend = (x) => x * (1 + g.curveX * Math.pow(Math.abs(x), g.pow));
    let hit = 0;
    let best = Infinity;
    for (const item of g.slots) {
      const k = g.cam / Math.max(g.cam - item.z, 0.05);
      const cx = (item.cx * g.slot * k) / g.aspect;
      const hw = ((g.cardW / 2) * k) / g.aspect;
      const x0 = bend(cx - hw);
      const x1 = bend(cx + hw);
      const cy = g.offY * k;
      const hh = (g.cardH / 2) * k * (1 + g.curve * Math.pow(Math.max(Math.abs(x0), Math.abs(x1)), g.pow));
      if (nx < Math.min(x0, x1) || nx > Math.max(x0, x1) || Math.abs(ny - cy) > hh) continue;
      if (Math.abs(item.d) < best) {
        best = Math.abs(item.d);
        hit = item.d;
      }
    }
    return Math.abs(hit) < 0.5 ? 0 : Math.round(hit);
  }

  function onWindowMove(e) {
    if (!s.dragging) return;
    const per = Math.max(40, (root.offsetWidth || 1) * (CFG.dragPx / 100));
    const dx = e.clientX - s.dragX;
    s.dragMoved = Math.max(s.dragMoved, Math.abs(dx));
    const np = s.dragStart - dx / per;
    const now = performance.now();
    const dts = Math.max(1, now - s.lastMoveT) / 1000;
    const v = (np - s.pos) / dts;
    s.vel = s.vel * 0.5 + v * 0.5;
    s.pos = np;
    s.lastMoveT = now;
  }

  function onWindowUp(e) {
    window.removeEventListener("pointermove", onWindowMove);
    window.removeEventListener("pointerup", onWindowUp);
    window.removeEventListener("pointercancel", onWindowUp);
    if (!s.dragging) return;
    s.dragging = false;
    root.style.cursor = "default";
    if (performance.now() - s.lastMoveT > 120) s.vel = 0;
    s.vel = Math.max(-8, Math.min(8, s.vel));

    if (s.dragMoved < 4) {
      const offset = e.type === "pointerup" ? cardAt(e.clientX, e.clientY) : 0;
      if (offset === 0) {
        const curSlide = SLIDES[((Math.round(s.pos) % SLIDES.length) + SLIDES.length) % SLIDES.length];
        if (curSlide?.videoSrc) openVideoModal(curSlide.videoSrc);
      } else {
        s.target = Math.round(s.pos) + offset;
      }
    } else {
      const base = Math.round(s.dragStart);
      const proj = Math.round(s.pos + s.vel * (CFG.throwMs / 1000));
      s.target = Math.max(base - 2, Math.min(base + 2, proj));
    }

    s.stepIn = 0;
    s.nextAt = s.t + CFG.interval / 1000;
  }

  root.addEventListener("pointerdown", (e) => {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    if (e.target.closest("[data-arrow], [data-pager]")) return;
    s.dragging = true;
    s.dragX = e.clientX;
    s.dragStart = s.pos;
    s.dragMoved = 0;
    s.vel = 0;
    s.lastMoveT = performance.now();
    root.style.cursor = "default";
    window.addEventListener("pointermove", onWindowMove);
    window.addEventListener("pointerup", onWindowUp);
    window.addEventListener("pointercancel", onWindowUp);
  });

  root.addEventListener("keydown", (e) => {
    if (e.key === "ArrowRight") {
      e.preventDefault();
      go(1);
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      go(-1);
    }
  });

  const ro = new ResizeObserver(() => {
    s.cw = root.offsetWidth;
    s.ch = root.offsetHeight;
  });
  ro.observe(root);

  const mq = window.matchMedia?.("(prefers-reduced-motion: reduce)");
  let visible = true;
  let raf = 0;
  let last = -1;

  function tick(now) {
    if (!visible) {
      raf = 0;
      return;
    }
    raf = requestAnimationFrame(tick);
    const dt = last < 0 ? 0 : Math.min((now - last) / 1000, 1 / 20);
    last = now;

    const reduced = !!mq?.matches;
    const sp = CFG.speed / 50;
    s.t += dt * sp;

    if (CFG.autoplay && !reduced && sp > 0 && !s.dragging) {
      if (s.t >= s.nextAt) {
        s.target = Math.round(s.target) + 1;
        s.nextAt = s.t + CFG.interval / 1000;
      }
    }

    if (!s.dragging) {
      if (reduced || sp <= 0) {
        s.pos = s.target;
        s.vel = 0;
      } else {
        const omega = Math.min(40, (5.8 / Math.max(0.05, CFG.settleMs / 1000)) * sp);
        const zeta = 1;
        const nSteps = 4;
        const h = dt / nSteps;
        for (let i = 0; i < nSteps; i++) {
          const acc = -omega * omega * (s.pos - s.target) - 2 * zeta * omega * s.vel;
          s.vel += acc * h;
          s.pos += s.vel * h;
        }
      }
    }

    const N = Math.max(4, textures.length || SLIDES.length);
    if (!s.dragging && Math.abs(s.pos - s.target) < 1e-4 && Math.abs(s.vel) < 1e-4) {
      const k = Math.floor(s.target / N) * N;
      s.target -= k;
      s.pos = s.target;
      s.vel = 0;
      s.dragStart -= k;
    }

    const at = ((Math.round(s.dragging ? s.pos : s.target) % N) + N) % N;
    if (at !== s.card) {
      s.card = at;
      updateCaption(at);
    }

    const ek = 1 - Math.exp(-dt * 6);
    s.over += (s.overT - s.over) * ek;
    s.hx += (s.tx * s.overT - s.hx) * ek;
    s.hy += (s.ty * s.overT - s.hy) * ek;

    if (dirty) bake();

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const cw = Math.max(1, s.cw || root.offsetWidth);
    const ch = Math.max(1, s.ch || root.offsetHeight);
    const W = Math.round(cw * dpr);
    const Hh = Math.round(ch * dpr);
    if (canvas.width !== W || canvas.height !== Hh) {
      canvas.width = W;
      canvas.height = Hh;
    }

    gl.viewport(0, 0, W, Hh);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.useProgram(prog);
    gl.bindVertexArray(vao);

    const cardH = (1.34 * CFG.scale) / 100;
    const cardW = (cardH * CFG.cardAspect) / 100;
    const slot = (cardW * CFG.slotGap) / 100;
    const cam = CFG.camera / 100;
    const zBack = cam * (100 / CFG.sideScale - 1);
    const curveAmt = CFG.curve / 80;
    const deg = Math.PI / 180;
    const hoverK = (CFG.hover / 50) * s.over;

    const targetAspect = cw >= 768 ? 2.05 : 1.35;
    const stageAspect = Math.max(cw / ch, targetAspect);
    const stageFit = Math.min(1, (cw / ch) / (cw >= 768 ? 1.68 : REF_ASPECT));

    gl.uniform2f(U.uCardSize, cardW, cardH);
    gl.uniform1f(U.uMargin, 0.12);
    gl.uniform1f(U.uCam, cam);
    gl.uniform1f(U.uAspect, stageAspect);
    gl.uniform1f(U.uFit, stageFit);
    gl.uniform1f(U.uCurve, curveAmt);
    gl.uniform1f(U.uCurveX, (CFG.flareX / 100) * (curveAmt / 0.75));
    gl.uniform1f(U.uPow, CFG.flarePower);
    gl.uniform1i(U.uTex, 0);
    gl.uniform1f(U.uRadius, ((CFG.rounded / 100) * Math.min(cardW, cardH)) / 2);
    gl.uniform1f(U.uFringe, CFG.fringe / 1000);
    gl.uniform1f(U.uSmear, (CFG.smear / 100) * 0.3);
    gl.uniform1f(U.uChroma, (CFG.chroma / 100) * 0.04);
    gl.activeTexture(gl.TEXTURE0);

    const fs0 = CFG.fadeStart / 100;
    const fs1 = CFG.fadeEnd / 100;
    const order = [];
    for (let i = 0; i < textures.length; i++) {
      let d = (((i - s.pos) % N) + N) % N;
      if (d >= 2.5) d -= N;
      const cx = d - 0.5;
      if (Math.abs(cx) < fs1) {
        const z = -zBack * Math.abs(cx) * 0.65 + Math.max(0, 1 - Math.abs(d)) * 0.14;
        order.push({ i, d, cx, z });
      }
    }

    s.geo = {
      slots: order.filter((o) => Math.abs(o.cx) < fs0 + (fs1 - fs0) * 0.5),
      slot,
      cam,
      zBack,
      cardW,
      cardH,
      aspect: stageAspect,
      fit: stageFit,
      offY: (CFG.offsetY / 100) * 2,
      curve: curveAmt,
      curveX: (CFG.flareX / 100) * (curveAmt / 0.75),
      pow: CFG.flarePower,
    };

    order.sort((x, y) => Math.abs(y.cx) - Math.abs(x.cx) || Math.abs(y.d) - Math.abs(x.d));
    for (const { i, d, cx, z } of order) {
      const ad = Math.abs(d);
      const acx = Math.abs(cx);
      const t = Math.min(1, Math.max(0, (acx - fs0) / (fs1 - fs0)));
      const alpha = 1 - t * t * (3 - 2 * t);
      const wH = Math.max(0, 1 - ad * 0.35) * hoverK;
      gl.uniform1f(U.uYaw, d * Math.PI + s.hx * CFG.hoverTilt * deg * wH);
      gl.uniform1f(U.uPitch, s.hy * CFG.hoverTilt * deg * wH);
      gl.uniform1f(U.uRoll, CFG.tilt * deg);
      gl.uniform3f(U.uOffset, cx * slot, (CFG.offsetY / 100) * 2, z);
      gl.uniform1f(U.uAlpha, alpha);
      gl.bindTexture(gl.TEXTURE_2D, textures[i]);
      gl.drawElements(gl.TRIANGLES, idxCount, gl.UNSIGNED_SHORT, 0);
    }

    gl.bindVertexArray(null);
  }

  const io = new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    if (visible && !raf) {
      last = -1;
      raf = requestAnimationFrame(tick);
    }
  });
  io.observe(root);

  updateCaption(0);
  raf = requestAnimationFrame(tick);
})();
