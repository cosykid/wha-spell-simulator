# tests/

Unit tests for the pure core: recognition, the compiler, the cast, presets, and stroke math. No browser, no DOM.

## How to run

```sh
npm run test:unit                                # svelte-kit sync, then node --import tsx --test tests/*.test.ts
node --import tsx --test tests/spellPlan.test.ts # a single file while iterating
npm run test:golden                              # the cast and plan golden tiers, in tests/golden/
npm run test:golden:update                       # rewrite their baselines
```

The whole suite is ~775 tests in ~25s. Run it before you commit.

The `svelte-kit sync` in front of it is load-bearing. A couple of suites reach
modules that import `$lib` at runtime, and that alias resolves only through the
tsconfig sync generates, so without it those files fail to load and their tests
quietly do not run at all: CI counted 366 tests where a local run counted 373.
Run the sync yourself before using the single-file form on a fresh clone.

## Map

Load-bearing coverage, largest first:

- [`symbolRecognition.test.ts`](symbolRecognition.test.ts) — `recognizeCandidates` against the real dictionary: rotation invariance, sigil-versus-sign confusion, contamination.
- [`castVolume.test.ts`](castVolume.test.ts): the substrate's pure core. The per-element response matrix, the chip-law numbers, tracer replay determinism, the flow as one sum with its two groups, the valve's gate, the one matter law answered two ways by flame and water, water's pool against earth's mound and heap, a whirl that grows no arms, the shared pool, and the canon physics laws (the element's grip, the excluded volume, one body per group, rigidity under focus, crystal setting in the air, the light beam, the held cushion), each tagged with the ground-truth section it pins. The painter is a pure function of this state and the look tier owns its pixels.
- [`castSteadyFlow.test.ts`](castSteadyFlow.test.ts): the laws that keep a fed form standing, from [`../docs/animation-flow.md`](../docs/animation-flow.md). The feed drawing on what has settled down to its row's share, set lattice never given back, kin that pass fast lending each other no motion, a pushed heap standing and slumping, a heap answering the push under it, the landed crowd counted where it lies, a column thrown at its mouth and only guided after, and a leaning wall bearing weight. Both suites build their casts with [`volumeRig.ts`](volumeRig.ts).
- [`castFlowKinds.test.ts`](castFlowKinds.test.ts) and [`castFlowThrows.test.ts`](castFlowThrows.test.ts): the terms R-24 to R-31 added, each sampled on its own. The first holds what a term may say (`bear`, `loose`) and the four sign verbs: the bank, the gathering, the suspension's rooms and the lump's three pushes. The second holds what leaves the seal and what reshapes a column: a train's arithmetic, the bolt, the front, and the squeezed and twisted tube. Both read a term through [`flowSample.ts`](flowSample.ts).
- [`cellsKinds.test.ts`](cellsKinds.test.ts): the six cells those terms belong to. The laws every cell owes, then what each one's matter measurably does on a real cast, heavy rows included.
- [`spellPlanVerbs.test.ts`](spellPlanVerbs.test.ts) and [`spellScoreKinds.test.ts`](spellScoreKinds.test.ts): R-24 to R-31 as the plan resolves them and as the score authors them. The five sign verbs, the footprint as a moment and never a count, and when a seal throws instead of standing a column.
- [`castFlowForms.test.ts`](castFlowForms.test.ts): the terms R-33 to R-43 added, each sampled on its own. The spray's nozzle, the lance and the thrusts that run up it, the whirlpool, the ring a fallen column leaves, the orbit and the beads its bodies stand at. Then `grip`, the one channel only a levitation pair may write.
- [`cellsForms.test.ts`](cellsForms.test.ts) and [`cellsCompounds.test.ts`](cellsCompounds.test.ts): the four cells those terms belong to (spray, lance, whirlpool, orbit), with the laws every cell owes and what each one's matter measurably does under a light row and a heavy one. Then the four forms that reuse older cells (thunderhead, palm, shrapnel, waterspout), each measured beside the plain form it is made from.
- [`spellPlanForms.test.ts`](spellPlanForms.test.ts) and [`spellScoreForms.test.ts`](spellScoreForms.test.ts): R-33 to R-44 as the plan resolves them and as the score authors them. Which ink makes which form, what the spray's three numbers come to, which tracks a form stands in place of, and which bodies R-44's eye holds back.
- [`castHeldWhirl.test.ts`](castHeldWhirl.test.ts): R-18 for a whirl. On the summed flow, the pair gives back its draw on a live whirl's wall, still draws what has left it, takes it all back as the turn winds down, and is summed exactly as before with no whirl beside it. Then a held funnel measured against a free one.
- [`castLetGo.test.ts`](castLetGo.test.ts): how a cast ends. R-37's eruption, fall and ring, R-38's let-go and shatter, and the afterglow that takes everything the spell made with it. The grip's exception (R-18), the medium's (R-10) and the woven band's (R-22) are pinned beside each.
- [`castResidue.test.ts`](castResidue.test.ts): R-39. The stain grid, the veil, the table that says what each row leaves, which event throws a puff, that nothing reads residue back, that a band laid thin leaves and lights that much less, and what fire, water, earth, crystal and light leave on a real cast.
- [`spellPlan.test.ts`](spellPlan.test.ts) — `resolvePlan` and its rule modules. **Law tests**: every test names the ruling id it pins from [`../docs/animation-spec.md`](../docs/animation-spec.md), so re-ruling canon is a visible edit here rather than a tuning drift.
- [`spellScore.test.ts`](spellScore.test.ts), [`castCells.test.ts`](castCells.test.ts), [`castLooks.test.ts`](castLooks.test.ts) — the cast's three layers: the beat clock and track envelopes, the cell contract every performer keeps, and the look table. The per-cell law suites (`cellsDirectional`, `cellsHold`, `cellsSwirl`) sit beside them.
- [`castSound.test.ts`](castSound.test.ts) — the sound layer's pure core: voice-row resolution, and when a cast is heard (R-01 silence before the strike, R-02's stretch, silence by `totalMs`, seeded grains). How it sounds needs a browser and is not asserted here.
- [`sealReading.test.ts`](sealReading.test.ts) — `readSeal`: the facing source hierarchy, dead band, hysteresis, symmetry snap.
- [`decomposition.test.ts`](decomposition.test.ts) — `classifyDrawing` end to end: stroke cleaning, fragment grouping, rotated drawings.
- [`spellBuilder.test.ts`](spellBuilder.test.ts) — `compileSpell`: GlyphAST to SpellIR, warnings, prepared versus active.
- [`mlRecognizer.test.ts`](mlRecognizer.test.ts) — `acceptMlResult` and the hybrid override rules, driven by fake `MlPrediction` fixtures. No ONNX runtime loads.
- [`ringDetector.test.ts`](ringDetector.test.ts) — `detectRing` closure and multiple-ring rejection.
- [`spellPreset.test.ts`](spellPreset.test.ts) — serialize/deserialize round trip and `cutRingGap`.
- [`spellThumbnail.test.ts`](spellThumbnail.test.ts) — `buildSpellThumbnail` and `simplifyPath`: the fit into the preview box, and that thinning a dense stroke does not move it off the drawn shape.

