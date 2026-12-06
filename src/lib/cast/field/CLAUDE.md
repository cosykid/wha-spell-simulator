# src/lib/cast/field

The flow: the one velocity field a cast's matter moves in. Every track adds
one term to it, the terms sum, and every tracer of every track samples the sum
where it stands. That is ground truth section 10's composed field, and it is
why a swirl and an updraft drawn on one seal are one twisting column instead of
two effects standing in each other.

Read [`../../../../docs/animation-flow.md`](../../../../docs/animation-flow.md)
before changing anything here. Every rule below is one of that document's.

Seal space everywhere (spec R-03): origin at the ring center, one unit = the
ring radius, x right, y screen-down, z out of the paper.

## The shape of it

```
cells/  ->  FieldTerm (one per track, rewritten every step)
                 |
            FlowField.sample(group, sample, tSec)
                 |      sum every term of the group, let valves gate the sum,
                 |      then the paper is a slip wall
                 v
volume/matter.ts   what one tracer does with the sample, by its element's row
```

Nothing here knows an element, a tracer or a beat. A term says where the spell
pushes. [`../volume/elements.ts`](../volume/elements.ts) says how each kind of
matter answers.

## File map

- [`field.ts`](field.ts): `FlowField`, `FieldSample`, `FieldTerm` and
  `joinHold`. The whole contract.
- [`aperture.ts`](aperture.ts): R-09's region as geometry. One `ApertureShape`
  per aperture kind, each answering where a birth lands, whether a point is in
  the opening, and which way the opening exhausts there.
- [`fingers.ts`](fingers.ts): how hard a front pushes along one bearing, as
  smooth noise on the circle of bearings. The fan and the burst read it.
  `fedAt` is the same idea for a ring that is fed: how much of its feed lands
  at one bearing, which every ring mouth that feeds in streaks reads.
- [`beads.ts`](beads.ts): where a ring's matter gathers into separate bodies.
  One table that the orbit term and the ring mouth both read.
- [`squeeze.ts`](squeeze.ts): R-29's footprint as geometry. A squeezed foot's
  two half-widths beside a round one's, and the blade it is measured along. The
  jet's tube and the mouth that feeds it both read it.
- [`train.ts`](train.ts): things that leave a line one after another and keep
  going. Which bolt, front or thrust a place belongs to, from the clock alone.
- One file per term:

| file                           | raised by        | group     | what it is                                                                                                              |
| ------------------------------ | ---------------- | --------- | ----------------------------------------------------------------------------------------------------------------------- |
| [`jet.ts`](jet.ts)             | `jet` cell       | `own`     | R-05's column: a tube along the aim, a draft at its foot, a head. R-29 presses it into a wall and winds it into a helix |
| [`whirl.ts`](whirl.ts)         | `vortex` cell    | `own`     | R-05's circulation: a writhing swirl on a flaring wall, on a foot that may walk                                         |
| [`hold.ts`](hold.ts)           | `hold` cell      | `own`     | R-13's spring and section 6's force pair                                                                                |
| [`fan.ts`](fan.ts)             | `fan` cell       | `own`     | R-07's sheet along the paper under a lid, poured in tongues, and pressed by R-29's squeeze                              |
| [`burst.ts`](burst.ts)         | `burst` cell     | `own`     | R-01's strike: a ragged hemispherical impulse                                                                           |
| [`valve.ts`](valve.ts)         | `valve` cell     | both      | R-09's exhaust, and the gate on everything else the seal drives                                                         |
| [`intake.ts`](intake.ts)       | `intake` cell    | `ambient` | section 7's sink, drag and twist                                                                                        |
| [`medium.ts`](medium.ts)       | `shimmer` cell   | `ambient` | R-10's thin world, gathered onto a ring                                                                                 |
| [`cloud.ts`](cloud.ts)         | `cloud` cell     | `own`     | R-24's bank: one roll that bears what is in it, lumped by bearing, on a centre that drifts                              |
| [`gather.ts`](gather.ts)       | `gather` cell    | `own`     | R-25's rain: the one term that runs inward on the spell's own matter, onto a mound it keeps                             |
| [`float.ts`](float.ts)         | `float` cell     | `own`     | R-26's suspension: nothing over the seal weighs anything, and it is drawn into separate bodies                          |
| [`crumble.ts`](crumble.ts)     | `crumble` cell   | `own`     | R-27's three pushes on a lump that moves: the raise, the break and the fall                                             |
| [`volley.ts`](volley.ts)       | `volley` cell    | `own`     | R-30's bolts: places that travel, each with its own hold, feed and well                                                 |
| [`wave.ts`](wave.ts)           | `wave` cell      | `own`     | R-31's fronts: ridges that travel, bear what is in them and lose height as they run                                     |
| [`spray.ts`](spray.ts)         | `spray` cell     | `own`     | R-33's nozzle: it throws and then lets go, and still feeds what it threw                                                |
| [`lance.ts`](lance.ts)         | `lance` cell     | `own`     | R-34's needle: a line with no reach that bears what rides it, with thrusts that are bodies                              |
| [`whirlpool.ts`](whirlpool.ts) | `whirlpool` cell | `ambient` | R-35's drain: inward and round, faster toward the eye, under a surface that dishes, and spent at the eye                |
| [`ring.ts`](ring.ts)           | `jet` cell       | `own`     | R-37's front: what a fallen column leaves, one crest running out over the paper                                         |
| [`orbit.ts`](orbit.ts)         | `orbit` cell     | `own`     | R-43's ring: turned as one piece, drawn along itself into bodies, and opened with a push                                |

