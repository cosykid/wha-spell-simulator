# One flow, one body

Status: ruled and **executed 2026-11-27** on branch `cohesive-cast-physics`.
This replaces how the `stage` style moves matter below the score. The inked
volume of [`animation-volume.md`](animation-volume.md) still paints it, and
every `R-nn` cited here is [`animation-spec.md`](animation-spec.md)'s and still
holds. The directory guides are
[`src/lib/cast/field/CLAUDE.md`](../src/lib/cast/field/CLAUDE.md),
[`src/lib/cast/cells/CLAUDE.md`](../src/lib/cast/cells/CLAUDE.md) and
[`src/lib/cast/volume/CLAUDE.md`](../src/lib/cast/volume/CLAUDE.md).

## Why the track flow failed

Three complaints were made of the engine on 2026-11, and each one had the same
root.

1. **Certain tornados manifested as three beams.** A swirl could not be seen
   turning, because the skin of an even mass shows no rotation. The fix at the
   time was to sort births into counted `arms` and herd matter onto them. The
   count came from the seal's fold, so a pinwheel of three signs stood as three
   arms, and a column stood on each drawn sign's own foot lobe. Symmetry in a
   seal is syntax. It was being drawn as anatomy.
2. **The kinds of manifestation were limited.** A cell wrote a `TrackFlow`, a
   private recipe of a spawn mouth and a dozen forces, and its channel advected
   its own tracers under that recipe alone. One kind was one shape. An element
   could only tint it.
3. **The physics was not cohesive.** No channel's tracers ever felt another's.
   A whirl and a column on one seal were two effects standing in each other,
   each with its own weight multiplier, its own lid and its own idea of what a
   hold does. R-18 and R-20 needed precedence rules because nothing shared a
   world.

The root is that a force belonged to a track. Ground truth section 10 says the
opposite: a seal composes one field, and matter moves in the sum.

## The ruling

- **One flow per cast.** [`cast/field/`](../src/lib/cast/field/) holds a
  `FlowField`. Every track adds one `FieldTerm` to it and the terms sum. A
  tracer samples the sum where it stands, whichever track emitted it.
- **One law for all matter.** [`volume/matter.ts`](../src/lib/cast/volume/matter.ts)
  is three functions, one per state: `fly`, `slide` and the set lattice that
  does nothing. Every tracer of every track obeys them and nothing else.
- **An element is a response, never a shape.** A `MOTION` row says how fast
  matter takes up the drive, what it weighs, how it churns, whether it clings,
  and what becomes of it where the spell lets go. No row owns a form.
- **A cell authors two things.** Its term in the flow, which is where its sign
  family pushes. And its channel's `Emitter`, which is where its matter is born
  and how much of it. It never steps a tracer.
- **Nothing is patterned by hand.** A cell may make its feed uneven and let the
  flow wind that into a form. It may never sort matter into a counted number of
  arms, lobes or streams. Tracks no longer carry `sites` or `symmetry`: a fold's
  count is spent in strength (R-05) and nowhere else.
- **One body per group.** The spell's own matter shares one neighbourhood
  across every channel, so the strike and the column standing in it take up one
  room, cling as one mass and move as one.
- **The score is the same timeline.** Envelopes, beats, signatures and the
  plan goldens are untouched. Two things changed above the cells. The layer now
  carries the plan's `exhaust` and `hardness`, and the vortex track drives flat
  across the body the way its own comment always said it did.
- **The inked volume still paints.** The skin, the washes, the ambient, the
  chip law and the pigment tables are `animation-volume.md`'s and did not move.
  `cast/classic/` is frozen and untouched. The painter changed a day later,
  and the 2026-11-28 addendum of that document has it.

## The flow

A `FieldSample` is one point of the field. The caller writes the position and
the terms fill the rest.

| channel        | what it says                                                  | how terms combine   |
| -------------- | ------------------------------------------------------------- | ------------------- |
| `ux uy uz`     | the velocity the spell drives matter toward, seal units per s | sum                 |
| `ax ay az`     | force per unit mass that is not a drive                       | sum                 |
| `hold`         | 0..1, how firmly the spell holds matter's motion              | either is enough    |
| `fed`          | 0..1, how much the spell feeds matter here                    | either is enough    |
| `calm`         | 0..1, how much of matter's own churn a coherent form quiets   | strongest           |
| `lift`, `away` | share of weight a levitation pair bears, and which way is out | strongest pair wins |
| `keep`         | 0..1, share of its ageing the spell suspends                  | strongest           |
| `grain`        | how much finer than its own scale matter churns               | strongest           |

Two groups keep ground truth section 7's exemption. The spell's own matter
samples the `own` terms and the ambient medium samples the `ambient` terms. A
pull never swallows its own burst.

After the sum, a term that is a valve reshapes it (`gate`), and the paper is a
slip wall: no drive pushes matter down through it.

| term     | raised by      | what it adds                                                                  |
| -------- | -------------- | ----------------------------------------------------------------------------- |
| `jet`    | `jet` cell     | a tube of drive along the aim, a draft at its foot, a head that spreads       |
| `whirl`  | `vortex` cell  | a swirl about a flaring wall, a floor that feeds it, an updraft, a spill      |
| `hold`   | `hold` cell    | a damped spring to the hover locus, slack inside its shell (R-13, section 6)  |
| `fan`    | `fan` cell     | a sheet of drive hugging the paper under a lid (R-07)                         |
| `burst`  | `burst` cell   | a hemispherical impulse from just under the seal (R-01)                       |
| `valve`  | `jet-exhaust`  | the opening's exhaust, and a gate on everything else the seal drives (R-09)   |
| `intake` | `intake` cell  | ambient only: a signed sink, a drag and a twist (section 7)                   |
| `medium` | `shimmer` cell | ambient only: a slow gather onto a ring, all but weightless (R-10, section 9) |

A weave adds no term. Its matter is a solid sample that follows its own
material surface (R-22, R-23).

## The matter law

Matter in the air does two things and they add.

```
pull = follow * hold            the spell's purchase on this row, here
rate = pull + drag              how fast its velocity changes at all
v   -> u * (pull / rate) * haste + churn      at `rate` per second
v   += (ax, ay, az) * dt
vz  += (buoyancy * heat - gravity) * (1 - lift) * dt
```

Where the spell holds matter it takes up the flow. Everywhere, the air slows
it. So a row settles at the flow's speed times `pull / rate`, less its weight
over `rate`. That one ratio is most of why two rows never look alike in the
same spell.

| row     | `follow` | `drag` | weight | in a full hold it rides at | and sinks at |
| ------- | -------- | ------ | ------ | -------------------------- | ------------ |
| fire    | 9        | 1.6    | rises  | 85% of the flow            | it does not  |
| wind    | 12       | 0.5    | none   | 96%, times a haste of 1.7  | it does not  |
| light   | 14       | 0.8    | none   | 95%, times a haste of 1.35 | it does not  |
| water   | 2.6      | 0.55   | 3.3    | 83%                        | 1.05 per s   |
| earth   | 1.5      | 0.5    | 5.0    | 75%, times a haste of 0.85 | 2.5 per s    |
| crystal | 0        | 2.4    | none   | nothing: it is only thrown | it sets      |

