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

  // Show navbar background only after scrolling
  function handleHeaderScroll() {
    if (!siteHeader) return;
    siteHeader.classList.toggle("scrolled", window.scrollY > 20);
  }

  handleHeaderScroll();
  window.addEventListener("scroll", handleHeaderScroll, { passive: true });

  // Toggle mobile navigation drawer
  if (menuToggle && mainNav) {
    menuToggle.addEventListener("click", () => {
      const isOpen = mainNav.classList.toggle("open");
      menuToggle.classList.toggle("active", isOpen);
      menuToggle.setAttribute("aria-expanded", String(isOpen));
    });
  }

  // Toggle COURSE dropdown
  if (courseDropdown && dropdownTrigger) {
    dropdownTrigger.addEventListener("click", (event) => {
      event.stopPropagation();
      const isOpen = courseDropdown.classList.toggle("open");
      dropdownTrigger.setAttribute("aria-expanded", String(isOpen));
    });

    // Open on hover for desktop viewports
    courseDropdown.addEventListener("mouseenter", () => {
      if (window.innerWidth > 900) {
        courseDropdown.classList.add("open");
        dropdownTrigger.setAttribute("aria-expanded", "true");
      }
    });

    courseDropdown.addEventListener("mouseleave", () => {
      if (window.innerWidth > 900) {
        courseDropdown.classList.remove("open");
        dropdownTrigger.setAttribute("aria-expanded", "false");
      }
    });
  }

  // Close dropdown and mobile menu when clicking outside
  document.addEventListener("click", (event) => {
    if (courseDropdown && !courseDropdown.contains(event.target)) {
      courseDropdown.classList.remove("open");
      dropdownTrigger?.setAttribute("aria-expanded", "false");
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

  // Infinite sequential background playlist: 3 videos -> 2 images -> repeat
  const heroBgVideo = document.getElementById("heroBgVideo");
  const heroBgImage = document.getElementById("heroBgImage");

  if (heroBgVideo && heroBgImage) {
    const bgPlaylist = [
      { type: "video", src: "video/13b13b24fa57e21b61524cfda2f613fb_720w.mp4" },
      { type: "video", src: "video/9ce92bd1b63adb9e1d1c5799212ca62e_720w.mp4" },
      { type: "video", src: "video/c1b9d3ecd39aa1c38b05b0ee0fbcab34_720w.mp4" },
      { type: "image", src: "img/trading-bg.jpg", duration: 4500 },
      { type: "image", src: "img/1.jpg", duration: 4500 }
    ];

    let currentIndex = 0;
    let imageTimer = null;

    function playNextItem() {
      currentIndex = (currentIndex + 1) % bgPlaylist.length;
      showPlaylistItem(currentIndex);
    }

    function showPlaylistItem(index) {
      if (imageTimer) {
        clearTimeout(imageTimer);
        imageTimer = null;
      }

      const item = bgPlaylist[index];
      if (item.type === "video") {
        heroBgImage.classList.remove("is-active");
        heroBgVideo.classList.remove("is-hidden");
        heroBgVideo.src = item.src;
        heroBgVideo.load();
        const playPromise = heroBgVideo.play();
        if (playPromise && typeof playPromise.catch === "function") {
          playPromise.catch(() => {});
        }
      } else {
        heroBgVideo.pause();
        heroBgVideo.classList.add("is-hidden");
        heroBgImage.src = item.src;
        heroBgImage.classList.add("is-active");
        imageTimer = setTimeout(playNextItem, item.duration || 4500);
      }
    }

    heroBgVideo.addEventListener("ended", playNextItem);
    heroBgVideo.addEventListener("error", playNextItem);

    showPlaylistItem(0);
  }

  // Inside the Arcade inline video play toggle
  const arcadeVideoWrap = document.getElementById("arcadeVideoWrap");
  const arcadeVideo = document.getElementById("arcadeVideo");
  const arcadePlayBtn = document.getElementById("arcadePlayBtn");
  const arcadeExploreLink = document.getElementById("arcadeExploreLink");

  function toggleArcadeVideo() {
    if (!arcadeVideo || !arcadeVideoWrap) return;
    if (arcadeVideo.paused) {
      arcadeVideo.controls = true;
      arcadeVideo.play().catch(() => {});
      arcadeVideoWrap.classList.add("is-playing");
    } else {
      arcadeVideo.pause();
      arcadeVideoWrap.classList.remove("is-playing");
    }
  }

  if (arcadePlayBtn) {
    arcadePlayBtn.addEventListener("click", toggleArcadeVideo);
  }

  if (arcadeExploreLink) {
    arcadeExploreLink.addEventListener("click", (e) => {
      e.preventDefault();
      toggleArcadeVideo();
    });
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
});
