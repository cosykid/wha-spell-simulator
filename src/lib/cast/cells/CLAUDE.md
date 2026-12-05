# src/lib/cast/cells

The performers. **A cell is one track, and what it performs is an intent**,
not a shape and not a motion.

A cell owns no geometry, no tracer loop and no forces. It authors two things.
One is a term in the cast's one flow ([`../field/`](../field/CLAUDE.md)): where
its sign family pushes. The other is its channel's `Emitter`: where its matter
is born and how much of it. The substrate in
[`../volume/`](../volume/CLAUDE.md) then moves every tracer of every track in
the sum of those terms, so two primitives drawn on one seal are one body.
**The kind says where the spell pushes. The element says how matter answers.**
Read [`../../../../docs/animation-flow.md`](../../../../docs/animation-flow.md)
before adding one.

## The contract

[`cell.ts`](cell.ts) is the whole seam, and it is small on purpose.

- `cellFor(track, ctx)` builds one. `ctx` is fixed for the cell's life: the
  `seed` that starts its `Rng`, the resolved `look` row, `quality` (form
  roughness only), its `channel` at the substrate, the cast's `field`, the
  layer's `aperture` and `hardness` (R-09), the plan's `focus` (R-13) and a
  `gauge` on the shared volume.
- `cell.update(frame)` takes one `CellFrame`: `tMs`, `beat`, `beatT`, its own
  `emission` and `drive` at that instant, and the fixed `dtMs`. That is all a
  cell may know. It rewrites its term and its emitter and returns. It steps no
  matter: the stage steps the whole substrate once after every cell has
  written.
- `cell.report()` returns a `CellReport`: how loudly it is painting, where its
  mass stands, where the form it asks for is rooted and reaches, its tracer
  tallies, and named scalars. `detail` carries both what the cell asked for and
  what its matter measured out to (`crest`, `reach`, `breadth`, `speed`,
  `turn`, from [`../volume/census.ts`](../volume/census.ts)), so a probe can
  pin the outcome and not only the intent.
- `cell.dispose()` zeroes its term and gives its channel back.
- `constraint()` and `bind()` are optional and are the two halves of a
  coupling. A holder publishes a `CellConstraint` (`at`, `radius`, `closed`)
  and the stage hands it to what the plan said it captures. A cell that
  implements neither is never throttled, which is exactly what an uncaptured
  cell is.

## The laws

- **A cell reads only its own track.** No cell reads another cell, the score,
  the plan or the wall clock. What its matter meets in the air is the flow's
  business. The one cross-track path is a declared coupling, and it arrives as
  a value.
- **Deterministic replay.** `update` is a function of the track, the context,
  the frames so far and the volume it holds a gauge on. Seeded rng only, from
  `ctx.seed`. Anything a cell integrates (a phase, a turn) it integrates on the
  fixed `dtMs`, so fresh-to-t and incremental stepping agree. Both golden tiers
  check it.
- **Nothing is patterned by hand.** A cell may make its feed uneven and let
  the flow wind that into a form, and it may make its front uneven by bearing
  and move that with the clock (`../field/fingers.ts`). It may never sort
  matter into a counted number of arms, lobes or streams. No cell reads the
  seal's fold: three signs and four raise the same column and turn the same
  whirl, at the strength their ink paid for (R-05).
- **A form has the say its ink paid for.** A term's speed, its hold and its
  feed all scale together with the track's strength. Velocities add whatever a
  term's hold is, so a faint term with a full speed stands as a second body.
- **Five visible beats.** Every cell states what it does in charge, strike
  (impulse, overshoot), body (sustain, the one beat that stretches, R-02),
  release (commit) and afterglow (dissipate), as a beat table at the top of the
  file. A cell whose beats look identical is a bug, and every law suite asserts
  it.
- **The charge is silent for everything non-ambient (R-01).** A cell is
  _absent_ there, not merely dark: `if (hushed(frame, channel)) return;` shuts
  its mouth, which also keeps every accumulator at zero until the strike.
  `shimmer` is the sole exception, because the charge is its beat.
