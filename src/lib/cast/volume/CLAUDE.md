# src/lib/cast/volume

The matter: every tracer of a cast, the one law they obey, and the painter that
draws them. A CPU tracer population per track, all moving in the cast's one
flow ([`../field/`](../field/CLAUDE.md)) by its element's own response, painted
by [`wash/`](wash/CLAUDE.md) as ink and wash into ONE merged body per element,
over what that body casts on the paper. The charge-beat ambient is the same
tracers drawn as motes.

The marching-cubes skin that painted before the wash painter is still here,
behind `?skin=mesh`, for a side-by-side. Every law below that names the skin is
that path's, the chip law first among them. The CPU half is shared by both.

Two documents rule this directory. How matter moves is
[`../../../../docs/animation-flow.md`](../../../../docs/animation-flow.md). How
it is painted is
[`../../../../docs/animation-volume.md`](../../../../docs/animation-volume.md).
Read both before changing anything here.

Seal space everywhere (spec R-03): origin at the ring center, one unit = the
ring radius, x right, y screen-down, z out of the paper.

## The shape of it

```
cells/  ->  FieldTerm (in the cast's one FlowField)   +   Emitter (per channel)
                         |                                   |
                         +-----------------+-----------------+
                                           |
              VolumeSubstrate.step: births, then every tracer of every channel
              moved by matter.ts in the flow, under one MOTION row
                                           |
          +-----------------------------+-----------------------------+
          |                             |                             |
   wash/ WashPainter              MeshBody (?skin=mesh)        (golden tier reads
   field, ground and sites        VolumeSkin, GroundWash,       the arrays directly)
   images, one compositor pass    AmbientWashes
```

A cell writes its term and its channel's emitter. It never touches a mesh, a
material, a texture or the tracer loop. **A kind is a term and a mouth. An
element is a `MOTION` row, an `UNREST` row, a `HABIT` row, a pigment row and a
wash style row.** The cross product is the whole vocabulary, and no entry of it
is written down anywhere.

## File map

CPU half. Pure arithmetic, no three.js, so a whole cast performs in plain Node
for the golden tier:

- [`substrate.ts`](substrate.ts): `VolumeSubstrate`. The cast's flow, its
  seats, one neighbourhood per group, the one `step`, and the gauges the GPU
  half and a hold cell read (`massCaught`, `groundMass`, `heatBand`, `drain`,
  `presence`). Its `step` also hears how far the spell has let go and how far
  through the afterglow the cast is (R-38).
- [`channel.ts`](channel.ts): `VolumeChannel`, one track's seat. The emitter
  its cell writes, its tracers, and the facts about its row a cell may read
  (`grip`, `mouth`).
- [`matter.ts`](matter.ts): the matter law. `fly`, `slide`, the neighbours'
  `crowd`, how fast matter ages and melts where the spell lets go, and a
  flight's two ends: the `launch` a birth leaves its mouth with and the
  `touchDown` that bounces or splashes it. Then R-38: how set matter breaks
  off (`SHATTER`) and how much of itself matter has given up this far through
  the afterglow (`spentBy`).
- [`elements.ts`](elements.ts): the response matrix. `MOTION` (how each of the
  eight rows answers the flow, and its floor behavior) and `SKIN` (how its
  field fuses), plus `volumeElementFor`, the sigil, element, inert resolution.
- [`unrest.ts`](unrest.ts): how each row's matter refuses to stand still.
  `UNREST` (the surge, the swing and the whip of every element) and the one
  `Unrest` a cast shares.
- [`emitter.ts`](emitter.ts): `Emitter`, the six mouths (`disc`, `ring`,
  `halo`, `medium`, `ribbon`, `dome`), R-29's squeeze on a disc, and `birthAt`.
  A ring crowds its births in streaks, or onto the bodies of a
  [`beads`](../field/beads.ts) table when its cell hands it one.
- [`tracers.ts`](tracers.ts): `TracerPop`. Births and their launch, the step
  that applies the matter law, the habit, landing, the page's edge, setting,
  the heap, ageing and fade.
