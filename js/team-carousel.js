// Originkit Turntable Carousel (adapted to vanilla JS) + Left-side Hover/Active Sync
(function () {
  const stageHost = document.getElementById("teamCarouselHost");
  const detailsPanel = document.getElementById("teamActivePanel");
  const tabButtons = Array.from(document.querySelectorAll(".team-tab-btn"));

  if (!stageHost || !detailsPanel) return;

  const TEAM_DATA = [
    {
      index: 0,
      image: "img/founder.webp",
      alt: "TradingArcade Founder",
      badge: "Founder",
      tag: "01 · FOUNDER",
      heading: "Structured Market Perspective",
      desc: "Shaping TradingArcade's core curriculum around market context, disciplined execution, and long-term thinking.",
      highlights: ["Market Structure", "Risk-First Curriculum", "Surat HQ"],
    },
    {
      index: 1,
      image: "img/ceo.webp",
      alt: "TradingArcade CEO",
      badge: "CEO",
      tag: "02 · CEO",
      heading: "Student-First Learning Experience",
      desc: "Driving practical classroom standards, live-market sessions, and consistent mentorship across every batch.",
      highlights: ["Live Sessions", "Academic Quality", "Practical Learning"],
    },
    {
      index: 2,
      image: "img/co-founder.webp",
      alt: "TradingArcade Co-Founder",
      badge: "Co-Founder",
      tag: "03 · CO-FOUNDER",
      heading: "Surat Learning Community",
      desc: "Building an active, supportive trader community across Vesu, Adajan, and our online learning cohorts.",
      highlights: ["Vesu & Adajan", "Online Cohorts", "Peer Mentorship"],
    },
  ];

  const CARD_W = 210;
  const CARD_H = 300;
  const SPREAD = 138;
  const STAGE_W = 476;
  const STAGE_H = 350;
  const DEPTH = 95;
  const DEPTH_MAX = 150;
  const CORNER = 20;
  const SINK = 50;
  const FLOAT_AMT = 15;
  const SETTLE = 50;
  const LEAN = 38;
  const PULL = 140;
  const TOSS = 150;
  const MOST = 2;
  const BASE = 620;
  const ANGLE = [-4.2, 2.6, -1.4, 3.8, 1.7, -2.9, 0.9, -3.4];
  const PERIOD = [4.7, 5.9, 6.7, 5.3, 7.1, 6.1, 5.6, 6.4];

  const n = TEAM_DATA.length;
  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
  const mix = (a, b, t) => a + (b - a) * t;
  const rate = (speed) => 1.6 - (speed / 100) * 1.2;
  const easeOutQuart = (t) => 1 - Math.pow(1 - t, 4);

  const spotOf = (i, turnVal, orbit) => {
    const th = (i - turnVal) * ((Math.PI * 2) / n);
    const f = (Math.cos(th) + 1) / 2;
    return {
      x: Math.sin(th) * orbit,
      y: -(1 - f) * LEAN,
      s: mix(1 - clamp(DEPTH, 0, DEPTH_MAX) / 200, 1, f),
      z: Math.round(f * 100),
    };
  };

  // Left-side detail renderer
  const tagEl = detailsPanel.querySelector("[data-team-tag]");
  const headingEl = detailsPanel.querySelector("[data-team-heading]");
  const descEl = detailsPanel.querySelector("[data-team-desc]");
  const pillsEl = detailsPanel.querySelector("[data-team-pills]");
  let displayedIndex = -1;

  function renderTeamInfo(idx) {
    const person = TEAM_DATA[idx];
    if (!person || displayedIndex === idx) return;
    displayedIndex = idx;

    detailsPanel.classList.remove("is-updating");
    void detailsPanel.offsetWidth;
    detailsPanel.classList.add("is-updating");

    if (tagEl) tagEl.textContent = person.tag;
    if (headingEl) headingEl.textContent = person.heading;
    if (descEl) descEl.textContent = person.desc;
    if (pillsEl) {
      pillsEl.innerHTML = person.highlights
        .map((item) => `<span class="team-highlight-chip">${item}</span>`)
        .join("");
    }

    tabButtons.forEach((btn, i) => {
      const active = i === idx;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-selected", String(active));
    });
  }

  // Build carousel DOM
  const stageBox = document.createElement("div");
  stageBox.className = "car-stage-box";

  const track = document.createElement("div");
  track.className = "car-track";
  track.setAttribute("role", "group");
  track.setAttribute("aria-roledescription", "carousel");
  track.setAttribute("aria-label", "TradingArcade leadership carousel");
  track.tabIndex = 0;

  stageBox.appendChild(track);
  stageHost.innerHTML = "";
  stageHost.appendChild(stageBox);

  const slots = [];
  const cards = [];
  const cardStates = TEAM_DATA.map(() => ({
    ptX: 0,
    ptY: 0,
    on: false,
    sx: 0,
    sy: 0,
    vx: 0,
    vy: 0,
    lit: 0,
    vLit: 0,
  }));

  TEAM_DATA.forEach((item, i) => {
    const slot = document.createElement("div");
    slot.className = "car-slot";
    slot.dataset.front = i === 0 ? "true" : "false";

    const floater = document.createElement("div");
    floater.className = "car-float";
    floater.style.animationDuration = `${PERIOD[i % PERIOD.length]}s`;

    const card = document.createElement("div");
    card.className = "car-card";
    card.style.backgroundImage = `url(${JSON.stringify(item.image)})`;
    card.style.backgroundPosition = "50% 15%";

    const sheen = document.createElement("span");
    sheen.className = "car-sheen";
    sheen.setAttribute("aria-hidden", "true");

    const badge = document.createElement("span");
    badge.className = "car-role-pill";
    badge.textContent = item.badge;

    card.appendChild(sheen);
    card.appendChild(badge);
    floater.appendChild(card);
    slot.appendChild(floater);
    track.appendChild(slot);

    slots.push(slot);
    cards.push({ card, sheen, floater });

    // Hovering any right-side carousel card brings that card forward smoothly (and syncs left details)
    card.addEventListener("pointerenter", (e) => {
      if (!held && e.pointerType !== "touch") {
        activateCardOnHover(i, e.clientX, e.clientY);
      }
      ensureSpringLoop();
    });

    card.addEventListener("pointermove", (e) => {
      const b = card.getBoundingClientRect();
      const st = cardStates[i];
      st.ptX = clamp(((e.clientX - b.left) / Math.max(b.width, 1)) * 2 - 1, -1, 1);
      st.ptY = clamp(((e.clientY - b.top) / Math.max(b.height, 1)) * 2 - 1, -1, 1);
      st.on = true;
      ensureSpringLoop();
      if (!held && e.pointerType !== "touch") {
        activateCardOnHover(i, e.clientX, e.clientY);
      }
    });

    card.addEventListener("pointerout", (e) => {
      const to = e.relatedTarget;
      if (!to || !card.contains(to)) {
        cardStates[i].on = false;
        ensureSpringLoop();
      }
    });

    card.addEventListener("pointercancel", () => {
      cardStates[i].on = false;
      ensureSpringLoop();
    });
  });

  // Restore front card details when pointer leaves the carousel entirely
  track.addEventListener("pointerleave", () => {
    if (!held) {
      renderTeamInfo(frontIndex);
    }
  });

  let fit = 1;
  let scale = 1;
  const orbit = SPREAD;

  function updateSizing() {
    const w = stageHost.clientWidth || 476;
    const h = stageHost.clientHeight || 350;
    scale = Math.min(w / STAGE_W, h / STAGE_H);
    fit = Math.max(0.1, scale);

    stageBox.style.width = `${STAGE_W * fit}px`;
    stageBox.style.height = `${STAGE_H * fit}px`;
    stageBox.style.marginLeft = `${(-STAGE_W * fit) / 2}px`;
    stageBox.style.marginTop = `${(-STAGE_H * fit) / 2}px`;

    stageHost.style.setProperty(
      "--car-sh",
      `0 ${(12 * fit).toFixed(2)}px ${(28 * fit).toFixed(2)}px ${(-10 * fit).toFixed(2)}px rgba(15, 23, 42, 0.28)`
    );

    const cardW = CARD_W * fit;
    const cardH = CARD_H * fit;
    const cornerPx = `${clamp(CORNER, 0, 40) * fit}px`;
    const lift = ((clamp(FLOAT_AMT, 0, 100) / 100) * 16 * fit).toFixed(2);
    const sway = ((clamp(FLOAT_AMT, 0, 100) / 100) * 1.4).toFixed(2);

    slots.forEach((slot, i) => {
      slot.style.width = `${cardW}px`;
      slot.style.height = `${cardH}px`;
      const { card, sheen, floater } = cards[i];
      card.style.borderRadius = cornerPx;
      sheen.style.borderRadius = cornerPx;
      floater.style.perspective = `${800 * fit}px`;
      floater.style.setProperty("--lift", `${lift}px`);
      floater.style.setProperty("--sway", `${sway}deg`);
    });

    paint();
  }

  let turn = 0;
  let frontIndex = 0;
  let targetIndex = 0;
  let lastHoverX = -9999;
  let lastHoverY = -9999;
  let lastHoverAt = 0;
  let glideRaf = 0;
  let held = false;
  let drag = null;

  const wrapIndex = (t) => ((Math.round(t) % n) + n) % n;

  function activateCardOnHover(idx, cx, cy) {
    if (idx === targetIndex) return;
    const now = performance.now();
    const moved = Math.hypot(cx - lastHoverX, cy - lastHoverY);
    if (moved < 16 && now - lastHoverAt < 650) return;
    lastHoverX = cx;
    lastHoverY = cy;
    lastHoverAt = now;
    stepToIndex(idx);
  }

  function paint() {
    slots.forEach((el, i) => {
      const sp = spotOf(i, turn, orbit);
      const angle = ANGLE[i % ANGLE.length];
      el.style.transform = `translate(-50%, -50%) translate(${(sp.x * fit).toFixed(2)}px, ${(sp.y * fit).toFixed(2)}px) rotate(${angle}deg) scale(${sp.s.toFixed(4)})`;
      el.style.zIndex = String(sp.z);
    });

    const f = wrapIndex(turn);
    if (f !== frontIndex) {
      frontIndex = f;
      slots.forEach((s, idx) => {
        s.dataset.front = idx === f ? "true" : "false";
      });
      renderTeamInfo(f);
    }
  }

  function glideTo(to) {
    targetIndex = wrapIndex(to);
    cancelAnimationFrame(glideRaf);
    const from = turn;
    if (from === to) {
      turn = to;
      paint();
      return;
    }
    const ms = BASE * rate(clamp(SETTLE, 0, 100));
    const t0 = performance.now();

    function step(now) {
      const p = Math.min(1, (now - t0) / ms);
      turn = mix(from, to, easeOutQuart(p));
      paint();
      if (p < 1) {
        glideRaf = requestAnimationFrame(step);
      }
    }
    glideRaf = requestAnimationFrame(step);
  }

  function stepToIndex(targetIdx) {
    targetIndex = targetIdx;
    const at = Math.round(turn);
    let d = (((targetIdx - wrapIndex(at)) % n) + n) % n;
    if (d > n / 2) d -= n;
    glideTo(at + d);
    renderTeamInfo(targetIdx);
  }

  // Left-side tabs: hovering or clicking spins carousel to that person
  tabButtons.forEach((btn, idx) => {
    btn.addEventListener("mouseenter", () => stepToIndex(idx));
    btn.addEventListener("click", () => stepToIndex(idx));
  });

  // Pointer drag / swipe / click on carousel track
  track.addEventListener("pointerdown", (e) => {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    cancelAnimationFrame(glideRaf);
    const rect = stageHost.getBoundingClientRect();
    const outer = stageHost.clientWidth ? rect.width / stageHost.clientWidth : 1;
    const slot = e.target.closest?.(".car-slot");
    const hit = slot ? slots.indexOf(slot) : -1;
    drag = {
      x0: e.clientX,
      t0: turn,
      last: e.clientX,
      t: e.timeStamp,
      vx: 0,
      k: (scale || 1) * outer,
      far: 0,
      hit,
    };
    held = true;
    track.dataset.held = "true";
    try {
      track.setPointerCapture(e.pointerId);
    } catch {}
  });

  track.addEventListener("pointermove", (e) => {
    if (!drag) return;
    const dx = (e.clientX - drag.x0) / drag.k;
    drag.far = Math.max(drag.far, Math.abs(e.clientX - drag.x0));
    const dt = Math.max(1, e.timeStamp - drag.t);
    drag.vx = (drag.vx + (e.clientX - drag.last) / drag.k / dt) / 2;
    drag.last = e.clientX;
    drag.t = e.timeStamp;
    turn = drag.t0 - dx / PULL;
    paint();
  });

  function releaseDrag() {
    if (!drag) return;
    const g = drag;
    drag = null;
    held = false;
    track.dataset.held = "false";

    if (g.far < 5) {
      const at = Math.round(turn);
      let d = g.hit < 0 ? 0 : (((g.hit - wrapIndex(at)) % n) + n) % n;
      if (d > n / 2) d -= n;
      glideTo(at + d);
      return;
    }

    const carry = clamp((-g.vx * TOSS) / PULL, -MOST, MOST);
    glideTo(Math.round(turn + carry));
  }

  track.addEventListener("pointerup", releaseDrag);
  track.addEventListener("pointercancel", releaseDrag);

  track.addEventListener("keydown", (e) => {
    const d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
    if (!d) return;
    e.preventDefault();
    glideTo(Math.round(turn) + d);
  });

  // Per-card spring tilt & sheen loop (runs on demand only when cards are hovered/settling)
  let prevTime = 0;
  let springRaf = 0;

  function ensureSpringLoop() {
    if (!springRaf) {
      prevTime = 0;
      springRaf = requestAnimationFrame(springLoop);
    }
  }

  function springLoop(now) {
    springRaf = 0;
    const dt = prevTime ? clamp((now - prevTime) / 16.67, 0, 2.5) : 1;
    prevTime = now;

    const deep = clamp(SINK, 0, 100) / 100;
    const maxAngle = deep * 13;
    const k = 0.08 + (50 / 100) * 0.16;
    const damp = 0.62 + (50 / 100) * 0.2;
    const decay = Math.pow(damp, dt);
    let anyActive = false;

    cardStates.forEach((st, i) => {
      const live = st.on && !held;
      const tx = live ? st.ptX : 0;
      const ty = live ? st.ptY : 0;
      const tLit = live ? 1 : 0;

      st.vx = (st.vx + (tx - st.sx) * k * dt) * decay;
      st.vy = (st.vy + (ty - st.sy) * k * dt) * decay;
      st.vLit = (st.vLit + (tLit - st.lit) * k * dt) * decay;

      st.sx += st.vx * dt;
      st.sy += st.vy * dt;
      st.lit += st.vLit * dt;

      const moving =
        live ||
        Math.abs(st.sx) > 0.002 ||
        Math.abs(st.sy) > 0.002 ||
        Math.abs(st.lit) > 0.002 ||
        Math.abs(st.vx) > 0.002 ||
        Math.abs(st.vy) > 0.002;

      const { card, sheen } = cards[i];

      if (!moving) {
        st.sx = 0;
        st.sy = 0;
        st.vx = 0;
        st.vy = 0;
        st.lit = 0;
        st.vLit = 0;
        if (card.style.transform) card.style.transform = "";
        if (sheen.style.backgroundImage) sheen.style.backgroundImage = "";
        return;
      }

      anyActive = true;
      const rx = -st.sy * maxAngle;
      const ry = st.sx * maxAngle;
      const px = ((st.sx + 1) / 2) * 100;
      const py = ((st.sy + 1) / 2) * 100;
      const dark = deep * 0.5 * st.lit;
      const rim = deep * 0.16 * st.lit;

      card.style.transform = `translateZ(${(-10 * deep * st.lit * fit).toFixed(2)}px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg)`;
      sheen.style.backgroundImage = `radial-gradient(44% 36% at ${px.toFixed(1)}% ${py.toFixed(1)}%, rgba(9, 14, 28, ${dark.toFixed(3)}) 0%, rgba(9, 14, 28, 0) 100%), radial-gradient(54% 44% at ${(100 - px).toFixed(1)}% ${(100 - py).toFixed(1)}%, rgba(255, 255, 255, ${rim.toFixed(3)}) 0%, rgba(255, 255, 255, 0) 100%)`;
    });

    if (anyActive) {
      springRaf = requestAnimationFrame(springLoop);
    } else {
      prevTime = 0;
    }
  }

  const ro = new ResizeObserver(updateSizing);
  ro.observe(stageHost);
  updateSizing();
  renderTeamInfo(0);
})();