Light matter is carried and heavy matter is thrown. Fire in a column is the
column. Water in the same column is a fountain: launched at the mouth, bent
over by its weight and falling back around the spell.

Matter on the paper slides (`slide`): a puddle spreads to its row's `edge`, a
mound holds, and the flow over the paper carries either by as much as its row
allows. An updraft past its row's `liftoff` takes it back into the air.

The neighbours' say (`crowd`) lands on the churn stride. It is the excluded
volume's push (section 8), the row's cohesion toward its kin's centre, and a
relaxation toward their motion that is the row's viscosity plus the rigidity of
focused magic.

Ageing reads the flow too. A tracer ages at `(1 + starve * (1 - fed)) * (1 -
keep)`, so a flame dies where the spell stops feeding it and a held ball lasts.

## What each ruling became

**R-05 and R-21, the tornado.** A pinwheel of columns compiles to one `vortex`
track whose strength is the fold's circulation. Its whirl term is one funnel:
the wall flares from foot to crown, the floor feeds matter in to it, the wall
carries it up and the crown spills it. Angular rate falls as the wall widens,
so whatever is uneven in the feed is wound into a helix as it climbs, and that
is what shows the turn. The cell asks for an uneven feed (`streak 0.94`) and
counts nothing. Three signs and four turn the same whirl.

**R-21, the spun column.** An aim left over beside a circulation is a `jet`
term in the same flow as the whirl. The two velocities add, so the column
twists. The jet has the say its ink paid for (`say`, below), so a faint aim
leans the whirl and never stands beside it as a second body.

**R-16, the rotor.** A hold with no grip is the same term with no tension. It
turns what stands in its own disc, sheds it outward and lets it go at the rim.
Nothing makes it rigid, so its uneven births are wound into a spiral.

**R-18, the column through a grip.** There is no precedence rule. The spring
is one term of the flow, so a live column outruns it. The pair bears only what
has arrived: matter leaving the locus faster than `captureSpeed` (0.55) keeps
its weight, arcs over and is caught on its way back. The fill counts the same
way, so a column passing through a grip does not close it.

**R-18, the whirl in a grip.** A whirl is driven too, and it turns in place, so
it cannot outrun the spring and the plain sum wrings it onto the locus. The
whirl's wall writes `turning`, the share of matter's motion it is turning
there, and the hold gives back that share of its draw in its `gate`, once
every term has added. A held funnel then stands as a free one does, and the
pair still draws whatever has left the wall. Added 2026-12-05, when the
library's held fire tornado came out as a spike.

**R-20, fill to capacity.** The hold cell measures what its shell caught off
the shared volume each step, whichever track threw it. `fill = 1 -
exp(-purchase * held / fullMass)`, so only the share the pair has purchase on
counts, and the feed shuts a little short of the brim so a full ball hangs free
of the seal. A captured track reads the holder's published grip and feeds less
as it closes.

**R-09, the region.** A region is a valve and never an engine (section 5). Its
term carries the opening's exhaust and gates the summed drive: clip what runs
against the exhaust, bias what is left along it, conserve the speed. The same
gate is added to the ambient group, so a pull on the same seal inhales through
the same opening.

**Section 6, the per-element grip.** `MOTION.grip` is the pair's purchase on a
row. A held row is drawn onto the locus from every side. A streaming row is
drawn only onto the axis and pumped up through it, so a wind hold is a fan and
never fills.

## A standing form is a steady flow

A channel has a fixed number of seats, divided once from a budget of 2600
(`volume/pool.ts`). Births arrive at `spawnPerSec * rate * (1 + 2.4 * punch)`.
A form stands only while matter leaves as fast as it arrives. The first build
of this engine broke that for heavy rows: a water column collapsed two seconds
into a long cast and never recovered. Five facts came out of measuring it.

**A column is thrown at its mouth and only guided after that.** The tube's
hold is `0.4` at its root and `0.12` aloft. A firmer tube is thick air to a
heavy row: what it threw sinks through it at a crawl and stands on its own
mouth.

**A stream is not its crossing.** Kin that pass each other faster than `0.8`
seal units per second start to count as two streams, and past `1.8` neither
takes up the other's motion. Without it the rising and the falling halves of a
fountain average to a standstill, because the rope is as wide as the kin
radius. They still take up room and still cling.

**The feed draws on what has settled.** With every seat taken, a birth takes
the seat of the landed tracer furthest through its life, down to the share its
row keeps (`pool.keeps`: water 0.25, earth 0.45, and crystal all of it).
Matter in the air is never taken, so a body thins before it pops, and set
lattice is never given back.

**A push up through a heap stands it up.** A landed tracer stands `1 + stand *
push` times its row's heap, each at its own share of that height. Earth
(`stand 12`) moved by a column is a pillar for as long as the column pushes
and a mound again when it lets go. A puddle does not stand.

**A row's spawn rate is the rate its column can sustain.** Water spends about
2.8 seconds in the air of a column, so 1366 seats less the puddle's share
sustain about 370 births a second. Water runs `spawnPerSec 500`. At 650 the
long column stalls for 0.6 seconds when its seats run out, and at 800 for 0.9.

Three smaller rules keep a form in one body.

**A column has the say its ink paid for.** `say = smooth01(gain / fullGain)`
scales a jet's speed, its hold and its feed (`fullGain` 75 for a column, 45 for
the quiet plume). Field velocities add whatever each term's hold is, so the
speed has to carry the say too.

**A leaning wall bears weight.** The whirl's low core bends an orbit inward by
exactly what the turn needs. The wall leans out as it climbs, so the same turn
also bears matter up by `turn^2 / rho` times the wall's slope, up to `2.6`.
That is what a funnel does that a pipe does not, and it is why water climbs a
whirl at all. The whirl takes up its drive at 12 per second and gives it back
at 1.5, because a spun body has to wind down. Its births join the turn at 0.6
of the flow: thrown harder, heavy matter leaves the wall on a tangent as
separate ropes.

**An opening lifts less hard than a column's foot.** A valve throws its births
at 0.75 of its exhaust. It spreads the same feed over far more paper, so a
curtain of a heavy row stays a wall instead of a scatter of drops.

## What the kinds became

The vocabulary is the terms times the rows, and the forms are what falls out.
A column is a flame for fire, a fountain with its puddle for water, a pillar
that erupts and then stands for earth, a beam for light and a stand of spires
for crystal. A whirl is a flaring funnel for fire and wind, a twisting spout
for water and a turning pillar for earth. A ring opening is a crown of flame, a
curtain of water or a rampart. None of these is written anywhere. Each is one
term and one row.

## The golden tiers

The tiers are `animation-volume.md`'s and their contracts did not change.
Stepping fresh to a timestamp is still bit-identical to stepping there
incrementally, because the flow is rewritten from the envelopes every step and
the only state is the tracers', the cells' own phases and the seeded streams.

- **Unit laws** (`npm run test:unit`). The flow's sum, the matter law and the
  element rows are pinned in `tests/castVolume.test.ts`, the steady-flow laws
  above in `tests/castSteadyFlow.test.ts`, and each cell's beats and rulings in
  the `cells*` suites.
- **Cast baselines** (`npm run test:golden`). Every digest under
  `tests/golden/casts/` moved, because every tracer moves by a new law. No file
  under `tests/golden/plans/` moved.