- [`habit.ts`](habit.ts): the shape a row's matter gives the path it is sent
  along. `HABIT`, one row per element or none: water's rope, wind's ribbons,
  light's bolt and aeroform's coils.
- [`spikes.ts`](spikes.ts): how a row that sets grows. The few straight lines
  crystal leaves its mouth along, and how many of them have sprouted so far.
- [`heap.ts`](heap.ts): how high landed matter stands. A heap filled from the
  paper up, and the teeth a push up through it raises.
- [`page.ts`](page.ts): R-32's paper. `Page`, `pageAround`, `onPage`, and how
  matter that fell off it thins out (`shownAt`).
- [`rewind.ts`](rewind.ts): R-28's `PathMemory`. Most of a second of every
  seat's path, which the substrate walks backward.
- [`neighbourhood.ts`](neighbourhood.ts): who crowds whom across a whole
  group, rebuilt from the arrays each stride step. The excluded volume's push,
  the kin's centre and their motion, and the landed crowd the heap reads. It
  gathers every member into [`hoodGrid.ts`](hoodGrid.ts), the hashed grid, and
  runs [`hoodPasses.ts`](hoodPasses.ts) over it: each airborne pair met once,
  and the landed crowd counted on the paper.
- [`census.ts`](census.ts): what a population measures out to. A channel's
  reading, a grip's caught mass, the ground mass and the digests a cast
  baseline quantizes, the residue's among them.
- [`residue.ts`](residue.ts): R-39. `RESIDUE`, what each row leaves, and the
  `Residue` a cast keeps: a [`stain.ts`](stain.ts) on the paper and a
  [`veil.ts`](veil.ts) in the air. [`lying.ts`](lying.ts) is one population as
  the stain and a lit page read it, each tracer at the thickness its channel
  lays it.
- [`pool.ts`](pool.ts): how the one tracer budget is divided into seats, once.
- [`ribbon.ts`](ribbon.ts), [`flowRibbon.ts`](flowRibbon.ts),
  [`sheetDeposit.ts`](sheetDeposit.ts): the weave's material surface, R-23's
  animated currents, and their flat deposits in the same shared field.
- [`trail.ts`](trail.ts): where each tracer has been, sampled by step count.
  The painter draws its strokes along it and nothing in the step reads it.
- [`pigment.ts`](pigment.ts): the eight pigment ramps (JS and emitted GLSL)
  and the rim inks, which both painters read, then the mesh body's ink-skin
  rows and ground-wash rows.
- [`noise.ts`](noise.ts): the hash, the value noise, the curl, and `wander`,
  the path a lean or a foot takes when it must not circle.
- [`tuning.ts`](tuning.ts): every shared dial. The step, the paint cadence,
  the marching-cubes numbers, the chip-law constants, the excluded volume, the
  kin and the heap.

GPU half. three.js, owned by the stage:

- [`volumeStage.ts`](volumeStage.ts): the assembly. Warm, attach, paint,
  present, detach, over one [`BodyPainter`](bodyPainter.ts).
- [`wash/`](wash/CLAUDE.md): the wash painter, which is the look. The images
  it splats the tracers into, the cover that says which part of the page they
  touch, the compositor that reads them, and one style row per element.
- [`meshBody.ts`](meshBody.ts): the marching-cubes body behind `?skin=mesh`.
  It assembles everything from here to the end of this list.
- [`skin.ts`](skin.ts): `VolumeSkin`, which gathers a paint's deposits from the
  live tracers, pulls them together, deposits them on the attached row's grid
  and repolygonizes, then uploads only the vertices it wrote. It works through
  three parts:
  - [`cohesion.ts`](cohesion.ts): who keeps company with whom, as each
    deposit's count and centroid inside the cohesion radius.
  - [`marchingField.ts`](marchingField.ts): the field and the box of it a
    paint touched. The ball and sheet deposits, the smoothing and the wipe
    each walk only that box, and `smoothingPasses` turns a row's reach into
    passes on its grid.
  - [`polygonize.ts`](polygonize.ts): marching cubes over that box, triangle
    for triangle what three's `MarchingCubes` emits, on any grid up to the
    finest a row asks for.
