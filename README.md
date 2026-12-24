# Hitori Solver

Hitori is a board full of numbers. Shade some squares so that no number shows twice in any row or column, no two shaded squares touch side by side, and the squares left unshaded are all joined into one area.

1. Go here: https://bracketdash.github.io/hitori/
2. Pick the board size: 5 to 10, or 12, squares a side.
3. Fill in the numbers: tap a square, then its number on the pad (or type it), and the next square is picked for you. On boards of 10 and 12, type 1 then 0, 1 or 2 for the two-digit numbers, or tap them on the pad. Arrow keys move, and the × key or Backspace empties a square.
4. Tap Solve. The squares to shade turn the accent color. If a square is still empty, it says how many. If no shading works, the bar turns red. If more than one does, it shows one and says so.
5. Or tap *Shade one square* for just the next one: a square that can be worked out from those shaded so far, and how.
6. Or fill in a random puzzle, one with exactly one answer.
7. **Auto** keeps showing squares until it's solved. With no puzzle in, it starts on a random one. Turn on *Auto goes on to another puzzle* to keep it going, and use the arrow at the top right to speed it up.

Undo goes back a step, whether that was Solve, one more square shown or a change to the puzzle, Clear empties the board, and the puzzle is saved in your browser.

## How it works

As in every published Hitori, a square is only shaded to get rid of a repeat. (The rules on their own would let you shade a square for no reason, as long as it touched no other shaded square, and then almost no puzzle would have one answer.)

The solver keeps each square as shaded, unshaded or not known yet, and spreads what it knows. A shaded square's neighbors are unshaded. An unshaded square's repeats in its row and column are shaded. A square with no repeats, or whose repeats are all shaded, is unshaded. A square whose shading would cut the unshaded area in two is unshaded. When that stalls, each unknown square is tried both ways: if one way breaks a rule, it's the other. Only when that finds nothing does it guess, and look for a second answer, which is how it knows there's more than one. Even a 12 × 12 takes a few milliseconds; it stops after four seconds anyway rather than ever freeze the page.

The random puzzles (12 of each size, in `puzzles.js`) were made by picking squares to shade (none touching, the rest joined), filling the others from a shuffled Latin square so nothing repeats, and giving each shaded square the number of an unshaded square in its row or column; any with more than one answer were thrown away.

Showing one step at a time uses plainer rules than the solver, the kind you'd use by hand, and picks the first step they settle. When they settle nothing, it takes the likeliest place to look from the full answer and says that one is harder to see.

## Built with

[Playset](https://bracketdash.github.io/playset/) draws the page: its stylesheet, the Auto button, the number pad, the status bar, the help window and the light / dark / system switch. Its utils plugin saves the board with its Undo steps, finds the squares beside each one, moves between squares with the arrow keys and picks a random puzzle different from the last. All of it loads from jsDelivr, and the switch for how fast Auto goes comes from [Hatchlings](https://github.com/bracketdash/hatchlings), so the folder is just the page, `app.js` (the page's code), `solver.js` (the rules and the solver), `puzzles.js` (the random puzzles) and `styles.css`. Open `index.html` straight from disk, or see it live.

Tests: `npm install`, then `npm test`. `tests/solver.test.js` checks the rules, the solver against a plain search of every shading of 3 × 3, 4 × 4 and 5 × 5 boards (every answer and only those, on 480 boards with none, one or many answers), that each puzzle in `puzzles.js` has exactly one answer, and that hard 12 × 12 boards stay fast. It also shows every puzzle a step at a time to the end, and checks that a step which gives a reason holds in every answer that fits what's shown, on puzzles with several answers. `tests/page.test.js` checks that `index.html` asks for the newest copy of each file. Run `npm run stamp` after changing one, so nobody's browser mixes the new page with an old file it had saved.
