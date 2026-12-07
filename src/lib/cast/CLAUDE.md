# src/lib/cast

The cast: a resolved `SpellPlan` performed as a finite, timed, replayable
animation, in one of two styles the person casting picks. The `stage` style is
six layers, each with one job:

```
SpellPlan -> score/ -> SpellScore -> stage/ -> pixels
                              cells/  (one performer per track, authoring an intent)
                              field/  (the cast's one flow, a term per track)
                              volume/ (the matter that moves in it, and its painter)
                              looks/  (material profiles, read by cells)
```

The `classic` style is the Canvas2D engine the redesign deleted, restored under
[`classic/`](classic/CLAUDE.md). It performs `SpellIR` directly, with no plan and
no score, and it is frozen: a new ruling, primitive or look row lands in the
stage style and classic does not follow it.

Every cast is drawn here: the simulator's canvas, the Spell Effect Lab's preview
and the library book's replay each hold a `CastEngine` built in this directory.
Read [`../../../docs/animation-redesign.md`](../../../docs/animation-redesign.md)
and [`../../../docs/animation-spec.md`](../../../docs/animation-spec.md) before
changing anything here. Every rule below traces back to them, and is the stage
style's unless it names classic.

**One engine per style, and the person casting picks it.** A stored
`EffectStyle` ([`../structures/effectStyle.ts`](../structures/effectStyle.ts)) is
read once, at the canvas, and [`selectEngine.ts`](selectEngine.ts) is the one
place it becomes an engine. Both engines implement [`engine.ts`](engine.ts)'s
`CastEngine` with the same `render(spellIR, ring, timestamp, options)`, so a host
holds the interface and never the class. The no-second-engine law holds in the
form it was always protecting. No `SpellIR` reaches the choice, neither engine
can hand a cast to the other, neither has an "it drew nothing, try the other"
path, and there is no ownership boolean anywhere below `SpellIR`.

**Below the score, a cast is one flow and one body.** How matter moves is ruled
in [`../../../docs/animation-flow.md`](../../../docs/animation-flow.md) and how
it is painted in
[`../../../docs/animation-volume.md`](../../../docs/animation-volume.md). A cell
owns no geometry, no tracer loop and no forces. It authors one term of the
cast's flow ([`field/`](field/CLAUDE.md)) and one emitter. The substrate in
[`volume/`](volume/CLAUDE.md) moves every track's seeded CPU tracers in the sum
of those terms under one matter law, and paints all of it as ink and wash:
one merged body per element with its edge found per pixel, an ink line on that
edge, strokes along the paths the matter took, and what the body casts on the
paper under it. The per-track `TrackFlow` this replaced is gone, as are
`cast/hybrid/` and the cell stage's `cells/forms/` before it. Everything from
the score up is unchanged in role.

Seal space, as everywhere below `SpellIR`: origin at the ring center, one unit =
the ring radius, x right, y screen-down, z out of the paper (spec R-03).

## File map

- [`engine.ts`](engine.ts): `CastEngine`, the seam both engines implement and
  every host holds, and `isCasting`, the one predicate both gate on.
  [`selectEngine.ts`](selectEngine.ts): `createCastEngine`, the one place a
  style becomes an engine.
- `score/`: [`compileScore.ts`](score/compileScore.ts) plan to timeline,
  [`beats.ts`](score/beats.ts) the R-01 clock, [`envelopes.ts`](score/envelopes.ts)
  the six curves, `tracks/{burst,jet,fan,vortex,hold,intake,shimmer,weave}.ts`
  one builder per primitive, [`tracks/verbs.ts`](score/tracks/verbs.ts) the four
  sign verbs that author a track (R-24 to R-27),
  [`tracks/throws.ts`](score/tracks/throws.ts) the two ways a seal sends matter
  off its ring (R-30's volley and R-31's wave),
  `tracks/{spray,lance,whirlpool,orbit}.ts` the four kinds R-33 to R-43 added,
  `tracks/weaveCurrents.ts` R-23's authored currents, `tracks/gain.ts` the
  shared saturation.
- [`stage/`](stage/CLAUDE.md): [`stage.ts`](stage/stage.ts) `CastStage`, the
  stage style's engine, over [`cast.ts`](stage/cast.ts) (one score built into
  everything that performs it, and the one loop that steps it),
  [`surface.ts`](stage/surface.ts) (the `WebGLRenderer` and its canvas),
  [`frames.ts`](stage/frames.ts) (the fixed step and the couplings),
  [`portalCamera.ts`](stage/portalCamera.ts) and
  [`sealRoot.ts`](stage/sealRoot.ts).