- **Probes** (`tests/golden/castProbes.ts`). Each row still cites the ruling
  it pins. Where a ruling is a claim about where matter ends up, its row now
  reads what the matter measured out to (`crest`, `breadth`, `turn`, the mass
  centre) and not the root or tip a cell declares, because one flow moves every
  track's matter and a declared form no longer says where that is. Six rows
  were added and none was dropped.
- **Look tier** (`tests-e2e/golden-look.e2e.ts`). The 84 `cast-*` frames were
  re-recorded. The 33 `classic-*` frames did not move.

## What is deferred

- **The onset stretches with the body.** A jet's and a vortex's emission is an
  `attack` curve over strike to body, so a long cast fills more slowly than a
  short one. The sound follows the same envelope. A fix belongs to the score and
  has to move the picture and the sound together.
- **Earth's whirl is a turning pillar.** It does not flare, because a row that
  barely follows a drive stands where it lands. It reads as earth. It does not
  read as a funnel.
- **A held ball sags.** Over a long cast the ball hangs about 0.2 seal units
  under its locus.
- **`volume/tracers.ts` is 468 lines.** It is smaller than the 582 it replaced
  and still past the guide's size. The launch and the landing moved into
  `matter.ts` on 2026-11-29. Births and settling are the two halves left to
  split it along.

## Migration record

Added: `cast/field/` (`field.ts`, `aperture.ts` and one file per term),
`cast/stage/cast.ts`, `cast/cells/valve.ts`, `cast/cells/columnBeats.ts`,
`cast/volume/matter.ts`, `cast/volume/emitter.ts`, `cast/volume/census.ts`.

Removed: `cast/volume/flow.ts`, and with it `TrackFlow`, the eight spawn
mouths, the pinch boundary and its standing lobes, `arms`, `armGain`,
`armPitch`, `weightMul`, `gustMul` and the per-kind lids.

Changed in role: `cast/volume/tracers.ts` (a population obeys the matter law
in the flow it is handed), `cast/volume/neighbourhood.ts` (one per group),
`cast/volume/elements.ts` (`MOTION` rows are response columns), every cell
(a term and an emitter), `cast/stage/frames.ts` (the loop moved to `cast.ts`).

Changed above the cells: `Track` params lost `sites` and `symmetry`,
`ScoreLayer` gained `exhaust` and `hardness`, and `vortex-circulation` drives
`hold` from strike to body.

## Addendum, 2026-11-29: motion that is not the steady flow's

The verdict on the one flow and the wash painter, verbatim: "i think the new
animation is alright but are circular motions all you can pull off? surely we
can do more".

The complaint is exact. Every term is built round the seal's own axis and is
steady through the body beat, and R-05 folds a balanced seal into an
axisymmetric aggregate. Matter that only obeys that flow can rise, spread and
turn about the seal's centre, and nothing else. A column stood as a plume, a
fountain as a stalk, a dispersion as a ring that grew and a whirl as a cone on
a lathe.

The flow stays what it was. What changed is that four things now refuse to sit
still in it, and each has one owner.

### Unrest, the matter's own

[`volume/unrest.ts`](../src/lib/cast/volume/unrest.ts) is a table with a row
per element, beside `MOTION`. A row says how that matter breaks a steady form,
in three ways.

- **Surge.** The mouth's feed swells and slackens by `surge` on an uneven beat
  of about `beatS`, and the throw swells with it by `heave`. A swell thrown
  harder overtakes what is ahead of it, so a column goes up in rolls and a
  fountain in heaves.
- **Swing.** The throw leans across the drive by `swing` and wanders on two
  rates that never line up. What is thrown arcs out one way and then another.
- **Whip.** A sideways wave of `whip` climbs through matter in the air at
  `whipClimb`, one bend every `whipLength`, in a plane that slowly turns. A
  flame bends into an S that travels up it. A form's `calm` quiets it the way
  it quiets the churn, so a whirl's wall and a held ball bend less than a
  plume.

Thrown rows swing and carried rows whip. Water, earth and crystal have no whip
because nothing bends them once they are in the air, and crystal has no swing
because growth keeps to its own bearings. Wind is the whip row.

There is one `Unrest` per cast, shared by every channel of the spell's own
matter, so a strike, a column and a whirl on one seal surge and bend as one
body. It is a pure function of the cast clock and a seed, which keeps a fresh
replay and an incremental one in step. The ambient medium has none.

A cell asks for it by beat through `emitter.unrest`, and never names the
element behind it. The charge and the strike ask for none, so the strike stays
an impulse. A hold asks for less than half, because a grip steadies what it
draws up. The channel takes the asked share up at three per second, so a form
rises clean and then comes alive.

This retires `MOTION.gust`. The gust bent each tracer by its own noise, so a
body of wind frayed and never leaned. The whip bends the body.

### Fingers, the front's own

[`field/fingers.ts`](../src/lib/cast/field/fingers.ts) reads how hard a front
pushes along one bearing as smooth noise on the circle of bearings. The fan
term runs faster and reaches further along a tongue, and its cell moves the
tongues with the cast clock, so a dispersion pours out in tongues that reach
and fall back. The burst term throws harder along some bearings and evenly
straight up, and its spikes stand where they first stood.

The noise has a grain and no count. Nothing reads the seal's fold, so three
signs and four still pour the same sheet. A cell sets how uneven its front is,
and the fan leans that on its row's `undulation`.

### The whirl walks and writhes

The whirl term gained `footX` and `footY`, and its axis bends twice over, one
winding against the other at its own pace. The vortex cell walks the foot over
the seal on two rates that never line up, and its mouth follows the foot. The
crown now leans 0.17 seal units per unit of height at a perfect drawing, where
it leaned 0.07. The funnel rises on the seal's centre and only then sets off.
The lean of a throw and the walk of a foot take the same kind of path,
`wander` in [`volume/noise.ts`](../src/lib/cast/volume/noise.ts).

### The splash

`pool.splash` is the most of a hard landing's speed that goes back up and out
sideways, on no bearing in particular. `touchDown` in
[`volume/matter.ts`](../src/lib/cast/volume/matter.ts) applies it to landings
faster than 1.1 seal units per second, so a drop that falls from a height hops
and one that is set down does not. Water and earth splash. Crystal sets and
never does.

### What this sets aside

- **A balanced seal's form is no longer axisymmetric.** Its flow still is.
  R-05 folds the seal into one aggregate exactly as before, and symmetry in a
  seal is still syntax. The asymmetry is the matter's and it averages to
  nothing: the swell, the lean and the fingers each have a mean of zero, and
  `tests/castUnrest.test.ts` pins it.
- **A whirl's foot leaves the seal's centre.** It walks about 0.2 seal units,
  further for a row that undulates and less for one that does not, and never
  so far that its mouth leaves the part of the seal that emits. A whirl in a
  narrow opening therefore stands still. The cell still reports its root at
  the centre.
- **Nothing is patterned by hand, still.** Every new motion is noise or two
  incommensurate rates. None of it counts anything.

### What was measured

- A column's crown leaves its axis when its channel asks for unrest. Wind
  stands 0.60 seal units off at its worst against 0.21 unasked, and water 0.94
  against 0.09.
