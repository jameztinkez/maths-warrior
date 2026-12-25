# Maths Warrior

**Play it:** https://jameztinkez.github.io/maths-warrior/

A 3D browser game about bending curves with formulas. There are three ways to hit a target,
each worth more than the one before:

- **Drag (100):** pull the curve in the picture and watch the formula change.
- **Tweak (120):** change any number in the formula and watch the curve change. Any mix that hits the target
  counts, with 60 more for following the preferred line.
- **Solve (200):** pick the right formula, then work out the numbers with no curve to help.

Those are the points for a hit within 3 attempts. Within 10 it's half, and after that a quarter.
There's no limit on attempts.

This is a five-level prototype to find out whether the idea is fun.

```bash
npm install
npm run dev
```

`npm test` checks that every puzzle can be solved. Add `?all` to the address to open every level.

- `src/levels.ts`: the puzzles, their formulas, hints and rules. New levels go here.
- `src/formula.ts`: turns one written formula into letters, numbers and an answer.
- `src/stage.ts`: the 3D scene, dragging and playback.
- `src/main.ts`: the formula panel, points and the three ways to play.
- `src/map.ts`: the level tree.
- `TODO.md`: ideas for later.
