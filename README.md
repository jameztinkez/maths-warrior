# Maths Warrior

**Play it:** https://jameztinkez.github.io/maths-warrior/

A 3D browser game about bending curves with formulas. Each level opens by asking which
formula fits. There are three ways to hit a target, and you can switch between them at any time:

- **Solve (200):** pick the right formula, then work out the numbers with no curve to help. Levels start here.
- **Tweak (120):** change any number in the formula and watch the curve change. Any mix that hits the target
  counts, with 60 more for following the preferred line.
- **Drag (100):** pull the curve in the picture and watch the formula change.

Those are the points for a hit within 3 attempts. Within 10 it's half, and after that a quarter.
There's no limit on attempts.

There are 71 levels in ten branches: a short start, then pure maths, motion, space, waves, chance,
flow, electricity, machines (cranes, boats and engines) and four boss levels that mix them. They run from one formula with one number to find,
up to calculus, spinning numbers and Bayes' rule.

```bash
npm install
npm run dev
```

`npm test` checks every puzzle in every level: the answers win, wrong formulas and near misses lose,
and the picture never gives the answer away. Add `?all` to the address to open every level.
Pushing to `main` runs the tests and then publishes the game.

- `src/levels/`: one file for each branch. A level is its formulas, puzzles, hints, rules and picture.
- `src/core.ts`: what a level is made of.
- `src/scenes.ts`: pieces of picture that levels share, such as graphs, planes and tanks.
- `src/formula.ts`: turns one written formula into letters, numbers and an answer.
- `src/kit.ts` and `src/stage.ts`: the 3D drawing tools, dragging and playback.
- `src/main.ts`: the formula panel, points and the three ways to play.
- `src/fit.ts`: the layout for the space there is, including a phone on its side or with its keyboard open.
- `src/map.ts`: the level tree.
- `tools/play-all.js`: plays every level in a real browser.
- `TODO.md`: ideas for later.