- **A cell asks for unrest and never makes it.** How matter refuses to stand
  still is its element's (`../volume/unrest.ts`). A cell sets
  `emitter.unrest`, the share of it this channel shows, from the beat alone
  through `unrestAt`: none in the charge and the strike, so the strike stays an
  impulse, and all of it after. A hold asks for less than half, because a grip
  steadies what it draws up.
- **A cell never names an element.** What differs by row arrives as a number
  the channel publishes (`grip`, `mouth`), or not at all. Fire rides a column
  and water is thrown by it because of their rows, with the same cell and the
  same term.
- **A heavy row has to be able to perform it.** Matter that weighs something
  does not climb to a form that waits for it in the air, and it does not keep up
  with a place that leaves faster than it is carried. So a cell forms a lump
  where its matter is born and lifts it from there, and a cell that sends
  something away feeds it for a moment at the mouth and lets the term carry it.
  `tests/cellsKinds.test.ts` runs every new kind under a heavy row for this
  reason.
- **Things that leave one after another keep no list.** A volley's bolts and a
  wave's fronts are a train (`../field/train.ts`), run on
  [`trainClock.ts`](trainClock.ts). Where each member is follows from the step
  count alone, so a longer cast sends more of them at no extra cost and a fresh
  replay launches every one on the same step.
- **A squeezed mouth is as broad as its layout.** `channel.mouth` is the share
  of a round footprint a row's mouth takes. A mouth pressed into a line is
  sized by `squeezedAcross` alone. Dividing it by the row's share as well makes
  the line too long and leaves matter behind at its ends.
- **A cell that keeps its matter meters its feed.** A ring that bears and
  keeps what it is fed has nothing leaving it, so an open mouth fills every
  seat and the feed then draws on what has settled. The orbit feeds by the
  room its channel has left, read off `channel.live`.
- **A cell that throws asks every row to leave alike.** `channel.launch` is
  what a row's births leave their mouth at. The spray and the lance divide
  their throw by it, so one nozzle is a sprinkler, a blaze and a hail of
  stones without the cell knowing which.
- **A form that is gone in a moment shows its births.** Matter takes a moment
  to show. A cell whose term carries its matter off the page faster than that
  sets `emitter.shown`, and the lance is the one that does.
- **A cell never reads a form.** The plan names a form and the score turns it
  into a track. What reaches a cell is a kind and its params, so the cloud
  under a thunderhead is the cloud cell with a higher, broader, wetter bank.

## The catalog