- [`cells/`](cells/CLAUDE.md): one performer per track, over
  [`cell.ts`](cells/cell.ts) the contract and [`registry.ts`](cells/registry.ts),
  the one place kind is switched on.
- [`field/`](field/CLAUDE.md): the cast's one flow. [`field.ts`](field/field.ts)
  the contract, one file per term, and [`aperture.ts`](field/aperture.ts), R-09's
  region as geometry.
- [`volume/`](volume/CLAUDE.md): the matter. The one law every tracer obeys, the
  per-element response matrix, the CPU tracer populations, and
  [`wash/`](volume/wash/CLAUDE.md), the painter that draws them as ink and
  wash. The marching-cubes skin it replaced is kept behind `?skin=mesh`.
- `looks/`: [`look.ts`](looks/look.ts) the contract,
  [`table.ts`](looks/table.ts) `LOOKS` and resolution, one file per row (`fire`,
  `water`, `wind`, `earth`, `light`, `crystal`, `aeroform`, `inert`).
- [`classic/`](classic/CLAUDE.md): `ClassicCast`, the classic style's engine. The
  Canvas2D renderer restored from `b439a01`, with its force field and its element
  effects, frozen.
- [`sound/`](sound/CLAUDE.md): the cast heard. The same score performed as
  synthesized audio, one voice row per substance, beside the engines and
  independent of both.
- [`rng.ts`](rng.ts): the cast's seeded `Rng` and the hash that seeds it, kept in
  one copy so a stream never disagrees with the one a baseline was recorded from.
  [`vec3.ts`](vec3.ts): the seal-space vector math the score and cells run on.
  `utils/geometry.ts` owns the in-plane `Vector` helpers.

Types live in [`../types/spell-score.ts`](../types/spell-score.ts), with each
kind's params beside it in
[`../types/spell-score-params.ts`](../types/spell-score-params.ts), so a shape
crossing the seam is declared once.

## How it works