- A real 8.5 second water column never starves. After two seconds at least 97
  of its tracers are rising at every quarter second, with the splash and
  without it, and its 1366 seats fill at about 6.5 seconds either way. The
  splash keeps about 7% more matter in the air.
- From 1.2 seal units a drop of water is seen hopping 131 times after it lands
  and a drop of earth 67 times. Set down from 0.08, neither hops once.

### What moved, and what did not

Every cast baseline and all 84 stage look baselines moved. No probe row moved,
and stepping fresh to a timestamp is still bit-identical to stepping there.

One unit test was rewritten. `castSteadyFlow`'s rising column ran on 500 seats
at 400 births a second, which is a starved rig whose mouth pulses, and it read
whichever half of the pulse three seconds landed in. It was on the edge before
the splash moved the pulse a quarter second. It now has seats for its whole
run and the same two thresholds.

### Verification, as run

On the tree as this addendum describes it, 2026-11-29:

- `npm run lint`, `npm run check` with no errors, `npm run test:unit` at 534
  passing (15 of them new, in `tests/castUnrest.test.ts`) and
  `npm run test:golden` at 71 passing after its baselines were rewritten.
- The launch and the landing were moved into `matter.ts` after the cast
  baselines were rewritten, and the golden tier passed again without an
  update. That move changed no number.
- `npm run build`, then the 84 stage look baselines re-recorded in 3.0 minutes
  with none timing out. No classic baseline was touched.
- The whole e2e suite: 139 passed, 4 skipped for want of a database, and 4
  failed. The four are `classic-none-fire` at 2600ms and the three
  `classic-none-*` wind frames at 1400ms, which fail on an untouched `73606bf`
  too. It ran in 6.2 minutes against 6.6 before this pass.
- Looked at as frames: all 21 presets under fire, water, wind and earth at 3.0
  seconds, time strips of the columns, the whirls, the dispersions and the
  strike, a light and a crystal column, and a real hand-drawn Fire Shoot cast
  at six moments.

What was not verified:

- No cast was watched at full frame rate. The motion was judged from strips
  and from a sheet of six casts at 12.5 frames a second.
- Aeroform and inert were not looked at, and light and crystal only as a
  balanced column.
- Long casts were measured by their feed and not looked at as frames.
- The step's cost was not measured again. The suite's run time is the only
  evidence that it did not grow.

### What is deferred

- **The fire strike barely shows its spikes.** A strike of earth scatters and
  a strike of fire is still one bloom, because fire follows the flow too
  closely to hold a spike for a third of a second.
- **The held ball is left still.** It breathes as it did. A grip that wandered
  would stop reading as a grip.
- **Earth is stolid.** Its column heaves and its landings hop, and it still
  reads as a pillar and a mound.
- **The mesh skin moves the same way and was not looked at.** `?skin=mesh`
  draws the same tracers, so it has the motion. No frame of it was checked.
  It was removed on 2026-12-07.
- **The sound does not follow the unrest.** A surge is seen and not heard. The
  voice performs the score's envelopes, and the unrest lives below the score.

## Addendum, 2026-12-04: more kinds of manifestation

The motion pass was judged on 2026-11-30: "still far too limited". Six of the
twelve signs had an effect of their own, every element rose as the same column
in another color, every layout folded into that column, and nothing left the
ring it was drawn in. On 2026-12-01 the user chose all four ways out: every
sign its own effect, magic that leaves the seal, each element its own shapes,
and sign layout shaping the form. The behavior is ruled in
[`animation-spec.md`](animation-spec.md) as R-24 to R-32. This addendum records
how the flow and the matter carry it.

### Six new terms, and one that learned to squeeze

A kind is still a term and a mouth. Each of these is one file in
[`cast/field/`](../src/lib/cast/field/CLAUDE.md) with a cell beside it.

| Term      | Ruling | What it does to the flow                                                                                                                 |
| --------- | ------ | ---------------------------------------------------------------------------------------------------------------------------------------- |
| `cloud`   | R-24   | A bank over the seal that bears what is in it. One roll runs up its middle, out along its top and back in along its base.                |
| `gather`  | R-25   | The one term that runs inward on the spell's own matter. Slow far out, quick near the seal, ending in a mound that keeps.                |
| `float`   | R-26   | Everything over the seal weighs nothing. The air is cut into rooms, and matter is drawn to the body its room or the one next door hangs. |
| `crumble` | R-27   | Three pushes its cell mixes by the clock: a raise that draws a lump together and lifts it, a break that throws it out, a fall.           |
| `volley`  | R-30   | A bolt is a place that travels. Matter born into it rides it off the seal.                                                               |
| `wave`    | R-31   | A front is a ridge that travels. It bears what is in it and rolls its crest over its foot.                                               |

The jet is the seventh change. R-29's `squeeze` presses its tube thin along one
line and wide across it, and a squeezed tube that spins is wound back along its
length, which is the helix. [`field/squeeze.ts`](../src/lib/cast/field/squeeze.ts)
owns that geometry for the term and for the mouth that feeds it.

Two laws came out of building them, and both are about heavy rows.

- **A term that moves needs a well and a full-speed carry.** Light matter rides
  anything. Water and earth are thrown, so a bolt or a front that only pushed
  left them behind in the first tenth of a second. Each carries what is in it
  at its own speed through its whole reach and pulls its stragglers back to its
  head.
- **A lump is formed where its matter is born, and then lifted.** A heavy row
  cannot climb into a place that waits for it in the air. The crumble forms its
  lump on the seal and carries it up at the lump's own speed.

A volley's bolts and a wave's fronts are both a train
([`field/train.ts`](../src/lib/cast/field/train.ts)). It keeps no list. Which
member a place belongs to follows from the clock alone, so a train replays
exactly and costs the same however many are in the air.

### Two new things a term may say

- **`bear`** is a lift with no way out. A hold's lift lets go of what is driven
  past it (R-18). A cloud, a bolt and a suspension carry what is in them
  whichever way it moves, so they bear it.
- **`loose`** is the bond to kin, broken. The strongest wins and it is cleared
  with every sample. The matter law reads it once, in `crowd`: cohesion and
  viscosity fall by it, and the room matter takes up does not. Without it a row
  that clings could not be broken, because its own cohesion glued the pieces
  back within a step of the break.

### The shapes an element owns

The volume guide once said a row may not invent a shape. That ruling is
reversed, by the user's choice of "each element its own shapes", and narrowly.
A row still never moves matter along its path. It may shape the path, and it
may shape what stands.

- **The habit** ([`volume/habit.ts`](../src/lib/cast/volume/habit.ts)) is a
  place and not a push. Each tracer stands off the path the flow sends it
  along, by an offset that depends on how far it has travelled, which strand
  it rides and the time. Light runs its path as a jagged bolt that forks and
  is struck again. Water runs it as one rope that snakes. Wind runs it as
  ribbons that dart round each other, and aeroform as slow coils. It is across
  the motion and never along it, so it changes what a form looks like and
  never how far it reaches. **A coherent form quiets it**: the offset is scaled
  by what the flow's `calm` leaves, or a whirl's wall and a held ball are
  stepped apart by their own row.