- [`inkSkin.ts`](inkSkin.ts): the watercolor-and-ink shader, one program per
  element row.
- [`groundWash.ts`](groundWash.ts): the paper-contact circle.
- [`ambient.ts`](ambient.ts): the charge-beat washes over the shimmer
  channel's tracers.

## Invariants and gotchas

**One law for all matter.** Every tracer of every track goes through
`matter.ts` and nothing else. There is no per-kind force, no per-kind lid and
no weight multiplier. If a form needs matter to move differently, that is a
term in [`../field/`](../field/CLAUDE.md) or a column in `MOTION`, and never a
branch in `tracers.ts`.

**Light matter is carried and heavy matter is thrown.** A row settles at the
flow's speed times `follow * hold / (follow * hold + drag)`, less its weight
over the same rate. Fire in a column is the column. Water in the same column
is a fountain. Tune a row by that ratio first: it is most of why two rows
never look alike in one spell.

**A form is steady and its matter is not.** The flow is built round the seal
and holds still through the body beat, so what keeps a cast from standing like
a diagram is the matter's own unrest. Its mouth surges, its throw swings and
its body whips, each by its `UNREST` row. Thrown rows swing and carried rows
whip. One `Unrest` serves the whole cast, read by every channel of the spell's
own matter, so everything on a seal surges and bends as one body. It is a pure
function of the cast clock and its seed. Keep it that way: anything it
integrated would part a fresh replay from an incremental one. Its swell and its
lean average to nothing, so it moves matter in time and to one side and adds
none. A channel shows only the share its cell asks for (`emitter.unrest`).

**The chip law is the mesh skin's.** The wash painter polygonizes nothing, so
of the four mitigations only the melt in `matter.ts` reaches its picture. Any
metaball below about two grid cells polygonizes as an angular chip, which is
the exact look this rework replaced. Four mitigations, all load-bearing: the
binary deposit cutoff (`VOLUME.cutoff`, so a deposit is big enough to render
round or not made at all), the cohesion loner floor (isolated deposits melt
instead of chipping), the melt of an unfed row in `matter.ts` (a crown thins
below the cutoff before it can freeze), and a base `strength` sized so a full
ball clears two cells of every row's `SKIN` grid. Strength and `smoothing` are
in world units, so a grid change refines the polygons and keeps every shape.
Crystal is the one row allowed to lean the other way (it keeps its loners and
the coarse 56 grid that cuts them into facets, where every other row runs 72),
and `castVolume.test.ts` pins that it stays the only one.

**Same medium merges, and moves as one.** Every non-shimmer channel adds into
the one body, so a burst and the column standing in it fuse. They also share
one `Neighbourhood` per group, so they take up one room, cling as one mass and
take up each other's motion. The shimmer channel's deposit is zero by law and
it crowds nothing: R-10's medium is motes in the air and may never merge into
the manifestation it surrounds.

**A painter is stateless per paint.** Everything it draws is rebuilt from the
live tracers every paint, so pixels are a pure function of CPU state, the
camera and the cast clock. All determinism lives in `TracerPop`: seeded rng
only, fixed 120Hz steps, churn and the neighbours' say on a stride
(`CHURN_STRIDE`) at compensating gain. `Math.random` and clock reads are banned
here exactly as below `stage/`.

**One paint per render call, at most.** `PAINT_EVERY` holds the cadence at
60Hz and `PAINT_BURST` is one: a call that fell behind simulates silently and
paints its final state. Painting every caught-up step is the catch-up spiral
the prototype diagnosed. The picture may lag one sim step at high display
rates. It never interpolates.

