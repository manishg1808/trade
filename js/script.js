document.addEventListener("DOMContentLoaded", () => {
  const sitePreloader = document.getElementById("sitePreloader");
  const heroTitle = document.getElementById("heroTitle");
  const siteHeader = document.querySelector(".site-header");
  const menuToggle = document.getElementById("menuToggle");
  const mainNav = document.getElementById("mainNav");
  const courseDropdown = document.getElementById("courseDropdown");
  const dropdownTrigger = courseDropdown?.querySelector(".dropdown-trigger");

  // Split entire hero heading into word + repel-wrapper + animated letter spans
  if (heroTitle) {
    let charIndex = 0;

    function wrapTextNode(node, container) {
      const text = node.textContent.replace(/\s+/g, " ");
      const words = text.split(" ");
      words.forEach((word, wi) => {
        if (word.length > 0) {
          const wordSpan = document.createElement("span");
          wordSpan.className = "tr-word";
          wordSpan.setAttribute("aria-hidden", "true");

          [...word].forEach((ch) => {
            const repelSpan = document.createElement("span");
            repelSpan.className = "tr-letter";

            const charSpan = document.createElement("span");
            charSpan.className = "char";
            charSpan.style.setProperty("--char-index", charIndex++);
            charSpan.textContent = ch;

            repelSpan.appendChild(charSpan);
            wordSpan.appendChild(repelSpan);
          });

          container.appendChild(wordSpan);
        }

        if (wi < words.length - 1) {
          const space = document.createElement("span");
          space.className = "char char-space";
          space.style.setProperty("--char-index", charIndex++);
          space.innerHTML = "&nbsp;";
          container.appendChild(space);
        }
      });
    }

    const originalText = heroTitle.textContent.replace(/\s+/g, " ").trim();
    heroTitle.setAttribute("aria-label", originalText);
    heroTitle.setAttribute("data-tr-field", "");

    const nodes = Array.from(heroTitle.childNodes);
    heroTitle.textContent = "";

    nodes.forEach((node) => {
      if (node.nodeType === Node.TEXT_NODE) {
        const trimmed = node.textContent.replace(/^\n+|\n+$/g, "");
        if (trimmed.trim().length > 0 || trimmed.includes(" ")) {
          wrapTextNode({ textContent: trimmed }, heroTitle);
        }
      } else if (node.nodeName === "BR") {
        heroTitle.appendChild(document.createElement("br"));
      } else if (node.nodeType === Node.ELEMENT_NODE) {
        const wrapper = node.cloneNode(false);
        wrapTextNode(node, wrapper);
        heroTitle.appendChild(wrapper);
      }
    });
  }

  function startWordAnimation() {
    document.querySelector(".hero-section")?.classList.add("is-ready");
    if (heroTitle) {
      heroTitle.classList.add("animate-in");
    }
  }

  // Hide preloader once page resources are ready (with brief minimum display)
  if (sitePreloader) {
    const minDelay = 1200;
    const startTime = Date.now();

    const hidePreloader = () => {
      const elapsed = Date.now() - startTime;
      const remaining = Math.max(0, minDelay - elapsed);
      setTimeout(() => {
        sitePreloader.classList.add("is-hidden");
        startWordAnimation();
      }, remaining);
    };

    if (document.readyState === "complete") {
      hidePreloader();
    } else {
      window.addEventListener("load", hidePreloader, { once: true });
    }
  } else {
    startWordAnimation();
  }

  // Show glass navbar background after 90% of hero banner is scrolled + circular scroll progress + 2-Stage Classroom Cinema
  const heroSection = document.querySelector(".hero-section");
  const scrollTopBtn = document.getElementById("scrollTopBtn");
  const scrollRingProgress = document.getElementById("scrollRingProgress");
  const classroomSection = document.getElementById("classroom-batches");
  const classroomCard = document.getElementById("classroomShowcaseCard");
  const classroomStage1 = document.getElementById("classroomStage1");
  const classroomStage2 = document.getElementById("classroomStage2");
  const RING_CIRCUMFERENCE = 138.2;
  const reducedMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

  let headerThreshold = 500;
  let maxDocScroll = 1;
  let vhCached = window.innerHeight || 800;
  let isCompactCached = window.innerWidth <= 900;
  let classroomRunwayCached = 1;
  let prevScrolled = null;
  let prevShowScrollTop = null;
  let prevClassroomTransform = "";
  let prevClassroomRadius = "";
  let prevClassroomStage2 = null;
  let prevStage1Opacity = "";
  let prevStage2Opacity = "";
  let scrollFramePending = false;

  const measureScrollMetrics = () => {
    vhCached = window.innerHeight || 800;
    isCompactCached = window.innerWidth <= 900;
    headerThreshold = heroSection ? heroSection.offsetHeight * 0.9 : 500;
    maxDocScroll = Math.max(1, document.documentElement.scrollHeight - vhCached);
    if (classroomSection) {
      classroomRunwayCached = Math.max(1, classroomSection.offsetHeight - vhCached);
    }
  };

  const applyScrollUI = () => {
    scrollFramePending = false;
    const scrollY = window.scrollY || window.pageYOffset || 0;

    if (siteHeader) {
      const nextScrolled = scrollY >= headerThreshold;
      if (nextScrolled !== prevScrolled) {
        prevScrolled = nextScrolled;
        siteHeader.classList.toggle("scrolled", nextScrolled);
      }
    }

    if (scrollTopBtn && scrollRingProgress) {
      const scrollFraction = Math.min(1, Math.max(0, scrollY / maxDocScroll));
      const offset = RING_CIRCUMFERENCE - scrollFraction * RING_CIRCUMFERENCE;
      scrollRingProgress.style.strokeDashoffset = offset.toFixed(2);
      const showScrollTop = scrollY > 280;
      if (showScrollTop !== prevShowScrollTop) {
        prevShowScrollTop = showScrollTop;
        scrollTopBtn.classList.toggle("is-visible", showScrollTop);
        document.body.classList.toggle("has-scroll-top", showScrollTop);
      }
    }

    if (classroomSection && classroomCard) {
      if (reducedMotion) {
        if (prevClassroomTransform !== "none") {
          prevClassroomTransform = "none";
          prevClassroomRadius = "0px";
          prevClassroomStage2 = true;
          classroomCard.style.transform = "none";
          classroomCard.style.borderRadius = "0px";
          classroomCard.classList.add("is-stage2");
          if (classroomStage1) {
            classroomStage1.style.opacity = "";
            classroomStage1.style.transform = "";
          }
          if (classroomStage2) {
            classroomStage2.style.opacity = "";
            classroomStage2.style.transform = "";
            classroomStage2.classList.add("is-active");
          }
        }
      } else {
        const rect = classroomSection.getBoundingClientRect();
        if (rect.bottom < -40 || rect.top > vhCached + 40) {
          return;
        }

        const expandProgress = Math.min(1, Math.max(0, (vhCached * 0.85 - rect.top) / (vhCached * 0.72)));
        const eased = 1 - Math.pow(1 - expandProgress, 2);
        const minScale = isCompactCached ? 0.90 : 0.84;
        const scale = (minScale + (1 - minScale) * eased).toFixed(4);
        const radius = ((isCompactCached ? 20 : 26) * (1 - eased)).toFixed(1);
        const nextTransform = `scale3d(${scale}, ${scale}, 1)`;
        const nextRadius = `${radius}px`;

        if (nextTransform !== prevClassroomTransform) {
          prevClassroomTransform = nextTransform;
          classroomCard.style.transform = nextTransform;
        }
        if (nextRadius !== prevClassroomRadius) {
          prevClassroomRadius = nextRadius;
          classroomCard.style.borderRadius = nextRadius;
        }

        const pinProgress = Math.min(1, Math.max(0, -rect.top / classroomRunwayCached));
        const stage2T = Math.min(1, Math.max(0, (pinProgress - 0.12) / 0.42));
        const stage1Opacity = Math.max(0, 1 - stage2T * 1.45).toFixed(3);
        const stage2Opacity = stage2T.toFixed(3);
        const shiftPx = isCompactCached ? 18 : 28;
        const enterPx = isCompactCached ? 22 : 32;

        if (classroomStage1 && stage1Opacity !== prevStage1Opacity) {
          prevStage1Opacity = stage1Opacity;
          classroomStage1.style.opacity = stage1Opacity;
          classroomStage1.style.transform = `translate3d(0, ${(-stage2T * shiftPx).toFixed(1)}px, 0)`;
        }
        if (classroomStage2 && stage2Opacity !== prevStage2Opacity) {
          prevStage2Opacity = stage2Opacity;
          classroomStage2.style.opacity = stage2Opacity;
          classroomStage2.style.transform = `translate3d(0, ${((1 - stage2T) * enterPx).toFixed(1)}px, 0)`;
        }

        const isStage2 = stage2T >= 0.45;
        if (isStage2 !== prevClassroomStage2) {
          prevClassroomStage2 = isStage2;
          classroomCard.classList.toggle("is-stage2", isStage2);
          classroomStage2?.classList.toggle("is-active", isStage2);
        }
      }
    }
  };

  const scheduleScrollUI = () => {
    if (!scrollFramePending) {
      scrollFramePending = true;
      requestAnimationFrame(applyScrollUI);
    }
  };

  measureScrollMetrics();
  applyScrollUI();
  window.addEventListener("scroll", scheduleScrollUI, { passive: true });
  window.addEventListener("resize", () => {
    measureScrollMetrics();
    scheduleScrollUI();
  }, { passive: true });
  window.addEventListener("load", () => {
    measureScrollMetrics();
    scheduleScrollUI();
  }, { once: true });

  const mobileNavClose = document.getElementById("mobileNavClose");

  const closeMobileNav = () => {
    if (!mainNav) return;
    mainNav.classList.remove("open");
    document.body.classList.remove("nav-open");
    menuToggle?.classList.remove("active");
    menuToggle?.setAttribute("aria-expanded", "false");
  };

  // Toggle mobile navigation drawer
  if (menuToggle && mainNav) {
    menuToggle.addEventListener("click", () => {
      const isOpen = mainNav.classList.toggle("open");
      document.body.classList.toggle("nav-open", isOpen);
      menuToggle.classList.toggle("active", isOpen);
      menuToggle.setAttribute("aria-expanded", String(isOpen));
    });
  }

  if (mobileNavClose) {
    mobileNavClose.addEventListener("click", closeMobileNav);
  }

  // Close mobile nav when any navigation link or CTA inside it is clicked
  if (mainNav) {
    mainNav.querySelectorAll("a[href]").forEach((link) => {
      link.addEventListener("click", () => {
        if (window.innerWidth <= 900) {
          closeMobileNav();
        }
      });
    });
  }

  window.addEventListener("resize", () => {
    if (window.innerWidth > 900 && mainNav?.classList.contains("open")) {
      closeMobileNav();
    }
  }, { passive: true });

  // Toggle COURSE dropdown (mobile drawer only; desktop uses Originkit Pixel Swarm Dropdown)
  if (courseDropdown && dropdownTrigger) {
    dropdownTrigger.addEventListener("click", (event) => {
      if (window.innerWidth > 900) return;
      event.stopPropagation();
      const isOpen = courseDropdown.classList.toggle("open");
      dropdownTrigger.setAttribute("aria-expanded", String(isOpen));
    });
  }

  // Close dropdown and mobile menu when clicking outside
  document.addEventListener("click", (event) => {
    if (courseDropdown && !courseDropdown.contains(event.target)) {
      courseDropdown.classList.remove("open");
      if (window.innerWidth <= 900) {
        dropdownTrigger?.setAttribute("aria-expanded", "false");
      }
    }

    if (
      mainNav &&
      menuToggle &&
      mainNav.classList.contains("open") &&
      !mainNav.contains(event.target) &&
      !menuToggle.contains(event.target)
    ) {
      closeMobileNav();
    }
  });

  // Close menus on Escape key
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      if (courseDropdown?.classList.contains("open")) {
        courseDropdown.classList.remove("open");
        dropdownTrigger?.setAttribute("aria-expanded", "false");
      }

      if (mainNav?.classList.contains("open")) {
        closeMobileNav();
      }
    }
  });

  // Pause off-screen autoplay videos so scroll stays 60fps across all sections
  const lazyVideos = Array.from(
    document.querySelectorAll(".sb-card-video, .classroom-showcase-video, .footer-bg-video")
  );
  if (lazyVideos.length > 0 && "IntersectionObserver" in window) {
    const videoObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          const vid = entry.target;
          if (entry.isIntersecting) {
            const p = vid.play();
            if (p && typeof p.catch === "function") p.catch(() => { });
          } else {
            vid.pause();
          }
        });
      },
      { rootMargin: "160px 0px" }
    );
    lazyVideos.forEach((vid) => {
      vid.pause();
      videoObserver.observe(vid);
    });
  }

  // Infinite 2-banner-video crossfade loop for hero background
  const heroVideoA = document.getElementById("heroBgVideoA");
  const heroVideoB = document.getElementById("heroBgVideoB");
  if (heroVideoA && heroVideoB) {
    const heroClips = [heroVideoA, heroVideoB];
    let activeClipIdx = 0;

    const activateClip = (idx) => {
      activeClipIdx = idx;
      const current = heroClips[idx];
      const other = heroClips[(idx + 1) % 2];
      current.currentTime = 0;
      const playPromise = current.play();
      if (playPromise && typeof playPromise.catch === "function") {
        playPromise.catch(() => { });
      }
      current.classList.add("is-active");
      other.classList.remove("is-active");
      setTimeout(() => {
        if (heroClips[activeClipIdx] !== other) {
          other.pause();
          other.currentTime = 0;
        }
      }, 850);
    };

    const advanceHeroClip = (fromIdx) => {
      if (fromIdx !== activeClipIdx) return;
      activateClip((fromIdx + 1) % 2);
    };

    heroVideoA.addEventListener("ended", () => advanceHeroClip(0));
    heroVideoB.addEventListener("ended", () => advanceHeroClip(1));
    heroVideoA.addEventListener("error", () => advanceHeroClip(0));
    heroVideoB.addEventListener("error", () => advanceHeroClip(1));

    activateClip(0);
  }

  // FAQ Accordion
  const faqItems = document.querySelectorAll("#faqList .faq-item");
  faqItems.forEach((item) => {
    const trigger = item.querySelector(".faq-trigger");
    if (!trigger) return;

    trigger.addEventListener("click", () => {
      const isOpen = item.classList.contains("is-open");

      faqItems.forEach((other) => {
        other.classList.remove("is-open");
        other.querySelector(".faq-trigger")?.setAttribute("aria-expanded", "false");
      });

      if (!isOpen) {
        item.classList.add("is-open");
        trigger.setAttribute("aria-expanded", "true");
      }
    });
  });

  // Enquiry Form Submission
  const enquiryForm = document.getElementById("enquiryForm");
  const formStatus = document.getElementById("formStatus");

  if (enquiryForm && formStatus) {
    enquiryForm.addEventListener("submit", (e) => {
      e.preventDefault();
      formStatus.className = "form-status";
      formStatus.textContent = "";

      if (!enquiryForm.checkValidity()) {
        formStatus.classList.add("is-error");
        formStatus.textContent =
          "Please fill in all required fields and accept the Privacy Policy.";
        enquiryForm.reportValidity();
        return;
      }

      const name = document.getElementById("fullName")?.value.trim() || "there";
      formStatus.classList.add("is-success");
      formStatus.textContent = `Thank you, ${name}! Your enquiry has been received. Our team will reach out shortly.`;
      enquiryForm.reset();
    });
  }

  // Dynamic Copyright Year
  const footerYear = document.getElementById("footerYear");
  if (footerYear) {
    footerYear.textContent = String(new Date().getFullYear());
  }

  // Ensure body has zero leftover margin when using native CSS sticky-reveal footer
  document.body.style.marginBottom = "0px";

  // Floating Scroll-to-Top Button click handler
  if (scrollTopBtn) {
    scrollTopBtn.addEventListener("click", () => {
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
  }

  // Floating Dark Mode ON / OFF Toggle
  const themeToggleBtn = document.getElementById("themeToggleBtn");
  const applyTheme = (isDark) => {
    document.body.classList.toggle("dark-mode", isDark);
    if (themeToggleBtn) {
      themeToggleBtn.setAttribute("aria-pressed", String(isDark));
      themeToggleBtn.setAttribute("title", isDark ? "Switch to Light Mode" : "Switch to Dark Mode");
    }
  };

  try {
    if (localStorage.getItem("ta_theme") === "dark") {
      applyTheme(true);
    }
  } catch { }

  if (themeToggleBtn) {
    themeToggleBtn.addEventListener("click", () => {
      const nextDark = !document.body.classList.contains("dark-mode");
      applyTheme(nextDark);
      try {
        localStorage.setItem("ta_theme", nextDark ? "dark" : "light");
      } catch { }
    });
  }

  // Giant Brand Watermark Hover Spotlight (Footer + Classroom Batches Showcase)
  document.querySelectorAll(".footer-mega-watermark").forEach((wm) => {
    const wmWrap = wm.querySelector(".footer-mega-wrap");
    if (!wmWrap) return;

    wm.addEventListener("pointermove", (e) => {
      const rect = wmWrap.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      wm.style.setProperty("--wm-x", `${x.toFixed(1)}px`);
      wm.style.setProperty("--wm-y", `${y.toFixed(1)}px`);
      wm.classList.add("is-hovered");
    });

    wm.addEventListener("pointerleave", () => {
      wm.classList.remove("is-hovered");
    });
  });

  // Video Modal Triggers (As heard on + Student voices, supports ready empty slots too)
  const modal = document.getElementById("arcadeVideoModal");
  const modalVideo = document.getElementById("arcadeModalVideo");
  const modalEmpty = document.getElementById("arcadeModalEmpty");
  const modalEmptyTitle = document.getElementById("arcadeModalEmptyTitle");

  document.addEventListener("click", (e) => {
    const trigger = e.target.closest("[data-video-src]");
    if (!trigger || trigger.closest("#inside-arcade")) return;
    if (!modal || !modalVideo) return;
    e.preventDefault();

    const src = (trigger.getAttribute("data-video-src") || "").trim();
    const title = trigger.getAttribute("data-video-title") || "Session Video";

    if (src) {
      if (modalEmpty) modalEmpty.hidden = true;
      modalVideo.hidden = false;
      modalVideo.src = src;
      modal.classList.add("is-open");
      modalVideo.play().catch(() => { });
    } else {
      modalVideo.pause();
      modalVideo.removeAttribute("src");
      modalVideo.hidden = true;
      if (modalEmptyTitle) modalEmptyTitle.textContent = title;
      if (modalEmpty) modalEmpty.hidden = false;
      modal.classList.add("is-open");
    }
  });

  // Magnetic Custom Cursor Pill ("Play" on video cards, "Open" on link cards)
  const cursorPill = document.getElementById("sbCursorPill");
  const isFinePointer = window.matchMedia?.("(hover: hover) and (pointer: fine)").matches;

  if (cursorPill && isFinePointer) {
    const labelSpan = cursorPill.querySelector(".sb-cursor-label");
    let activeTarget = null;
    let targetX = -120;
    let targetY = -120;
    let curX = -120;
    let curY = -120;
    let cursorVisible = false;
    let cursorRaf = 0;

    const tickCursor = () => {
      cursorRaf = 0;
      curX += (targetX - curX) * 0.24;
      curY += (targetY - curY) * 0.24;
      const scale = cursorVisible ? 1 : 0.45;
      cursorPill.style.transform = `translate3d(${curX.toFixed(1)}px, ${curY.toFixed(1)}px, 0) scale(${scale})`;

      const dx = Math.abs(targetX - curX);
      const dy = Math.abs(targetY - curY);
      if (cursorVisible || dx > 0.6 || dy > 0.6) {
        cursorRaf = requestAnimationFrame(tickCursor);
      }
    };

    const ensureCursorRaf = () => {
      if (!cursorRaf) {
        cursorRaf = requestAnimationFrame(tickCursor);
      }
    };

    const showCursor = (label, x, y) => {
      if (!cursorVisible) {
        curX = x;
        curY = y;
      }
      targetX = x;
      targetY = y;
      if (labelSpan && labelSpan.textContent !== label) {
        labelSpan.textContent = label;
      }
      cursorVisible = true;
      cursorPill.classList.add("is-visible");
      ensureCursorRaf();
    };

    const hideCursor = () => {
      activeTarget = null;
      if (!cursorVisible) return;
      cursorVisible = false;
      cursorPill.classList.remove("is-visible");
      ensureCursorRaf();
    };

    document.addEventListener("pointermove", (e) => {
      const hit = e.target.closest?.("[data-cursor-label]");
      if (!hit || modal?.classList.contains("is-open")) {
        if (activeTarget) hideCursor();
        return;
      }
      activeTarget = hit;
      const label = hit.getAttribute("data-cursor-label") || "Open";
      showCursor(label, e.clientX, e.clientY);
    }, { passive: true });

    document.addEventListener("pointerleave", hideCursor);
    window.addEventListener("blur", hideCursor);
    window.addEventListener("scroll", () => {
      if (cursorVisible) hideCursor();
    }, { passive: true });
  }
});