- **Spikes** ([`volume/spikes.ts`](../src/lib/cast/volume/spikes.ts)) are
  crystal's. Matter that sets where it stops leaves its mouth along a few
  straight lines, so a cluster starts as a spire or two, sprouts the rest as it
  fills and lengthens for as long as it is fed. Only crystal sets.
- **Teeth** ([`volume/heap.ts`](../src/lib/cast/volume/heap.ts)) are earth's.
  Earth is granular: it falls, mounds and splashes. A push up through its mound
  stands the mound in a scatter of spires, each on a place of its own and to a
  height of its own, drawn per cast. They grow as matter lands on them and slump
  when the push lets go.

Three things had to change under the heap before a tooth could keep a point.
The landed crowd is counted where it lies on the paper and not at the height
its heap draws it to, because a crowd counted up a spire thins toward its tip
and sinks it. The push that stands a heap is read at the paper under it, because
read at a tooth's own top it faded where the column did and levelled every
tooth there. And every landed tracer keeps its own place in the whole height of
its heap, so a heap is filled from the paper up.

### Repetition rewinds below the score

R-28 authors no track. The substrate keeps most of a second of every seat's
path ([`volume/rewind.ts`](../src/lib/cast/volume/rewind.ts)) and, on steps the
step count alone names, walks the cast's own matter back along it. Matter grows
younger as it goes and nothing is born meanwhile. It is sampled and walked by
step count, so a fresh replay and an incremental one rewind to the same places.

### The page has an edge

R-32. [`volume/page.ts`](../src/lib/cast/volume/page.ts) holds the paper's
extent in seal units, and the matter law's floor is under it and nowhere else.
`BOUNDS` grew so that a bolt, a wave and a thrown arc have a page to cross, and
`PAGE_ROOM` is how far a form that keeps to its page may run. The stage reads
the page off the ring and its canvas when it builds a cast. The headless tiers
pass none and perform on an open page.

### What this sets aside

- **"A row may not invent a shape"** is narrowed to "a row may not move matter
  along its path", as above.
- **Float is no longer a levitation pair.** R-26 rules it a suspension with no
  grip, and the dictionary authors it apart. The classic style keeps the old
  reading.
- **Crush, billowing, float and repetition no longer pay the strike.** A seal
  of one of them alone has a strike of bare shockwave size and its verb.
- **A lateral gate and a flat aim no longer stand a column.** R-30 and R-31
  throw instead.
- **Nothing is patterned by hand, still.** The squeeze is a moment and never a
  count. Rooms, teeth, strands and lumps are noise or scatter, and no cell reads
  the seal's fold.

### What it cost, measured

The step was timed headless at full quality, as milliseconds of CPU for the two
steps of one 60Hz frame, against an untouched `73606bf`.

| Cast               | `73606bf` mean, worst | This tree mean, worst |
| ------------------ | --------------------- | --------------------- |
| water column       | 0.80, 1.35            | 0.80, 1.06            |
| fire column        | 0.74, 1.38            | 1.33, 2.82            |
| earth column       | 1.24, 1.99            | 2.01, 3.59            |
| water levitation   | 1.32, 1.80            | 1.29, 1.64            |
| water whirl        | 0.60, 0.91            | 0.93, 1.24            |
| water lateral gate | 0.48, 0.82            | 1.69, 2.36            |

A fire column, an earth column and a whirl cost 1.5 to 1.8 times what they
did. Most of it is the neighbour pass, which the one-flow rewrite widened to
the kin radius and to every channel of a group. It was 40% of a fire column's
step. It now meets each pair of airborne kin once and gives both what the other
does to it, which took 17 to 30% off the dense casts, and the heap closes on
its height on the churn stride. The lateral gate costs over three times what it
did, because it is now two tracks and throws matter that lives to cross the
page. The new kinds on their own run between 0.6 and 2.1 ms a frame: a water
wave 0.60, a water bank 1.27, an earth suspension 1.47, a crushed earth lump
1.33 and gathered earth 2.05.

The pass was then split into `hoodGrid.ts`, `hoodPasses.ts` and the class that
runs them, and the golden tier passed against unchanged baselines, so the move
changed nothing a cast computes. The right-hand column and the new kinds'
numbers are the last timing taken, on the tree as it stands. Two runs of one
tree differ by up to a tenth in the mean and by more in the worst window.

### What is pinned

Each ruling has rows in the probe table, on a 4 second cast under the
preset's own sigil. Most read what the matter measured out to. Where a row
reads what a cell asked for or counted, it says so here.

- **R-24.** A bank's matter crests under 2 seal units and spreads past 0.4, and
  no jet inks.
- **R-25.** Gathered matter stands above 0.4 early in the body and under 0.3
  late in the release, inside a breadth of 0.5. In the body its term asks to
  keep more than half of what arrives.
- **R-26.** A suspension's mass stands above 0.6 in the body and late in the
  release, moves slower than 1.2 seal units a second and closes no ceiling.
- **R-27.** Early in the body a lump stands above 0.5 and narrower than 0.3.
  Later in the body the cell has counted a break and its matter is wider than
  0.2, and late in the release it lies under 0.4.
- **R-28.** A column under repetition still declares a reach past 0.5, and in
  the body its mass stands under 1.2.
- **R-29.** Two opposed columns ask for a squeeze past 0.9, stand broader than
  0.4 and have wound less than 0.01 radians. A slanted pair squeezes as hard,
  has wound more than a radian, and inks no whirl.
- **R-30.** The cell has counted more than one bolt, their matter stands more
  than 2 seal units out along the exhaust, and they are thrown to land past 2.
- **R-31.** The cell has counted more than one front, their matter is broader
  than a seal radius and lower than 1.5, no jet inks, and late in the release
  what they carried lies more than 0.4 the way the signs point.

The unit suites pin what a probe cannot. Over nine tenths of a suspension's
matter is aloft under a heavy row. A heap that is pushed stands more than a
tenth taller than the reach of the column that pushes it. A landed crowd counts
to `HEAP.crowd` and stops whatever its height. On a page with one edge no
tracer lies past that edge at any tenth of a second and none is alive more than
`PAGE_DROP` under the paper, and on an open page more than twenty lie past it.
One column sign squeezes as hard as an opposed pair.

### Verification, as run

On the tree as this addendum describes it, 2026-12-04:

- `npm run lint`, `npm run check` with no errors, `npm run test:unit` at 630
  passing and `npm run test:golden` at 95 passing after its baselines were
  rewritten. Eight presets are new, so there are 29 plan and 29 cast
  baselines.
- Five files were split by responsibility after the baselines were rewritten:
  the neighbour pass, the substrate's channel, the score's per-kind params, the
  flow-term suite and the probe table. The golden tier passed again without an
  update.
- `npm run build`, then all 108 stage look baselines recorded, 24 of them new.
  The machine slept through part of that run and three cases timed out in it.
  Those three were recorded again on their own. No classic baseline was
  touched.
- The whole e2e suite against that build: 163 passed, 4 skipped for want of a
  database, and 4 failed, in 7.0 minutes. The failures are `classic-none-fire`
  at 2600ms and the three `classic-none-*` wind frames at 1400ms, which fail on
  an untouched `73606bf` too.
