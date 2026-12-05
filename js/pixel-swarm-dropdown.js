/* =========================================================
   TradingArcade - Originkit Pixel Swarm Dropdown (Vanilla JS)
   Adapted from originkit/ui/pixel-swarm-dropdown.tsx
   ========================================================= */

(function () {
  "use strict";

  const DEFAULTS = {
    openMs: 535,
    closeMs: 435,
    stagger: 35,
    jitter: 10,
    spread: 54,
    arc: 150,
    shade: 30,
    density: 51,
    cellSize: 3,
    cellGap: 0,
    hover: 50,
    menuRadius: 10,
    rowPitch: 42,
    pad: 8,
    menuWidth: 224,
    canvasPadX: 28,
    canvasPadTop: 10,
    canvasPadBottom: 24,
    // Colors tuned for TradingArcade dark glass navbar
    menuColor: "rgba(8, 16, 30, 0.96)",
    menuBorder: "rgba(59, 130, 246, 0.28)",
    hoverColor: "rgba(59, 130, 246, 0.16)",
    rowColor: "#cbd5e1",
    valueColor: "#ffffff",
  };

  const OPTION_PALETTE = [
    "#38BDF8", // Technical Analysis
    "#8B6FE0", // Options Trading
    "#2F7AD3", // Algorithmic Trading
    "#65C542", // Live Mentorship
  ];

  const DEFAULT_FAMILY =
    'Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';

  const HEX = Array.from({ length: 256 }, (_, i) => i.toString(16).padStart(2, "0"));
  const clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
  const byte = (v) => HEX[v <= 0 ? 0 : v >= 255 ? 255 : v | 0];
  const hexRGBA = (r, g, b, a) =>
    "#" + byte(r) + byte(g) + byte(b) + byte(Math.round(clamp01(a) * 255));
  const lerp = (a, b, t) => a + (b - a) * t;
  const smooth = (a, b, x) => {
    const t = clamp01((x - a) / (b - a));
    return t * t * (3 - 2 * t);
  };

  function parseColor(input, fallback) {
    if (typeof input !== "string") return fallback;
    const s = input.trim();
    if (s === "transparent") return [0, 0, 0, 0];
    if (s[0] === "#") {
      let h = s.slice(1);
      if (h.length === 3 || h.length === 4) {
        h = h
          .split("")
          .map((c) => c + c)
          .join("");
      }
      if (h.length === 6 || h.length === 8) {
        const n = parseInt(h.slice(0, 6), 16);
        const a = h.length === 8 ? parseInt(h.slice(6, 8), 16) / 255 : 1;
        if (!Number.isNaN(n)) {
          return [(n >> 16) & 255, (n >> 8) & 255, n & 255, a];
        }
      }
      return fallback;
    }
    const m = s.match(/rgba?\(([^)]+)\)/);
    if (m) {
      const p = m[1]
        .split(/[\s,/]+/)
        .filter(Boolean)
        .map(parseFloat);
      return [
        p[0] || 0,
        p[1] || 0,
        p[2] || 0,
        p.length > 3 && !Number.isNaN(p[3]) ? p[3] : 1,
      ];
    }
    return fallback;
  }

  function bezierEase(x1, y1, x2, y2) {
    const bx = (t) =>
      3 * (1 - t) * (1 - t) * t * x1 + 3 * (1 - t) * t * t * x2 + t * t * t;
    const by = (t) =>
      3 * (1 - t) * (1 - t) * t * y1 + 3 * (1 - t) * t * t * y2 + t * t * t;
    const N = 256;
    const lut = new Float32Array(N + 1);
    for (let i = 0; i <= N; i++) {
      const x = i / N;
      let lo = 0;
      let hi = 1;
      for (let k = 0; k < 22; k++) {
        const mid = (lo + hi) / 2;
        if (bx(mid) < x) lo = mid;
        else hi = mid;
      }
      lut[i] = by((lo + hi) / 2);
    }
    return (x) => {
      if (x <= 0) return 0;
      if (x >= 1) return 1;
      const k = x * N;
      const i = k | 0;
      return lut[i] + (lut[i + 1] - lut[i]) * (k - i);
    };
  }

  // Originkit exact curves: ease-in-out on open, ease-out on close
  const OPEN_EASE = bezierEase(0.03, 0.15, 0.7, 1);
  const CLOSE_EASE = bezierEase(0.5, 0, 0.45, 0.86);

  function mulberry32(a) {
    return () => {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function rrPath(c, x, y, w, h, r) {
    const rr = Math.max(0, Math.min(r, w / 2, h / 2));
    c.beginPath();
    c.moveTo(x + rr, y);
    c.lineTo(x + w - rr, y);
    c.arcTo(x + w, y, x + w, y + rr, rr);
    c.lineTo(x + w, y + h - rr);
    c.arcTo(x + w, y + h, x + w - rr, y + h, rr);
    c.lineTo(x + rr, y + h);
    c.arcTo(x, y + h, x, y + h - rr, rr);
    c.lineTo(x, y + rr);
    c.arcTo(x, y, x + rr, y, rr);
    c.closePath();
  }

  function initPixelSwarmDropdown() {
    const dropdown = document.getElementById("courseDropdown");
    const trigger = dropdown ? dropdown.querySelector(".dropdown-trigger") : null;
    const wrap = document.getElementById("courseSwarmWrap");
    const canvas = document.getElementById("courseSwarmCanvas");
    const menuLinks = dropdown ? Array.from(dropdown.querySelectorAll(".dropdown-link")) : [];

    if (!dropdown || !trigger || !wrap || !canvas || menuLinks.length === 0) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const opts = menuLinks.map((link, idx) => ({
      label: (link.textContent || `Course ${idx + 1}`).trim(),
      href: link.getAttribute("href") || "#courses",
      rgb: parseColor(link.dataset.color || OPTION_PALETTE[idx % OPTION_PALETTE.length], [
        56, 189, 248, 1,
      ]),
    }));

    const mq = window.matchMedia ? window.matchMedia("(prefers-reduced-motion: reduce)") : null;
    let reduced = !!(mq && mq.matches);
    mq?.addEventListener?.("change", () => {
      reduced = !!mq.matches;
    });

    const isDesktop = () => window.innerWidth > 900;

    // Geometry: canvas includes generous side/bottom margin so the swarm bow and pointer repel don't clip
    const n = opts.length;
    const mw = DEFAULTS.menuWidth;
    const pad = DEFAULTS.pad;
    const pitch = DEFAULTS.rowPitch;
    const mh = pad * 2 + n * pitch;
    const mx = DEFAULTS.canvasPadX;
    const my = DEFAULTS.canvasPadTop;
    const W = mw + DEFAULTS.canvasPadX * 2;
    const H = my + mh + DEFAULTS.canvasPadBottom;

    let dpr = Math.min(2, window.devicePixelRatio || 1);

    const sizeCanvas = () => {
      dpr = Math.min(2, window.devicePixelRatio || 1);
      wrap.style.width = `${W}px`;
      wrap.style.height = `${H}px`;
      wrap.style.left = `${-DEFAULTS.canvasPadX}px`;
      canvas.style.width = `${W}px`;
      canvas.style.height = `${H}px`;
      canvas.width = Math.max(1, Math.round(W * dpr));
      canvas.height = Math.max(1, Math.round(H * dpr));
    };
    sizeCanvas();

    const menuCv = document.createElement("canvas");
    const mctx = menuCv.getContext("2d", { willReadFrequently: true });

    const S = {
      phase: "closed", // "closed" | "opening" | "open" | "closing"
      t: 0,
      sel: 0,
      closeHover: -1,
      vibe: opts[0].rgb,
      cells: [],
      csx: 3,
      csy: 3,
      buildKey: "",
      seed: 1,
      request: null,
      triggerX: mx,
      triggerW: 90,
      triggerH: 34,
    };

    const ptr = { x: 0, y: 0, inside: false, over: 0 };

    const updateTriggerMetrics = () => {
      const tw = trigger.offsetWidth || 84;
      const th = trigger.offsetHeight || 34;
      S.triggerX = mx;
      S.triggerW = tw;
      S.triggerH = th;
    };
    updateTriggerMetrics();

    const rowAt = (x, y) => {
      if (x < mx || x > mx + mw || y < my || y > my + mh) return -1;
      const r = Math.floor((y - my - pad) / pitch);
      return r >= 0 && r < n ? r : -1;
    };

    let menuKey = "";
    let fontGen = 0;
    document.fonts?.addEventListener?.("loadingdone", () => {
      fontGen++;
      menuKey = "";
    });

    const drawMenu = (sel, hov) => {
      const w = Math.max(1, Math.round(mw * dpr));
      const h = Math.max(1, Math.round(mh * dpr));
      const key = `${w}|${h}|${dpr}|${sel}|${hov}|${fontGen}`;
      if (key === menuKey) return;
      menuKey = key;

      if (menuCv.width !== w || menuCv.height !== h) {
        menuCv.width = w;
        menuCv.height = h;
      }

      mctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      mctx.clearRect(0, 0, mw, mh);

      // Card surface & border
      rrPath(mctx, 0.5, 0.5, mw - 1, mh - 1, DEFAULTS.menuRadius);
      mctx.fillStyle = DEFAULTS.menuColor;
      mctx.fill();
      mctx.lineWidth = 1;
      mctx.strokeStyle = DEFAULTS.menuBorder;
      mctx.stroke();

      // Active/hover highlight row
      if (hov >= 0 && hov < n) {
        rrPath(mctx, 6, pad + hov * pitch + 2, mw - 12, pitch - 4, 7);
        mctx.fillStyle = DEFAULTS.hoverColor;
        mctx.fill();
      }

      mctx.textBaseline = "middle";
      mctx.font = `500 13.5px ${DEFAULT_FAMILY}`;

      for (let i = 0; i < n; i++) {
        const y = pad + (i + 0.5) * pitch;
        const isHot = i === hov;
        const isSel = i === sel;
        mctx.fillStyle = isHot || isSel ? DEFAULTS.valueColor : DEFAULTS.rowColor;
        mctx.fillText(opts[i].label, 18, y);

        // Accent indicator dot/check for hovered or selected row
        if (isHot || isSel) {
          const [ar, ag, ab] = opts[i].rgb;
          const cx = mw - 20;
          if (isSel && !isHot) {
            mctx.beginPath();
            mctx.moveTo(cx - 4.5, y);
            mctx.lineTo(cx - 1.5, y + 3);
            mctx.lineTo(cx + 4.5, y - 3.5);
            mctx.lineWidth = 1.75;
            mctx.lineCap = "round";
            mctx.lineJoin = "round";
            mctx.strokeStyle = `rgb(${ar | 0}, ${ag | 0}, ${ab | 0})`;
            mctx.stroke();
          } else {
            mctx.beginPath();
            mctx.arc(cx, y, 3.2, 0, Math.PI * 2);
            mctx.fillStyle = `rgb(${ar | 0}, ${ag | 0}, ${ab | 0})`;
            mctx.fill();
          }
        }
      }
    };

    const blitMenu = () => {
      ctx.save();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.drawImage(menuCv, Math.round(mx * dpr), Math.round(my * dpr));
      ctx.restore();
    };

    const cellKey = () => `${mw},${mh},${DEFAULTS.cellSize},${dpr}`;

    const buildCells = () => {
      const cs = Math.max(2, Math.round(DEFAULTS.cellSize));
      const cols = Math.max(1, Math.round(mw / cs));
      const rows = Math.max(1, Math.round(mh / cs));
      const csx = mw / cols;
      const csy = mh / rows;
      const MW = menuCv.width;
      const MH = menuCv.height;

      let data;
      try {
        data = mctx.getImageData(0, 0, MW, MH).data;
      } catch {
        data = new Uint8ClampedArray(MW * MH * 4);
      }

      const rand = mulberry32(S.seed * 7919);
      const sh = DEFAULTS.shade / 100;
      const dens = clamp01(DEFAULTS.density / 100);
      const [vr, vg, vb] = S.vibe;
      const cells = [];

      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const hx = c * csx;
          const hy = r * csy;
          const cw = csx;
          const ch = csy;
          let sr = 0;
          let sg = 0;
          let sb = 0;
          let sa = 0;

          for (let j = 0; j < 4; j++) {
            for (let i = 0; i < 4; i++) {
              const px = Math.min(MW - 1, Math.floor((hx + ((i + 0.5) * cw) / 4) * dpr));
              const py = Math.min(MH - 1, Math.floor((hy + ((j + 0.5) * ch) / 4) * dpr));
              const o = (py * MW + px) * 4;
              const al = data[o + 3];
              sr += data[o] * al;
              sg += data[o + 1] * al;
              sb += data[o + 2] * al;
              sa += al;
            }
          }

          const cf = (c + 0.5) / cols;
          const rf = (r + 0.5) / rows;
          const s = Math.max(-1, Math.min(1, (rand() - 0.5) * 2 * sh + (0.5 - cf) * sh * 0.6));
          const to = s > 0 ? 255 : 0;
          const k = Math.abs(s);

          cells.push({
            hx,
            hy,
            cw,
            ch,
            cf,
            rf,
            r1: rand(),
            r2: rand(),
            r3: rand(),
            r4: rand(),
            dn: rand() < dens ? 1 : 0.35,
            aa: sa / (16 * 255),
            ar: sa > 0 ? sr / sa : 0,
            ag: sa > 0 ? sg / sa : 0,
            ab: sa > 0 ? sb / sa : 0,
            sr: vr + (to - vr) * k,
            sg: vg + (to - vg) * k,
            sb: vb + (to - vb) * k,
          });
        }
      }

      S.cells = cells;
      S.csx = csx;
      S.csy = csy;
      S.buildKey = cellKey();
    };

    const syncUIState = () => {
      const active = S.phase === "opening" || S.phase === "open";
      const visible = S.phase !== "closed";
      dropdown.classList.toggle("swarm-open", active);
      wrap.classList.toggle("is-active", visible);
      wrap.classList.toggle("is-interactive", active);
      wrap.setAttribute("aria-hidden", String(!visible));
      trigger.setAttribute("aria-expanded", String(active));
    };

    let raf = 0;
    let last = -1;

    const startLoop = () => {
      if (!raf) {
        last = -1;
        raf = requestAnimationFrame(frame);
      }
    };

    const frame = (now) => {
      const dt = last < 0 ? 0 : Math.min(0.1, (now - last) / 1000);
      last = now;

      const openD = reduced ? 0 : DEFAULTS.openMs / 1000;
      const closeD = reduced ? 0 : DEFAULTS.closeMs / 1000;

      ptr.over += ((ptr.inside ? 1 : 0) - ptr.over) * (1 - Math.exp(-dt * 8));
      S.t += dt;

      if (S.phase === "opening" && S.t >= openD) {
        S.phase = "open";
        S.t = 0;
      }
      if (S.phase === "closing" && S.t >= closeD) {
        S.phase = "closed";
        S.t = 0;
      }

      // Process queued open/close transitions smoothly
      if (S.request && (S.request.kind === "open" ? S.phase === "closed" : S.phase === "open")) {
        const req = S.request;
        S.request = null;

        if (req.kind === "open" && S.phase === "closed") {
          updateTriggerMetrics();
          S.vibe = opts[S.sel].rgb;
          S.t = 0;
          if (openD > 0) {
            S.seed++;
            drawMenu(S.sel, -1);
            buildCells();
            S.phase = "opening";
          } else {
            S.phase = "open";
          }
        } else if (req.kind === "close" && S.phase === "open") {
          const target = Math.max(0, Math.min(n - 1, req.target ?? S.sel));
          S.sel = target;
          S.closeHover = target;
          S.vibe = opts[target].rgb;
          S.t = 0;
          if (closeD > 0) {
            S.seed++;
            drawMenu(S.sel, target);
            buildCells();
            S.phase = "closing";
          } else {
            S.phase = "closed";
          }
        }
      }

      syncUIState();

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);

      if (S.phase === "closed" && !S.request) {
        raf = 0;
        return;
      }

      // Determine active hovered row
      let hov = -1;
      if (S.phase === "open") {
        hov = ptr.inside ? rowAt(ptr.x, ptr.y) : -1;
        if (hov >= 0) S.vibe = opts[hov].rgb;
      } else if (S.phase === "closing") {
        hov = S.closeHover;
      }

      if (S.phase !== "closed") {
        drawMenu(S.sel, hov);
      }
      if ((S.phase === "opening" || S.phase === "closing") && S.buildKey !== cellKey()) {
        buildCells();
      }

      // Solid backing + drop shadow fade in as cells settle, and lift away first on close
      const openness =
        S.phase === "open"
          ? 1
          : S.phase === "opening"
            ? smooth(0.7, 1, S.t / Math.max(0.001, openD))
            : S.phase === "closing"
              ? 1 - smooth(0, 0.3, S.t / Math.max(0.001, closeD))
              : 0;

      if (openness > 0.001) {
        ctx.save();
        ctx.globalAlpha = openness;
        ctx.shadowColor = `rgba(0, 0, 0, ${(0.5 * openness).toFixed(3)})`;
        ctx.shadowBlur = 24;
        ctx.shadowOffsetY = 10;
        rrPath(ctx, mx, my, mw, mh, DEFAULTS.menuRadius);
        ctx.fillStyle = DEFAULTS.menuColor;
        ctx.fill();
        ctx.restore();
      }

      if (S.phase === "open") {
        blitMenu();
      } else if (S.phase === "opening" || S.phase === "closing") {
        const opening = S.phase === "opening";
        const D = opening ? openD : closeD;
        const gx = S.csx;
        const gy = S.csy;
        const stag = clamp01(DEFAULTS.stagger / 100);
        const jit = clamp01(DEFAULTS.jitter / 100);
        const fl = Math.max(D * 0.15, D * (1 - stag - jit));
        const gap = Math.max(0, DEFAULTS.cellGap);
        const cxm = mx + mw / 2;
        const appear = opening ? Math.min(1, S.t / 0.06) : 1;
        const hoverK = DEFAULTS.hover / 50;
        const push = hoverK * 0.035 * W * ptr.over;
        const sig2 = 2 * 48 * 48;
        const spread = DEFAULTS.spread / 100;
        const arc = DEFAULTS.arc / 100;
        const originY = 2;

        const progress = (c) => {
          const delay = (opening ? c.rf : 1 - c.rf) * stag * D + c.r1 * jit * D;
          return D > 0 ? clamp01((S.t - delay) / fl) : 1;
        };

        // Merged horizontal runs of landed cells -> single clipped blitMenu call
        ctx.save();
        ctx.beginPath();
        let runY = 0;
        let runH = 0;
        let runX0 = 0;
        let runX1 = 0;
        let runs = 0;
        const flush = () => {
          if (runX1 <= runX0 || runH <= 0) return;
          ctx.rect(mx + runX0, my + runY, runX1 - runX0, runH);
          runs++;
        };
        for (let i = 0; i < S.cells.length; i++) {
          const c = S.cells[i];
          const p = progress(c);
          if (opening ? p < 1 : p > 0) continue;
          const x0 = Math.round(c.hx);
          const y0 = Math.round(c.hy);
          const x1 = Math.round(c.hx + c.cw);
          if (runX1 > runX0 && y0 === runY && x0 === runX1) {
            runX1 = x1;
            continue;
          }
          flush();
          runY = y0;
          runH = Math.round(c.hy + c.ch) - y0;
          runX0 = x0;
          runX1 = x1;
        }
        flush();
        if (runs > 0) {
          ctx.clip();
          blitMenu();
        }
        ctx.restore();

        // Draw flying pixel swarm cells
        for (let i = 0; i < S.cells.length; i++) {
          const c = S.cells[i];
          const p = progress(c);
          if (opening ? p >= 1 : p <= 0) continue;
          if (!opening && p >= 1) continue;
          if (c.aa < 0.18) continue;

          const hxA = mx + c.hx;
          const hyA = my + c.hy;
          let x;
          let y;
          let r;
          let g;
          let b;
          let a;
          let s = 1;

          if (opening) {
            const e = OPEN_EASE(p);
            const sx = cxm + (hxA + gx / 2 - cxm) * spread + (c.r3 - 0.5) * 14 - gx / 2;
            const sy = originY + c.r2 * 10;
            const side =
              Math.max(-1, Math.min(1, (hxA + gx / 2 - cxm) / (mw / 2))) * c.r4 * 10;
            x = sx + (hxA - sx) * e + side * Math.sin(Math.PI * e);
            y = sy + (hyA - sy) * e;
            const k = smooth(0.55, 1, p);
            r = lerp(c.sr, c.ar, k);
            g = lerp(c.sg, c.ag, k);
            b = lerp(c.sb, c.ab, k);
            a = lerp(c.dn, c.aa, k) * appear;
          } else {
            const e = CLOSE_EASE(p);
            const tx = S.triggerX + ((c.hx + gx / 2) / mw) * S.triggerW - gx / 2 + (c.r3 - 0.5) * 6;
            const ty = originY + c.r2 * 8 - gy / 2;
            const qx = lerp(hxA, tx, 0.55) + (c.r3 - 0.5) * 28;
            const qy = Math.max(0, originY - 8 * arc * (0.2 + 0.8 * c.r4));
            const m = 1 - e;
            x = m * m * hxA + 2 * e * m * qx + e * e * tx;
            y = m * m * hyA + 2 * e * m * qy + e * e * ty;
            const k = smooth(0, 0.2, p);
            r = lerp(c.ar, c.sr, k);
            g = lerp(c.ag, c.sg, k);
            b = lerp(c.ab, c.sb, k);
            a = lerp(c.aa, c.dn, k);
            const fade = 1 - smooth(0.72, 1, p);
            s = 0.3 + 0.7 * fade;
            a *= fade;
          }

          if (push > 0.01) {
            const dx = x - ptr.x;
            const dy = y - ptr.y;
            const d2 = dx * dx + dy * dy + 1;
            const f = (push * Math.exp(-d2 / sig2)) / Math.sqrt(d2);
            x += dx * f;
            y += dy * f;
          }

          if (!opening) y = Math.max(y, 0);

          x = mx + Math.round((x - mx) / gx) * gx;
          y = my + Math.round((y - my) / gy) * gy;
          const w = Math.max(1, gx * s - gap);
          const h = Math.max(1, gy * s - gap);
          const x0 = Math.round(x + (gx - w) / 2);
          const y0 = Math.round(y + (gy - h) / 2);
          ctx.fillStyle = hexRGBA(r, g, b, a);
          ctx.fillRect(
            x0,
            y0,
            Math.round(x + (gx + w) / 2) - x0,
            Math.round(y + (gy + h) / 2) - y0
          );
        }
      }

      raf = requestAnimationFrame(frame);
    };

    const requestOpen = () => {
      if (!isDesktop()) return;
      if (S.phase === "open" && (!S.request || S.request.kind === "open")) return;
      S.request = { kind: "open" };
      startLoop();
    };

    const requestClose = (targetIdx) => {
      if (!isDesktop()) return;
      if (S.phase === "closed" && !S.request) return;
      S.request = { kind: "close", target: targetIdx };
      startLoop();
    };

    // Navigate smoothly to selected course anchor (or fallback to #courses)
    const navigateToOption = (idx) => {
      const opt = opts[idx];
      if (!opt) return;
      const target =
        document.querySelector(opt.href) || document.getElementById("courses");
      if (target) {
        const header = document.getElementById("siteHeader");
        const offset = header ? header.offsetHeight + 16 : 80;
        const top = target.getBoundingClientRect().top + window.scrollY - offset;
        window.scrollTo({ top: Math.max(0, top), behavior: "smooth" });
      }
    };

    // Desktop hover opens & closes Pixel Swarm
    dropdown.addEventListener("mouseenter", () => {
      if (isDesktop()) requestOpen();
    });

    dropdown.addEventListener("mouseleave", () => {
      ptr.inside = false;
      if (isDesktop()) requestClose(S.sel);
    });

    // Desktop click on COURSE trigger toggles Pixel Swarm
    trigger.addEventListener("click", (event) => {
      if (!isDesktop()) return;
      event.stopPropagation();
      if (S.phase === "closed" || S.phase === "closing") {
        requestOpen();
      } else {
        requestClose(S.sel);
      }
    });

    // Canvas pointer hover & click handling
    canvas.addEventListener("pointermove", (event) => {
      const rect = canvas.getBoundingClientRect();
      ptr.x = event.clientX - rect.left;
      ptr.y = event.clientY - rect.top;
      ptr.inside = true;
      const hot =
        (S.phase === "open" || S.phase === "opening") && rowAt(ptr.x, ptr.y) >= 0;
      canvas.style.cursor = hot ? "pointer" : "default";
    });

    canvas.addEventListener("pointerleave", () => {
      ptr.inside = false;
      canvas.style.cursor = "default";
    });

    canvas.addEventListener("pointerdown", (event) => {
      if (!isDesktop()) return;
      event.stopPropagation();
      const rect = canvas.getBoundingClientRect();
      ptr.x = event.clientX - rect.left;
      ptr.y = event.clientY - rect.top;
      const r = rowAt(ptr.x, ptr.y);
      if (r >= 0) {
        requestClose(r);
        navigateToOption(r);
      }
    });

    document.addEventListener("click", (event) => {
      if (isDesktop() && !dropdown.contains(event.target)) {
        requestClose(S.sel);
      }
    });

    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && isDesktop()) {
        requestClose(S.sel);
      }
    });

    window.addEventListener("resize", () => {
      if (!isDesktop()) {
        S.request = null;
        S.phase = "closed";
        S.t = 0;
        syncUIState();
      } else {
        sizeCanvas();
        updateTriggerMetrics();
        menuKey = "";
      }
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initPixelSwarmDropdown);
  } else {
    initPixelSwarmDropdown();
  }
})();
