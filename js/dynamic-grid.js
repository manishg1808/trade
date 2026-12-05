// Dynamic Grid Gallery — Originkit (adapted to vanilla JS for the Programs section)
(function () {
  const grid = document.getElementById("programsDynamicGrid");
  if (!grid) return;

  const tiles = Array.from(grid.querySelectorAll(".dgg-program-tile"));
  const n = tiles.length;
  if (n === 0) return;

  const SHRINK = 0.9;
  const EXPAND = 1.65;
  let active = null;

  function getCols() {
    return window.innerWidth <= 640 ? 1 : 2;
  }

  function tracks(count, activeIdx) {
    return Array.from({ length: count }, (_, i) =>
      activeIdx === null ? "1fr" : i === activeIdx ? `${EXPAND}fr` : `${SHRINK}fr`
    ).join(" ");
  }

  function updateGrid() {
    const cols = getCols();
    const rows = Math.ceil(n / cols);

    if (cols === 1) {
      grid.style.gridTemplateColumns = "1fr";
      grid.style.gridTemplateRows = `repeat(${n}, auto)`;
    } else {
      const activeRow = active === null ? null : Math.floor(active / cols);
      const activeCol = active === null ? null : active % cols;
      grid.style.gridTemplateColumns = tracks(cols, activeCol);
      grid.style.gridTemplateRows = tracks(rows, activeRow);
    }

    tiles.forEach((tile, i) => {
      const isOn = active === i;
      tile.dataset.on = isOn ? "true" : "false";
      tile.classList.toggle("is-active", isOn);
    });
  }

  tiles.forEach((tile, i) => {
    tile.addEventListener("mouseenter", () => {
      active = i;
      updateGrid();
    });

    tile.addEventListener("focus", () => {
      active = i;
      updateGrid();
    });

    tile.addEventListener("pointerdown", (e) => {
      if (e.pointerType !== "mouse") {
        if (e.target.closest("a") && active === i) return;
        active = active === i ? null : i;
        updateGrid();
      }
    });

    tile.addEventListener("keydown", (e) => {
      const cols = getCols();
      const stepMap = {
        ArrowRight: 1,
        ArrowLeft: -1,
        ArrowDown: cols,
        ArrowUp: -cols,
      };
      if (e.key === "Escape") {
        active = null;
        tile.blur();
        updateGrid();
        return;
      }
      const step = stepMap[e.key];
      if (step === undefined) return;
      const next = i + step;
      if (next < 0 || next >= n) return;
      e.preventDefault();
      tiles[next].focus();
    });
  });

  grid.addEventListener("mouseleave", () => {
    active = null;
    updateGrid();
  });

  grid.addEventListener("focusout", (e) => {
    if (!grid.contains(e.relatedTarget)) {
      active = null;
      updateGrid();
    }
  });

  window.addEventListener("resize", updateGrid);
  updateGrid();
})();