| Cell                           | Track         | Its term and its mouth                                                                                                                                                                                                                                                                                    |
| ------------------------------ | ------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [`jet.ts`](jet.ts)             | `jet`         | A tube along the aim over a disc mouth. `jet-aim` is R-05's column and `jet-default` R-11's quiet plume. R-29's footprint presses the tube and its mouth into a wall, and a slant winds the wall into a helix. Let go, it falls down its own axis and raises the ring that runs out from its foot (R-37). |
| [`valve.ts`](valve.ts)         | `jet-exhaust` | R-09's region: the opening's exhaust and a gate on the summed drive, for both groups.                                                                                                                                                                                                                     |
| [`burst.ts`](burst.ts)         | `burst`       | R-01's strike: one ragged hemispherical impulse, born across the seal and spent inside the beat.                                                                                                                                                                                                          |
| [`fan.ts`](fan.ts)             | `fan`         | R-07's sheet along the paper from a ring mouth. One pour in moving tongues, never wedges. R-13's vessel is its `swirl`, and a dispersion fan carries R-29's squeeze.                                                                                                                                      |
| [`vortex.ts`](vortex.ts)       | `vortex`      | One funnel over an unevenly fed ring mouth, writhing and walking the seal on its foot. The flow winds the unevenness into the helix (R-21).                                                                                                                                                               |
| [`hold.ts`](hold.ts)           | `hold`        | R-13's spring. Fills by what its shell caught (R-20). With no grip it is R-16's flat rotor.                                                                                                                                                                                                               |
| [`intake.ts`](intake.ts)       | `intake`      | Ambient: a signed sink, a drag and a twist over an even halo. Only the twist lifts and holds an eye.                                                                                                                                                                                                      |
| [`shimmer.ts`](shimmer.ts)     | `shimmer`     | Ambient: R-10's medium gathered onto a ring. Deposit zero, so it is washes and never body.                                                                                                                                                                                                                |
| [`weave.ts`](weave.ts)         | `weave`       | R-22's solid stretch on its own material surface. [`flowWeave.ts`](flowWeave.ts) performs R-23.                                                                                                                                                                                                           |
| [`cloud.ts`](cloud.ts)         | `cloud`       | R-24's bank: one roll that hangs over the seal, bears what is in it and drifts. Its mouth is the bank itself, so it is fed from inside.                                                                                                                                                                   |
| [`gather.ts`](gather.ts)       | `gather`      | R-25's rain. The one cell whose matter is born off the seal, on a dome mouth, and ends on it as a mound the term keeps.                                                                                                                                                                                   |
| [`float.ts`](float.ts)         | `float`       | R-26's suspension. Its mouth is the whole space it fills, and the term gathers what appears there into separate weightless bodies. No grip and no constraint.                                                                                                                                             |
| [`crumble.ts`](crumble.ts)     | `crumble`     | R-27's lump: formed on the seal, lifted, squeezed, broken to grains and let fall, on the cell's own cycle. Inverted, it is raised once and never broken.                                                                                                                                                  |
| [`volley.ts`](volley.ts)       | `volley`      | R-30's shots. Bolts leave a lateral gate one after another, each fed for a moment at the mouth and then carrying what it was given off the seal.                                                                                                                                                          |
| [`wave.ts`](wave.ts)           | `wave`        | R-31's fronts. Walls as broad as the seal leave its upstream edge, each fed from a line mouth that rides with it, cross and run on over the page.                                                                                                                                                         |
| [`spray.ts`](spray.ts)         | `spray`       | R-33's dispersion. A nozzle that throws on bearings that drift and carries nothing after. Rooted on a column's crown it is R-40's palm.                                                                                                                                                                   |
| [`lance.ts`](lance.ts)         | `lance`       | R-34's needle. A line with no reach, seen from its foot, with thrusts that run up it as a train. The lens makes it thinner and faster.                                                                                                                                                                    |
| [`whirlpool.ts`](whirlpool.ts) | `whirlpool`   | Ambient: R-35's straight pull. A rim fed unevenly, wound in flat and swallowed at the eye. The slant of the arrows picks its turn, or the cast's seed does.                                                                                                                                               |
| [`orbit.ts`](orbit.ts)         | `orbit`       | R-43's moons. One ring that is its own mouth, beaded into bodies by a table the term and the mouth share, fed by the room its seats have left, and opened at the release.                                                                                                                                 |

[`registry.ts`](registry.ts) is the one place kind is switched on, and it is
exhaustive, so a new `PrimitiveKind` fails to compile until it has a cell.
R-13's `vessel` is the last primitive without one and the score routes it into
a `fan`.

`jet` reads its track id for a variant, because the score names its own
tracks: `jet-exhaust` is handed to the valve cell, and `jet-default` runs a
shorter, thinner and lighter plume.

## Shared work

- [`arc.ts`](arc.ts): the energy arc read off R-01's beats. `punchAt`,
  `sootAt`, `burnAt`, `unrestAt`, `shapeAt` for a `BeatShape` table, and
  `shapeOf`, which turns an envelope into the 0..1 share of its own peak. Pure
  functions of one frame, so they cannot drift between a fresh replay and an
  incremental one.
