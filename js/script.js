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

  // Show glass navbar background after 90% of hero banner is scrolled
  const heroSection = document.querySelector(".hero-section");
  function handleHeaderScroll() {
    if (!siteHeader) return;
    const threshold = heroSection ? heroSection.offsetHeight * 0.9 : 500;
    siteHeader.classList.toggle("scrolled", window.scrollY >= threshold);
  }

  handleHeaderScroll();
  window.addEventListener("scroll", handleHeaderScroll, { passive: true });
  window.addEventListener("resize", handleHeaderScroll, { passive: true });

  // Toggle mobile navigation drawer
  if (menuToggle && mainNav) {
    menuToggle.addEventListener("click", () => {
      const isOpen = mainNav.classList.toggle("open");
      menuToggle.classList.toggle("active", isOpen);
      menuToggle.setAttribute("aria-expanded", String(isOpen));
    });
  }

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
      mainNav.classList.remove("open");
      menuToggle.classList.remove("active");
      menuToggle.setAttribute("aria-expanded", "false");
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
        mainNav.classList.remove("open");
        menuToggle?.classList.remove("active");
        menuToggle?.setAttribute("aria-expanded", "false");
      }
    }
  });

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

  // Floating Scroll-to-Top Button with Circular SVG Progress Ring
  const scrollTopBtn = document.getElementById("scrollTopBtn");
  const scrollRingProgress = document.getElementById("scrollRingProgress");
  const RING_CIRCUMFERENCE = 138.2;

  const updateScrollProgress = () => {
    if (!scrollTopBtn || !scrollRingProgress) return;
    const scrollY = window.scrollY || window.pageYOffset || 0;
    const docHeight = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    const scrollFraction = Math.min(1, Math.max(0, scrollY / docHeight));
    const offset = RING_CIRCUMFERENCE - scrollFraction * RING_CIRCUMFERENCE;
    scrollRingProgress.style.strokeDashoffset = offset.toFixed(2);
    const showScrollTop = scrollY > 280;
    scrollTopBtn.classList.toggle("is-visible", showScrollTop);
    document.body.classList.toggle("has-scroll-top", showScrollTop);
  };

  if (scrollTopBtn) {
    updateScrollProgress();
    window.addEventListener("scroll", updateScrollProgress, { passive: true });
    window.addEventListener("resize", updateScrollProgress);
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

  // Classroom Batches 16:9 Showcase Scroll Width Expansion (70% -> 90% on scroll)
  const classroomCard = document.getElementById("classroomShowcaseCard");
  if (classroomCard) {
    const reducedMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    let widthTicking = false;

    const updateClassroomWidth = () => {
      widthTicking = false;
      if (reducedMotion || window.innerWidth <= 768) {
        classroomCard.style.width = "90%";
        classroomCard.classList.add("is-inview");
        return;
      }

      const rect = classroomCard.getBoundingClientRect();
      const vh = window.innerHeight || 800;
      const startTop = vh * 0.92;
      const endTop = vh * 0.32;
      const raw = (startTop - rect.top) / Math.max(1, startTop - endTop);
      const t = Math.min(1, Math.max(0, raw));
      const eased = 1 - Math.pow(1 - t, 2);
      const targetWidth = 70 + 20 * eased;
      classroomCard.style.width = `${targetWidth.toFixed(2)}%`;
      classroomCard.classList.toggle("is-inview", t >= 0.95);
    };

    const scheduleWidthUpdate = () => {
      if (!widthTicking) {
        widthTicking = true;
        requestAnimationFrame(updateClassroomWidth);
      }
    };

    updateClassroomWidth();
    window.addEventListener("scroll", scheduleWidthUpdate, { passive: true });
    window.addEventListener("resize", scheduleWidthUpdate);
  }
});
