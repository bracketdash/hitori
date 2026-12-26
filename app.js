/* Hitori: the page. The rules and the solver live in solver.js; Playset.puzzle has the moves, hints, Auto and saving. */
(() => {
  "use strict";
  const S = window.HitoriSolver;
  const MAX_MS = 4000; // past this, the solver gives up rather than freeze the page
  const SHADED = 1, KEPT = 2; // the marks: shaded, or circled to say it stays

  const boardEl = document.getElementById("board");
  const padEl = document.getElementById("pad");

  let pendingOne = -1; // on boards of 10 and 12, a typed 1 that a second digit could make 10, 11 or 12

  const shading = (marks) => marks.map((m) => (m === SHADED ? 1 : 0));

  /** Shaded squares that break a rule on sight: two side by side. */
  function touching(n, marks) {
    const bad = new Set();
    marks.forEach((m, i) => { if (m === SHADED) for (const j of S.neighbors(n, i)) if (marks[j] === SHADED) bad.add(i); });
    return bad;
  }

  /* ---------- the board ---------- */

  let squares = [];
  let builtFor = 0;

  function build(n) {
    if (builtFor === n) return;
    builtFor = n;
    boardEl.style.setProperty("--n", n);
    boardEl.dataset.size = n;
    boardEl.textContent = "";
    squares = Array.from({ length: n * n }, (_, i) => {
      const el = document.createElement("button");
      el.type = "button";
      el.className = "ps-plain sq";
      el.dataset.i = i;
      el.appendChild(document.createElement("span"));
      return boardEl.appendChild(el);
    });
    // The pad offers the numbers this size uses, and an eraser.
    padEl.textContent = "";
    for (let v = 1; v <= n; v++) padEl.insertAdjacentHTML("beforeend", `<button type="button" class="ps-key" data-n="${v}">${v}</button>`);
    padEl.insertAdjacentHTML("beforeend", '<button type="button" class="ps-key" data-n="0" aria-label="Erase"><svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path d="M4 4l8 8M12 4l-8 8" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" /></svg></button>');
    padEl.style.setProperty("--ps-keys-cols", n + 1 <= 7 ? n + 1 : Math.ceil((n + 1) / 2));
  }

  function draw(page) {
    const { size: n, cells } = page.puzzle, { setup } = page;
    build(n);
    const marks = setup ? cells.map(() => 0) : page.marks, bad = touching(n, marks);
    squares.forEach((el, i) => {
      const v = cells[i], m = marks[i];
      el.firstChild.textContent = v || "";
      el.classList.toggle("is-selected", page.setup && i === page.selected);
      el.classList.toggle("is-shaded", m === SHADED);
      el.classList.toggle("is-found", m === SHADED && !!page.by[i]);
      el.classList.toggle("is-kept", m === KEPT);
      el.classList.toggle("is-error", bad.has(i));
      el.classList.toggle("is-new", page.latest.has(i));
      el.tabIndex = i === page.selected ? 0 : -1;
      el.setAttribute("aria-label", `Row ${Math.floor(i / n) + 1}, column ${(i % n) + 1}: ${v || "empty"}${m === SHADED ? ", shaded" : m === KEPT ? ", kept" : ""}`);
    });
  }

  function put(page, i, v) {
    const cells = page.puzzle.cells.slice();
    cells[i] = v;
    page.change({ ...page.puzzle, cells });
  }

  /** Put a number in the selected square and move on to the next. */
  function enter(page, v) {
    put(page, page.selected, v);
    if (page.selected < page.puzzle.cells.length - 1) page.selected++;
    draw(page);
    focus(page.selected);
  }

  const focus = (i) => { if (boardEl.contains(document.activeElement)) squares[i].focus(); };

  const page = Playset.puzzle({
    storageKey: "hitori",
    most: KEPT,
    things: "squares",
    none: "No shading fits this board.",
    how: {
      play: "Tap a square to shade it. Tap again to circle it, if you know it stays, and once more to clear it.",
      setup: "Tap a square, then each number in turn, row by row.",
    },
    read: (s) => (S.SIZES.includes(s.size) && Array.isArray(s.cells) && s.cells.length === s.size * s.size && s.cells.every((v) => Number.isInteger(v) && v >= 0 && v <= s.size) ? { size: s.size, cells: s.cells.slice() } : null),
    random: (size = 6, last) => S.parse(Playset.random.another(HitoriPuzzles[size], last && last.size === size ? S.write(last) : null)),
    clear: (p) => ({ size: p.size, cells: new Array(p.size * p.size).fill(0) }),
    blank: (p) => !p.cells.some(Boolean),
    resize(p, n) {
      const cells = new Array(n * n).fill(0), old = p.size;
      for (let r = 0; r < Math.min(n, old); r++) for (let c = 0; c < Math.min(n, old); c++) {
        const v = p.cells[r * old + c];
        if (v <= n) cells[r * n + c] = v;
      }
      return { size: n, cells };
    },
    count: (p) => p.cells.length,
    solve(p) {
      const left = p.cells.filter((v) => !v).length;
      if (left) return Object.assign([], { why: `${left === 1 ? "A square is" : `${left} squares are`} still empty. Fill ${left === 1 ? "it" : "them"} in with Set up.` });
      return S.solveAll(p.size, p.cells, 2, MAX_MS);
    },
    right: (mark, answer) => !mark || (mark === SHADED) === (answer === 1),
    next(p, marks, answer) {
      const s = S.next(p.size, p.cells, marks.flatMap((m, i) => (m === SHADED ? [i] : [])), answer);
      return s && { got: [[s.i, SHADED]], words: `Shade the ${p.cells[s.i]} at row ${Math.floor(s.i / p.size) + 1}, column ${(s.i % p.size) + 1}. ${s.why || "This one is harder to see."}` };
    },
    finished: (p, marks) => p.cells.every(Boolean) && S.check(p.size, p.cells, shading(marks)),
    pace: () => 700, // (there are only a few to shade)
    name: (i, v, p) => `${v === SHADED ? "Shading" : "Keeping"} the ${p.cells[i]} at row ${Math.floor(i / p.size) + 1}, column ${(i % p.size) + 1}`,
    focus,
    draw,
    key(e, page) {
      const n = page.puzzle.size, i = page.selected;
      if (!page.setup) {
        if (e.key === "Backspace" || e.key === "Delete") page.mark([[i, 0]]);
        return;
      }
      if (/^[0-9]$/.test(e.key)) {
        const d = +e.key, at = pendingOne;
        pendingOne = -1;
        // A 1 just typed on a board of 10 or 12, then a second digit: 10, 11 or 12.
        if (at >= 0 && at === i && page.puzzle.cells[at] === 1) {
          if (10 + d <= n) { enter(page, 10 + d); return; }
          page.selected = Math.min(at + 1, n * n - 1);
        }
        if (d === 0) put(page, page.selected, 0);
        else if (d === 1 && n >= 10) { // wait to see if a second digit follows
          pendingOne = page.selected;
          put(page, page.selected, 1);
          draw(page);
          focus(page.selected);
        } else if (d <= n) enter(page, d);
      } else if (e.key === "Backspace" || e.key === "Delete") put(page, i, 0);
      else if (e.key === "Enter" && pendingOne === i) { // done with the 1: on to the next square
        pendingOne = -1;
        page.selected = Math.min(i + 1, n * n - 1);
        draw(page);
        focus(page.selected);
      }
    },
  });

  boardEl.addEventListener("click", (e) => {
    const sq = e.target.closest(".sq");
    if (!sq) return;
    const i = page.selected = +sq.dataset.i;
    pendingOne = -1;
    if (!page.setup) page.mark([[i, (page.marks[i] + 1) % 3]]);
    draw(page);
  });

  padEl.addEventListener("click", (e) => {
    const k = e.target.closest(".ps-key");
    if (!k || !page.setup) return;
    pendingOne = -1;
    if (+k.dataset.n) enter(page, +k.dataset.n);
    else put(page, page.selected, 0);
  });
  window.HitoriApp = page;
})();
