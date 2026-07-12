# Project Data Map — ScratchQuantum

> Purpose: a persistent map of this repo so future work can jump straight to the
> right file instead of re-exploring the codebase. **Keep this updated whenever
> files are added, moved, or an extension's behavior changes.**

## 1. What this project is

A fork of the official [Scratch editor monorepo](https://github.com/scratchfoundation/scratch-editor),
extended with custom "block" extensions that teach K-12 kids quantum computing
concepts (superposition, measurement, Grover's algorithm, hashing vs. quantum
attacks) through Scratch games. Owner: Garrett Boag
(`github.com/GarrettBoag/ScratchQuantum`, origin remote).

## 2. Repo shape

This is the stock scratch-editor npm-workspaces monorepo — unmodified upstream
code except for the 4 quantum extensions and their GUI registration. Don't
re-map the stock packages; just know where they live:

| Package | Path | Role |
|---|---|---|
| scratch-gui | `packages/scratch-gui` | The editor UI (React). Extension *library card* metadata lives here. |
| scratch-vm | `packages/scratch-vm` | The runtime that executes block scripts. Extension *logic* (opcodes) lives here. |
| scratch-render | `packages/scratch-render` | Stage/sprite rendering (WebGL). Untouched. |
| scratch-svg-renderer | `packages/scratch-svg-renderer` | SVG costume processing. Untouched. |

Node version: `20.19.2` (see `.nvmrc`). Package manager: npm workspaces (root
`package.json`), though a `yarn.lock` also exists from repo history — use npm.

## 3. Git branches

- **`quantum_experimental`** ← **the active branch, currently checked out.**
  Has all 4 quantum-extension commits on top of upstream. This is where new
  quantum work should happen.
- `main` — tracks upstream scratchfoundation/scratch-editor, no quantum work.
- `quantum_games` — stale, only has the first (sorting) commit. Superseded by `quantum_experimental`.
- `quantum_editor` — stale snapshot from a monorepo-restructuring experiment (May 2025). Not related to the quantum game work.
- `quantum_classes` (origin only) — unrelated stale snapshot ("ScratchTestCode").

Commit history of the quantum work (oldest → newest), all on `quantum_experimental`:
1. `56fdffa54` feat: add Quantum Sorting Extension
2. `3c5d66262` feat: add quantum qubit and password cracker extensions for K-12 education
3. `d7178a608` fix: lint errors in extensions index
4. `e0b1cf8bb` feat: add PQC encryption/decryption game
5. `112d3c501` feat: improving PQC game quality

## 4. How to run it locally

```
nvm use            # 20.19.2
npm install         # from repo root (workspaces)
```

Two dev-loop options:

- **Quick edits to GUI/blocks-library only:** `cd packages/scratch-gui && npm start` (webpack serve).
- **Editing extension logic in `scratch-vm/src/extensions/**`:** scratch-gui does
  **NOT** import scratch-vm's `src/` directly — it resolves the `scratch-vm`
  package via its `browser` field to `dist/web/scratch-vm.js`, a **built
  bundle** (see `packages/scratch-vm/package.json`, `packages/scratch-gui/webpack.config.js:79`).
  So changes to extension `.js` files won't appear in the running editor until
  scratch-vm is rebuilt. Run in a second terminal:
  `cd packages/scratch-vm && npm run watch` (webpack --progress --watch)
  alongside `scratch-gui`'s `npm start`. This is the #1 gotcha when a change
  "doesn't seem to do anything."

## 5. The quantum extensions (the actual custom content)

All four are registered in two places that must stay in sync:
- **Logic/opcodes**: `packages/scratch-vm/src/extensions/<dir>/index.js`
- **Runtime registration**: `packages/scratch-vm/src/extension-support/extension-manager.js` (~line 27-30, maps `extensionId` → `require(...)`)
- **GUI library card** (icon/name/description shown in the "Add Extension" picker): `packages/scratch-gui/src/lib/libraries/extensions/index.jsx` (~lines 396-455)

| Extension (GUI name) | `extensionId` | Source dir | Size | Status |
|---|---|---|---|---|
| Quantum Sorting Lab | `quantumSorting` | `scratch3_quantum_sorting/` | ~530 lines | **Classical path fixed & verified in-browser** (2026-07-11) — see §6. Quantum superposition/measurement blocks still use the old single-point placement logic (untouched, not yet reworked for the grid). |
| Quantum Qubit | `qubit` | `scratch3_qubit/` | 84 lines | Minimal/skeletal but functional |
| Password Cracker | `quantumCracker` | `scratch3_quantum_cracker/` | 97 lines | Functional (simulated, no real UI game loop) |
| Post Quantum Cryptology | `postQuantumCryptology` | `scratch3_post_quantum_cryptology/` | 161 lines | Functional (simulated) |

Only `quantum-sorting` has its own dedicated icon assets
(`packages/scratch-gui/src/lib/libraries/extensions/quantum-sorting/*.svg`);
the other three extensions currently reuse the quantum-sorting icon as a
placeholder in the GUI library card (not in the block palette itself, which
uses each extension's own embedded base64 `blockIconURI`).

### 5a. Quantum Qubit (`scratch3_qubit/index.js`)
Simplest teaching extension — a single qubit as a state machine, no visuals.
Blocks: `setQubit [0|1]`, `superposition` (command), `measure` (collapses
randomly 0/1), `getQubit` (reporter), `isSuperposition` (boolean). Good
minimal reference for "what superposition/measurement means" in block form.

### 5b. Password Cracker (`scratch3_quantum_cracker/index.js`)
Teaches Grover's algorithm speedup conceptually: classical brute-force
(linear 0000-9999 scan) vs. simulated quantum crack (~√10000 ≈ 100 steps via
a probability-ramp trick, not real Grover simulation). Blocks: `setPassword`,
`classicalCrack`, `quantumCrack`, `getClassicalGuesses`, `getQuantumGuesses`.

### 5c. Post Quantum Cryptology (`scratch3_post_quantum_cryptology/index.js`)
Teaches why bigger hash bit-length resists quantum attacks. Custom djb2-style
hash, computes classical steps (2^bits) vs. quantum steps (2^(bits/2)), and
converts to human-readable crack time assuming 1B ops/sec. Blocks:
`createSecretData`, `setNormalComplexity`, `setIncreasedComplexity [BITS]`
(menu: 1/2/4/8/16/32/64/128/256), `quantumDeceptionAttempt`, plus reporters
for secret data, hash bits, classical/quantum steps, decrypt time.

### 5d. Quantum Sorting Lab (`scratch3_quantum_sorting/index.js`) — the superposition game
A ball-sorting game where balls have a color (red/blue). Bins and balls are
**real sprites created dynamically at runtime** from inside the extension
(not pre-existing sprites in the project) via `_createNewSpriteTarget` /
`_setSvgCostume` (see §6 — this used to be broken, now fixed). Each bin
renders balls sorted into it as a 4-column grid (`GRID_COLS`, fixed) whose
**row count and cell size scale with total ball count** (`_gridRows()`,
`_cellSize()`, `_ballScalePercent()` — see below), bottom row filling first
via `_binSlotPosition`.

Current blocks (classical path, matches the reference mockups): `createBalls`
(4 red + 4 blue, shuffled, scattered starting positions) and, added
2026-07-11, `createManyBalls` (*"create 8 red balls and 8 blue balls"*, 8+8 =
16 total) — both are thin wrappers over a shared `_generateBalls(ballsPerColor)`.
`createBins` (open-top bracket sprites with a "RED"/"BLUE" text label below,
added 2026-07-11 — see label note below). `classicalSort [BALL_ID]` (looks at
the ball's *real* color, auto-picks the matching bin, no manual bin argument
— the point is kids build their own `repeat` loop around it to see
"classical = one at a time"), `getBallColor`, `getScore`, `resetGame`,
`clearVisuals`.

**Ball-count-aware grid (added 2026-07-11):** `gameState.ballsPerColor`
(default 4) drives `_gridRows()` = `ceil((ballsPerColor*2) / GRID_COLS)` and
`_cellSize()` = `round(BASE_CELL_SIZE * BASE_GRID_ROWS / _gridRows())`, so at
the default 4+4 this reproduces the original fixed 2-row/48px grid exactly
(verified byte-for-byte via regression test), while 8+8 doubles rows to 4 and
halves cell size to 24 — same overall bin footprint, denser grid. Ball/phantom
sprites are shrunk to match via `RenderedTarget.setSize(_ballScalePercent())`
(`rendered-target.js:366`, the same API behind "set size to %"); `generateBallSVG`
itself is unchanged (still native 40×40 — the shrink is a sprite scale, not new
SVG). `_generateBalls` auto-redraws existing bins (`createBins()` again) if
the ball count changes after bins were already drawn, so the two blocks work
regardless of script call order.

**Bin labels (added 2026-07-11):** `generateBinSVG(color)` now takes a color
and draws "RED"/"BLUE" text in a strip below the bracket (`LABEL_HEIGHT`).
Because the label adds height below the bracket, `_setSvgCostume` was
extended to accept an optional explicit `rotationCenter` — bins pass
`_binRotationCenter()` (the bracket's own center, excluding the label strip)
so the label doesn't shift the bracket's on-screen alignment with the grid
math. Every other sprite (balls, phantoms) still auto-computes its rotation
center as before.

Verified end-to-end against the live VM (2026-07-11): the original 4+4
classical flow is pixel-for-pixel unchanged (same target count, same 100%
ball scale); `createManyBalls` → `classicalSort` ×16 correctly fills each bin
with 8 half-size, correctly-colored balls; `createManyBalls` →
`superposeAllBalls` → `calculateProbability` ×3 correctly reaches 36 runtime
targets (default stage + cat sprite + 2 bins + 16 balls + 16 phantoms) and
converges opacity 50→100/0 exactly as the 4+4 case does. Screenshots confirm
both bins visibly labeled and sized correctly in all three scenarios.

`classicalSort` returns a `Promise` that resolves after
`CLASSICAL_SORT_DELAY_MS` (500ms, constant near the top of the file) —
scratch-vm's sequencer awaits any Promise a block returns before running the
next block in the script, so this pauses the kid's `repeat` loop for half a
second per ball without needing a separate "wait" block. Verified by timing
7 chained calls against the live VM: ~3500ms total (7 × 500ms).

**Quantum path (built and verified 2026-07-11):** the old per-ball mechanic
(`setMode`, `createSuperposition [BALL_ID]`, `updateQuantumState [BALL_ID]`,
`measureAllBalls`, `positionBall [BALL_ID] [BIN]` — all dead/unused code from
before this pass) was removed and replaced with two all-balls blocks:

- `superposeAllBalls` (*"put all balls into superposition"*, no args) — for
  every ball: its existing sprite stays in its true-colored bin (ghost 50%),
  and a new **phantom sprite** (`gameState.phantomSprites[ballId]`, same
  costume) is created in the *other* bin, also ghost 50%. Slot index = the
  ball's position in `gameState.balls` (0-7), used identically in both bins
  — since there are exactly 8 balls, this exactly fills each bin's existing
  4×2 grid with one representation of every ball. This is why a single
  Scratch sprite-per-ball design doesn't work here: a sprite can only be in
  one place, so "in both bins at once" genuinely needs two sprites per ball.
- `calculateProbability` (*"Calculate Probability"*, no args) — for every
  ball still in superposition, advances `ball.probabilitySteps` (capped at
  `SUPERPOSITION_STEPS = 3`) and sets ghost effects via `_superpositionGhost`:
  correct-bin sprite ghost goes 50→33→17→0 (fading in), wrong-bin phantom
  goes 50→67→83→100 (fading to invisible). At step 3 the ball is marked
  resolved (`inSuperposition = false`, `currentBin = ball.color`,
  `gameState.score++`, shared counter with `classicalSort`). Calling it again
  after step 3 is a safe no-op for that ball. Phantoms are **not** disposed
  once invisible — they just stay at ghost 100.

  Unlike `classicalSort` (which does its work immediately and delays
  *after*, before the next block runs), `calculateProbability` waits
  `CALCULATE_PROBABILITY_DELAY_MS` (500ms) **first** — the ghost-effect
  update itself happens inside the `setTimeout` callback, not before it — so
  the pause is felt as "thinking" before each fade step rather than a beat
  after it. Verified against the live VM: reading a ball's opacity
  synchronously right after calling `calculateProbability` (before awaiting
  its Promise) still shows the pre-call value; only after the ~500ms wait
  does it show the updated value.

`getBallPosition` and `getSuperpositionOpacity [BALL_ID] [BIN]` were kept but
rewritten against `inSuperposition`/`probabilitySteps` instead of the removed
`mode`/`quantumState` fields.

Verified against the live VM: after `createBins`→`createBalls`→
`superposeAllBalls`, target count goes 12→20 (8 balls + 8 phantoms); a
sampled ball starts at 50/50 opacity, then 67/33 → 83/17 → 100/0 over three
`calculateProbability` calls, with `getBallPosition` flipping from
`'superposition'` to the ball's real color exactly at step 3. Screenshots
confirm both bins visually go from a full 4×2 grid of translucent mixed-color
balls to 4 solid balls per bin with the wrong-colored ones fully invisible —
matching the reference mockups.

## 6. Sprite-creation bug — fixed 2026-07-11

**Was:** `createBinSprite`/`createBallSprite` called
`runtime.createTarget(name)`, a method that never existed on
`Runtime.prototype` — every "create bins/balls" click threw immediately and
nothing ever rendered. Costume construction and `setCostume(name, 0)` were
also wrong (wrong object shape / wrong signature — `setCostume` is
index-based).

**Fix (now in place):** two small helpers reused from patterns already
proven elsewhere in scratch-vm:
```js
// Real sprite creation, same as control.js's "create clone of" block:
// src/blocks/scratch3_control.js#createClone, src/sprites/sprite.js#createClone
_createNewSpriteTarget (name) {
    const sprite = new Sprite(null, this.runtime);
    sprite.name = name;
    const target = sprite.createClone();
    this.runtime.addTarget(target);
    return target;
}

// Costume-from-SVG, same as src/import/load-costume.js#loadVector_
_setSvgCostume (target, svgString, costumeName) {
    const skinId = this.runtime.renderer.createSVGSkin(svgString);
    const rotationCenter = this.runtime.renderer.getSkinRotationCenter(skinId);
    target.addCostume({
        name: costumeName, bitmapResolution: 1, skinId,
        size: this.runtime.renderer.getSkinSize(skinId),
        rotationCenterX: rotationCenter[0], rotationCenterY: rotationCenter[1],
        dataFormat: 'svg'
    });
    target.setCostume(target.getCostumes().length - 1);
}
```
Disposal (`clearVisuals`) uses the real `runtime.stopForTarget` +
`runtime.disposeTarget` pair (same as `control.js`'s "delete this clone"
block) instead of the old, nonexistent `sprite.remove()`.

**Verified:** rebuilt scratch-vm (`npm run build`), ran scratch-gui dev
server, drove it with Playwright (`chromium-cli` isn't installed in this
environment — used `playwright-core` + the cached Chromium in
`~/Library/Caches/ms-playwright` directly instead), added the extension
through the real "Add Extension" picker, then exercised
`createBins`/`createBalls`/`classicalSort` directly against the live VM
instance (found via a React-fiber walk from the stage DOM node, since
scratch-gui doesn't expose `window.vm`). Confirmed: 10 new sprites appear in
the sprite pane (`red_bin`, `blue_bin`, `ball_1`..`ball_8`), no console
errors, and the stage visually shows 4 red balls in the left bin and 4 blue
balls in the right bin, each in the grid layout, matching the mockups.

## 7. Quick file-path index

```
ScratchQuantum/
├── DATAMAP.md                                              ← this file
├── packages/scratch-vm/src/
│   ├── extensions/
│   │   ├── scratch3_qubit/index.js                         (§5a)
│   │   ├── scratch3_quantum_cracker/index.js                (§5b)
│   │   ├── scratch3_post_quantum_cryptology/index.js         (§5c)
│   │   └── scratch3_quantum_sorting/index.js                 (§5d, classical path fixed §6)
│   ├── extension-support/extension-manager.js                (extensionId → require map, ~L27-30)
│   ├── engine/runtime.js                                     (has addTarget, NOT createTarget)
│   ├── sprites/sprite.js                                     (real Sprite/clone creation pattern, now used by §6)
│   └── serialization/sb3.js                                  (another real sprite-creation reference, ~L956)
└── packages/scratch-gui/src/lib/libraries/extensions/
    ├── index.jsx                                             (GUI library cards, ~L396-455)
    └── quantum-sorting/                                      (dedicated icon SVGs)
```