The rest are small and single-subject: stroke erase and preview, spell summary, activation carry, the plan digest, the portal projection, shape placement, grouping proximity, the chamfer matcher, sample picking, password hashing, connection strings, the classic engine's field adapter ([`classicField.test.ts`](classicField.test.ts)), the effect-style narrowing ([`effectStyle.test.ts`](effectStyle.test.ts)), the session marker's cookie reader ([`sessionMarker.test.ts`](sessionMarker.test.ts)), a stored spell replanned under today's canon, its signs named by the running dictionary, and never performed from its stored plan ([`libraryStoredReading.test.ts`](libraryStoredReading.test.ts)), the drawing-capture pointer lifecycle ([`drawingCapture.test.ts`](drawingCapture.test.ts)), the classifier client's warm protocol ([`drawingClassifierWarm.test.ts`](drawingClassifierWarm.test.ts)), the eraser cursor ([`eraserCursor.test.ts`](eraserCursor.test.ts)), the ink's
variable-width geometry ([`inkRibbon.test.ts`](inkRibbon.test.ts)), the stroke a spent page hands back ([`ringSeal.test.ts`](ringSeal.test.ts)), the lab's golden-frame URL hook ([`labGoldens.test.ts`](labGoldens.test.ts)), the mesh skin's fast paths against three's marching cubes and the walks they replaced, and its smoothing's reach on any grid ([`castSkin.test.ts`](castSkin.test.ts)), what a wash style row has to keep and the trail a stroke is drawn along ([`castWash.test.ts`](castWash.test.ts)), the cover that says which part of the page a paint touches, the quad batch and how fine a sum's image is drawn ([`castWashCover.test.ts`](castWashCover.test.ts)), how matter refuses to stand still, how a front refuses to stay a circle and what a hard landing does ([`castUnrest.test.ts`](castUnrest.test.ts)), the tracers' noise memo ([`castNoise.test.ts`](castNoise.test.ts)), the shapes an element owns, which are the path habit, crystal's spikes and earth's teeth ([`castHabit.test.ts`](castHabit.test.ts)), R-28's rewind ([`castRewind.test.ts`](castRewind.test.ts)), R-32's page edge ([`castPage.test.ts`](castPage.test.ts)), how the lab turns two signs into one drawn seal ([`labCombine.test.ts`](labCombine.test.ts)) and the first-spell guide's script, ghost geometry and arc-length walkers ([`firstSpellGuide.test.ts`](firstSpellGuide.test.ts)).

