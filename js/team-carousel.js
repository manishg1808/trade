// Horizontal Expanding Mentor Accordion (#team — Stockburner "Your Mentors" Style)
(function () {
  const accordion = document.getElementById("mentorAccordion");
  if (!accordion) return;

  const cards = Array.from(accordion.querySelectorAll(".mentor-card"));
  if (cards.length === 0) return;

  let activeIdx = Math.max(
    0,
    cards.findIndex((card) => card.classList.contains("is-active"))
  );
  let hoverTimer = 0;

  function activateCard(nextIdx) {
    if (nextIdx < 0 || nextIdx >= cards.length || nextIdx === activeIdx) return;
    activeIdx = nextIdx;

    cards.forEach((card, idx) => {
      const isActive = idx === activeIdx;
      card.classList.toggle("is-active", isActive);
      card.setAttribute("aria-expanded", String(isActive));
    });
  }

  cards.forEach((card, idx) => {
    card.addEventListener("click", (e) => {
      clearTimeout(hoverTimer);
      if (card.classList.contains("is-active") && e.target.closest("a")) {
        return;
      }
      activateCard(idx);
    });

    card.addEventListener("pointerenter", (e) => {
      if (e.pointerType !== "mouse" || window.innerWidth <= 900) return;
      clearTimeout(hoverTimer);
      hoverTimer = setTimeout(() => activateCard(idx), 110);
    });

    card.addEventListener("pointerleave", () => {
      clearTimeout(hoverTimer);
    });

    card.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        if (document.activeElement && document.activeElement.tagName === "A") return;
        e.preventDefault();
        activateCard(idx);
      } else if (e.key === "ArrowRight" || e.key === "ArrowDown") {
        e.preventDefault();
        const next = (idx + 1) % cards.length;
        activateCard(next);
        cards[next].focus();
      } else if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
        e.preventDefault();
        const prev = (idx - 1 + cards.length) % cards.length;
        activateCard(prev);
        cards[prev].focus();
      }
    });
  });

  // Normalize initial state
  cards.forEach((card, idx) => {
    const isActive = idx === activeIdx;
    card.classList.toggle("is-active", isActive);
    card.setAttribute("aria-expanded", String(isActive));
  });
})();