## The channels

A term writes into a `FieldSample`. Each channel has one meaning and one way of
combining, and a term may not invent another.

- `ux uy uz`: the velocity the spell drives matter toward. Terms add.
- `ax ay az`: force per unit mass that is not a drive. Terms add. The whirl's
  low core bends an orbit inward and its leaning wall bears matter up. A bolt,
  a front and a lump each pull their stragglers back with one, which is their
  well.
- `hold`: how firmly the spell holds matter's motion here. Join it with
  `joinHold`, never by assignment: either term's hold is enough.
- `fed`: how much the spell feeds matter here. It is its own number because a
  column feeds its whole length and only loosely steers it.
- `calm`, `keep`, `grain`: churn quieted, ageing suspended, churn made finer.
  The strongest term wins, so write them with `Math.max`.
- `lift` and `away`: the share of weight the spell bears, and which way is out
  of it. The strongest lift wins and brings its own `away`. A levitation pair
  bears what has arrived and not what is driven past it, so it writes a way out.
  A term that carries what is in it and catches nothing writes its lift with
  `bear`, which has none.
- `loose`: how much of the bond between matter and its kin the spell has broken
  here. The strongest term wins. A crush writes it, which is what lets a row
  that clings scatter into grains, and so does a spray round its nozzle.
- `grip`: how firmly a levitation pair grips matter here. Many terms bear
  weight and only a pair grips, so the hold is the one writer. What a grip
  holds the spell has not let go of (R-38 under R-18).
- `turning`: how much of matter's motion a live whirl is turning here. The
  whirl's wall is the one writer and the hold is the one reader. R-18 gives
  the drive the win while it lasts, and a whirl cannot outrun a spring the
  way a column does, so the pair gives back its draw on this share. It does
  that in its `gate`, after every term has added, so the order terms were
  added in does not matter and a cast with no whirl is summed as before.
- `spend`: per second, how fast the spell spends matter here on top of its own
  ageing. The strongest term wins. A drain's eye writes it, and so do the gaps
  of an orbit.

## Invariants and gotchas

**A term adds. It never resets what another wrote.** `sample()` clears the
sample once and then every term of the group adds to it. A term that assigns a
channel has silently deleted every term before it.

**Every share stays a share.** `hold`, `fed`, `calm`, `lift`, `grip`,
`turning`, `keep` and `loose` are read as 0 to 1. A term may scale a speed past
one and never a share. A `keep` above one ages matter backward, and it then
shows less than nothing. `tests/golden/cast.test.ts` samples every share of every preset at
every frame for this.

**A push is not a drive.** Matter follows `ux uy uz` only as far as a term
holds it, and a heavy row barely follows it at all. What has to move matter
that the term is letting go of, the way an orbit throws its bodies, goes in
`ax ay az`, which every row feels.

**The groups never mix (section 7).** The spell's own matter samples `own`
terms and the ambient medium samples `ambient` terms. This is the exemption
that stops a pull swallowing its own burst. A term that should act on both, the
way a valve does, is added twice, once per group.

**Velocities add whatever each term's hold is.** A faint term's speed is not
faint because its `hold` is. A term that should count for less has to scale its
speed too, which is what a jet's `say` does in
[`../cells/jet.ts`](../cells/jet.ts).

**A valve is a gate and never an engine (section 5).** `gate()` runs after
every `add`, on the summed drive. It clips what runs against the exhaust,
biases what is left along it and conserves the speed. It may steer the sum and
may not add to its magnitude, and `castVolume.test.ts` pins that.

**Nothing drives through the paper.** `sample()` fades any downward drive to
nothing over the last `0.08` seal units, for every term at once. Do not
reimplement a floor in a term.

**A term owns no state but what its cell writes.** The cell rewrites the
term's live fields from its own envelopes every step, so the field always reads
this step's score and stepping fresh to a timestamp equals stepping there
incrementally. A term that integrated anything itself would break that.

**No term counts anything.** There is no arm count, lobe count or fold in this
directory, and there must not be. A form shows its turn because angular rate
varies across it and an uneven feed is wound up. Symmetry in a seal is syntax.
A front that is uneven by bearing reads [`fingers.ts`](fingers.ts), which is
noise with a grain and no count.

**A term may be uneven, and it is never restless on its own.** Unevenness in
space is a term's: the fan's tongues, the burst's spikes, the whirl's two bends
and the foot it stands on. What moves any of it in time is a phase or a place
its cell writes, so a term still owns no state. How matter itself refuses to
stand still is not a term at all. That is its element's unrest, in
[`../volume/unrest.ts`](../volume/unrest.ts).

