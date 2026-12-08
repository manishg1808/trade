// Text Repel — Originkit (adapted to vanilla JS for all section headings)
(function () {
  const HEADING_SELECTOR = [
    "#heroTitle",
    ".foundation-title",
    ".programs-title",
    ".mindset-title",
    ".discover-title",
    ".olb-title",
    ".classroom-banner-title",
    ".journey-title",
    ".topics-title",
    ".arcade-title",
    ".team-title",
    ".faq-title",
    ".sb-sec-title",
    ".enquiry-title",
    ".cta-left-title",
    ".cta-right-title",
  ].join(", ");

  const reduceMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  if (reduceMotion) return;

  const FAR = -9999;
  const REACH = 120 / 72;
  const STRENGTH = 42;
  const STIFFNESS = 180;
  const DAMPING = 14;
  const MASS = 0.4;

  const activeInstances = [];

  function initTextRepel(heading) {
    const originalAria = heading.textContent.replace(/\s+/g, " ").trim();
    heading.setAttribute("aria-label", originalAria);
    heading.setAttribute("data-tr-field", "");

    const letters = [];

    function wrapTextIntoWords(text, targetParent) {
      const normalized = text.replace(/\s+/g, " ");
      const parts = normalized.split(" ");
      parts.forEach((word, wi) => {
        if (word.length > 0) {
          const wordSpan = document.createElement("span");
          wordSpan.className = "tr-word";
          wordSpan.setAttribute("aria-hidden", "true");

          Array.from(word).forEach((ch) => {
            const chSpan = document.createElement("span");
            chSpan.className = "tr-letter";
            chSpan.textContent = ch;
            wordSpan.appendChild(chSpan);
            letters.push({
              el: chSpan,
              ox: 0,
              oy: 0,
              tx: 0,
              ty: 0,
              x: 0,
              y: 0,
              vx: 0,
              vy: 0,
            });
          });

          targetParent.appendChild(wordSpan);
        }
        if (wi < parts.length - 1) {
          targetParent.appendChild(document.createTextNode(" "));
        }
      });
    }

    const existingLetters = Array.from(heading.querySelectorAll(".tr-letter"));
    if (existingLetters.length > 0) {
      existingLetters.forEach((chSpan) => {
        letters.push({
          el: chSpan,
          ox: 0,
          oy: 0,
          tx: 0,
          ty: 0,
          x: 0,
          y: 0,
          vx: 0,
          vy: 0,
        });
      });
    } else {
      const childNodes = Array.from(heading.childNodes);
      heading.textContent = "";

      childNodes.forEach((node) => {
        if (node.nodeType === Node.TEXT_NODE) {
          const cleaned = node.textContent.replace(/^\n+|\n+$/g, "");
          if (cleaned.trim().length > 0 || cleaned.includes(" ")) {
            wrapTextIntoWords(cleaned, heading);
          }
        } else if (node.nodeName === "BR") {
          heading.appendChild(document.createElement("br"));
        } else if (node.nodeType === Node.ELEMENT_NODE) {
          const clone = node.cloneNode(false);
          wrapTextIntoWords(node.textContent, clone);
          heading.appendChild(clone);
        }
      });
    }

    let radius = 80;

    function measure() {
      const fontSize = parseFloat(getComputedStyle(heading).fontSize) || 48;
      radius = fontSize * REACH;

      letters.forEach((item) => {
        let el = item.el;
        let ox = el.offsetWidth / 2;
        let oy = el.offsetHeight / 2;
        while (el && el !== heading) {
          ox += el.offsetLeft;
          oy += el.offsetTop;
          el = el.offsetParent;
        }
        item.ox = ox;
        item.oy = oy;
      });
    }

    const state = {
      heading,
      letters,
      pointerX: FAR,
      pointerY: FAR,
      measure,
      active: false,
    };

    function updateTargets() {
      letters.forEach((item) => {
        const dx = item.ox - state.pointerX;
        const dy = item.oy - state.pointerY;
        const dist = Math.hypot(dx, dy);
        if (dist > 0 && dist < radius) {
          const force = Math.pow(1 - dist / radius, 2) * STRENGTH;
          const angle = Math.atan2(dy, dx);
          item.tx = Math.cos(angle) * force;
          item.ty = Math.sin(angle) * force;
        } else {
          item.tx = 0;
          item.ty = 0;
        }
      });
      state.active = true;
      ensureLoopRunning();
    }

    heading.addEventListener("pointermove", (e) => {
      const r = heading.getBoundingClientRect();
      const k = r.width ? heading.offsetWidth / r.width : 1;
      state.pointerX = (e.clientX - r.left) * k;
      state.pointerY = (e.clientY - r.top) * k;
      updateTargets();
    });

    const resetPointer = () => {
      state.pointerX = FAR;
      state.pointerY = FAR;
      updateTargets();
    };

    heading.addEventListener("pointerleave", resetPointer);
    heading.addEventListener("pointercancel", resetPointer);

    const ro = new ResizeObserver(measure);
    ro.observe(heading);
    measure();

    activeInstances.push(state);
  }

  let rafId = 0;
  let lastTime = 0;

  function tick(now) {
    const dt = lastTime ? Math.min((now - lastTime) / 1000, 0.033) : 1 / 60;
    lastTime = now;

    let anyMoving = false;

    activeInstances.forEach((inst) => {
      if (!inst.active) return;
      let instMoving = false;

      inst.letters.forEach((item) => {
        const ax = (STIFFNESS * (item.tx - item.x) - DAMPING * item.vx) / MASS;
        const ay = (STIFFNESS * (item.ty - item.y) - DAMPING * item.vy) / MASS;

        item.vx += ax * dt;
        item.vy += ay * dt;
        item.x += item.vx * dt;
        item.y += item.vy * dt;

        if (
          Math.abs(item.tx - item.x) > 0.04 ||
          Math.abs(item.ty - item.y) > 0.04 ||
          Math.abs(item.vx) > 0.04 ||
          Math.abs(item.vy) > 0.04
        ) {
          instMoving = true;
        } else {
          item.x = item.tx;
          item.y = item.ty;
          item.vx = 0;
          item.vy = 0;
        }

        const rot = item.x * 0.3;
        if (item.x === 0 && item.y === 0) {
          item.el.style.transform = "";
        } else {
          item.el.style.transform = `translate3d(${item.x.toFixed(2)}px, ${item.y.toFixed(2)}px, 0) rotate(${rot.toFixed(2)}deg)`;
        }
      });

      if (instMoving) {
        anyMoving = true;
      } else if (inst.pointerX === FAR) {
        inst.active = false;
      } else {
        anyMoving = true;
      }
    });

    if (anyMoving) {
      rafId = requestAnimationFrame(tick);
    } else {
      rafId = 0;
      lastTime = 0;
    }
  }

  function ensureLoopRunning() {
    if (!rafId) {
      lastTime = 0;
      rafId = requestAnimationFrame(tick);
    }
  }

  function startTextRepel() {
    const headings = Array.from(document.querySelectorAll(HEADING_SELECTOR));
    if (headings.length === 0) return;

    headings.forEach(initTextRepel);

    if (document.fonts?.ready) {
      document.fonts.ready.then(() => {
        activeInstances.forEach((inst) => inst.measure());
      });
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", startTextRepel);
  } else {
    startTextRepel();
  }
})();