- Looked at as frames: every new preset under several elements at three
  moments, and a looping sheet of twenty casts at 130 ms a frame. The sheet is
  one seal under fire, crystal, light, earth and wind, then the wall, the
  turning sheet, the funnel, the leaning geyser and the crown, then the five
  sign verbs, then the volley, the wave, the moat, a held boulder and the
  weave.

What was not verified:

- No cast was watched at full frame rate, and none of the new kinds was cast
  from a hand-drawn seal. Everything was looked at through the lab's presets.
- The page's edge was looked at only on the lab's page. No frame of a seal
  drawn near the edge of the simulator's paper was taken.
- The sound of the six new kinds was not listened to. Each borrows the voice
  of the nearest kind that has one.
- The step was timed headless. No frame time was measured in a browser.
- `?skin=mesh` was not looked at with any of the new kinds. It was removed on
  2026-12-07.
- Casts longer than five seconds were not looked at.

### What is deferred

- **Earth's teeth are late.** Most of a column's earth is in the air through
  the body, and a tooth grows only where stone has landed. A five second cast
  shows a pointed spire from about 3.5 seconds, and a three second cast shows a
  stub.
- **Dense casts cost more than they did.** The table above is the debt. The
  next thing to try is counting the landed crowd on a slower stride.
- **The new kinds have no voice of their own.** `VOICED_AS` in
  `cast/sound/layers.ts` names what each borrows.
- **Classic performs none of this.** It is frozen, and it still reads float as
  levitation.
- **Some files are past the size guide.** `volume/tracers.ts` at 571 lines and
  `volume/elements.ts` at 550 were past it before this work. This work took
  `ui/spellEffectLabPresets.ts` from 330 to 410 with the eight presets,
  `sound/layers.ts` from 276 to 331 and `compiler/plan/resolvePlan.ts` from 283
  to 314. The plan's first pass, its family table and `gatherFamilies`, is the
  piece to move out of the last. Of the new suites, `cellsKinds.test.ts` and
  `castFlowKinds.test.ts` are past 440.
- **What the dictionary's notes say and the simulator has no objects for.** A
  cloud to sit on, collection converting material, and float lifting the thing
  that bears the seal. R-24 to R-26 list them as not built.
- **Crush forcing modify mode** is still R-13's deferral. R-27's lump is the
  spell's own matter.

## Addendum, 2026-12-05: forms, endings and residue

The kinds pass was shown and the answer was "Widen it more". On 2026-12-04 the
user chose all four ways that were offered: signs that combine, a spectacle for
plain signs, elements that act like materials, and casts that unfold and end.
The behavior is ruled in [`animation-spec.md`](animation-spec.md) as R-33 to
R-43. This addendum records how the flow and the matter carry it. What a cast
leaves on the paper and in the air, and how that is painted, is the addendum of
the same date in [`animation-volume.md`](animation-volume.md).

### A form is a track

The plan names every form a seal makes, in
[`compiler/plan/forms.ts`](../src/lib/compiler/plan/forms.ts), and the score is
the only reader. A form either swaps a family's track for one of another kind
or hands an existing kind other params. No cell and no term reads `forms`, so
nothing below the score knows that two families met.

| Form        | Ruling | What the score writes                                                                                  |
| ----------- | ------ | ------------------------------------------------------------------------------------------------------ |
| lance       | R-34   | A `lance` track in place of the aimed `jet`.                                                           |
| whirlpool   | R-35   | A `whirlpool` track in place of the `intake`.                                                          |
| thunderhead | R-36   | The `cloud` track stood on the column's crown: broader, raining harder, keeping three fifths its feed. |
| palm        | R-40   | The `spray` track rooted four fifths of the way up the column, with a third of its loft.               |
| shrapnel    | R-41   | No `spray` track. The `crumble` track breaks a quarter sooner and throws more than twice as hard.      |
| waterspout  | R-42   | A `vortex` track shaped as a spout in place of the `jet`, and the whirlpool told which way it turns.   |
| moons       | R-43   | An `orbit` track in place of `float` and `gather`.                                                     |

R-33's spray is not a form. It is dispersion's own kind, and it takes the place
of the fan R-08 gave dispersion.

R-44's eye was ruled on 2026-12-07 and is the one form that writes nothing.
Under it the score leaves out the `spray`, `cloud`, `gather`, `float` and
`orbit` tracks, and no track stands in their place.

### Five new terms

Four are new kinds with a cell each. The fifth, the ring, has no kind: the jet
cell raises it when its column falls.

| Term        | Ruling | What it does to the flow                                                                                                            |
| ----------- | ------ | ----------------------------------------------------------------------------------------------------------------------------------- |
| `spray`     | R-33   | A nozzle that throws and then lets go. Nothing steers an arc after it, and the spray still feeds one for as long as it flies.       |
| `lance`     | R-34   | A line with no reach. It carries what rides it at one speed, bears it and draws stragglers onto its axis. Thrusts run up it.        |
| `whirlpool` | R-35   | A drain on the world's matter. Inward and round, both faster toward the eye, under a surface that dishes down. The eye spends it.   |
| `ring`      | R-37   | A front that runs out from a column's foot over the paper. What is inside it is carried out faster than its share of the way.       |
| `orbit`     | R-43   | One ring at one height, turned as one piece. Matter is drawn along it into bodies, and what strays into a gap between two is spent. |

Five laws came out of building them.

- **A push is not a drive.** Matter follows a drive only as far as a term holds
  it, and a heavy row barely follows one at all. A ring of moons that opened
  used to fling its bodies with a drive, and nothing moved once the ring had
  let go. It throws them with `ax` and `ay` now, which every row feels.
- **A throw is as hard at the nozzle's edge as at its middle.** Only the hold
  on it fades. A throw that faded with its hold slowed a light row back down on
  its way out of the nozzle.
- **What is thrown apart has to be parted first.** Matter that clings takes up
  the mean of its kin's motion, and the mean of a throw on every bearing is no
  throw at all. The spray writes `loose` round its nozzle.
- **A turn needs a pull to its centre, sized for the turn.** A heavy row goes
  round at about three quarters of a ring's rate. A pull sized for the pace it
  never reaches dragged it inside the ring and down. The orbit's pull is sized
  for the ring's own turn, and the ring bears its whole tube.
- **A body that travels keeps its matter with a well.** This is the bolt's law
  again. A lance's thrust that only drove faster outran what it swelled, so a
  thrust showed as a ripple. Each thrust now draws what is in it to its middle.

### Bodies without a count

A ring that is fed and held evenly stands as a hoop, and R-43 asks for moons.
[`field/beads.ts`](../src/lib/cast/field/beads.ts) says where a ring's bodies
stand: smooth noise on the circle of bearings, less what the same noise reads
seven bearings round on either side. A bearing that stands above its
surroundings is body. The slope of the same table is the draw along the ring,
so every body draws from both sides and no draw runs down into a gap.

- **One table serves the term and the mouth.** The orbit term gathers what is
  on the ring by it, and the ring mouth crowds its births by it
  (`emitter.beads`), so matter is born at the body it is drawn to. Two
  functions that only agreed roughly left a closed hoop.
- **Nothing counts.** The grain of the noise is a scale and not a number of
  bodies. Over 2000 casts a ring beaded into two bodies in 6% of them, three in
  56%, four in 36% and five in 2%, and never into one.