**The wall of a whirl is where matter rides.** The eye stays hollow because
the floor feeds onto the wall and the eye pushes out to it, with no rule saying
so. The wall bears weight only where it leans (`wallSlope`) and only as fast as
it turns, so a whirl that winds down lets heavy matter fall.

**A column is thrown at its mouth and only guided after that.** The jet's hold
is `0.4` at its root and `0.12` aloft. Raising it makes the tube thick air to a
heavy row, and a fountain stands on its own mouth.

**A term that travels carries what it was given.** Every standing term can let
matter outrun it, because more is on the way. A bolt, a front and a lifted lump
cannot: what falls behind is left in the air with nothing feeding it. So each
carries at its own full speed through its whole reach, bears the weight of what
is in it, and has a well that pulls stragglers back to its head. A drive alone
does not do it. A heavy row barely follows a drive, and the place has left
before it catches up.

**A place that moves is still its cell's.** A lump's height, a bank's centre
and a train's clock are all fields the cell writes each step. The term reads
them and integrates nothing, so the rule above holds for every one of them.

**A train has members, and the seal never counts them.** How many bolts or
fronts have left follows from the cast's clock and its period, so a longer cast
sends more (R-02). Nothing about a seal's fold or its sign count reaches
[`train.ts`](train.ts), and no matter is sorted into a member: it rides the one
it was born into.

**A suspension is a scatter of bodies.** The float term cuts the air into
rooms, and noise says which rooms gather a body and where in each. There is no
row, column or count in it. Matter in a room that gathers none drifts to a body
next door, and the air under the lowest room lifts whatever is in it, which is
what keeps the suspension from being a haze over a mound.

**The squeeze is one geometry for the tube and its mouth.** Both read
[`squeeze.ts`](squeeze.ts), so matter is born in the shape it is driven in. A
tube squeezed without its mouth is fed across a round foot, and what is born
outside the wall never joins it.

**A ring's bodies are one table for the term and its mouth.** Both read
[`beads.ts`](beads.ts), so matter is born at the body it is drawn to. The body
and the draw along the ring are the same table and its slope, so a body draws
from both sides and no draw runs down into a gap. Nothing counts the bodies:
the table is noise with a grain.

**A throw is as hard at the nozzle's edge as at its middle.** Only the hold on
it fades. A throw that fades with its hold slows a light row back down on its
way out. And what is thrown apart is parted first, with `loose`, or matter
that clings takes up the mean of every bearing's throw.

**A turn needs a pull to its centre, sized for the turn.** A heavy row goes
round slower than the ring that carries it. The orbit's pull is sized for the
ring's own rate and the ring bears its whole tube, or a heavy row sags inside
it.

## Extending

- **A new term:** one file here exporting a `<Name>Term` interface and a
  `create<Name>Term()` factory, with a `TUNING` block for its constants and a
  `@file` header saying which ruling it is. Then a cell in
  [`../cells/`](../cells/CLAUDE.md) that adds it once and rewrites it each
  step. Pin its law with the smallest rig that shows it, in
  `tests/castFlowKinds.test.ts` where the term can be sampled on its own and in
  `tests/castVolume.test.ts` where it needs matter.
- **A new channel:** add it to `FieldSample`, `blankSample` and the reset in
  `FlowField.sample`, say how terms combine on it, and give it exactly one
  reader in [`../volume/matter.ts`](../volume/matter.ts). If only one term
  would ever write it, it is a term's own number and not a channel.
- **A new aperture kind:** one entry in `SHAPES` in
  [`aperture.ts`](aperture.ts). The valve and every mouth read it through the
  same three questions, so neither needs a case.
- **Never from here:** an element row, a tracer array, the score or a beat.

## Related

- [`../cells/CLAUDE.md`](../cells/CLAUDE.md): the cells that author these
  terms · [`../volume/CLAUDE.md`](../volume/CLAUDE.md): the matter that moves
  in them.
- [`../../../../docs/animation-flow.md`](../../../../docs/animation-flow.md):
  the ruling this directory executes ·
  [`../../../../docs/ground-truth.md`](../../../../docs/ground-truth.md):
  sections 5, 6, 7 and 10, which the terms are argued from.
- [`../../../../tests/castVolume.test.ts`](../../../../tests/castVolume.test.ts)
  and
  [`../../../../tests/castSteadyFlow.test.ts`](../../../../tests/castSteadyFlow.test.ts):
  the laws above, as assertions ·
  [`../../../../tests/castFlowKinds.test.ts`](../../../../tests/castFlowKinds.test.ts):
  the six terms R-24 to R-31 added, the train and the squeeze ·
  [`../../../../tests/castFlowForms.test.ts`](../../../../tests/castFlowForms.test.ts):
  the five terms R-33 to R-43 added, the beads and `grip` ·
  [`../../../../tests/castHeldWhirl.test.ts`](../../../../tests/castHeldWhirl.test.ts):
  R-18 for a whirl, on the summed flow and on a held cast ·
  [`../../../../tests/castUnrest.test.ts`](../../../../tests/castUnrest.test.ts):
  the fingers and the walking foot.
