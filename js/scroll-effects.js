// Directional Scroll Reveals + Animated Stat Counters (TradingArcade)
(function () {
  const root = document.documentElement;
  const reducedMotion =
    window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  if (reducedMotion) return;

  root.classList.add("ta-anim-ready");

  function assignReveal(selector, direction, staggerMs, baseDelayMs) {
    const els = document.querySelectorAll(selector);
    els.forEach((el, idx) => {
      if (!el.hasAttribute("data-reveal")) {
        el.setAttribute("data-reveal", direction);
      }
      if (staggerMs || baseDelayMs) {
        const delay = (baseDelayMs || 0) + idx * (staggerMs || 0);
        el.style.setProperty("--reveal-delay", `${delay}ms`);
      }
    });
  }

  function assignDirectionsList(selector, directions, staggerMs, baseDelayMs) {
    const els = document.querySelectorAll(selector);
    els.forEach((el, idx) => {
      const dir = directions[idx % directions.length];
      if (!el.hasAttribute("data-reveal")) {
        el.setAttribute("data-reveal", dir);
      }
      if (staggerMs || baseDelayMs) {
        const delay = (baseDelayMs || 0) + idx * (staggerMs || 0);
        el.style.setProperty("--reveal-delay", `${delay}ms`);
      }
    });
  }

  // 1. Foundation (#about): image left + unified text block right + staggered cards
  assignReveal("#about .foundation-image-wrap", "left", 0, 0);
  assignReveal("#about .foundation-content", "right", 0, 40);
  assignDirectionsList("#about .foundation-card", ["left-up", "right-up", "zoom-in", "up"], 40, 50);

  // 2. Programs (#courses): header block + 4 program cards from alternating sides & inside-out
  assignReveal("#courses .programs-header", "down", 0, 0);
  assignDirectionsList("#courses .dgg-program-tile", ["left", "right", "up", "zoom-in"], 45, 30);

  // 3. Mindset (#mindset): left block + 3 cards glide in cleanly
  assignReveal("#mindset .mindset-left", "left", 0, 0);
  assignDirectionsList("#mindset .mindset-card", ["down", "right", "up"], 45, 40);

  // 4. Discover (#discover): visual card zoom-out + unified content block right + staggered pills
  assignReveal("#discover .discover-card", "zoom-out", 0, 0);
  assignReveal("#discover .discover-content", "right", 0, 40);
  assignDirectionsList("#discover .discover-pill", ["zoom-in", "right-up", "left-up", "up"], 35, 50);

  // 4b. Live Online Batches (#live-online-batches): header only (avoid transforms on sticky cards)
  assignReveal("#live-online-batches .olb-header-left", "left", 0, 0);
  assignReveal("#live-online-batches .olb-live-pill", "right", 0, 60);

  // 5. Classroom Batches (#classroom-batches): scroll-driven 2-stage sticky cinema (handled directly in script.js)

  // 6. Curriculum Topics (#curriculum): left block + right marquee stage
  assignReveal("#curriculum .topics-hero-content", "left", 0, 0);
  assignReveal("#curriculum .topics-marquee-stage", "right-up", 0, 50);

  // 7. Learning Journey (#learning-process): sticky left inner block (sticky wrapper untouched) + scrollable right steps
  assignReveal("#learning-process .journey-title", "left", 0, 20);
  assignReveal("#learning-process .journey-odometer", "zoom-in", 0, 60);
  assignReveal("#learning-process .journey-step-row", "right", 40, 20);

  // 8. Inside the Arcade (#inside-arcade): header down + WebGL carousel fade (transform-free) + caption bar up
  assignReveal("#inside-arcade .arcade-header", "down", 0, 0);
  assignReveal("#inside-arcade .arcade-mirror-stage", "fade", 0, 40);
  assignReveal("#inside-arcade .arcade-mirror-caption", "up", 0, 70);

  // 9. Meet the Team (#team): header down + Stockburner-style expanding mentor accordion
  assignReveal("#team .team-header", "down", 0, 0);
  assignReveal("#team .mentor-accordion", "up", 0, 40);

  // 10. FAQ (#faq): left intro + staggered right/up accordion items
  assignReveal("#faq .faq-left", "left", 0, 0);
  assignDirectionsList("#faq .faq-item", ["right", "up"], 35, 20);

  // 10b. As heard on, Student voices, Community
  assignReveal("#as-heard-on .sb-header", "down", 0, 0);
  assignReveal("#as-heard-on .sb-heard-viewport", "fade", 0, 30);
  assignReveal("#student-voices .sb-header", "down", 0, 0);
  assignDirectionsList("#student-voices .sb-voice-card", ["left-up", "up", "up", "right-up"], 35, 20);
  assignReveal("#community .sb-header", "down", 0, 0);
  assignDirectionsList("#community .sb-link-card", ["left", "up", "up", "right"], 35, 20);

  // 11. Enquiry (#contact): left info + right glass form card
  assignReveal("#contact .enquiry-left", "left", 0, 0);
  assignReveal("#contact .enquiry-form-card", "right-up", 0, 45);

  // 12. Start Today Split CTA (#start-today): left panel + right panel + 3 stat cards zoom-in
  assignReveal("#start-today .cta-half-left .cta-half-inner", "left", 0, 20);
  assignReveal("#start-today .cta-half-right .cta-half-inner", "right", 0, 30);
  assignReveal("#start-today .cta-stat-item", "zoom-in", 50, 60);

  const revealTargets = Array.from(document.querySelectorAll("[data-reveal]"));

  function markRevealed(el) {
    if (el.classList.contains("is-revealed")) return;
    el.classList.add("is-revealed");

    const delayStr = el.style.getPropertyValue("--reveal-delay") || "0ms";
    const delayMs = parseFloat(delayStr) || 0;
    const settleAfter = delayMs + 560;

    setTimeout(() => {
      el.classList.add("is-settled");
      el.style.removeProperty("--reveal-delay");
    }, settleAfter);
  }

  if ("IntersectionObserver" in window) {
    let pendingTargets = revealTargets.slice();

    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting || entry.boundingClientRect.top < 0) {
            markRevealed(entry.target);
            io.unobserve(entry.target);
          }
        });
      },
      {
        threshold: 0,
        rootMargin: "180px 0px 140px 0px",
      }
    );

    const vh = window.innerHeight || 800;
    const sweepVisible = () => {
      const h = window.innerHeight || 800;
      pendingTargets = pendingTargets.filter((el) => {
        if (el.classList.contains("is-revealed")) return false;
        const rect = el.getBoundingClientRect();
        if (rect.top <= h + 140) {
          markRevealed(el);
          io.unobserve(el);
          return false;
        }
        return true;
      });
      if (pendingTargets.length === 0) {
        window.removeEventListener("scroll", onSweepScroll);
      }
    };

    let sweepTimer = 0;
    let sweepTicking = false;
    function onSweepScroll() {
      if (!sweepTicking) {
        sweepTicking = true;
        requestAnimationFrame(() => {
          sweepTicking = false;
          sweepVisible();
        });
      }
      clearTimeout(sweepTimer);
      sweepTimer = setTimeout(sweepVisible, 90);
    }

    pendingTargets = pendingTargets.filter((el) => {
      const rect = el.getBoundingClientRect();
      if (rect.top <= vh + 140) {
        requestAnimationFrame(() => markRevealed(el));
        return false;
      }
      io.observe(el);
      return true;
    });

    if (pendingTargets.length > 0) {
      window.addEventListener("scroll", onSweepScroll, { passive: true });
      window.addEventListener("hashchange", () => setTimeout(sweepVisible, 60));
      setTimeout(sweepVisible, 120);
      setTimeout(sweepVisible, 600);
    }
  } else {
    revealTargets.forEach(markRevealed);
  }

  // Animated Number Count-Up for CTA Stats (1,200+, 50+, 100%)
  const countEls = Array.from(document.querySelectorAll("[data-count-target]"));
  if (countEls.length > 0) {
    const animateCount = (el, delayMs) => {
      if (el.dataset.counted === "true") return;
      el.dataset.counted = "true";

      const target = parseFloat(el.dataset.countTarget || "0");
      const suffix = el.dataset.countSuffix || "";
      const prefix = el.dataset.countPrefix || "";
      const useComma = el.dataset.countComma === "true";
      const duration = parseInt(el.dataset.countDuration || "1550", 10);

      const formatVal = (val) => {
        const numText = useComma ? Math.round(val).toLocaleString("en-US") : String(Math.round(val));
        return `${prefix}${numText}${suffix}`;
      };

      el.textContent = formatVal(0);

      setTimeout(() => {
        const startTime = performance.now();
        const step = (now) => {
          const progress = Math.min(1, (now - startTime) / duration);
          const eased = 1 - Math.pow(1 - progress, 3);
          el.textContent = formatVal(target * eased);
          if (progress < 1) {
            requestAnimationFrame(step);
          } else {
            el.textContent = formatVal(target);
          }
        };
        requestAnimationFrame(step);
      }, delayMs);
    };

    const statsScopeEls = document.querySelectorAll("#stats .cta-stat-value, #start-today .cta-stat-value");
    if (statsScopeEls.length > 0) {
      const triggerCountEl = (el, delayMs) => {
        if ("IntersectionObserver" in window) {
          const vhNow = window.innerHeight || 800;
          if (el.getBoundingClientRect().top <= vhNow * 0.96) {
            animateCount(el, delayMs);
            return;
          }
          const singleIo = new IntersectionObserver(
            (entries) => {
              entries.forEach((entry) => {
                if (entry.isIntersecting || entry.boundingClientRect.top < 0) {
                  animateCount(el, delayMs);
                  singleIo.disconnect();
                }
              });
            },
            { threshold: 0.16 }
          );
          singleIo.observe(el);
        } else {
          animateCount(el, delayMs);
        }
      };

      document.querySelectorAll("#stats .stats-showcase-card").forEach((card, idx) => {
        const valEl = card.querySelector("[data-count-target]");
        if (valEl) triggerCountEl(valEl, idx * 120);
      });

      const ctaRow = document.querySelector("#start-today .cta-stats-row");
      if (ctaRow) {
        const ctaVals = Array.from(ctaRow.querySelectorAll("[data-count-target]"));
        if ("IntersectionObserver" in window) {
          const vhNow = window.innerHeight || 800;
          if (ctaRow.getBoundingClientRect().top <= vhNow * 0.96) {
            ctaVals.forEach((el, idx) => animateCount(el, idx * 140));
          } else {
            const countObserver = new IntersectionObserver(
              (entries) => {
                entries.forEach((entry) => {
                  if (entry.isIntersecting || entry.boundingClientRect.top < 0) {
                    ctaVals.forEach((el, idx) => animateCount(el, idx * 140));
                    countObserver.disconnect();
                  }
                });
              },
              { threshold: 0.16 }
            );
            countObserver.observe(ctaRow);
          }
        } else {
          ctaVals.forEach((el, idx) => animateCount(el, idx * 140));
        }
      }
    }
  }

  // Cursor radial spotlight glow on #stats cards
  document.querySelectorAll(".stats-showcase-card").forEach((card) => {
    card.addEventListener("pointermove", (e) => {
      const rect = card.getBoundingClientRect();
      card.style.setProperty("--mx", `${(e.clientX - rect.left).toFixed(1)}px`);
      card.style.setProperty("--my", `${(e.clientY - rect.top).toFixed(1)}px`);
    });
  });

  // Smooth Parallax Depth on Hero Section (#home)
  const heroSection = document.getElementById("home");
  const heroBg = heroSection?.querySelector(".hero-bg");
  const heroContainer = heroSection?.querySelector(".hero-shell");

  if (heroSection && heroBg && heroContainer) {
    let parallaxTicking = false;
    let heroH = Math.max(1, heroSection.offsetHeight);
    let isCompact = window.innerWidth <= 768;
    let heroSettledBeyond = false;

    const measureHero = () => {
      heroH = Math.max(1, heroSection.offsetHeight);
      isCompact = window.innerWidth <= 768;
      heroSettledBeyond = false;
    };

    const applyHeroParallax = () => {
      parallaxTicking = false;
      const scrollY = window.scrollY || window.pageYOffset || 0;

      if (scrollY > heroH * 1.2) {
        if (!heroSettledBeyond) {
          heroSettledBeyond = true;
          const clampedRatio = 1.15;
          const bgShift = heroH * 1.15 * (isCompact ? 0.18 : 0.34);
          const fgShift = -heroH * 1.15 * (isCompact ? 0.04 : 0.08);
          const bgScale = 1 + clampedRatio * 0.06;
          heroBg.style.transform = `translate3d(0, ${bgShift.toFixed(2)}px, 0) scale(${bgScale.toFixed(4)})`;
          heroContainer.style.transform = `translate3d(0, ${fgShift.toFixed(2)}px, 0)`;
          heroContainer.style.opacity = "0.18";
        }
        return;
      }

      heroSettledBeyond = false;
      const ratio = Math.min(1.15, Math.max(0, scrollY / heroH));
      const bgShift = scrollY * (isCompact ? 0.18 : 0.34);
      const fgShift = -scrollY * (isCompact ? 0.04 : 0.08);
      const bgScale = 1 + ratio * 0.06;

      heroBg.style.transform = `translate3d(0, ${bgShift.toFixed(2)}px, 0) scale(${bgScale.toFixed(4)})`;
      heroContainer.style.transform = `translate3d(0, ${fgShift.toFixed(2)}px, 0)`;
      heroContainer.style.opacity = Math.max(0.18, 1 - ratio * 0.82).toFixed(3);
    };

    const scheduleParallax = () => {
      if (!parallaxTicking) {
        parallaxTicking = true;
        requestAnimationFrame(applyHeroParallax);
      }
    };

    applyHeroParallax();
    window.addEventListener("scroll", scheduleParallax, { passive: true });
    window.addEventListener("resize", () => {
      measureHero();
      scheduleParallax();
    }, { passive: true });
  }

  // Sticky Learning Process (#learning-process): Steps 1 -> 5 spotlight one by one on scroll
  const journeySteps = Array.from(document.querySelectorAll("#journeyStepsList .journey-step-row"));
  const digitOnesTrack = document.getElementById("journeyDigitOnes");
  const progressFill = document.getElementById("journeyProgressFill");
  const activeLabel = document.getElementById("journeyActiveLabel");

  if (journeySteps.length > 0) {
    let activeIdx = 0;
    let journeyTicking = false;

    const setActiveStep = (nextIdx) => {
      const clamped = Math.max(0, Math.min(journeySteps.length - 1, nextIdx));
      activeIdx = clamped;

      journeySteps.forEach((step, idx) => {
        step.classList.toggle("is-active", idx === clamped);
      });

      if (digitOnesTrack) {
        digitOnesTrack.style.transform = `translate3d(0, -${clamped * 20}%, 0)`;
      }

      if (progressFill) {
        const fraction = (clamped + 1) / journeySteps.length;
        progressFill.style.transform = `scaleX(${fraction.toFixed(3)})`;
      }

      if (activeLabel) {
        const label = journeySteps[clamped].dataset.stepTitle || "";
        activeLabel.textContent = label;
      }
    };

    const journeyList = document.getElementById("journeyStepsList");
    const updateActiveJourneyStep = () => {
      journeyTicking = false;
      const vh = window.innerHeight || 800;
      if (journeyList) {
        const listRect = journeyList.getBoundingClientRect();
        if (listRect.bottom < 0 || listRect.top > vh) return;
      }
      const focusY = vh * 0.44;
      let bestIdx = activeIdx;
      let bestDist = Infinity;

      journeySteps.forEach((step, idx) => {
        const rect = step.getBoundingClientRect();
        const midY = rect.top + rect.height * 0.5;
        const dist = Math.abs(midY - focusY);
        if (dist < bestDist) {
          bestDist = dist;
          bestIdx = idx;
        }
      });

      if (bestIdx !== activeIdx) {
        setActiveStep(bestIdx);
      }
    };

    const scheduleJourneyUpdate = () => {
      if (!journeyTicking) {
        journeyTicking = true;
        requestAnimationFrame(updateActiveJourneyStep);
      }
    };

    journeySteps.forEach((step, idx) => {
      step.addEventListener("click", () => {
        setActiveStep(idx);
        step.scrollIntoView({ behavior: "smooth", block: "center" });
      });
    });

    setActiveStep(0);
    window.addEventListener("scroll", scheduleJourneyUpdate, { passive: true });
    window.addEventListener("resize", scheduleJourneyUpdate, { passive: true });
  }

  // Sticky Scroll-Driven Horizontal Runway for "As heard on" (#as-heard-on)
  const heardSection = document.getElementById("as-heard-on");
  const heardViewport = document.getElementById("sbHeardViewport");
  const heardTrack = document.getElementById("sbHeardTrack");
  const heardProgressFill = document.getElementById("sbHeardProgressFill");

  if (heardSection && heardViewport && heardTrack) {
    let maxScrollX = 0;
    let runwayY = 0;
    let heardTicking = false;
    let lastTx = "";
    let lastScale = "";

    const measureHeard = () => {
      const isCompact = window.innerWidth <= 900;
      const trackWidth = heardTrack.scrollWidth;
      const viewWidth = heardViewport.clientWidth;
      maxScrollX = Math.max(0, trackWidth - viewWidth);

      if (maxScrollX <= 0) {
        runwayY = 0;
        heardSection.style.height = "";
        heardTrack.style.transform = "translate3d(0, 0, 0)";
        return;
      }

      runwayY = Math.max(320, Math.round(maxScrollX * (isCompact ? 0.72 : 1)));
      heardSection.style.height = `${(window.innerHeight || 800) + runwayY}px`;
      updateHeardScroll();
    };

    const updateHeardScroll = () => {
      heardTicking = false;
      if (maxScrollX <= 0 || runwayY <= 0) return;

      const rect = heardSection.getBoundingClientRect();
      const vh = window.innerHeight || 800;
      if (rect.bottom < -40 || rect.top > vh + 40) return;
      const progress = Math.min(1, Math.max(0, -rect.top / runwayY));
      const tx = -(progress * maxScrollX).toFixed(2);
      const scaleVal = Math.max(0.08, progress).toFixed(4);

      if (tx !== lastTx) {
        lastTx = tx;
        heardTrack.style.transform = `translate3d(${tx}px, 0, 0)`;
      }

      if (heardProgressFill && scaleVal !== lastScale) {
        lastScale = scaleVal;
        heardProgressFill.style.transform = `scaleX(${scaleVal})`;
      }
    };

    const scheduleHeardScroll = () => {
      if (!heardTicking) {
        heardTicking = true;
        requestAnimationFrame(updateHeardScroll);
      }
    };

    measureHeard();
    window.addEventListener("scroll", scheduleHeardScroll, { passive: true });
    window.addEventListener("resize", measureHeard, { passive: true });
    window.addEventListener("load", measureHeard, { once: true });
  }

  // 14. Live Online Batches (#live-online-batches): subtle depth scale & dim as cards overlap
  const olbStack = document.getElementById("olbStack");
  const olbCards = Array.from(document.querySelectorAll("#olbStack .olb-card"));
  if (olbCards.length > 1) {
    let olbTicking = false;

    const updateOlbStack = () => {
      olbTicking = false;
      const isCompact = window.innerWidth <= 900;
      const vh = window.innerHeight || 900;
      if (olbStack) {
        const stackRect = olbStack.getBoundingClientRect();
        if (stackRect.bottom < -40 || stackRect.top > vh + 40) return;
      }

      for (let i = 0; i < olbCards.length; i += 1) {
        const card = olbCards[i];
        const nextCard = olbCards[i + 1];
        if (!nextCard) {
          card.style.setProperty("--olb-scale", "1");
          card.style.setProperty("--olb-dim", "0");
          continue;
        }

        const currentRect = card.getBoundingClientRect();
        const nextRect = nextCard.getBoundingClientRect();
        const travelSpan = Math.max(vh * (isCompact ? 0.34 : 0.45), isCompact ? 220 : 280);
        const rawProgress = (currentRect.bottom - nextRect.top) / travelSpan;
        const clamped = Math.max(0, Math.min(1, rawProgress));

        const scale = 1 - clamped * (isCompact ? 0.036 : 0.042);
        const dim = clamped * 0.14;
        card.style.setProperty("--olb-scale", scale.toFixed(4));
        card.style.setProperty("--olb-dim", dim.toFixed(4));
      }
    };

    const scheduleOlbStack = () => {
      if (!olbTicking) {
        olbTicking = true;
        requestAnimationFrame(updateOlbStack);
      }
    };

    updateOlbStack();
    window.addEventListener("scroll", scheduleOlbStack, { passive: true });
    window.addEventListener("resize", scheduleOlbStack, { passive: true });
  }
})();