[`dictionaryFixtures.ts`](dictionaryFixtures.ts), [`castHarness.ts`](castHarness.ts), [`volumeRig.ts`](volumeRig.ts) and [`flowSample.ts`](flowSample.ts) are helpers, not suites. Helpers carry no `.test.ts` suffix. `castHarness.ts` also holds the measures a law about a whole body is stated in: `lobing`, `girthIn`, `aloftShare`, `angularRate` and `shownByHeight`.

## The golden tiers

[`golden/`](golden/) is the renderer-independent half of the verification rig in
[`../docs/animation-redesign.md`](../docs/animation-redesign.md). Two tiers, both pure Node, both
keyed on the [lab presets](../src/lib/ui/spellEffectLabPresets.ts). The field motion tier that used to
sit beside them died with `sampleFieldForce`.

**Both golden tiers here are stage-only, and that is a decision rather than an
omission.** The cast tier serializes each cell's report and its channel's tracer
digest, and the classic engine has no cells, no tracks and no tracers to
serialize. It also stands on a determinism contract classic cannot
satisfy: classic calls `Math.random` about eighty times across its renderers and
would not be classic if it stopped. What pixels can say about it is said by the
look tier's `classic-*` baselines in
[`../tests-e2e/golden-look.e2e.ts`](../tests-e2e/golden-look.e2e.ts), with
`Math.random` seeded in the page; what its adapter says is unit-tested in
[`classicField.test.ts`](classicField.test.ts).

The **cast tier** is the motion tier now. [`casts.ts`](golden/casts.ts) compiles each lab preset's
plan to a `SpellScore`, performs it through the real cells on a headless substrate, and writes their
state as text at 850ms, 1100ms, 1600ms, 2600ms and 3300ms: the ambient medium alone during the
charge, one timestamp inside the strike, two inside the body of a 4-second cast and one inside its
release, where a cast ends. What it writes is each cell's own **report** (how loudly it paints,
where its mass stands, where its declared form is rooted and reaches, its tracer tallies, the
scalars its archetype publishes), the channel's **tracer digest** (quantized mass per height band
and radial ring, plus a hash of the fine occupancy grid), the **ceiling** a holder publishes, and
one line for the cast's **residue** (R-39: how much of the page is marked and how many puffs are in
the air). No pixels. The painter is a pure function of this CPU state and pixel
truth belongs to the look tier in
[`../tests-e2e/golden-look.e2e.ts`](../tests-e2e/golden-look.e2e.ts). It reads only the score's two
inputs (a pinned duration and a pinned signature), so a compiler change cannot move a cast baseline
and a score or cell change always does. Its gate is the redesign's replayability contract:
[`cast.test.ts`](golden/cast.test.ts) checks that stepping fresh to a timestamp reaches the same
state as stepping there incrementally, that two performances read the same, and that the charge beat
holds the ambient medium and nothing else (R-01, R-02). One more gate reads every preset's flow on a
coarse block of places: every share a term says stays between zero and one, and no tracer shows at
less than nothing. A term that overflows a share ages its matter backward, which no baseline shows
as wrong.

- [`../castHarness.ts`](castHarness.ts) is the one place a test builds a cast, so this tier and the unit suites cannot disagree about how the stage builds one; [`cellHarness.ts`](golden/cellHarness.ts) re-exports it · [`cellState.ts`](golden/cellState.ts) reads a frame out as text · [`update.ts`](golden/update.ts) rewrites both tiers' baselines.
- [`castProbes.ts`](golden/castProbes.ts) over [`castProbeMetrics.ts`](golden/castProbeMetrics.ts) is the **probe table**: one row is one claim about one cast at one moment, tagged with the ruling it pins in [`../docs/animation-spec.md`](../docs/animation-spec.md), measured on the report a cell actually reached and selecting cells in R-10's vocabulary (`medium`, `manifested`, or one primitive by name). The metrics are `ink`, `marks`, one named `detail`, and the `mass`, `root`, `tip` and `ceiling` a cell declares. Every row names a lab preset. The hand-built `pinwheel` fixture retired when `column-pinwheel` joined them. The rows for the kinds R-24 to R-31 added are in [`castProbesKinds.ts`](golden/castProbesKinds.ts) and the rows for R-33 to R-44 in [`castProbesForms.ts`](golden/castProbesForms.ts). All three tables write their rows with [`castProbeRows.ts`](golden/castProbeRows.ts), which owns the moments a row may name.
- Law tests for the same layers live one level up in [`spellScore.test.ts`](spellScore.test.ts) and [`castCells.test.ts`](castCells.test.ts), with the look table's own arguments in [`castLooks.test.ts`](castLooks.test.ts).

