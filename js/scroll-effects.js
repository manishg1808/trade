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
  assignReveal("#about .foundation-content", "right", 0, 80);
  assignDirectionsList("#about .foundation-card", ["left-up", "right-up", "zoom-in", "up"], 75, 120);

  // 2. Programs (#courses): header block + 4 program cards from alternating sides & inside-out
  assignReveal("#courses .programs-header", "down", 0, 0);
  assignDirectionsList("#courses .dgg-program-tile", ["left", "right", "up", "zoom-in"], 85, 60);

  // 3. Mindset (#mindset — sticky container untouched; left block + 3 cards glide in cleanly)
  assignReveal("#mindset .mindset-left", "left", 0, 0);
  assignDirectionsList("#mindset .mindset-card", ["down", "right", "up"], 95, 80);

  // 4. Discover (#discover): visual card zoom-out + unified content block right + staggered pills
  assignReveal("#discover .discover-card", "zoom-out", 0, 0);
  assignReveal("#discover .discover-content", "right", 0, 80);
  assignDirectionsList("#discover .discover-pill", ["zoom-in", "right-up", "left-up", "up"], 65, 120);

  // 5. Classroom Batches (#classroom-batches): centered overlay sequence
  assignReveal("#classroom-batches .classroom-banner-title", "zoom-in", 0, 80);
  assignReveal("#classroom-batches .classroom-showcase-pill", "up", 0, 180);

  // 6. Curriculum Topics (#curriculum): left block + right marquee stage
  assignReveal("#curriculum .topics-hero-content", "left", 0, 0);
  assignReveal("#curriculum .topics-marquee-stage", "right-up", 0, 100);

  // 7. Learning Journey (#learning-process): sticky left inner block (sticky wrapper untouched) + scrollable right steps
  assignReveal("#learning-process .journey-title", "left", 0, 40);
  assignReveal("#learning-process .journey-odometer", "zoom-in", 0, 120);
  assignReveal("#learning-process .journey-step-row", "right", 75, 40);

  // 8. Inside the Arcade (#inside-arcade): header down + WebGL carousel zoom-in + caption bar up
  assignReveal("#inside-arcade .arcade-header", "down", 0, 0);
  assignReveal("#inside-arcade .arcade-mirror-stage", "zoom-in", 0, 80);
  assignReveal("#inside-arcade .arcade-mirror-caption", "up", 0, 140);

  // 9. Meet the Team (#team): header down + spotlight card left + turntable carousel right
  assignReveal("#team .team-header", "down", 0, 0);
  assignReveal("#team .team-details", "left", 0, 80);
  assignReveal("#team .team-carousel-wrap", "right", 0, 140);

  // 10. FAQ (#faq): left intro + staggered right/up accordion items
  assignReveal("#faq .faq-left", "left", 0, 0);
  assignDirectionsList("#faq .faq-item", ["right", "up"], 60, 40);

  // 11. Enquiry (#contact): left info + right glass form card
  assignReveal("#contact .enquiry-left", "left", 0, 0);
  assignReveal("#contact .enquiry-form-card", "right-up", 0, 90);

  // 12. Start Today Split CTA (#start-today): left panel + right panel + 3 stat cards zoom-in
  assignReveal("#start-today .cta-half-left .cta-half-inner", "left", 0, 40);
  assignReveal("#start-today .cta-half-right .cta-half-inner", "right", 0, 60);
  assignReveal("#start-today .cta-stat-item", "zoom-in", 100, 120);

  const revealTargets = Array.from(document.querySelectorAll("[data-reveal]"));

  function markRevealed(el) {
    if (el.classList.contains("is-revealed")) return;
    el.classList.add("is-revealed");

    const delayStr = el.style.getPropertyValue("--reveal-delay") || "0ms";
    const delayMs = parseFloat(delayStr) || 0;
    const settleAfter = delayMs + 840;

    setTimeout(() => {
      el.classList.add("is-settled");
      el.style.removeProperty("--reveal-delay");
    }, settleAfter);
  }

  if ("IntersectionObserver" in window) {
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
        threshold: 0.08,
        rootMargin: "0px 0px -36px 0px",
      }
    );

    const vh = window.innerHeight || 800;
    const sweepVisible = () => {
      const h = window.innerHeight || 800;
      let remaining = 0;
      revealTargets.forEach((el) => {
        if (el.classList.contains("is-revealed")) return;
        const rect = el.getBoundingClientRect();
        if (rect.top <= h * 0.95) {
          markRevealed(el);
          io.unobserve(el);
        } else {
          remaining++;
        }
      });
      if (remaining === 0) {
        window.removeEventListener("scroll", onSweepScroll);
      }
    };

    let sweepTicking = false;
    function onSweepScroll() {
      if (!sweepTicking) {
        sweepTicking = true;
        requestAnimationFrame(() => {
          sweepTicking = false;
          sweepVisible();
        });
      }
    }

    revealTargets.forEach((el) => {
      const rect = el.getBoundingClientRect();
      if (rect.top <= vh * 0.95) {
        requestAnimationFrame(() => markRevealed(el));
      } else {
        io.observe(el);
      }
    });

    window.addEventListener("scroll", onSweepScroll, { passive: true });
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

    const statsRow = document.querySelector(".cta-stats-row");
    if (statsRow) {
      const vhNow = window.innerHeight || 800;
      if (statsRow.getBoundingClientRect().top <= vhNow * 0.96) {
        countEls.forEach((el, idx) => animateCount(el, idx * 140));
      } else if ("IntersectionObserver" in window) {
        const countObserver = new IntersectionObserver(
          (entries) => {
            entries.forEach((entry) => {
              if (entry.isIntersecting || entry.boundingClientRect.top < 0) {
                countEls.forEach((el, idx) => animateCount(el, idx * 140));
                countObserver.disconnect();
              }
            });
          },
          { threshold: 0.16 }
        );
        countObserver.observe(statsRow);
      } else {
        countEls.forEach((el, idx) => animateCount(el, idx * 140));
      }
    }
  }

  // Smooth Parallax Depth on Hero Section (#home)
  const heroSection = document.getElementById("home");
  const heroBg = heroSection?.querySelector(".hero-bg");
  const heroContainer = heroSection?.querySelector(".hero-container");
  const heroCue = heroSection?.querySelector(".hero-scroll-cue");

  if (heroSection && heroBg && heroContainer) {
    let parallaxTicking = false;

    const applyHeroParallax = () => {
      parallaxTicking = false;
      const scrollY = window.scrollY || window.pageYOffset || 0;
      const heroH = Math.max(1, heroSection.offsetHeight);

      if (scrollY > heroH * 1.2) {
        return;
      }

      const ratio = Math.min(1.15, Math.max(0, scrollY / heroH));
      const isCompact = window.innerWidth <= 768;
      const bgShift = scrollY * (isCompact ? 0.22 : 0.42);
      const fgShift = scrollY * (isCompact ? 0.08 : 0.16);
      const bgScale = 1 + ratio * 0.08;

      heroBg.style.transform = `translate3d(0, ${bgShift.toFixed(2)}px, 0) scale(${bgScale.toFixed(4)})`;
      heroContainer.style.transform = `translate3d(0, ${fgShift.toFixed(2)}px, 0)`;
      heroContainer.style.opacity = Math.max(0.14, 1 - ratio * 0.86).toFixed(3);

      if (heroCue) {
        heroCue.style.opacity = Math.max(0, 1 - ratio * 2.5).toFixed(3);
      }
    };

    const scheduleParallax = () => {
      if (!parallaxTicking) {
        parallaxTicking = true;
        requestAnimationFrame(applyHeroParallax);
      }
    };

    applyHeroParallax();
    window.addEventListener("scroll", scheduleParallax, { passive: true });
    window.addEventListener("resize", scheduleParallax, { passive: true });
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

    const updateActiveJourneyStep = () => {
      journeyTicking = false;
      const vh = window.innerHeight || 800;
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
})();