**The mesh skin's fast paths change no pixel.** The field, its trimmed kernels,
the bounded smoothing and the polygonizer reproduce three's `MarchingCubes`
bit for bit, in the same cell and triangle order (the ink skin blends without
sorting, so order is part of the picture). Cohesion visits pairs in any order
because its sums are exact (float32 coordinates in [0, 1], fewer than 2048 of
them, summed in doubles), and the noise memo returns the hash it would
recompute. [`castSkin.test.ts`](../../../../tests/castSkin.test.ts) and
[`castNoise.test.ts`](../../../../tests/castNoise.test.ts) pin each one
against the code it replaced. A speedup that moves a float here is a look
change, and has to be argued and re-baselined as one.

**A standing form is a steady flow.** A channel has a fixed number of seats
and births arrive at `spawnPerSec * rate * (1 + 2.4 * punch)`. A form stands
only while matter leaves as fast as it arrives. A row's `spawnPerSec` is the
rate its column can sustain, so raising it for density makes a long cast stall
when its seats run out. Measure births, landings and seats over an 8 second
cast before touching it. `docs/animation-flow.md` has the numbers.

**The feed draws on what has settled.** With every seat taken, a birth takes
the seat of the landed tracer furthest through its life, down to the share its
row keeps (`pool.keeps`). Matter in the air is never taken, so a body thins
before it pops, and set lattice is never given back.

**A stream is not its crossing.** Kin that pass each other faster than
`KIN.passing` start to count as two streams, and past `KIN.passed` neither
takes up the other's motion. They still take up room and still cling. Without
it a fountain's rising and falling halves average to a standstill over the
mouth.

**The grip is the element's.** Ground truth section 6 gives the levitation
pair purchase on some elements and none on wind, so `MOTION` carries a `grip`
per row. A hold cell reads it off its channel and hands it to its term as
`purchase`. A held row is drawn onto the locus from every side. A streaming
row is drawn only onto the axis and pumped up through it, so a wind hold is a
fan: it pumps, never closes and never caps its column.

**Manifested magic occupies room, and focus makes it rigid.** Section 8's two
population-wide mechanics run on the churn stride at its compensating gain,
through `neighbourhood.ts`: airborne tracers of a group push apart inside
`EXCLUDED.radius` (so a held ball is as big as its content and cannot be
squeezed to a point, and focus shrinks the radius without removing it), and each
relaxes toward its kin's motion at its row's `viscosity` plus
`RIGIDITY_PER_FOCUS` per unit of lens above one. The plan's `focus` reaches
here as `VolumeKey.focus` because no track owns it. `EXCLUDED.strength` is
sized against the thin walls: too strong and it sprays a whirl's crown and
breaks a gripless rotor into countable blobs, both chip-law failures.

**Three settled states.** Airborne, landed (`LANDED`: slides with the flow
over the paper by its row's `slide`, spreads to its row's `edge`, drags, heaps
to its row's `heap` where the landed crowd is dense, and is lifted off again by
an updraft past its row's `liftoff`) and set (`FROZEN`: matter slower than its
row's `settleSpeed` once clear of the mouth, which neither spreads nor heaps
nor melts). Only crystal sets, and `castVolume.test.ts` pins that it stays the
only row, the way it pins the loner floor.

**A hard landing hops.** A row's `pool.splash` sends part of a fast landing
back up and out, on no bearing in particular, and only once: the hop's own
landing is too slow to splash. It keeps matter in the air a little longer and
seats are finite, so measure a long cast before raising it.

**A heap is filled, and a push up through it raises teeth.** A landed tracer
keeps its own share of its heap's height by its seat (`placeIn`), so a mound is
matter from the paper up and never a shell. A push up through it stands it
taller by `pool.stand`, and not as one pillar: the stood height is a scatter of
teeth (`toothAt`), each on a place and to a height of its own, drawn per cast.
Earth moved by a column is a crown of spires while the column pushes and a
mound again when it lets go. A puddle does not stand. Three readings keep a
spire from stalling, and each was a measured failure:

- The push is the flow at the paper under the tracer, never at its own height.
  Read at the top of a heap, it runs out where the column's drive does, and the
  heap stops at the height of the thing raising it.
