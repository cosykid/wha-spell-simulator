# src/lib/cast/stage

The stage: a `SpellScore` performed as cells on a WebGL canvas, through the
portal's own camera. It is the bottom of the cast. Above it everything is timing
and data. Below it each cell writes its term of the cast's one flow, and the
volume moves and paints the matter in it.

`CastStage.render(spellIR, ring, timestamp, options)` kept the argument list of
the Canvas2D engine it replaced, which is what made the cutover a swap at its
three hosts rather than a rewrite of them. Read
[`../../../../docs/animation-cells.md`](../../../../docs/animation-cells.md),
then [`../../../../docs/animation-volume.md`](../../../../docs/animation-volume.md)
and [`../../../../docs/animation-flow.md`](../../../../docs/animation-flow.md),
the rulings this layer executes, before changing anything here.

Seal space everywhere (spec R-03): origin at the ring center, one unit = the ring
radius, x right, y screen-down, z out of the paper. This directory is the one
place it becomes three.js world space.

## File map

- [`stage.ts`](stage.ts) — `CastStage`: the running cast, the performance it is
  keyed on, the frame, and the paint budget.
- [`cast.ts`](cast.ts): `buildCast`, `advanceCast` and `disposeCast`. One score
  built into everything that performs it, and the one loop that steps it. The
  stage and the headless test tiers both build a cast here. `CastOptions.page`
  is the paper the seal was drawn on (R-32), and only the stage passes one.
- [`surface.ts`](surface.ts) — the `WebGLRenderer`, the canvas it is allowed to
  use, size bookkeeping and context loss. Knows nothing about a score. Its
  drawing buffer is not multisampled, because the painter finds every edge it
  paints per pixel and a multisampled buffer would have nothing to smooth.
- [`frames.ts`](frames.ts): the fixed step (`STAGE`), the score-to-`CellFrame`
  sampling, how the score's couplings resolve into performer pairs, and R-38's
  two numbers read off the beats: how far the spell has let go (`letGoAt`) and
  how far through the afterglow the cast is (`spentAt`).
- [`portalCamera.ts`](portalCamera.ts) — the one owner of camera numbers.
- [`sealRoot.ts`](sealRoot.ts) — the `Group` whose matrix _is_ seal space.
- [`readback.ts`](readback.ts) — the test-only `?castReadback=1` signal.

## How it works

A frame is four steps. Match the drawing buffer to the canvas. Decide whether
this is a cast at all (active, valid, not prepared, past `activatedAt`, inside
`score.totalMs`) and clear if it is not. Aim the camera at the portal this ring
makes. Then advance the cast to `timestamp - activatedAt` in whole steps and paint
the final state once: the volume's painter is stateless per paint, so a call
that caught up simulates silently and paints only where it landed.

The cast itself is built once per performance, by `buildCast`: compile the
score, resolve one look row for the whole spell, build **one substrate for the
whole cast** with its one flow and its pool divided among the tracks, build one
cell per track seeded from `` `${signature}:${index}` `` over its own channel
and that flow, parent the substrate's meshes under the seal root, and resolve
the score's declared couplings into performer pairs. Anything else disposes all
of it and builds again from the strike.

A step of `advanceCast` has three parts, in this order. Every cell reads its own
track's envelopes and rewrites its term of the flow and its emitter. The plan's
declared couplings are handed over. Then the substrate moves every tracer of
every track once, in the flow the cells have just written, and is told how far
the spell has let go of its matter (R-38).

## Invariants and gotchas

**The camera reproduces `projectSeal`, it does not out-perspective it.** The
paper stays CSS-tilted DOM and only the effect canvas is WebGL, so the identity
is the whole of what keeps a spell on the paper it was cast from.
[`../../../../tests/portalCamera.test.ts`](../../../../tests/portalCamera.test.ts)
projects probe points both ways and holds the agreement inside **0.05px**. The
long-lens frustum is what buys that: `PORTAL_CAMERA.viewDistanceUnits` trades
foreshortening for the perspective divide `projectSeal` does not do, and it stays
pinned until the portal's own fit becomes projective.

**The clock is a product, never a running sum.** `tMs` is always
`steps * STAGE.stepMs` at 120Hz, and every cell is handed the same fixed `dtMs`,
so a cell that integrates anything integrates it the same way at every frame
rate. Stepping fresh to a timestamp is identical to stepping there incrementally,
which is the contract both golden tiers stand on.

**The paint budget is counted in steps, never in frames.** The volume paints
once per `PAINT_EVERY` steps of the product clock and at most `PAINT_BURST`
(one) time per call however far behind it fell, because a paint per caught-up
step is the catch-up spiral the prototype diagnosed. At display rates above
the paint cadence the picture may lag one sim step. It never interpolates. A
frame that advanced no step redraws what already stands.

**The volume is built once, and the element's program compiles in the
charge.** The painter's buffers and images belong to the stage
([`../volume/`](../volume/CLAUDE.md)) and are built before a seal is closed.
So are the programs that are the same for every element: `warm` draws with each
of them once on the first frame the stage renders, because on some devices a
program is only really built by drawing with it. A cast's `attach` builds its
element's own program and compiles it inside the 980ms charge beat, which is
the budget that stall belongs in.

**A cast is keyed on the performance, `(signature, activatedAt)`, not on the
spell.** The signature alone is what a recompile of a running cast shares, so it
has to be part of the key; on its own it also makes a second cast of the same
drawing — undo and redo over a seal, a reopened ring closed again, a preview
replayed — look like the cast that already finished, and the running cast's clock
would be handed back with its steps already spent. `advanceCast` only ever steps
forward, so that cast paints nothing at all for its whole duration.
`carrySpellActivation` ([`../../compiler/spellBuilder.ts`](../../compiler/spellBuilder.ts))
is what makes `activatedAt` safe to key on: it holds the stamp steady across the
template and ML recompiles of one performance, and only a new activation moves
it.