**Score.** `compileScore(plan, { signature, duration })` lays R-01's five beats
over `totalMs` and turns the plan's primitives into tracks. Every track carries
an `emission` envelope (parcels per second) and a `drive` envelope (velocity
scale), and both are required fields, so a track without timing does not compile.
Two tracks are unconditional: `shimmer-ambient` (R-10's medium) and `burst`
(R-01's strike). R-13's `vessel` is the last primitive without a kernel, and a
plan asking for one is routed into a fan with a `routed-vessel` note rather than
dropped.

Three more things decide which tracks a plan becomes. A sign verb with ink
authors a track of its own: `cloud`, `gather`, `float` or `crumble` (R-24 to
R-27). A seal with nowhere to stand a column throws instead. A gate whose
exhaust lies in the paper authors a `volley` beside its own thinned exhaust
(R-30), and an aim with no height authors a `wave` in place of the `jet`
(R-31), so no seal raises both a column and fronts. Repetition authors no track
at all. Its ink rides the score as `echo`, and the substrate winds the cast's
own matter back along the paths it took (R-28).

The plan's `forms` decide the rest (R-33 to R-44). A form is what two families
make together that neither makes alone, and the score is its only reader. It
swaps a family's track for one of another kind or hands an existing kind other
params. A column under the lens is a `lance` in place of the `jet`. A straight
pull is a `whirlpool` in place of the `intake`. Float with collection is an
`orbit` in place of both verbs. A thunderhead, a palm, shrapnel and a
waterspout reuse the cloud, the spray, the crumble and the vortex, sized for
the pairing. Dispersion ink is a `spray` whether or not a form names it. An
`eye` is the one form that writes nothing (R-44). Under a twisting pull the
score leaves out the spray, the cloud, the gather, the float and the orbit, so
the seal's whirl is not buried under them.

**Stage.** `CastStage.render(spellIR, ring, timestamp, options)` kept the
argument list of the renderer it replaced, which is what made the cutover a swap
and what lets classic stand behind the same seam. It builds a cast once per
performance (`spellIR.signature` and the `activatedAt` that separates two casts
of one drawing): the score, one look row, one `VolumeSubstrate` with the cast's
flow and its tracer pool divided among the tracks, and one cell per track over
its own channel. It maps wall clock to cast time from `activatedAt` and advances
the cast in whole `STAGE.stepMs` steps. In each step every cell writes its term
of the flow and its emitter from its own track's envelopes, a holder's grip is
handed to what it captures, and then the substrate moves every tracer of every
track once in the summed flow. The volume paints at most once per
call under the seal-space root, and the portal camera reproduces
[`../portal/`](../portal/CLAUDE.md)'s projection so the effect and the paper stay
in one perspective. The stage also reads the page off the ring and its own
canvas and hands it to the cast, because the paper is the only floor (R-32).

**Classic.** `ClassicCast.render` takes the same four arguments and draws with
Canvas2D. It derives its force field from `spellIR.reading`, holds every effect
back until the portal has finished tilting, and picks which of its own renderers
draws. [`classic/CLAUDE.md`](classic/CLAUDE.md) has the rest, including why a
frame number fitted to one style means nothing to the other.

## Invariants and gotchas

**A cell authors exactly one track, and matter feels every track.** A cell is
built from its track and its context, and advanced by frames carrying its own
two envelopes. Never give it a second track, another cell or the score. What it
writes is one term of the cast's flow, and the spell's matter moves in the sum
of every term, which is why a column drawn in a whirl is one twisting funnel and
not two shapes standing in each other. The cell stage kept each track's matter
to itself, because the field before it summed a force per sign and a few percent
of incidental bias drifted the whole domain. That failure is closed upstream
now. R-05 resolves the residual in the plan before any term exists, so a term is
a whole primitive with its own bounded footprint and nothing is summed per sign.

**R-20's fill-to-capacity lives inside the cell that holds it, and it is
measured.** A hold reads what is inside its own shell off the shared volume each
step, whichever track threw it, and its fill approaches capacity without
reaching it. Only the share its channel's `grip` gives the pair purchase on
counts, which is why a wind hold never fills. Only what has arrived counts
(R-18), so a column driven through the grip does not close it. What it holds is
kept by the hold's own term in the flow and not by pausing anything: inside its
reach the pair draws matter onto the locus, bears its weight (`lift`) and
suspends its ageing (`keep`). All the fill may steer is this cell's own term,
its own feed and the grip it publishes.

**Tracks meet in two places, and both can be read off the plan.** The first is
the flow. Every track's term is in the one sum and the spell's own matter moves
in it, so what one track throws another track's term carries. That is the
physics, and the plan already lists every primitive whose term is in the sum.
The second is the plan's coupling, and it is a constraint and not a flow. Where
the plan says `{ holder: 'hold', captures: [...] }` the score writes
`capturedBy` on those tracks, and `advanceCast` in
[`stage/cast.ts`](stage/cast.ts) hands the holder's published grip to each
captured cell after every cell has taken the step. The captured cell feeds less
as that grip closes (R-20) and decides nothing else by it. No cell ever reads
another, and anything else that wants to pass a value between tracks has to be
declared in `plan/` first, where a text golden can see it.

**Stepping fresh to a timestamp is bit-identical to stepping there
incrementally.** The clock is `steps * stepMs`, a product and never a running
sum. Anything a cell or a tracer population integrates, it integrates on the same
fixed `dtMs` at every frame rate, so the same step count always reaches the same
state. The only randomness comes from the seeded streams in [`rng.ts`](rng.ts)
that each cell and each channel's tracers start from. The golden tiers stand on
this. If you add state to a cell or to the volume, it has to survive the same
test in [`../../../tests/golden/cast.test.ts`](../../../tests/golden/cast.test.ts).

**Never call `Math.random` or read a clock below `stage/`.** The stage owns the
only `timestamp`, and it converts it to cast time immediately. The frozen classic
engine is the one place below `SpellIR` that calls `Math.random`, and
[`classic/CLAUDE.md`](classic/CLAUDE.md) says why it may.

**Only `body` stretches (R-02).** A longer spell buys body time and nothing else.
No emission envelope may reach into `release`.

**The charge beat is silent for everything the seal manifests, and only for
that.** R-01 makes the charge content rather than dead time — "ink brightens,
ambient medium draws inward" — so `shimmer` is the one track whose emission opens
there, and every other track still starts at the strike. The law is _zero
non-ambient parcels during charge_, not zero parcels. The cast clock still starts
at `activatedAt`, so the charge beat spans the portal tilt.

**Every score carries the ambient medium (R-10).** `shimmer-ambient` is
unconditional and always `population: 'ambient'`, whatever class the sigil
belongs to, because it is the world rather than the spell. `intake` is ambient by
law too: `docs/ground-truth.md` section 7 exempts the spell's own manifestation
from the pull field, or grasping wind would swallow its own burst. Those two are
the only tracks that ignore `plan.mode`.

**Looks may not import from `compiler/plan/`, `cast/cells/`, `cast/stage/` or
`cast/volume/`.** One `no-restricted-imports` rule in
[`../../../eslint.config.js`](../../../eslint.config.js) enforces it. Looks are
data, and the moment data can reach behavior an art fix starts arriving as a
physics term again, which is the root cause the table exists to kill.

**A look tint paints nothing on its own.** Neither style reads one. The stage
hands the resolved row to its cells, and they read its `material` fields for
what only a cell can decide (a burst's `weight`, a vortex's sway from
`undulation`). Every field has a reader. How a row moves and is painted lives in
the volume's own tables, with color in `volume/pigment.ts`, the hand it is
painted with in `volume/wash/rows/` and response in `volume/elements.ts`. Those
were derived from the look tints and never read them, so an art change lands
there.

**Resolution never returns undefined, so nothing branches on element.**
`lookRow` falls sigil, then element, then the designed `inert` row, and the
volume's `volumeElementFor` and the sound's `voiceRow` resolve their own rows the
same way. R-11 makes "manifests nothing" a look, so there is no empty path in the
renderer and no ownership boolean. If something is unpainted, that is a missing
table row.

**The table is seven rows and the last two are the reason it exists.** Five
element rows, `crystal` above earth, `aeroform` above wind. Both are argued from
the dictionary's `sourceNotes`, not from taste. Crystal "creates and manipulates
crystalline objects", so it keeps earth's occluding `source-over` on the matter
roles and parts company everywhere else (cool tints, the widest core-to-edge fall
in the table, no undulation at all and the hardest flicker short of fire's).
Aeroform "creates and manipulates air, but does not itself move that air", so it
is wind read as a volume rather than as a path (the shallowest fall in the table
against wind's, more weight, and a fraction of wind's flicker and garnish). Those
two rows are PDF defect I closed: they were unrepresentable while looks keyed on
element, and adding them touched nothing but `table.ts`. That is the whole claim
the layer makes. The volume now carries both rows' painted identity in rows of
its own.

**The stage owns no portal numbers.** The camera in
[`stage/portalCamera.ts`](stage/portalCamera.ts) is read off the portal's own
ellipse and reproduces `projectSeal` to within 0.05px, so a form and the paper it
rose from cannot fall out of perspective. Every number it uses comes from
[`../portal/`](../portal/CLAUDE.md).

**Do not reorder a layer's tracks.** A cell and its channel's tracers are both
seeded from the score signature and the track's own index, so moving a track
re-seeds every track after it. The order is part of the replay contract, and
every cast baseline moves with it.

**A cast is a one-shot.** Before `activatedAt` and after `score.totalMs` the
stage paints nothing, and both are ordinary early returns, not special cases.

**A cast ends, and it ends empty (R-38).** The stage reads how far the spell
has let go and how far through the afterglow it is off the score's beats, and
the substrate hears both once a step. Each kind says in its own release beat
what letting go does to it: a column falls and leaves a ring (R-37), a bank
comes down, a pool drains, a ring of bodies opens. Set lattice breaks piece by
piece. Through the afterglow every tracer of the spell's own matter shows less
of itself until it shows nothing, so nothing is left to vanish with the last
frame. The medium is the world's and keeps its time.

**What matter leaves behind is its element's (R-39).** A stain on the paper
and a veil in the air, kept by the substrate and painted by the wash. No kind
asks for either and nothing in the step reads them back, so residue can never
change where a cast goes.

**No cell and no term knows a form.** `forms` is read in `score/tracks/` and
nowhere below it. A cell performs the track it was handed, and a thunderhead's
cloud cell is the cloud cell.

**The paper is the only floor, and only the stage knows where it ends (R-32).**
A volley and a wave send matter off the seal. Past the page's edge there is
nothing to land on, so that matter falls on, thins out and is gone, and what
lies on the paper and slides off its edge pours off the same way. The page is
`CastOptions.page`, in seal units, and `CastStage` is the one caller that passes
one. A cast built without it performs on an open page with no edge, which is
what every headless tier does, so no cast baseline moves with the size of a
window.

**A layout shapes a form and never counts it (R-29).** The plan's `footprint`
is a second moment of the column family's facings. Two columns driven at each
other press the tube into a wall across their line, a slant winds that wall
into a helix, and three or more spread evenly leave it round. Doubling every
sign changes nothing, and no arrangement yields a second body or a counted
number of arms.

## Extending

Every recipe here is the stage style's. `classic/` is frozen and takes none of
them.

- **New look or motion for an element:** a row edit in the volume's own tables,
  with color in `volume/pigment.ts`, the painted hand in `volume/wash/rows/`,
  response in `volume/elements.ts` and how it refuses to stand still in
  `volume/unrest.ts`. Nothing else may change, and no cell or term may branch
  on element.
- **New sigil row:** a sigil whose art parts company with its element, the way
  `crystal` and `aeroform` do, gets a row in every table that resolves sigil
  before element. That is `looks/<sigil>.ts` and one line in `LOOKS`, the
  volume rows in [`volume/CLAUDE.md`](volume/CLAUDE.md)'s "new element row"
  recipe, and a voice in [`sound/`](sound/CLAUDE.md) if it should sound different
  too. Keying is by sigil id, so each row takes precedence over the element row
  underneath it automatically. Argue the row from the sigil's dictionary
  `sourceNotes` in its `@file` block, and pin the argument in
  [`../../../tests/castLooks.test.ts`](../../../tests/castLooks.test.ts) so a
  later tuning pass cannot quietly undo it.
- **New push, new mouth, or a per-element fact a cell needs:** a push is a term,
  and [`field/CLAUDE.md`](field/CLAUDE.md) has the recipe. A mouth is a `MOUTH`
  member and a `birthAt` case, and a per-element fact is a `MOTION` column the
  channel publishes the way it publishes `grip`. Both are in
  [`volume/CLAUDE.md`](volume/CLAUDE.md). There are no forms to add, because a
  cell owns no geometry.
- **New form:** a rule in
  [`../compiler/plan/forms.ts`](../compiler/plan/forms.ts) and its `PlanForm`
  member, an `R-nn` in the spec that quotes the dictionary notes it is argued
  from, and the track builders in `score/tracks/` that read it. A form that
  needs a motion no kind has is the new primitive recipe below.
- **New sign verb:** a number on the plan's `verbs`
  ([`../compiler/plan/verbs.ts`](../compiler/plan/verbs.ts)) and an `R-nn` in
  the spec that quotes the sign's dictionary `sourceNotes`. Then a builder in
  [`score/tracks/verbs.ts`](score/tracks/verbs.ts) that returns `null` with no
  ink, and the new primitive recipe below from the term down.
- **New primitive (`vessel` is the last one left):** add its params to
  `PrimitiveParams` in `types/spell-score-params.ts`, add it to the `ScoreTrack`
  union in `types/spell-score.ts`,
  write its term in `field/` and a cell in `cells/` that adds it and picks a
  mouth, add one case in [`cells/registry.ts`](cells/registry.ts) and one
  `KIND_WEIGHT` row in `volume/pool.ts` (TypeScript names whichever you missed),
  add a track builder in `score/tracks/`, and retire its `routed-*` stand-in
  (`vesselFan` and its note row in `compileScore.ts`). The stage needs no change:
  a new track picks an existing `LookRole`. [`cells/CLAUDE.md`](cells/CLAUDE.md)
  lists the law tests a new cell owes.
- **New role:** add it to `LookRole`, then every row in `looks/` stops
  type-checking until it is filled in. That is the point.
- **Iterate visually:** `/tools/spell-effect-lab`. The scripted-clock hook the
  look tier drives is `?preset=<id>&frameMs=<n>&sigil=<id>`, and
  `&engine=classic` renders it in the classic style.

## Related

- [`cells/CLAUDE.md`](cells/CLAUDE.md): the performers ·
  [`field/CLAUDE.md`](field/CLAUDE.md): the flow they write into ·
  [`volume/CLAUDE.md`](volume/CLAUDE.md): the matter that moves in it ·
  [`stage/CLAUDE.md`](stage/CLAUDE.md): the camera, the step and the surface.
- [`classic/CLAUDE.md`](classic/CLAUDE.md): the frozen second style ·
  [`sound/CLAUDE.md`](sound/CLAUDE.md): the cast heard ·
  [`../structures/effectStyle.ts`](../structures/effectStyle.ts): the preference
  that picks between them.
- [`../types/spell-score.ts`](../types/spell-score.ts): the score's shapes ·
  [`../types/spell-plan.ts`](../types/spell-plan.ts): its input.
- [`../compiler/CLAUDE.md`](../compiler/CLAUDE.md): the plan this performs.
- [`../portal/CLAUDE.md`](../portal/CLAUDE.md): the tilted paper both styles
  paint on.
- [`../../../tests/CLAUDE.md`](../../../tests/CLAUDE.md): the cast, plan and look
  golden tiers, and which change moves which baseline.