- The landed crowd is counted lying on the paper, in two dimensions. Counted
  in three it thins up a spire, the top reads as uncrowded and sinks.
- The heap closes on its height on the churn stride with everything else the
  neighbours say, at the stride's compensating gain.

**The spell lets go, and only of its own matter (R-38).** `step` takes how
far the spell has let go and how far through the afterglow it is, and hands
both only to the populations that are the spell's own. From the release on a
row's `shed` is weight it takes on, nothing sets, and set lattice breaks off
seat by seat (`breaksAt`), the first at once, unless a grip still holds it.
Through the afterglow every one of those tracers shows `1 - spentBy` of itself
and is dead when that reaches nothing. It is a multiplier on `fade`. A floor
under a tracer's age was tried first and brightened young matter past its own
ramp. The medium hears neither number.

**Residue is told and never asks (R-39).** The tracers' step tells a
`ResidueSink` three things: a tracer burnt out in flight, came down on the
paper, or broke off. The row decides whether that leaves anything. The stain
is laid from whatever of the spell's own matter stands near the paper. Nothing
in the step reads either back, residue draws from a seeded stream of its own,
and its strides are read off the step count, so a cast's matter is the same
with it as without it. Never let a term, a cell or the matter law read a
stain.

**What is not laid leaves nothing and lights nothing.** The painter draws a
tracer at its `fade` times its channel's `deposit`. The stain and `presence`
read the same product, through the `Lying` view in [`lying.ts`](lying.ts) that
the substrate builds for each of the spell's own populations. A woven band's tracers never thin. Its cell
lays the band thinner instead, and a count of tracers alone kept the page
shaded under a loop of light that had already faded.

**A birth takes a moment to show.** `fade` ramps in over a tracer's own age,
so nothing pops into a body. A form that suspends its matter's ageing and
carries it off at once is gone before that, so an emitter may say how far
through showing its births arrive (`shown`). Only the lance sets it.

**The paper is the only floor (R-32).** A tracer over the page lands, slides
and heaps as above. One that is past the page's edge, or under the paper, has
no floor: a landed one comes loose, and both fall on. `shownAt` thins what is
under the paper to nothing over `PAGE_DROP`, and a tracer below that is dead.
The page is `MatterEnv.page`. The stage passes the real one and everything
headless runs on `OPEN_PAGE`, which has no edge. Never clamp a tracer to the
page: what a wave carries off the paper has to be seen leaving it.

**A row owns how its matter runs a path, and that is all.** `HABIT` stands a
tracer off the line it was sent along, by how far it has travelled, which
strand it rides and the time. It moves matter across its motion and never along
it, so it changes what a form looks like and never how far it reaches. It is a
place and not a push, which is why a bolt can jump when it is struck again. A
channel shows as much of it as it shows of its unrest, and the flow's `calm`
quiets it the way it quiets the churn, or a snaking rope would step off the
wall of the whirl that carries it.

**A row that sets grows spikes instead.** Crystal's births leave along a few
straight lines (`facets`), stop along them and set. A cluster starts as a spire
or two and sprouts the rest as it fills.

**Repetition rewinds below the score (R-28).** No track carries it. With
`VolumeKey.echo` above zero every channel of the spell's own matter keeps a
`PathMemory`, and the substrate alternates a run with a rewind by step count.
On a rewind step nothing is born, nothing is moved by the law, and every seat
walks its remembered path backward and grows younger. The ambient medium keeps
no memory and keeps its time (R-10).

**Each airborne pair is met once.** The neighbour pass visits a pair a single
time and adds what each does to the other to both. Its sums are symmetric by
construction, so do not add a term to it that only one of a pair feels: put
that in the per-tracer pass that follows.

**The heat axis is measured, not declared.** `heatBand` reads the vertical
band the visible mass occupies, so a held ball is hot at its own base wherever
it hovers and a column keeps its paper-to-crown axis. Do not replace it with
a declared reach: that is what painted every hold as spent crown. The mesh
skin's ink reads it. The wash painter takes each row's own heat shares.