**The camera is aimed before the cells are advanced**, because the paint at the
end of the call draws the tracers through it.

**Seeded rng only.** `Math.random` and `Date.now` are banned below this
directory. The stage owns the only `timestamp` and converts it to cast time
immediately, and a cell's whole entropy budget is the `Rng` its seed starts.

**The couplings pass runs after every cell has taken the step.** A holder's
grip is only meaningful once the holder has performed the step that set it, so
`advanceCast` updates every cell first and only then hands each captured cell
its holder's `constraint()`. Nothing else passes a value between cells, and
anything that wants to has to be declared in `plan/` first, where a text golden
can see it.

**Matter moves last, and once.** `substrate.step` runs after every cell has
written and every coupling is bound, and it moves every tracer of every track in
the same summed flow. A cell never steps matter itself. Stepping a channel from
inside its cell is the old engine: it makes a track's matter feel only that
track, and two primitives on one seal stop being one body.

**One way to build a cast.** The stage, the golden tier and the unit harness
all call `buildCast` and `advanceCast`, so they cannot disagree about how a cast
is seeded, coupled or stepped. A test that needs fewer tracks passes `tracks`,
and one that needs the uncoupled case passes `couple: false`.

**The stage is the one place the page has an edge (R-32).** `#castFor` reads
the page off the ring and the effect canvas with `pageAround` and hands it to
`buildCast`. The effect canvas lies over the paper's own box, and the ring is
measured in that canvas's pixels, so the page in seal units is the canvas's
corners measured from the ring's centre in ring radii. The portal shrinks and
tilts the paper and the ring together, so those numbers are the same before the
tilt and after it, and no portal number is needed to find them. The page is
fixed when the cast is built, like everything else a performance is keyed on.
A headless cast passes none and has no edge, which keeps a cast baseline from
depending on a window.

**`preserveDrawingBuffer` is off unless a test asked.** Keeping a composited
frame readable costs a full-buffer copy per frame, so the shipped stage never
asks for it. Two signals turn it on and both are test-only: `?castReadback=1`
([`readback.ts`](readback.ts)) and the lab's scripted-clock hook
`?preset=<id>&frameMs=<n>`. Nothing in the app links to either.

**Dispose is not optional, and a lost context is not a crash.** The geometries,
materials and textures that no garbage collector reclaims belong to
[`VolumeStage`](../volume/volumeStage.ts), not to any cell. `dispose()` frees
them and gives the context back. A browser allows only a handful of live
contexts, which is why the hosts dispose the stage when their canvas is swapped
or their card closes. A restored context has no uploaded geometry, so
`webglcontextrestored` rebuilds the cast rather than trusting what the last one
left behind.

**A canvas that ever handed out a `2d` context can never host WebGL.** Nothing
outside this directory may call `getContext` on the effect canvas. When the
requested canvas refuses a WebGL context, [`surface.ts`](surface.ts) inserts an
overlay of its own that copies its box and stacking, so the effect still lands
where the canvas it stands in for did.

**Seal space is left-handed, so the root matrix has determinant -1.** Every
triangle under it winds the other way. The substrate's meshes declare
`side: THREE.DoubleSide` rather than reversing their own indices.

**A cell owns no geometry, so `reset()` detaches the substrate.** What a cell
holds is a seat at it; what holds the mesh and the textures is
[`../volume/volumeStage.ts`](../volume/CLAUDE.md), and it is the thing parented
under the seal root.

## Extending

- **New stage capability** (a post pass, a light, a debug layer): it belongs in
  `stage.ts` beside the scene, or in a new module here if it carries state.
  Nothing kind-specific may land here — the stage is track-agnostic, and the
  switch on kind lives in [`../cells/registry.ts`](../cells/registry.ts).
- **New camera number:** [`portalCamera.ts`](portalCamera.ts) or nowhere. If it
  changes the projection, the 0.05px test moves with it, and the portal's own
  numbers move first ([`../../portal/CLAUDE.md`](../../portal/CLAUDE.md)).
- **New per-frame value a cell needs:** add it to `CellFrame` in
  [`../cells/cell.ts`](../cells/cell.ts) and sample it in `cellFrameFor`. A cell
  reads only its own track, so if the value is not on that track it is a
  coupling question or a term in the flow instead.
- **New per-step work below the cells:** `advanceCast` takes a `StepListener`,
  and the stage is the only caller that passes one. The headless golden tier
  passes none, which is what keeps a cast performable in plain Node.
- **Never from here:** a cell's internals (the stage reads `update`, `dispose`,
  and the two optional coupling members, and nothing else) and the
  look table (data, behind an ESLint wall — [`../CLAUDE.md`](../CLAUDE.md)).
- **Iterate visually:** `/tools/spell-effect-lab`.

## Related

- [`../CLAUDE.md`](../CLAUDE.md): the cast, and the score this performs ·
  [`../cells/CLAUDE.md`](../cells/CLAUDE.md): the performers ·
  [`../field/CLAUDE.md`](../field/CLAUDE.md): the flow they write into ·
  [`../volume/CLAUDE.md`](../volume/CLAUDE.md): the matter that moves in it.
- [`../../portal/CLAUDE.md`](../../portal/CLAUDE.md) — the tilted paper and the
  projection this camera reproduces.
- [`../../renderer/CLAUDE.md`](../../renderer/CLAUDE.md) — the glyph overlay
  stacked under the effect canvas, and R-01's ink ignition.
- [`../../../../tests/CLAUDE.md`](../../../../tests/CLAUDE.md) — the golden
  tiers, and which change moves which baseline.