Below it sits the **plan tier**, the cheapest of the three: [`plans.ts`](golden/plans.ts) resolves each
lab preset to a `SpellPlan` and serializes it, [`plan.test.ts`](golden/plan.test.ts) compares the text
against [`plans/`](golden/plans/), one committed file per preset, and the same `update.ts` rewrites
those too. A changed canon ruling shows up as a changed line a reviewer can read.

Rules that keep it a baseline instead of a coin flip:

- **Nothing under `golden/` may call `Math.random` or read a clock.** The only randomness is each cell's own seeded `Rng`, and every sampled timestamp must land on a whole `STAGE.stepMs` step (`landsOnStep`).
- **It lives one level down on purpose.** The `test:unit` glob is one level deep, so the unit suite never depends on committed baselines, and `test:golden` runs the same `node --import tsx --test` toolchain.
- **Regenerate deliberately.** A score or cell change moves every cast baseline; run `npm run test:golden:update` and read the text diff before committing. Adding a track moves _every_ cast baseline even where its own tracks are untouched, because the cells are seeded from the score signature; read the changed lines rather than counting the files when you need to prove a behaviour did not change.
- **New behaviour gets a probe row, not a new closure.** Add a row citing the ruling id it pins. If no ruling covers it, the claim belongs in an open canon question first.
- **The headless tiers perform on an open page.** R-32 ends the floor at the paper's edge, and the edge is read off a ring and a canvas that only the stage has. A cast built here has none unless its test passes a `page`, so a cast baseline never moves with the size of a window. [`castPage.test.ts`](castPage.test.ts) pins the edge itself and the look tier shows it.
- **A new lab preset owes the full golden set**: a plan text, a cast text, three look snapshots, and at least one probe row for whatever it was added to cover.

## Invariants and gotchas

- **Import source files with a `.js` extension on the `.ts` path** (`'../src/lib/compiler/spellBuilder.js'`). Bundler-style resolution requires it and tsx honours it. Copy a neighbour's import header.
- **Only `node:test` and `node:assert/strict` are available.** No Vitest, no jsdom, no `document` or `window`. Anything that needs the real page belongs in [`../tests-e2e/`](../tests-e2e/).
- **Never let a rune execute.** tsx strips types but does not compile runes, so evaluating `$state` throws `ReferenceError: $state is not defined`. Importing a `.svelte.ts` module is fine when the tested path avoids runes — `samplePicker.test.ts` imports pure helpers that sit beside a `$state` class — but do not construct the rune-bearing class.
- **The runner glob is one level deep.** A test in a subdirectory of `tests/` never runs.
- **Recognition tests read the real dictionary and the real `CONFIG`.** `readRealDictionary()` loads `src/lib/dictionary/{sigils,signs}/*.json` off disk. That coupling is deliberate coverage: editing a glyph or a threshold is supposed to move these tests. When one breaks after a dictionary edit, judge whether the new outcome is correct. Do not stub the dictionary out.
- **Drive the pipeline through `classifyDrawing`** from `src/lib/parser/classifier/index.js`. It is the synchronous template-only path with no workers and no ONNX. `classifyDrawingPhasedLocal` and `recognitionPool` load the ML runtime, so keep them out of unit tests.
- **Keep randomness injectable.** A cell draws from the `Rng` its `CellContext` seeds and `weightedSample(symbols, counts, random)` takes a random function defaulting to `Math.random`. New performance logic must offer the same seam or it cannot be asserted on.
- **No test touches a database.** `password.test.ts` exercises scrypt directly and `postgresConnection.test.ts` only normalizes connection strings. Keep it that way — DB coverage is opt-in and lives in the e2e specs.

## Writing a new test

1. Put the logic in a pure module under `src/lib/` and export it. If it is hard to test here, it is in the wrong place (code guide, Rule 9).
2. Create `tests/<subject>.test.ts` with the standard header: `node:assert/strict`, `node:test`, then `.js`-suffixed source imports.
3. Build fixtures with small local factory functions rather than JSON blobs. `sign()` in `spellPlan.test.ts` and `arcStroke()` in `ringDetector.test.ts` are the models.
4. For pipeline behaviour call `classifyDrawing({ strokes, previousRing: null, dictionary, config: CONFIG })` and assert on `ring`, `candidates`, `recognitions`, `glyphAST`.
5. Run the single file while iterating, then the full suite.

## Related

- [`../docs/CODE_GUIDE.md`](../docs/CODE_GUIDE.md) — Rule 9 covers what belongs here versus in an e2e spec.
- [`../docs/recognition.md`](../docs/recognition.md) — the pipeline these tests assert on.
- [`../tests-e2e/CLAUDE.md`](../tests-e2e/CLAUDE.md) — the browser-level counterpart.