**The pool is divided once, when the cast is built.** A share that moved with
the live population would make one cell's state a function of another's.

**Quality buys form roughness and never magnitude.** The tracer budget is a
fixed constant, and quality reaches a cast only through its cells.

**A row may not invent a form.** An element row is a response, an unrest, a
habit, a pigment ramp and a hand to be painted with. A habit bends the path a
form sends matter along, spikes are how a setting row fills it, and teeth are
how a heap stands in it. None of them decides where the spell pushes. If a look
needs matter to go somewhere new, that is a kind question and belongs in a
term, argued against the spec first.

**The GLSL ramp is emitted from the JS stop list** (`rampGlsl`), so the two
cannot drift. If a ramp changes, both halves change by construction. There is
nothing to keep in sync by hand.

## Extending

- **A new element row:** one row in each of `MOTION`, `UNREST`, `HABIT` (which
  may be `null`), `RESIDUE`, `RAMPS` and `INKS`, and a style row in
  `wash/rows/` with its line in `wash/table.ts`.
  While the mesh body is kept it also owes `SKIN`, `INK_STYLE` and `WASH`.
  `castVolume.test.ts`'s completeness test and the table's own type fail until
  all of them exist. Argue the row from its look row's `@file` block, and keep
  the loner floor under 0.5 unless the angular read is the design.
- **A new mouth:** a member on `MOUTH`, a case in `birthAt`, and a cell that
  asks for it. A mouth says where matter is born. Where it goes is a term.
- **A new per-element fact a cell needs:** a column in `MOTION`, read by the
  substrate and published on `VolumeChannel` the way `grip` is. A cell may
  read that scalar. It may never switch on the element behind it.
- **A new response to the flow:** a column in `MOTION` and one read of it in
  `matter.ts`. If it needs something the flow does not say, that is a new
  channel, and [`../field/CLAUDE.md`](../field/CLAUDE.md) has the recipe.
- **A new gauge for the GPU half:** a method on `VolumeSubstrate` beside
  `groundMass`, reading tracer state only.
- **Never from here:** the score, a cell, or the look table (data, behind an
  ESLint wall: the `no-restricted-imports` rule in `eslint.config.js` names
  this directory).

## Related

- [`wash/CLAUDE.md`](wash/CLAUDE.md): the painter that draws this matter ·
  [`../field/CLAUDE.md`](../field/CLAUDE.md): the flow it moves in ·
  [`../cells/CLAUDE.md`](../cells/CLAUDE.md): the cells that author it ·
  [`../stage/CLAUDE.md`](../stage/CLAUDE.md): what advances and paints it.
- [`../../../../docs/animation-flow.md`](../../../../docs/animation-flow.md)
  and
  [`../../../../docs/animation-volume.md`](../../../../docs/animation-volume.md):
  the two rulings this directory executes ·
  [`../../../../docs/animation-spec.md`](../../../../docs/animation-spec.md):
  every R-nn cited here.
- [`../../../../tests/castVolume.test.ts`](../../../../tests/castVolume.test.ts)
  and
  [`../../../../tests/castSteadyFlow.test.ts`](../../../../tests/castSteadyFlow.test.ts):
  the laws above, as assertions ·
  [`../../../../tests/castUnrest.test.ts`](../../../../tests/castUnrest.test.ts):
  the unrest and the splash ·
  [`../../../../tests/castHabit.test.ts`](../../../../tests/castHabit.test.ts):
  the habit, the spikes and the teeth ·
  [`../../../../tests/castRewind.test.ts`](../../../../tests/castRewind.test.ts)
  and
  [`../../../../tests/castPage.test.ts`](../../../../tests/castPage.test.ts):
  R-28's rewind and R-32's edge ·
  [`../../../../tests/castLetGo.test.ts`](../../../../tests/castLetGo.test.ts)
  and
  [`../../../../tests/castResidue.test.ts`](../../../../tests/castResidue.test.ts):
  R-38's endings and R-39's residue.