- **The bodies turn with the ring and change slowly.** The cell carries the
  table round by the ring's own turn and redraws it from the cast clock, so the
  term still owns no state.

A ring mouth that feeds in streaks reads `fedAt` in
[`field/fingers.ts`](../src/lib/cast/field/fingers.ts), which the whirlpool,
the spray, the whirl and the rotor share. A term that gathers what such a ring
feeds reads the same function.

### Two more things a term may say

- **`grip`** is how firmly a levitation pair grips matter here. Many terms
  bear weight and only a pair grips, and only the hold writes it. It has two
  readers. The weight a row takes on when the spell lets go of it is not laid
  on what a grip holds, and held lattice does not break.
- **`spend`** is how fast the spell spends matter here, per second, on top of
  the matter's own ageing. The strongest term wins. The whirlpool's eye writes
  it, which is what keeps a pool from piling up on its seal, and so do the gaps
  of an orbit. Its one reader is the ageing rate.

**Every share stays a share.** `hold`, `fed`, `calm`, `lift`, `grip`, `keep`
and `loose` are all read as 0 to 1. A thunderhead's rain is 1.8 times a bank's,
and its term once wrote that into `keep`, so matter in the shaft aged backward
and showed less than nothing. A term may scale a speed past one and never a
share. The golden tier gates it now: at every frame of every preset each share
sampled over the seal is in range, and so are every live tracer's `fade` and
`youth`.

### Letting go