- [`perform.ts`](perform.ts): `hushed` (the R-01 gate, one line in every cell
  but the medium's), `feedLeft` (R-20 for a captured track: it feeds less as
  its holder's grip closes) and `reportOf`.
- [`columnBeats.ts`](columnBeats.ts): the beats of a driven column, shared by
  the jet and the valve so the two keep one clock.
- [`trainClock.ts`](trainClock.ts): the clock a volley and a wave run their
  train on. It counts fixed steps from the strike and stops launching at the
  release.

## Looks

A cell is handed one whole `LookRow` and may read `material` for something
only it can decide: the burst leans on `weight`, the intake strobes its mouth
with `flicker`, the vortex sways and walks on `undulation`, the fan fingers by
it, the shimmer scales on `garnishDensity`. How the row moves and is painted
lives in the volume's own per-element tables (`volume/elements.ts`,
`volume/unrest.ts`, `volume/pigment.ts`), resolved sigil, then element, then
inert, exactly as the look table resolves. Looks are data behind an ESLint
wall ([`../CLAUDE.md`](../CLAUDE.md)): a cell never writes one.

## Extending

- **New cell:** add its params to `PrimitiveParams` in
  [`../../types/spell-score-params.ts`](../../types/spell-score-params.ts) and
  its `Track<K>` to the `ScoreTrack` union in
  [`../../types/spell-score.ts`](../../types/spell-score.ts), write its term
  in [`../field/`](../field/CLAUDE.md), write `<kind>.ts` here with its beat
  table at the top, add the one case in [`registry.ts`](registry.ts) and a
  `KIND_WEIGHT` row in `../volume/pool.ts`, and add a track builder in
  `../score/tracks/`. Then the law tests: R-01 silence, five distinguishable
  beats, fresh-to-t identity, same score same report, and dispose leaving an
  empty channel. Put them beside the nearest neighbour's suite
  (`tests/cellsDirectional.test.ts`, `cellsSwirl`, `cellsHold`, and
  `cellsKinds` for the six R-24 to R-31 added, `cellsForms` for the four
  R-33 to R-43 added), and cite the ruling id each one pins. Then say what its matter measurably does, under a light row and a heavy
  one. Every cast baseline moves, because cells are seeded from the score
  signature.
- **New reported scalar:** add it to the `detail` map the cell returns, and a
  probe row in `tests/golden/castProbes.ts` citing the ruling it pins.
- **New per-element behavior:** a row edit in `../volume/elements.ts` or
  `../volume/pigment.ts`, never a branch in a cell.
- **A form that will not stand:** measure it before tuning it. A standing form
  is a steady flow, so count its births, its landings and its seats over a long
  cast first. `docs/animation-flow.md` records what that found.

## Related

- [`../CLAUDE.md`](../CLAUDE.md): the cast and its layers ·
  [`../field/CLAUDE.md`](../field/CLAUDE.md): the flow these write into ·
  [`../volume/CLAUDE.md`](../volume/CLAUDE.md): the matter that moves in it ·
  [`../stage/CLAUDE.md`](../stage/CLAUDE.md): what advances them.
- [`../../../../docs/animation-flow.md`](../../../../docs/animation-flow.md):
  the ruling this layer executes ·
  [`../../../../docs/animation-spec.md`](../../../../docs/animation-spec.md):
  every R-nn cited here ·
  [`../../../../docs/ground-truth.md`](../../../../docs/ground-truth.md): the
  physics the intake, the hold and the valve are argued from.
- [`../../../../tests/castCells.test.ts`](../../../../tests/castCells.test.ts):
  the contract every cell keeps ·
  [`../../../../tests/cellsKinds.test.ts`](../../../../tests/cellsKinds.test.ts):
  the six kinds R-24 to R-31 added ·
  [`../../../../tests/cellsForms.test.ts`](../../../../tests/cellsForms.test.ts)
  and
  [`../../../../tests/cellsCompounds.test.ts`](../../../../tests/cellsCompounds.test.ts):
  the four kinds R-33 to R-43 added, and the four forms that reuse older cells.