R-38. The stage reads two numbers off the beats and the substrate hears them
once a step: how far the spell has let go (`letGoAt`, nothing until the
release, all of it from the release's end) and how far through the afterglow
the cast is (`spentAt`). Both go only to the spell's own matter. The medium is
the world's and keeps its time.

- **Each kind ends in its own release beat.** A column falls down its own axis
  and the ring runs out from its foot. A bank's floor gives way. A pool runs
  faster and drains. A ring of bodies opens and throws them. Nothing is born
  after the release, and nothing sets.
- **Set lattice breaks.** A seat breaks off once the spell has let go by more
  than its own place in the first three tenths of the release, so the pieces
  go one after another and the first goes at once. A piece is thrown out from
  the seal on a bearing of its own and takes on the weight its row sheds.
- **Nothing the spell made outlasts its afterglow.** Every tracer of the
  spell's own matter shows `1 - spentBy(afterglow)` of itself, which reaches
  nothing nine tenths of the way through, and a tracer that shows nothing is
  dead. It is a multiplier on what shows. It was tried first as a floor under a
  tracer's age, which brightened young matter past its own ramp.

### A needle is seen from its foot

A birth takes a moment to show, counted on its own age, so nothing pops into a
body. A lance suspends most of its matter's ageing and carries it off the page
in well under a second, so its matter was gone before it had shown and the
needle was drawn faint and thinnest at its foot. An emitter may now say how far
through showing its births arrive (`shown`), and the lance asks for all of it.
Every other kind leaves it at nothing. A bolt keeps its matter the same way and
was left alone, because a bolt is seen in flight and not at its mouth.

### What this sets aside

- **Dispersion is no longer a fan.** R-33's spray stands in for the sheet R-08
  gave it. R-07's fan is unchanged for columns turned out of the seal.
- **A column under the lens is no longer a thin column.** It is a lance, with
  no reach and no head.
- **A straight pull no longer runs straight in.** It winds in. A slanted pull
  and a pull turned out keep the intake.
- **A cast no longer ends by vanishing.** Lattice shatters, a heap thins out,
  and the last frame of a cast is empty of the spell's own matter.
- **Nothing is patterned by hand, still.** Beads are noise and so are a
  spray's lofts and a pool's arms. No term and no cell reads the seal's fold.

### What is pinned

Each ruling has rows in the probe table, in
[`tests/golden/castProbesForms.ts`](../tests/golden/castProbesForms.ts), on a 4
second cast under the preset's own sigil. As before, most read what the matter
measured out to. Where a row reads what a cell asked for or counted, it says so
here.

- **R-33.** A spray's matter crests above 1 seal unit and reaches past 2, no
  fan and no jet inks, and late in the release what was thrown stands under
  0.5. The cell asks for lofts under 0.6 from signs turned out of the seal and
  over 0.7 from signs turned into it, and that spray crests above 2.5. A column
  turned out of the seal still makes a fan, and no spray.
- **R-34.** A lance's tip stands past 3, its matter is narrower than 0.2 and
  stands above 2, and no jet inks. The cell has counted more than one thrust. A
  column under the lens tips past 3 to the west, with its matter more than 1.5
  that way.
- **R-35.** A pool's matter goes round faster than half a radian a second,
  stands under 0.6 and inside half a ring radius, and no intake inks. Late in
  the release it paces faster than 1.5.
- **R-36.** The cell is asked for a bank above 1.5 that rains harder than 1.2.
  The column under it still tips above 0.5, and late in the release the bank's
  matter stands under 0.5.
- **R-37.** In the body the jet reports no fall. Late in the release its ring
  has run past the seal's own radius and its matter stands under 0.6. A column
  a grip has caught reports no fall at all.
- **R-40.** The spray is rooted above 1, its matter stands above 1.2 and
  broader than 1, and the column still tips above 0.5.
- **R-41.** The cell has counted a break, its grains reach past 3, and no
  spray inks.
- **R-42.** A spout's matter crests above 1.2 and is narrower than 0.6, the
  pool under it turns the way the spout does, and no jet inks.
- **R-43.** A ring's matter stands above 0.6 and goes round faster than half a
  radian a second. The cell asks for its bodies fully drawn, no float and no
  gather inks, and late in the release the matter is broader than 1.5.

R-38 and R-39 have no preset of their own. Every cast baseline carries a
residue line in each of its five frames, and the unit suites pin the rest.

- **Bodies.** Over 48 casts a ring beads into two to six bodies, in at least
  three different counts, with more than three tenths of it gap. More than half
  its bearings draw toward a body, and a body changes by less than a fifth in a
  tenth of a second.
- **The moons' release.** Half way through it a ring under fire, water or
  earth still holds more than three tenths of its marks and stands broader than
  it was held. Nine tenths of the way through, water and earth stand at least
  0.3 lower and 0.2 broader.
- **The lance.** It shows at least seven tenths as much at its foot as half
  way up, and its densest tenth of a seal unit holds more than twice the
  needle's mean at every one of eight readings through a thrust's period.
  Under water it holds more than three and a half times.
- **The endings.** A lattice breaks piece by piece through the first three
  tenths of the release and never sets again, and one a grip holds stands
  through the whole of it. Half way through the afterglow a cast still shows
  some of what it made and less than six tenths of it. Nineteen twentieths of
  the way through, none of it is alive and the medium is. A woven band keeps
  every tracer to the end and is laid at under a tenth of what it was.
- **The shares.** The gate in `tests/golden/cast.test.ts` fails on the
  thunderhead's old rain with "cloud shows -0.48".

### What it cost, measured

The step was timed as it was on 2026-12-04: headless at full quality, as
milliseconds of CPU for the two steps of one 60Hz frame, over a 4 second cast.
The left column is that addendum's last timing and the right one is this tree.

| Cast               | 2026-12-04 mean, worst | This tree mean, worst |
| ------------------ | ---------------------- | --------------------- |
| water column       | 0.80, 1.06             | 0.86, 1.09            |
| fire column        | 1.33, 2.82             | 1.73, 2.99            |
| earth column       | 2.01, 3.59             | 1.96, 3.62            |
| water levitation   | 1.29, 1.64             | 1.32, 1.62            |
| water whirl        | 0.93, 1.24             | 0.94, 1.25            |
| water lateral gate | 1.69, 2.36             | 1.70, 2.37            |

Five of the six are where they were, and so are the five kinds that addendum
timed on their own. The fire column's mean is 1.3 times what it was and its
worst window is not. Flame used to burn out a few tenths of a second after the
feed closed, so a fire column's release cost almost nothing. Under R-37 the
column falls and runs out as a ring, and that matter is alive through the
release. Timed window by window, two fifths of a fire column's step now falls
after the feed closes. The 2026-12-04 tree was not timed that way, so this is
read off today's series and is not a like for like.

A profile of that cast puts the neighbour pass at 30% of the step, sampling
the flow at 25%, the churn's noise at 18% and the path habit at 9%. R-37's ring
term is 2% and the residue is 2%.

The new kinds, as mean and worst under each sigil they were looked at with:

| Kind        | Mean, worst                                            |
| ----------- | ------------------------------------------------------ |
| spray       | water 1.16, 1.54. Light 1.06, 2.25. Fire 1.80, 2.74.   |
| lance       | water 0.50, 1.04. Light 0.91, 2.24. Fire 1.23, 2.90.   |
| whirlpool   | water 0.65, 1.01. Fire 1.53, 2.34.                     |
| thunderhead | water 1.73, 2.55. Fire 3.30, 4.88.                     |
| palm        | water 2.10, 3.39.                                      |
| shrapnel    | earth 0.92, 1.77.                                      |
| waterspout  | water 1.50, 2.26. Fire 2.43, 3.82.                     |
| moons       | crystal 0.34, 0.61. Fire 0.77, 2.09. Earth 0.93, 1.49. |

The dearest cast in the lab is the fire thunderhead, at 3.3ms a frame and 4.9
in its worst window. A column, a bank and its rain are three bodies of flame in
the air at once. Two runs of this tree agreed to 0.03 in every mean.

### Verification, as run

On 2026-12-05, on the reference hardware, with nothing committed.

- `npm run lint` clean, `npm run check` 0 errors, `npm run test:unit` 757
  pass.
- `npm run test:golden` 123 pass, after `npm run test:golden:update` wrote 38
  plan and 38 cast baselines. The diff against 2026-12-04's 29 was read.
  - Two older plans moved, by one line each. Dispersion gained its spray and
    the straight pull its form.
  - Eleven older casts did not move in any frame they share with their old
    baseline: collection, float and crush, the two pinwheels, levitation, the
    slanted pull and the pull turned out, the sweep, the spun column and the
    weave.
  - Every column and every exhaust erupts and settles now (R-37), which moved
    its standing height through the body, and a jet's report gained `fall` and
    `ring`.
  - Dispersion and the straight pull changed kind. Billowing moved in every
    frame, the charge included, because its track gained params and a score's
    signature is a digest of the whole score, so the cast was seeded again.
  - Every cast gained a residue line and a fifth frame inside the release.
- The look tier's 145 stage baselines were recorded again: the 108 there
  were, 27 for the nine new presets and 10 for the endings. The final build
  matches every one. Against 2026-12-04's, dispersion, billowing and the
  straight pull moved over 5 to 7% of the frame at mid-body. The weaves under
  fire and light, a lateral pair and seven columns moved over 0.1 to 0.5%, by
  a scorch, a shade and a damp patch. The other 22 cases moved under 0.1% in
  every frame. The 33 classic baselines were left alone.
- The whole e2e suite under the software renderer, on that build: 200 pass, 4
  fail and 4 are skipped, in 9.5 minutes. The four failures are the classic
  look frames that fail the same way on an untouched `73606bf`
  (`classic-none-fire` at 2600ms, and `classic-none-wind-directs-air`,
  `classic-none-aeroform` and `classic-none-wind-underfoot` at 1400ms). The
  four skipped are the database specs, with `E2E_DB` off. `fire-shoot` and
  `recast` read a real cast off the canvas to its end, and both pass with the
  afterglow thinning it.
- The step and a browser frame were timed as the two cost sections say.
- By eye, through the lab on the GPU: every new kind and form across a whole
  cast, most of them under more than one sigil, the sixteen tiles of the range
  sheet at 25 moments each, and the weave's last half second under earth and
  water. Of the new look baselines, the nine presets' mid-body frames and all
  ten ending frames were looked at as recorded.

Two defects were found by looking and fixed before the final run.

- **A lance was faintest at its foot.** "A needle is seen from its foot",
  above, has the cause.
- **A lit page stayed dark after its light had gone.** The re-recorded look
  frame of a light weave at 4400ms showed a shade on the paper with no light
  over it. The volume addendum's "Light lights the page" has the cause.

What was not verified:

- No cast was watched at full frame rate. The range sheet steps 160ms a
  frame, and none of the new forms was cast from a hand-drawn seal.
- The sound of the new kinds was not listened to. Each borrows a voice.
- `?skin=mesh` was not looked at with any of this. It was removed on
  2026-12-07.
- Casts longer than five seconds were not looked at. A long cast lays a stain
  for longer than any frame here shows.
- The page's edge was not looked at with residue or with a spray near it.
- No frame was timed in the simulator itself, only in the lab.

### What is deferred

- **Fire's spray is a bowl and not a sparkler.** Flame is light and short
  lived, so a fire spray rises into a low bowl of tongues under its own smoke.
  The spray of rays is light's.
- **Earth's spray lays a floor.** Stone thrown on drifting bearings comes down
  as a ring of cobbles round the seal.
- **A fire whirlpool is a flat disc.**
- **Lattice does not ride.** A crystal lance sets before the needle has
  carried it, and crystal moons set where they are born and do not go round.
- **A few crumbs of earth leave the moons' ring.**
- **A bolt still shows late at its mouth.** R-30's volley keeps its matter the
  way the needle does and was not given `shown`.
- **A whirlpool has no side.** Pull arrows that do not balance leave a
  sideways drag in the plan. R-13's intake performs it and R-35's whirlpool
  drops it. The lab's waterspout preset is such a seal, with a drag of 0.5.
- **Ten kinds have no voice of their own.** `VOICED_AS` in
  `cast/sound/layers.ts` names what each borrows.
- **Flame costs more than it did.** The table above is the debt, on top of
  2026-12-04's.
- **Classic performs none of this.** It is frozen.
- **Some files are past the size guide.** `volume/tracers.ts` at 612 lines and
  `volume/elements.ts` at 572 were past it before this work. `sound/layers.ts`
  is 360, `volume/matter.ts` 346 and the lab's page 423. Of the new suites
  `castFlowForms.test.ts` is 530, `cellsForms.test.ts` 433,
  `castLetGo.test.ts` 373, `castResidue.test.ts` 370 and
  `spellScoreForms.test.ts` 353.
