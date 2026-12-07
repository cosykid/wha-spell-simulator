# The inked volume: one body per element

Status: ruled and **executed 2026-08-25** on branch `animation-cells`. This
replaces the visual layer below the score for the `stage` style, and nothing
above it. Read [`animation-spec.md`](animation-spec.md),
[`animation-cells.md`](animation-cells.md) and
[`animation-hybrid.md`](animation-hybrid.md) first; every `R-nn` cited here is
the spec's, and every one of them still holds. The directory guides are
[`src/lib/cast/volume/CLAUDE.md`](../src/lib/cast/volume/CLAUDE.md) and
[`src/lib/cast/cells/CLAUDE.md`](../src/lib/cast/cells/CLAUDE.md).

How matter moves was re-ruled on 2026-11-27 in
[`animation-flow.md`](animation-flow.md), and how it is painted on 2026-11-28
in the last addendum here. What this document says about the pigment ramps and
the paint cadence still stands. What it says about `TrackFlow`, spawn mouths,
arms and per-kind forces is history. What it says about the skin, the chip
law, the ground wash and the ambient washes describes the marching-cubes body,
which was removed on 2026-12-07. Those sections are kept as the record of what
was built and why it was replaced, and the last addendum lists what went.

## Why the hybrid substrate failed

The hybrid fluid-and-brush vocabulary was rejected on 2026-08-25 as "jagged
glass shards": the GPU parcel sprites and torn brush licks resolved, at
production scale, into angular translucent chips rather than into a mass. A
three-way bake-off followed (`src/routes/tools/proto-*`), and **C — inked
volume** was approved: a CPU tracer cloud skinned by marching cubes into ONE
merged rounded body per element, shaded as flat height-stepped watercolor
washes with granulation and a fresnel-driven DARK ink contour, water keeping a
subtle specular glint, and a per-element ground wash carrying paper contact.
No lick quads, no additive neon, no visible particles, no angular shards.

The six axes every visual decision answers to, from the bake-off review:

1. Not CG or hologram — no neon additive glow.
2. Dense continuous mass, never countable particles.
3. Organic turbulent motion, not stiff.
4. Pigment-on-paper palette.
5. Rounded merged silhouettes — never angular shards or chips.
6. Elements literally behave differently (motion and surface character), not
   palette swaps.

## The ruling

- **The score and everything above it is untouched.** Reading, Plan, Score, the
  R-01 beat clock, envelopes, signatures, determinism, the plan text goldens.
  The engine seam (`cast/engine.ts`, `selectEngine.ts`), `cast/stage/` (portal
  camera, fixed step, readback) and `cast/classic/**` are untouched.
- **`cast/hybrid/` is deleted**, brush marks, parcel textures, accumulation and
  all. Its replacement is `cast/volume/`.
- **One volume per element row present in the plan.** Every non-ambient track
  deposits its tracers into one shared marching-cubes field — same medium
  merges, so the burst and the column standing in it fuse into one body. A v1
  score is single-layer and single-element, so today that is one body per cast;
  the law is stated per element so R-12's nesting can add a second without a
  new rule.
- **The KIND says where matter goes; the ELEMENT says how it moves and
  reads.** A cell writes a `TrackFlow` (spawn mouth, origin and axis, reach and
  footprint, and the kind's own forces: swirl, signed ring sink, gather,
  ceiling, drift). The element contributes a `MOTION` row (buoyancy, gravity,
  drag, turbulence, gusts, pinch, tear, floor behavior), a `SKIN` row (how its
  field fuses) and a pigment row (ramp, rim ink, wash steps, ground wash). The
  kind x element cross product is the whole vocabulary, and neither half may
  reach into the other.
- **CPU tracers, seeded, fixed-step.** Advection runs on the stage's own 120Hz
  product clock with each channel's own `mulberry32` stream; `Math.random` and
  clock reads stay banned. The skin is stateless per paint — the field is
  rebuilt from the live tracers every repolygonize — so pixels are a pure
  function of CPU state and the camera, and fresh-to-t equals incremental
  stepping with no accumulation contract left to keep.
- `CastStage` keeps its name, its `CastEngine` seam, its
  `render(spellIR, ring, timestamp, options)` signature, its three call sites,
  the 120Hz product clock, the portal camera and the `?castReadback=1`
  contract.

## The substrate's laws, with their numbers

### The chip law

Any metaball below about two grid cells polygonizes as an angular chip — the
exact rejected failure. Mitigations, all load-bearing:

- **Binary deposit cutoff** `VOLUME.cutoff = 0.42`: a deposit's weight
  (`(0.16 + 0.84·fade) · channelDeposit`, times the cohesion crowd factor) is
  either past the cutoff or the deposit is not made at all.
- **Ball radius clears two cells**: base `strength 0.037` against
  `subtract 12` gives a full ball √(0.037·0.6/12) of the grid's span, 2.4
  cells on crystal's 56 grid and 3.1 on the 72 grid every other row has run
  since [the grid the saving bought](#the-grid-the-saving-bought).
  `castVolume.test.ts` re-derives this per row, so a grid change cannot
  silently reopen the chip regime.
- **Cohesion with a loner floor**: deposits contract toward the local tracer
  centroid (`cohesion 0.65 · row`, radius `0.3`, saturating at 8 neighbours),
  and isolated deposits fall to the row's `loner` floor and melt below the
  cutoff instead of chipping. Every row keeps `loner < 0.5` except crystal.
- **The steep crown melt**: above a row's `tearFrom`, fade is multiplied by
  `1 − 0.97·smoothstep((hn − tearFrom)/0.42)`. The first build used a gentle
  melt and it parked deposits exactly at the cutoff, which is where the strike
  flakes came from; steepness is the fix, not a taste.
- **Fade ramp-in capped by life**: `min(age / min(0.25, life·0.35), 1)`.
  Without the cap, the strike's short-fused impulse parcels spent their whole
  life under the cutoff and the strike rendered as a pile of separate chips.

Crystal is the one row that leans into the law deliberately — sparse cohesion
(0.18), a high loner floor (0.55), no smoothing, chunky deposits (strength
2.0) and flat-shaded facet normals — and the unit suite pins that it stays the
only one.

### One field, eight rows

The per-element tables live in `volume/elements.ts` (motion, skin) and
`volume/pigment.ts` (ramps, rim inks, ink-skin rows, ground-wash rows).
Resolution is the look table's own rule: sigil row, else element row, else the
designed `inert` default (R-11), implemented in `volumeElementFor` and pinned
in the unit suite. The rows, as designed:

| row      | motion identity                                                        | skin identity                                | pigment identity                                  |
| -------- | ---------------------------------------------------------------------- | -------------------------------------------- | ------------------------------------------------- |
| fire     | buoyant (3.4), turbulent (3.1), pinched column, crown tears and melts  | raw metaballs, mild cohesion, one soft pass  | soot→red→orange→pale ramp, heat falls with height |
| water    | heavy (g 3.3), three braided sub-jets, pools and spreads, drains       | low iso + smear + 2 passes: one rounded body | indigo→foam, rim ink strongest, the one glint     |
| wind     | fastest (rise 2–3), gusts 4.2, barely pinched, short lives             | few fat smeared deposits fuse into ribbons   | palest celadon, opacity 0.28                      |
| earth    | ballistic lobs (g 4.2, five sub-jets), lands, piles, mound persists    | compact fat blobs, no streaking              | matte shale→ochre→sand, opacity 1                 |
| light    | near-weightless rise, soft stir, melts high                            | longest smear: rising shafts                 | deep amber→pale gold, no bloom ever               |
| crystal  | grows: slow leaning spires on six fixed azimuths, near-zero turbulence | the chip law leaned into; facet normals      | violet seam→ice facet, stillest wobble            |
| aeroform | wind read as a volume: slower, softer, longer-lived                    | fat soft merged body                         | barely-inked celadon-gray, opacity 0.2            |
| inert    | small, low-energy, desaturated (R-11's designed default)               | modest everything                            | ash grays, opacity 0.5                            |

Two rows carry state on the paper: water's pool block spreads
(`spread 0.85, ageRate 0.28`) and earth's mounds (`spread 0.12, dragXY 6,
ageRate 0.06` — the rubble outlives the cast's body and dries out on the
afterglow's `drain`). Fire, and every row above the tear line, melts instead.

### The heat axis is measured

The ink skin posterizes its ramp along seal height, but against the band the
visible mass actually occupies (`VolumeSubstrate.heatBand`, a min/max over
live tracers with a 0.5-unit floor), not against a declared reach. A held ball
is hot at its own base wherever it hovers; a column keeps its paper-to-crown
axis. The first build declared the axis and every hold rendered as spent
crown.

### The strike, the beats

`punchAt` keeps the hybrid's window digit for digit (`riseT 0.08`,
`fallT 0.275`, `windowT 0.78` of the fixed 320ms strike). The five beats per
kind stand as beat tables at the top of each cell: charge 980 silent for
everything but the medium, strike the impulse surge, body elastic, release
(spawn stops and the mass drains — water pours off and pools, fire burns out
upward, earth slumps into its mound), afterglow (the ground wash lingers and
drains on the cells' own `drain` flag).

### The charge-beat ambient

Required, and in the volume vocabulary: the shimmer cell's tracers are drawn
as at most 64 large granulated washes (`volume/ambient.ts`, one baked blot,
instanced, premultiplied over, billboarded in seal space), tinted from the
element's own ramp at 0.42 lifted toward paper. The medium's deposit into the
body field is **zero by law** — washes, never body — and its weight multiplier
is 0.12 so water's world drifts instead of raining. The e2e charge contract
(`fire-shoot.e2e.ts`: charge coverage above zero and under half of body) is
the gate the numbers were sized against; the first sizing failed it at 0.8–1.0
of body and the shipped numbers measure about 0.1–0.2.

### The sink is a ring attractor

Positive `sink` gathers matter at the `pool` radius and pushes it back out of
the exact center — that one signed term keeps the vortex eye hollow (R-16's
hollow via the substrate rather than a special case) and feeds the intake
mouth; negative is a plain outward push for the fan and the burst. The intake
spawns its medium as **four slowly precessing dense streams** rather than as a
thin annulus: a population spread over the whole rim can never reach merge
density, and unmerged deposits are chips. The hold suspends its element's
weight (`weightMul 0.12`) — levitation is the suspension of weight, or a water
ball sags through its own shell.

### A swirl carries turning arms

The marching-cubes skin of an axisymmetric mass shows **no rotation at all**,
however fast its tracers orbit: the isosurface of a statistically uniform
annulus is rotation-invariant, so the first build's vortex read as a bonfire
that happened to have angular momentum, and R-16's rotor as a shivering pea.
The fix is the phase-locked-patterning law taken literally. A flow may declare
`arms` (the vortex snaps the drawn fold 3..6, a turning hold takes its row's
banding), an `armPhase` the **cell** advances on the same spin phase the mass
is driven by, an `armGain` (tangential herding toward the nearest arm — strong
enough to beat the element's own churn, or the arms wash back out), and an
`armPitch` that trails the pattern with height so a funnel reads wound the way
it turns. The swirl and hover mouths sort birth azimuth into the arms, so
matter arrives already patterned and the herding only keeps it. Two supporting
terms came out of the same diagnosis: `gustMul` (a hold quiets its element's
sway the way it suspends its weight, and a funnel halves it, or wind's ±4.2
gusts shred the pattern) and `squash` (the hover mouth flattened toward its
equator — R-16's rotor is a **flat** swirl, wide at 2.6× the gripped ball's
stance, not a held pea). The vortex also drives coherence over churn now:
`turbMul 0.35`, `pinchMul 0.55` (the pinch only acts outside the boundary, so
it can never fill the eye), `sink ×1.9`, and birth on the local flared wall.
`castVolume.test.ts` pins the mechanism — an armless swirl stays uniform
(4-fold resultant < 0.15), an armed one concentrates (> 0.3), and the pattern
angle tracks the phase to within 0.3 rad on the fold circle. A hold whose spin
is under 0.3 rad/s keeps the round unpatterned shell, so a still water orb
never stands lobed.

### What a frame costs

The skin repolygonizes at most once per `render` call, on the 60Hz
`PAINT_EVERY = 2` cadence (`PAINT_BURST = 1`): a call that fell behind
advances the tracers in full and paints only its final state, which is the
prototype's `advanceTo` lesson (paint-per-caught-up-step is the catch-up
spiral). At display rates above 60Hz the mesh may lag one sim step; it never
interpolates. Turbulence curl lands on one step in three at three times the
gain (25ms cadence), which is the advection's whole cost contained.

## Performance

The numbers below are the engine as it landed. The skin's own cost has since
been cut without a pixel moving, and part of the saving then bought a finer
grid: see the
[2026-10-06 addendum](#2026-10-06-addendum-the-skins-fast-paths).

Measured on this hardware (Apple Silicon, ANGLE Metal), the reference cast —
fire-shoot's seal on the real simulator route, production settings, rAF
throttled to a 60fps cadence and the handler timed so every sample is one
painted frame (two 120Hz steps + one repolygonize):

- **median 4.72ms, p95 23.53ms, mean 6.96ms** over 240 painted frames
  (`frametime.json` in the capture set; budget was median ≤ 8.3ms, p95 ≤ 33ms).

The engine lands on **ladder rung 1 (tune)** and needed only it: res 56
(from the prototype's 64), `maxBalls 1600` (from 2200), smoothing folded to
0–2 passes per row, curl on the stride. Rung 2 (half-rate repolygonize) and
rung 3 (GPU raymarch) were not needed. The max sample (~175ms) is the
per-element shader compile, which lands once, on `attach`, inside the 980ms
charge — the compile budget the charge beat exists to absorb. Water and earth
(2 and 1 smoothing passes, more grounded mass) run heavier than fire but were
not separately gated; under SwiftShader the whole look tier (63 baselines)
regenerates in under two minutes, several times faster than the hybrid engine
it replaced, because the raster load is one modest mesh instead of 16k
sprites and a post chain.

## The golden tiers, redesigned

The cast tier serialized channel reports plus per-channel field probes of the
hybrid flow function; the flow function is gone. It now serializes, per track:
the unchanged `CellReport` (ink, centroid, root, tip, tracer tallies, the
archetype's named scalars) and the channel's **tracer digest** — fade-weighted
mass in four height bands and three radial rings (legible in a diff: "the
column's mass moved a height band"), plus an FNV-1a hash of a quantized
6×6×4 occupancy grid a tuning drift cannot dodge. Everything is quantized
before it is printed or hashed. Both of the tier's laws survive unchanged:
fresh-to-t equals incremental, and distinct presets produce distinct text.
The probe table (`castProbes.ts`) changed instrument for nothing: every row
reads the same report fields it read before, and no threshold moved.

The unit suite gained `castVolume.test.ts` (the element matrix's completeness
and its deliberate differences, the chip-law numbers, replay determinism,
water pools vs earth mounds, the crown melt, the ring attractor's hollow, the
gather's containment, the pool division, the ground gauge) and lost
`castHybrid.test.ts` with the substrate it pinned.

The look tier's 63 `cast-*` baselines were regenerated and the discriminative
floor passes; the 33 `classic-*` baselines are byte-untouched. The
driven-clock rule stands: golden frames are walked at 60fps, never jumped —
the pixels are stateless per paint now, but the tracer state they are a
function of builds frame over frame.

## Verification, as run

- `npm run check` — 0 errors.
- `npm run test:unit` — 314 pass (300 carried + 14 volume laws).
- `npm run test:golden` — 65 pass; all 19 cast and 19 plan baselines
  regenerated deliberately.
- `npx playwright test golden-look` — 97 pass (63 stage baselines
  regenerated, 33 classic compared and untouched, discriminative floor).
- `npx playwright test fire-shoot classic-shoot eraser shape-placement
canvas-resize` — all pass, under the default (SwiftShader) config; the two
  historically rasterizer-bound specs passed without hardware fallback,
  because the volume engine is lighter under software raster than the hybrid
  was.
- DB specs stay skipped (`E2E_DB` off).

## `cast/CLAUDE.md` text, applied 2026-10-06

This section held the guide text this rework could not write while
`src/lib/cast/CLAUDE.md` carried another session's work. It has landed. The
guide names the tracer volume as the performer below the score, maps
`volume/` and `classic/`, replaces the "new form" recipe with
`volume/CLAUDE.md`'s, names `cast/volume` in the looks import wall, and says
the hold keeps its mass by containment rather than by pausing ages. It also
states the two-style law the classic restoration recorded in
[`animation-redesign.md`](animation-redesign.md). The root `CLAUDE.md`
already named `volume/`, and `looks/look.ts`'s `@file` now names
`cast/volume/` in its import wall too.

The one stale pointer the guide refresh left open closed the same day. Five
`MaterialProfile` fields (`opacity`, `edge`, `noiseScale`, `ribbonWidth`,
`trailPersistence`) had no reader since this rework, and `looks/look.ts` still
described the profile in the cell stage's terms (ribbons, sheets, additive
glow). The five are retired rather than kept as an art record, because the
volume's tables contradict several of them: it paints aeroform thinner than
wind, where the record gave aeroform several times wind's fill. The profile
keeps the six fields a cell reads and names each one's reader. The eight rows,
`tests/castLooks.test.ts` and the cast guide's seven-rows paragraph argue only
from those six and the tints.

## What is deferred

- **A motion-design pass per element.** Every row moves and reads distinctly
  and no row is empty or neon, but only fire, water, wind and earth have been
  reviewed in motion; light, crystal, aeroform and inert are designed in
  stills.
- **The fan's sheet reads as lobes rather than as one sheet** at some frames:
  its sectors merge late where the signs sit far apart. A `narrow`-like
  azimuthal smear for the sector mouth is the likely fix.
- **The intake's streams are chunky.** They read as drawn-in matter (the
  chips are gone), but the caterpillar lobing along each stream would round
  out with a stream-aligned smear axis, which the skin does not yet have.
- **Water's glint under SwiftShader** is a touch stronger than on hardware
  (different derivative precision); within the look tolerance, noted for the
  next art pass.
- **`vessel`** remains R-13's last unbuilt primitive and keeps its
  `routed-vessel` path.

## 2026-08-25 addendum: the swirl rework

The shipped vortex and rotor were judged not working ("swirl animation not
working as intended"): measured, the vortex's mass was azimuthally uniform
(8-sector histogram flat, 45% of it inside r 0.5 — no hollow, no visible
turn) and the rotor's mean tangential speed was a tenth of its spin. The fix
is the arm vocabulary above, plus the vortex retune and the rotor stance. It
moved exactly two cast baselines (`column-pinwheel`, `levitation-pinwheel`)
and their four strike/body look snapshots; every other baseline is
byte-identical, which is the no-collateral proof. The lab now honours
`?sigil=` (and a valid `?preset=`) on the live clock too, not only under the
golden tier's scripted one — a live capture of a named cast needs no UI
scripting beyond a value-changing preset select (a same-value select fires no
change event and restarts nothing).

Two grid-hygiene laws followed the same day, found on a long fed library
cast. A pool's settled spread now runs out at its row's `edge` (water 1.6,
earth 1.15): without it the puddle grew without bound and the polygonizer
clipped it against the grid box into a straight-edged glass slab. And
deposits fade out inside `VOLUME.wallMargin` of the grid's x/y walls, so no
surface can ever close against the box as a flat face. Every cast baseline
moved a hash (the golden sigil is water, and water pools in every cast); the
look tier moved nothing.

**Library revival.** The shared library's rows all predate the Reading and
Plan layers, and the stage engine replayed every one of them as R-11's inert
plan — a gray puff regardless of ink. `src/lib/ui/library/reviveSpell.ts` now
re-reads a legacy row's stored drawing through the same classifier the
simulator runs (template pass plus the ML refinement, which is what reads
rotated signs — the template matcher alone drops anything past its ±15°
frame) and resolves the plan under current canon before the card's driver is
built. Modern rows pass through untouched, classic replays are unaffected,
and a failed revival falls back to the stored row exactly as before.

**The spun column (R-21).** The revived firenado exposed the next gap: its
inward columns author a clash beam and its twisted pulls author helical
intake, and the two rendered as parts — a beam standing in four discrete
inflow branches crawling over the paper. Ruled as R-21 in
`docs/animation-spec.md`: a strongly helical intake feeding a clash column
spins the whole column into a single vortex. The fusion lives in
`compiler/plan/spinUp.ts` — the clash, the draw and the swirl pay the
circulation, the vertical aim and the `IntakeSpec` are consumed, and the plan
notes `spun-column` — so the score compiles one vortex track where jet plus
intake used to stand. The transfer gains are calibrated so a real hand-drawn
whirl seal (magnitudes far below the synthetic lab corpus) lands where the
lab's own pinwheel does on the vortex saturation curve. The vortex track also
slimmed to tornado proportions (height 2.1, crown 0.58 against a 0.3 foot):
a whirl is taller than it is wide, or it reads as a goblet. The lab preset
`spun-column` pins the arrangement across all three golden tiers; only
`column-pinwheel`'s baselines moved with the proportions, and the charge
frame stayed byte-identical.

**The condensing halo, the ring pour, and the drying splash (2026-08-25,
after the manga pass; halo 2026-08-26).** The library's pull seals showed the same disease the
firenado had, below the ruling layer this time: the sink mouth birthed the
medium as four discrete precessing streams, so every pull — straight or
slanted, strong or weak — wore radial supply branches, and the sector mouth
carved dispersion into per-sign wedges. Canon draws neither. Grasping Wind
raises "a wind current" toward the seal — one current, and slanted keystones
make "a vortex", one vortex (manga ch. 14); a dispersion-signed spell pours
"out on all sides … like an overflowing bucket" (ch. 10); and Billowing
Collection turns what it gathers into a single cloud (ch. 7). Symmetry in a
seal is syntax, not anatomy: the drawn signs say what the spell does, and the
effect answers as one body, never as one limb per sign.

Three changes carry that reading, all below the score:

- The sink mouth births a condensing halo, angle-uniform by law. The first
  fix here was one connected arc bending in to the mouth, and it was wrong
  the same way the four streams were: a limb from one bearing is still
  anatomy — a seal drinks from everywhere at once, so no bearing may be
  favored, whether four or one. The mass sits in the radius instead: a share
  of births lands inside the mouth disc itself (the collection converting to
  its one cloud — otherwise the ring attractor parks every arrival at the
  pool radius and the halo reads as a wreath of beads around a hole), the
  rest crowd steeply toward it, and the tail thins below the skin's deposit
  cutoff into wash. The steep crowd is load-bearing: the mid-halo is the
  marginal band where deposits skin but do not merge, which is where
  countable clods appear. The twist draws no spiral lane either — it spins
  the whole halo (birth velocity blends radial draw with tangential twist by
  §7's share, and the fill share yields to the twist so a wound pull keeps
  its eye open): a straight pull is a flat all-sides inflow, a slanted one is
  one vortex turning as one body. Reach follows emission, so a faint pull
  hugs the mouth and still clears the cutoff. Some births crowd an
  angle-uniform ring front walking inward at a fixed pace — swallowed one
  wave after another, a surge, never a knot at one bearing. Reversed, the
  halo is born at the brim all around and spills over: one signed kernel.
  The inhaled medium's own churn is damped hard (`turbMul` 0.3, `gustMul`
  0.35): left at full, the arrivals dwelling at the mouth get herded into
  curl pockets and the one tide breaks into countable balls.
- The sector mouth keeps a ring backbone: with drawn sites the pour is 45%
  site-directed over a wider spread and 55% ring, so the skirt is one
  scalloped body that fills toward the drawn signs rather than four blades.
- The burst's splash now dries through the body (`drain` ramps from the
  body's start instead of waiting for the afterglow). Left on the element's
  own pool clock, the strike's scattered drops rode the pool spread to its
  edge and stood the whole cast as a ring of countable beads — on column
  seals the fed pool hides them, on pull seals they stood naked. The residue
  is the ground wash's business, not the skin's.

Every cast text moved (the burst is unconditional) and every stage look
baseline was regenerated; the classic set is untouched. Drying the residue
also exposed that `levitation-inverted` compiles to the identical quiet-plume
score as `none`, `swirl-pushes` and `column-cancelled` — its distance to them
had been splash-residue seed noise — so it joined the floor test's inert set
where it always belonged.

## 2026-09-02 addendum: the canon physics pass

[`ground-truth.md`](ground-truth.md)'s mechanics had reached the score and
the cells (the levitation pair's balance and its fill, the lens shrinking a
blob, the region valve) but not the substrate, which still suspended every
element the same way under a grip, let a spring squeeze a held ball to
whatever size its stiffness dictated, and moved light, earth and crystal as
three more plumes with different numbers. This pass carries four of the
ground truth's mechanics into the substrate and re-argues four element rows
from the panels, under the taste axes the volume ruling stands on. Nothing
above `SpellIR` moved; the score gained one field.

**The grip is the element's (section 6).** The pair's force balance holds
what it can get purchase on, and section 6's own table says wind gives it
none: "a ground-mounted wind-levitation ring is a fan". So `MOTION` carries
a `grip` per row (fire, water, light, earth, crystal 1; wind 0; aeroform
0.4, a body of created air the pair half holds), and three things read it,
none of them a cell naming an element. The hover mouth births a streaming
element on the disc under the locus and throws it up through it, instead of
through the shell at rest. The gather contains a streaming element only
across the axis, a tube rather than a sphere, and leaves its whole weight
on it, so it washes through the pair and out over the top. And the hold
cell's fill grows by the channel's `grip`, so a wind hold pumps for the
whole cast, never closes, and never caps the column it is coupled to: the
wind `column-levitation` stands taller at the end of the body than the
water one the grip closes on. `cellsHold.test.ts` pins that, and
`castVolume.test.ts` pins that wind in a hover flow streams (mean vertical
speed over 0.8, clearing the shell) where water hangs.

**Manifested magic occupies room, and focus makes it rigid (section 8).**
Two population-wide mechanics now act on the turbulence stride at its
compensating gain, reading the neighbourhood through one hashed grid rebuilt
from the arrays each stride step ([`neighbourhood.ts`](../src/lib/cast/volume/neighbourhood.ts)),
so both stay pure functions of the state. The excluded volume: airborne
tracers of one channel push apart inside `EXCLUDED.radius` (0.085 seal
units) at up to `strength` (1.8) for a full overlap, the push capped at twice
that however dense the crowd. It is what section 8 asked for against "the
waterball's slow squish": a held ball is now as big as its content, and the
law test squeezes 120 and 1200 tracers onto a 0.05 shell with a hard gather
and reads the 1200 standing a third wider. Focus packs against it by
shrinking the radius (cube root of the lens) rather than removing it, which
is section 8's "toward the incompressible limit". Rigidity: each airborne
tracer's velocity relaxes toward its neighbours' mean at
`RIGIDITY_PER_FOCUS` (4) per unit of lens above one, so a focused blob moves
as one body; at focus 2.5 the local velocity scatter in a held ball halves.
The plan's `focus` travels to the substrate as `SpellScore.focus` and
`VolumeKey.focus`, because no single track owns it. Every lab preset has a
lens of one, so the goldens carry none of the rigidity and the law test
constructs it directly. A neighbour pushes with its fade rather than its
presence, so a crown melting past the tear line or a short-fused strike
parcel takes no room, and a thin wall is left to its pinch. The strength is
deliberately low: at 3 the push spread the gripless rotor's dense disc, and
1.8 keeps the ball law with margin. (The pinwheel's crown chips in the
after captures are the vortex's own standing crown weakness under a new
seed: its population digest reads the same to three decimals with the push
on and off, and the same as at `HEAD`.)

**Matter that stops sets, and matter that lands heaps.** The pool block
grew two dials. `settleSpeed`: airborne matter slower than it, once clear of
the mouth, sets where it stands, a third settled state (`FROZEN`) that
neither spreads nor heaps nor feels the sink, and never melts. Only crystal
sets it, and `castVolume.test.ts` pins that it stays the only row. `heap`:
a landed tracer stands its row's thickness above the floor where the landed
crowd is dense (`HEAP.crowd` neighbours inside `HEAP.radius`), so earth's
mound has height (0.4) and water's puddle next to none (0.05). The mound
gauge reads the landed earth standing a third of a unit up where the water
lies flat.

**A pull holds its cushion (section 7).** The kind's positive sink now acts
on the settled mass too, at half strength: what an intake grasps stays a
cushion gathered at the mouth (the pooled radius under a 1.5 sink is a
quarter smaller than under none), and a whirl's foot gathers on its wall,
instead of the puddle running out from under either. The grasp capacitor's
transient itself is still the envelope's `leak`; this is the standing half
of it.

**Four rows re-argued from the panels.**

- _Light_ was a plume of near-weightless washes and lingered through the
  afterglow like smoke. Light radiates: it now leaves the mouth fast and
  straight (rise 1.5–2.1, pinch 5, no gust, no swirl, a sixth of the old
  stir), lives 0.45–0.8s so the shaft stands only while the seal feeds it,
  and the skin's long smear turns the fast beads into the shaft. The beam
  runs half fire's width and is gone within a second of the feed stopping,
  which canon's light beam is. Brightness is still the pigment's, never a
  bloom.
- _Earth_ was a rubble fountain, five lobs of clods in dead air. Canon
  manipulates ground (sand bridges, bent walls) and never throws it: the
  launch is now a slow thick heave (rise 0.55–1.15 under gravity 5, four
  wide lobes), the floor block piles harder and spreads less, and the heap
  makes the persistent mound the afterglow dries out.
- _Crystal_ was a rounded blue heap, the one row where facets were correct
  wearing none. It is now grown: six fixed azimuths leaning out from the
  mouth at a wide spread of speeds under a hard drag, each ray setting as it
  stops, so the cast paints standing pillars fused at the base, jagged at
  the top, that hold until the afterglow drains them. No pinch bends the
  rays back onto a column and no weight bends them down.
- _Wind_ and _aeroform_ melted their crowns too high and the gusts flung
  the tips off as countable chunks. Both tear earlier and faster (wind from
  0.8 of reach at rate 2.6, aeroform from 0.85 at 2.4) and stand a little
  lower, so the crown thins to nothing inside the body.

**The held ball.** Canon's pyreball is a ball the size of a hand over its
page, not a bead: the hold's shell is 0.3 seal units (from 0.22), divided by
the lens as section 8 composes the two (pyreball to floatglow lamp). Inside
the grip the element's own turbulence now runs at full strength and at 2.5
times finer a scale than its row's (`turbScaleMul`, a new flow field): at
the row's scale a ball the size of one curl only sways, at a finer one its
surface boils, and a held fire is still a fire. R-16's rotor keeps its old
absolute size (`ROTOR.stance` 1.9 against the wider shell) and its old
angular rate: the score's `spin` scales with the shell, because the bisect
of the rotor's spreading found neither the push nor the gather but the
slower pattern, which lets the arm herding over-drive the orbit until the
disc reaches the ring and breaks into countable blobs. Its gripless gather
is firmer for the same reason (`GRIPLESS` 0.3).

**What moved.** Every cast text, because `focus` joined the score and the
score signature seeds every cell, and every stage look baseline; the
classic set is untouched. The step costs 0.25–0.8ms per cast in Node
across all channels with the neighbourhood on the stride, inside the frame
budget's margin. `castVolume.test.ts` gained seven laws (the grip, the
excluded volume, rigidity, crystal's setting, earth's heap, the light beam,
the pooled sink) and `cellsHold.test.ts` one (the fan); the `levitation`
probe rows gained the hold's `purchase`.

**Deliberately left.** Section 1's quality-multiplies-power stays an open
canon question against the volume ruling's "quality buys form roughness and
never magnitude"; nothing here touched it. The grasp capacitor's charge
transient is still approximated by the envelope. Aeroform's 0.4 is a
design choice, not a reading of a panel. And the excluded volume is global
by law but sized against the thin walls, so a row that wants a denser body
raises its own spawn, not the push.

## 2026-10-06 addendum: the skin's fast paths

The skin this addendum speeds up was removed on 2026-12-07, and the files it
names went with it. The noise memo is the one part of it that still runs.

A frame was profiled part by part on the real stage (hardware ANGLE Metal, a
scripted 60fps clock, ten presets across every element): the skin was 75 to
83 percent of it, the tracer physics under a fifth. The skin ran on three's
generic `MarchingCubes`, which walked all 56³ cells to wipe and to polygonize
however small the cast, built a colour palette per cell and allocated a
`Color` per ball with colours off, and marked its whole 120,000-triangle
buffers for upload (8.6MB) every paint to draw a few thousand triangles.
Cohesion, the next cost, measured every pair of deposits twice.

What replaced each, all of it pixel-identical:

- `marchingField.ts` keeps the field and the box of it a paint touched. The
  wipe, the smoothing and the polygonizer walk only that box, and every ball
  and sheet row walks only its chord through the deposit. Cells outside are
  exactly zero, so the bounded passes write the floats the whole-grid passes
  wrote.
- `polygonize.ts` is three's polygonizer kept to its arithmetic and its cell
  order, so the triangles come out identical and in the same sequence. Order
  matters here, because the ink skin blends without sorting.
- The skin uploads only the vertices a paint wrote, through an update range
  on both attributes.
- `cohesion.ts` counting-sorts the deposits into contiguous cell runs and
  measures each pair once, crediting both sides. That is exact for a reason
  worth keeping: every coordinate is a float32 in [0, 1], and a double holds
  any sum of fewer than 2048 of them exactly, so no visiting order can change
  a centroid.
- The noise memoizes its lattice hash. The hash is a pure function of three
  integers, and a cast's tracers share a few hundred lattice points.

Tried and dropped: a half-radius cohesion grid (exact, but its 125-cell walk
cost a column more than it saved a held ball), and trimming the tracer
neighbourhood to the buckets its radius reaches (exact once hash collisions
are honoured, but most tracers are landed, the heap's radius is a whole cell,
and the bookkeeping cost more than the buckets it skipped).

Measured on an M2 Pro, median frame time over a whole cast, before and after,
interleaved over two rounds. The throttled column is one round at a 4x CPU
slowdown, a stand-in for a phone:

| preset                   | before |  after | 4x throttled, before → after |
| ------------------------ | -----: | -----: | ---------------------------: |
| fire `column-balanced`   | 4.8 ms | 1.6 ms |                21.3 → 7.1 ms |
| fire `none`              | 3.9 ms | 0.9 ms |                17.8 → 3.9 ms |
| water `dispersion`       | 5.7 ms | 1.9 ms |                26.0 → 8.5 ms |
| water `pull-vortex`      | 5.3 ms | 1.9 ms |                25.0 → 8.4 ms |
| wind `column-levitation` | 6.7 ms | 2.6 ms |               30.5 → 11.7 ms |
| earth `region-ring`      | 6.5 ms | 3.0 ms |               27.9 → 11.8 ms |
| earth `weave`            | 6.5 ms | 2.7 ms |               29.4 → 12.6 ms |
| light `column-balanced`  | 4.0 ms | 0.9 ms |                16.8 → 4.4 ms |
| crystal `levitation`     | 9.2 ms | 3.5 ms |               43.2 → 16.2 ms |
| water `swirl-pushes`     | 4.9 ms | 1.3 ms |                22.2 → 6.2 ms |

The p95 roughly halved with the medians (earth `region-ring` 13.6 → 7.5ms,
crystal `levitation` 12.1 → 4.8ms). A held ball is still the heaviest cast,
and what is left of it is inherent: nearly every deposit stands inside every
other's cohesion radius, so the pairs are the work.

Verification: `castSkin.test.ts` pins the field, the trimmed kernels, the
bounded smoothing and the polygonizer against three's `MarchingCubes`, and
cohesion against the walk it replaced, bit for bit.
[`castNoise.test.ts`](../tests/castNoise.test.ts) pins the memo against the
sine. The cast tier's texts did not move (the tracers are untouched), the look
tier passed without a regenerated baseline, and hardware captures of ten
presets diff to zero pixels.

### The grid the saving bought

The chip law is a statement about grid cells, so the plainest cure for a chip
is a smaller cell, and the fast paths made one affordable. A census decided
where it pays. It ran every lab preset under seven sigils in plain Node,
skinned each cast every 50ms from the strike to the release on both grids
from the same tracer state, and split every mesh into connected components. A
component under 32 triangles is a chip, and a visible one has more than 0.001
square seal units of surface, about two pixels across in the lab frame.
Visible chips per paint:

| row      | grid 56 | grid 72 |
| -------- | ------: | ------: |
| fire     |     5.9 |     3.8 |
| water    |     2.4 |     1.1 |
| earth    |     1.8 |     0.4 |
| light    |     1.0 |     0.6 |
| aeroform |     0.8 |     0.2 |
| wind     |     0.7 |     0.1 |
| crystal  |     4.0 |     0.4 |

Raising the grid alone looked worse, not better. Water's edge scalloped and
fire's crown crinkled, because smoothing was counted in passes and a pass
reaches one cell, so the finer grid had quietly been smoothed less. Smoothing
is now a reach in seal units (`SkinSpec.smoothing`, one standard deviation),
and `smoothingPasses` turns it into passes on the row's own grid. A pass of
intensity s adds s/3 square cells of variance, and each pass stays at or under

1. Every row carries the reach its 56-grid passes had, so the shapes held and
   only the polygons refined. Grid 64 bought about half of 72's cure. Grid 80
   cost twice 72's skin time, and its water got worse again.

Crystal keeps 56. Its row leans into the chip law on purpose, and at 72 its
angular chunks rounded into bubbles, which is the opposite of a crystal. So
the grid became a row's choice (`SkinSpec.grid`), the way its loner floor is,
and `castVolume.test.ts` pins that crystal stays the only coarse row. One
polygonizer sized for the finest grid serves every row through the same
output buffers, and the skin keeps one field per grid.

One residual is known. The deposit cutoff was sized at 56, where a lone
deposit at the cutoff covers less than a cell and mostly falls between grid
points. At 72 the same deposit polygonizes, so a frame can show a small
diamond where 56 showed a speck or nothing. The census counts those, and the
totals still fall. If they ever read as shards, re-derive the cutoff for 72
before reaching for the grid.

The cost, median frame ms on the same M2 Pro, interleaved over two rounds, and
one round at the 4x throttle:

| preset                   | before | fast paths | with the grid | 4x throttled, with the grid |
| ------------------------ | -----: | ---------: | ------------: | --------------------------: |
| fire `column-balanced`   | 4.8 ms |     1.6 ms |        2.0 ms |                      9.1 ms |
| fire `none`              | 3.9 ms |     0.9 ms |        0.9 ms |                      4.4 ms |
| water `dispersion`       | 5.7 ms |     1.9 ms |        2.9 ms |                     13.8 ms |
| water `pull-vortex`      | 5.3 ms |     1.9 ms |        3.0 ms |                     14.4 ms |
| wind `column-levitation` | 6.7 ms |     2.6 ms |        3.2 ms |                     15.9 ms |
| earth `region-ring`      | 6.5 ms |     3.0 ms |        3.3 ms |                     16.7 ms |
| earth `weave`            | 6.5 ms |     2.7 ms |        3.4 ms |                     15.8 ms |
| light `column-balanced`  | 4.0 ms |     0.9 ms |        1.3 ms |                      5.9 ms |
| crystal `levitation`     | 9.2 ms |     3.5 ms |        3.6 ms |                     17.0 ms |
| water `swirl-pushes`     | 4.9 ms |     1.3 ms |        1.7 ms |                      8.0 ms |

Water pays most, for its third smoothing pass over a wider box. Crystal's grid
did not move, and its throttled 17.0ms against the 16.2ms above is that bench's
round-to-round noise. At the 4x throttle every cast lands between 4 and 17ms,
against 17 to 43ms before the fast paths.

Verification: `castSkin.test.ts` pins the polygonizer against three's
`MarchingCubes` on both grids through one shared polygonizer, and the
smoothing's reach in seal units on three grids. The cast tier's texts did not
move. The look tier's 81 non-crystal stage baselines were regenerated and
compared against the old ones by eye, the three crystal and 33 classic
baselines passed unchanged, and the discriminative floor still passes.

## 2026-11-27 addendum: one flow, one body

[`animation-flow.md`](animation-flow.md) replaced the layer between the cells
and the tracers. A cell no longer writes a `TrackFlow`. It adds a term to the
cast's one flow and writes its channel's emitter, and every tracer of every
track moves in the sum under one matter law. `volume/flow.ts` is gone.

What that makes history in this document:

- **The ruling's fourth bullet.** The kind still says where matter goes and
  the element still says how it moves. The kind now says it as a `FieldTerm`,
  and the `MOTION` row is a set of responses to the flow (`follow`, `drag`,
  `haste`, weight, churn, cohesion, viscosity), with no pinch, tear or
  sub-jets.
- **"One field, eight rows", the motion column.** The skin and pigment columns
  stand. The motion identities are `animation-flow.md`'s table.
- **"The sink is a ring attractor".** There is no `sink` term. A whirl keeps
  its eye open because matter rides its wall, and an intake keeps its mouth
  open with its own `eye`. The hold suspends weight through the flow's `lift`
  and not through a `weightMul`.
- **"A swirl carries turning arms".** Superseded whole. No flow declares
  `arms`, and no mouth sorts births by bearing. A whirl shows its turn because
  angular rate falls as its wall widens, so an uneven feed is wound into a
  helix. A gripless hold shows it the same way across its disc.
- **The 2026-08-25 swirl rework and the parts of the 2026-09-02 canon physics
  pass that name `gather`, `weightMul`, `gustMul` or `squash`.** The laws they
  argued for hold. The grip is still the element's, magic still occupies room
  and focus still makes it rigid. The terms that carried them are the hold
  term's `purchase`, `tension` and `squash`, and one neighbourhood per group.

What did not move: the chip law and its four mitigations, the stateless skin
and its fast paths, the measured heat axis, the three settled states, the
ground wash, the ambient washes, the paint cadence, and every pigment row.

## 2026-11-28 addendum: ink and wash

The one-flow rewrite changed how matter moves and left the skin alone. Shown
before and after frames of it, the user's verdict was "it's still not much
improvement", with leave to set documentation aside for the look. Motion was
no longer what stood between a cast and a painting. The skin was: a lit
polygon surface reads as a rendered object however it moves.

So the stage paints with a new painter,
[`src/lib/cast/volume/wash/`](../src/lib/cast/volume/wash/CLAUDE.md), and the
marching-cubes body is kept behind `?skin=mesh` for a side-by-side. Nothing
above the tracer arrays changed for it. The verdict on the result is the
user's and had not been given when this was written. Nothing in this addendum
is settled until it is.

### What the painter is

Every visible tracer is drawn as a soft capsule into a half-float image, and
the capsules add up. One pass over the page then reads that image. Where the
sum crosses a row's level there is an edge. The edge is found per pixel from
the sum and its slope, so it is as sharp as the screen, and noise moves the
lookup and the level before it is read, so the edge is ragged the way a brush
leaves it. Against that edge the pass lays a wash stepped along the row's
pigment ramp, pigment pooled where the wash stops, an ink line of varying
weight, shine inside the lit side and a thin bleed outside.

Three more things are drawn from the same tracers:

- **Strokes.** Each tracer remembers eight samples of its own path
  (`volume/trail.ts`). A share of the tracers each draw a tapered ribbon
  through seven places on it, joined by a curve that passes through all seven,
  so matter going round a whirl leaves arcs. Where strokes cross the stronger
  is kept. They never add.
- **The ground.** The tracers dropped flat onto the paper, wider the higher
  they fly. It is shade under water and stone, and light under flame.
- **Pieces.** For a row painted in pieces, one tracer in nine is a site that
  claims the pixels nearest it, settled by the depth test. Crystal's pieces
  are the body: tall two-faced prisms pointing out from the seal. Earth's only
  break the inside of a smooth body into stones.

What an element looks like is one row of `WASH_STYLE`. Fire is a licked edge
with embers. Water is a cut edge, a heavy line, shine and flow lines. Wind is
a pale veil carrying white and ink arcs, so a whirl is a funnel of hatching.
Earth is cobbled rock. Crystal is shards. Light is a soft body with rays and
twinkling stars. Aeroform is a cloud of lit lobes. Inert is grey smoke.

**Amended 2026-12-07: aeroform is laid thin.** The row stood at an opacity of
0.84, which painted a cloud as a slab. A whirl of it hid the seal it stood on
and the strokes that say it turns. The library's wind Tornado was the case. The
skin before this painter laid aeroform at 0.2, and the same cast read as a pale
funnel. A bake-off on that spell ruled the row down to 0.3 with a softer edge
(`edgeSoft` 0.03). Its lobes, its line and its tones are as they were. The cost
is that a small aeroform cast is fainter than it was. What stands over that
Tornado is the other half of the same ruling, R-44 in
[`animation-spec.md`](animation-spec.md).

### What it sets aside

These were rulings and the painter does not keep them. Each is named so that
a reader does not take the older sections for the look.

- **"One merged marching-cubes body."** The body is still one per element and
  still merged, because every non-ambient track adds into one sum. It is no
  longer a surface. This is the family of bake-off option B, the 2D pigment
  field that lost on 2026-08-25 as defocused mush. What differs is that the
  edge is cut per pixel and inked, where B was blurred and rethresholded.
- **The chip law.** It is the mesh path's. Nothing here is polygonized, so no
  deposit cutoff and no loner floor shapes the picture. The part of it that
  lives in the simulation, the melt of an unfed row, still runs under both
  painters.
- **"No visible particles."** Flecks are visible on purpose. Embers, droplets,
  pebbles and stars are a few tracers in each row drawn as themselves, and
  strokes are drawn lines.
- **"Never angular shards."** Crystal is drawn as shards. It was already the
  one row allowed to chip.
- **The charge-beat ambient as washes.** The medium is drawn as motes: flecks
  and short strokes gathering toward the seal. It is still never body, and
  its deposit into the sums is still zero (R-10).
- **The ground wash.** The paper-contact circle gives way to the ground image,
  which has the matter's own shape.
- **The strike has a mark of its own.** R-01 asks only for the surge. The
  compositor also draws a ring closing on the seal over the last half second
  of the charge, then a ring thrown outward with dashes and a flash on the
  paper.
- **The measured heat axis.** The painter does not read `heatBand`. Each row
  says what counts as heat for it: youth for fire, speed for water, height for
  earth and crystal.

### What did not move

The tracer law and every `MOTION` row. The pigment ramps and the rim inks,
which both painters read. Statelessness: the painter redraws every image from
the tracer arrays, and the trail is sampled by step count, so a fresh replay
and an incremental one paint the same frame. The paint cadence. Seeded
determinism. The classic style.

### Strength

The same pass found that real casts ran at about a quarter of the strength the
lab showed. The score's half-way points had been sized against lab presets
whose signs measured six times the ink a hand draws. They are now sized
against a hand: the reference Fire Shoot spell folds 1.97 units over its four
column signs. The lab's presets were brought down to the same measure, so the
lab and a real cast agree. `score/tracks/gain.ts` has the argument.

### What a paint costs

The cost moved from the CPU to the GPU. On the reference hardware a real Fire
Shoot cast at 1024 by 1024 holds the display's 8ms frame under either painter,
with the same one-off hitch of about 90ms on the frame that builds the
element's program.

The number that needed work was the software renderer, which is what the e2e
suite draws with and what a browser falls back to when it has no GPU. The
first cut of the painter drew a body frame there in 198ms against the mesh
skin's 87ms, and stalled 770ms on the first frame of the charge. It now draws
one in about 105ms and stalls about 415ms. The mesh skin's stall is 260ms.
Five things did that, and each is a rule
[`wash/CLAUDE.md`](../src/lib/cast/volume/wash/CLAUDE.md) now keeps.

- **The compositor is laid only where there is paint.** Every shape drawn
  into an image marks the tiles of the page it lands on (`wash/cover.ts`), and
  the compositor is drawn over runs of marked tiles. A software renderer runs
  both sides of every branch, so an early discard saves it nothing and a bare
  pixel cost the whole program. With the row's own program and the plain
  canvas, both below, this took the compositor from 73ms to 13ms.
- **Nothing with many shapes is instanced.** That renderer runs an instanced
  draw as one draw per instance, at about 15 microseconds each however small
  the shape is. Thirteen hundred dabs, drawn once for the body and once for
  the ground, cost 40ms before a pixel was shaded. Dabs, flecks and sites are
  batches of plain quads (`wash/quads.ts`), which is one draw everywhere. The
  two dab passes now cost 8ms.
- **A sum is drawn as fine as its dabs and no finer.** The body and the ground
  are sums of wide soft dabs, so their images are a fraction of the page: six
  of their pixels to one standard deviation of a dab for the body and three
  for the ground, never coarser than an eighth of the page (`sumScale`). The
  edge is still found per pixel of the page. Against the full-size sums no
  pixel of nine reference frames moved by more than 8 levels in 255.
- **A row's program holds only what that row paints.** Pieces, shards and
  puffs are compiled in for the rows that have them.
- **The canvas is not multisampled.** The painter lays whole tiles and finds
  every edge per pixel, so the 4x buffer was cleared, written and resolved on
  every frame and never seen. The mesh skin still asks for one.

The image passes that are the same for every element are also drawn once when
the stage first renders, so their programs are built before a cast needs them.

What is left on that renderer, per paint of the reference cast: 13ms in the
compositor, 5ms in the strokes, which are still instanced, 5ms clearing the
half-float marks image, and 8ms in the two dab passes. That is about 35ms of a
105ms frame. The rest is the simulation, the glyph overlay and the browser,
which the mesh skin pays as well.

### Verification, as run

On 2026-11-28 and 29, on the reference hardware, with nothing committed.

- `npm run lint` clean, `npm run check` 0 errors, `npm run test:unit` 519
  pass, `npm run test:golden` 71 pass. No cast or plan baseline moved for the
  painter, because nothing in the simulation reads it.
- The look tier's 84 stage baselines were recorded again on the final build.
  The 33 classic baselines were left alone.
- The whole e2e suite under the software renderer, on that build: 139 pass, 4
  fail and 4 are skipped, in 6.6 minutes. The four failures are classic look
  frames (`classic-none-fire` at 2600ms, and `classic-none-wind-directs-air`,
  `classic-none-aeroform` and `classic-none-wind-underfoot` at 1400ms). They
  fail the same way on an untouched build of `73606bf`. The four skipped are
  the database specs, with `E2E_DB` off.
- The cost work was checked on the GPU against captures of nine reference
  frames taken before it. The cover, the trimmed programs and the split
  images changed no pixel outside the glyph overlay's own wall-clock glow.
  Drawing flecks on their own quads moved the tips of the light row's stars,
  682 pixels by at most 28 levels in 255. The coarser sums moved no pixel by
  more than 8.
- A real Fire Shoot cast was read on every frame at the e2e probe's
  threshold, on the GPU. It is lit from 195ms to its end at 5.7s with no empty
  frame between, which the recorder relies on when it takes the first empty
  reading for the end of the cast. The charge reads at most 0.7% of the canvas
  and the body 7 to 10%.

What was not verified:

- Every number here is from one machine. The software renderer is headless
  Chromium's, and no phone and no other browser has drawn a cast.
- Fire Shoot is the only hand-drawn cast that was replayed. Every other
  element was judged on lab presets.
- Nothing pins the mesh body's pixels now. Its unit suites pass, and the look
  baselines that held it are the 84 the painter replaced.

### What is deferred

- **The mesh path's removal.** `meshBody.ts`, `skin.ts`, `inkSkin.ts`,
  `marchingField.ts`, `polygonize.ts`, `cohesion.ts`, `groundWash.ts` and
  `ambient.ts`, the `SKIN`, `INK_STYLE` and `WASH` tables and the tests that
  pin them go once the look is settled. If the verdict goes the other way,
  `wash/` and `trail.ts` go instead.
- **Device resolution.** The effect canvas has as many pixels as its CSS
  size, so on a dense display the paint is upscaled. Painting at the
  display's own resolution would sharpen every line at four times the fill.
- **The software renderer's remainder.** A cast's frame there is still about a
  fifth slower than under the mesh skin. The strokes could be batched like the
  dabs, the marks image could be 8-bit, and the element's program could be
  built before the seal closes rather than inside the charge.
- **Motion review.** Every row was judged in stills and in short sequences of
  the charge, the strike, the body and the release. None has been reviewed as
  running motion by the user.
- **The weave reads as a tube.** A weave's ribbon is one even band of matter,
  so its body has no inner structure for the painter to find.

## 2026-12-05 addendum: what a cast leaves

On 2026-12-04 the user chose "elements act like materials" as one of four ways
to widen the range, with "casts that unfold and end" beside it. R-39 in
[`animation-spec.md`](animation-spec.md) rules what each element leaves behind
it, and R-38 how a cast ends. This addendum records how the substrate keeps a
cast's residue and how the wash painter draws it. The terms, the forms and the
letting go of the same pass are the addendum of the same date in
[`animation-flow.md`](animation-flow.md).

### Two things, and neither is matter

- **The stain** ([`volume/stain.ts`](../src/lib/cast/volume/stain.ts)) is what
  matter leaves on the paper. A grid of 72 by 72 cells lies over the page out
  to 2.4 seal units from the seal. Each cell holds a mark, which is how much
  the paper there has taken, and a heat, which is how lately. Every tracer of
  the spell's own matter that stands within its row's reach of the paper lays
  both, by how near it is and by how much of it shows. How much shows is the
  tracer's fade times how thick its channel lays it, which is what the painter
  draws. Time dries the one and
  cools the other, each at the row's own rate, and a row whose mark creeps
  passes a share of it to the cells beside it.
- **The veil** ([`volume/veil.ts`](../src/lib/cast/volume/veil.ts)) is what
  matter turns into in the air. A puff is thrown by one event and then only
  drifts. It rises or hangs by its row, slows, wanders a little, spreads and
  thins. A cast holds 360 of them at most. A puff crowds nothing, lands on
  nothing and is never part of the body, so it costs a few numbers and no
  neighbour pass.

[`volume/residue.ts`](../src/lib/cast/volume/residue.ts) holds the table that
says what each row leaves, one `RESIDUE` row an element. Char, damp, dust and
frost are all the one grid under a different row. Smoke, mist, dust and glitter
are all the one puff.

### Residue is told and never asks

- **Three events, and the tracers' step says them.** A tracer in flight ran out
  of life. A tracer came down on the paper, at some speed. A piece of set
  matter broke off. The substrate hands that sink only to the spell's own
  populations, so the medium leaves nothing (R-10). The row decides whether an
  event throws a puff: flame only where it burns out above its crown height,
  water and stone only where they land hard, lattice only where it breaks.
- **No kind asks for it.** No cell, term or track knows residue exists, so
  every kind there is and every kind to come leaves its element's residue.
- **Nothing in the step reads it back.** A stain moves no tracer and a puff
  pushes on nothing. A cast's matter is the same with residue as without it,
  and a suite pins that.
- **It replays.** The stain is laid and dried once in four steps and creeps
  once in four of those. The veil moves once in two steps. Every stride is read
  off the step count, and the residue draws from a seeded stream of its own,
  so it takes nothing from a tracer's. The cast baseline carries a residue line
  in each of its five frames: how many cells are marked, the sum of the marks
  and of their heat, how many puffs are in the air, and a hash of where all of
  it is.

### How it is painted

[`wash/residue.ts`](../src/lib/cast/volume/wash/residue.ts) draws both into one
more coarse image. Its red is how marked the paper is under a pixel, its green
how hot that mark still is, its blue how much veil is behind the pixel and its
alpha that times the veil's youth.

- **The stain is the substrate's own grid, laid flat on the paper.** It is one
  quad drawn through the cast's camera, so a mark sits exactly under the matter
  that made it at any tilt.
- **A puff is one soft round dab.** Neither it nor the stain has any fine
  detail in the image.
- **The compositor gives them their edges**
  ([`wash/glsl/residue.ts`](../src/lib/cast/volume/wash/glsl/residue.ts)). It
  finds a mark's edge the way it finds the body's, by reading a level through
  noise, so a mark is ragged at the scale of the paper and never at the scale
  of the grid it was kept in. Inside the edge is the mark, a thinner fringe
  lies outside it, a line stands where it dried just inside it, and specks lie
  in it. Where the mark is still hot some of the specks glow, in patches that
  shrink as it cools, so the embers in a char wink out a few at a time. The
  veil is laid over all of it as a thin wash that blooms: ragged at its edge,
  denser at its heart, one colour young and another old.
- **A row says how.** `WashStyle` has a `stain` block and a `veil` block, and a
  row with nothing to leave takes the shared clear ones. A suite pins that a
  row is painted with a stain and a veil exactly when its matter leaves one.

### Light lights the page

Light leaves a bleached mark that is gone in a moment and no veil at all. What
it does to the paper is light it. Paint cannot add light to paper, so the
painter darkens what the light does not reach: a row's `lit` block says how
dark the paper lies, how fast the body's own cast lifts that shade, and the
shade's colour. The shade is deepest beside the light and gone well before the
paper ends. `VolumeSubstrate.presence` says how much of the spell's own matter
is showing, so the shade comes in with the light and goes out with it. Light is
the one row with a `lit` block, and a suite pins that.

Presence first counted tracers by their fade alone. A woven band's tracers do
not thin. Its cell lays the band thinner instead (R-22, R-23), so a loop of
light that had faded by the end of its release left a dark smudge on the paper
where it had stood. The re-recorded look baseline of the light weave at 4400ms
showed it. Presence and the stain now read a tracer at its fade times its
channel's deposit, as the painter does.

The lift has to be gentle. A tracer's cast on the paper spreads wider the higher
it flies, so a column's cast is far broader than its body. Summed over a
standing column it reads about 27 at the seal's centre, 4 one ring radius out
and still 1 at 1.4. The row first lifted its shade so fast that one unit of
cast cleared most of it, which left no shade anywhere on the page under any
column. It now takes about four units to clear the same share, so the shade
stands as a soft band round the pool the light throws.

### It goes with the cast

R-38 ends a cast's matter and R-39 ends its residue. Through the afterglow
every tracer of the spell's own matter shows less of itself until it shows
nothing, which the flow addendum describes. Residue outlives the matter that
left it: it stays whole for the first two fifths of the afterglow and then
fades out with what is left of it. A finished cast leaves the page as it found
it. Marks that outlast a cast and build up on a page over several are not
built.

### What is pinned

[`tests/castResidue.test.ts`](../tests/castResidue.test.ts) holds the residue's
own laws: a mark is laid across the cells round it and paper takes no more than
all of it, a mark dries and cools at its row's rates, frost creeps and a
bleached mark does not, smoke climbs and dust hangs, a puff is thrown only by
its own row's cause at about its row's share, three rows leave nothing,
nothing reads residue back, and a band laid thin marks the paper and lights the
page that much less. It then casts each row and reads what was left:
flame chars the page under it and smoke leaves its crown, water throws mist low
over the page it wets, stone leaves cold dust, frost creeps on from where
lattice stood, and the charge leaves the page clean. A standing beam lights
the page, a beam that has gone does not, and a band of light lights it only as
much as the band is laid.

[`tests/castLetGo.test.ts`](../tests/castLetGo.test.ts) holds the endings: a
column erupts and settles, falls down its own axis and leaves a ring, a column
of stone comes down where it stood, lattice breaks piece by piece and never
sets again, a grip keeps what it holds, and nothing the spell made outlasts its
afterglow while the medium stays.

### What it costs

Keeping residue is cheap. In a profile of a fire column's step the stain and
the veil together are 2% of it, and they add no neighbour pass. The step's own
numbers are in the flow addendum of the same date.

Painting it was timed in a browser. The lab's scripted clock was walked to
2400ms and to 3000ms of a column, and the difference divided by the 36 frames
between, so the number is a whole frame: two steps, the paint and the glyph
overlay. It was taken with the tree as it stands, and again with every row's
stain, veil and shade taken out of the table, which compiles all three out of
the row's program and marks no paper for a lit page. The canvas was the lab's,
596 by 465 pixels.

| Column | GPU, painted | GPU, left out | Software, painted | Software, left out |
| ------ | ------------ | ------------- | ----------------- | ------------------ |
| fire   | 2.9 to 3.1   | 2.6 to 3.1    | 12.1 to 16.5      | 12.1 to 16.6       |
| light  | 2.4 to 2.5   | 2.4 to 2.7    | 15.5 to 16.6      | 15.8 to 16.0       |
| water  | 1.3 to 1.6   | 1.4 to 1.7    | 15.4 to 16.0      | 12.7 to 14.7       |
| earth  | 3.6 to 3.9   | 3.4 to 4.1    | 11.2 to 16.8      | 15.2 to 16.8       |

Each cell is the range over two to four runs, in milliseconds a frame. On
neither renderer does the residue stand clear of the spread between runs,
which is about a third of a millisecond on the GPU and about four in software.
One more coarse image and three more blocks in a program cost less than this
rig can resolve.

That is the lab's canvas and not the simulator's, which has nearly four times
the pixels. A light cast marks the whole paper for as long as its matter
shows, where every other cast does so only for the 1.1 seconds round the
strike. What that costs the software renderer at the simulator's size was not
timed.

### Verification, as run

The tiers that ran, the baselines that moved and what was looked at are in the
flow addendum of the same date, under the same heading. What belongs to this
half of the pass:

- The cast baseline's residue line moved once after it was first recorded.
  When presence and the stain began to read how thick a channel is laid, the
  four casts whose quiet plume lays a thinner body marked the paper about a
  tenth less, and no other line of any cast moved.
- Ten look baselines pin what no body frame shows. A column under fire,
  water, earth, light and crystal is recorded at 4200ms, where it is falling
  and its ring is running out, and at 4700ms, where the afterglow is thinning
  it over the whole of what it left.
- Between the first recording of the 145 stage baselines and the last, one
  frame moved by more than the glyph overlay's own noise: the light weave at
  4400ms, which lost the shade it should never have had.

What was not verified:

- The mesh skin was not looked at. It paints no stain, no veil and no shade.
- What a lit page costs the software renderer at the simulator's own size.
  At the lab's largest canvas, 920 by 850, a light column drew a frame in 25
  to 27ms over six quiet runs. With its shade taken out the runs were too
  noisy to compare, 20 to 78ms, and the quietest of them put the lit page at a
  few milliseconds a frame at most.
- A stain near the paper's edge, and a long cast's stain.

### What is deferred

- **Marks that outlast a cast.** A page that keeps what several casts left on
  it is not built. Residue goes with the cast that left it.
- **The mesh skin paints no residue.** `?skin=mesh` shows the new kinds
  without a stain, a veil or a lit page.
- **Crystal's veil reads as dust.** The puff a breaking lattice throws is
  grey on the page and does not glitter.
- **A light cast leaves nothing to look at.** Its bleached mark is gone in a
  moment and it has no veil, so the afterglow of a light column is an empty
  page. That is the ruling and it is the quietest ending there is.

## 2026-12-07 addendum: the mesh path is removed

The 2026-11-28 addendum kept the marching-cubes body behind `?skin=mesh` until
the look was settled. The wash painter shipped on 2026-12-05 and the removal
was asked for, so the mesh path is gone. The stage has one painter and no flag
chooses another.

Everything this document says about the skin, the chip law, the ground wash,
the ambient washes and the measured heat axis is now a record of what was
built and why it was replaced. None of it describes running code.

### What went

- The mesh body and everything only it assembled: `meshBody.ts`, `skin.ts`,
  `inkSkin.ts`, `marchingField.ts`, `polygonize.ts`, `cohesion.ts`,
  `groundWash.ts`, `ambient.ts` and `sheetDeposit.ts`.
- Its tables: `SKIN` in `elements.ts`, and `INK_STYLE`, `WASH` and
  `ambientTint` in `pigment.ts`.
- Its dials in `tuning.ts`: the marching-cubes block, the grid's footprint,
  the ambient washes and the ground wash's gauge. The one number of that block
  the tracers read, how far a wake lags, is now `WAKE_S`.
- The gauges only it read: `VolumeSubstrate.skin`, `groundMass`, `heatBand`
  and `drain`, the census's `groundMass`, `TracerPop.surfaceNormal` and
  `ribbonNormal`.
- The seam it stood behind. `BodyPainter` let the stage hold either painter.
  With one left, `VolumeStage` holds the `WashPainter` itself.
- The flags: `?skin=mesh`, `VOLUME_ANTIALIAS` and the stage surface's
  `antialias` option. The drawing buffer is never multisampled.
- Its tests: `castSkin.test.ts`, the chip law's test in `castVolume.test.ts`
  and the sheet deposit's in `cellsWeave.test.ts`.

### What stayed, and what reads it

- The pigment ramps and the rim inks. The painter builds its program from
  `rampGlsl` and draws its line in `INKS`.
- `rampJs`. Nothing in the app samples a ramp on the CPU now. It stays as the
  way a test reads the palette.
- `Emitter.deposit`. The painter draws a tracer at its fade times its
  channel's deposit, and the stain and a lit page read the same product.
- The wake. The painter smears a dab back toward it.
- `Emitter.drain`. It still ages a pool through the afterglow.
- The melt of an unfed row. It was one of the chip law's four mitigations and
  the only one that lived in the simulation.
- The noise memo, from the fast paths of 2026-10-06.
- The paint cadence, `PAINT_EVERY` and `PAINT_BURST`.

The bake-off prototype under `src/routes/tools/proto-volume/` carries its own
copy of the skin it was judged with. It imports nothing that went.

### Two tests re-pinned

- **The contour is ink, never light.** The test compared each rim ink with
  its ramp at the ink skin's heat base. It now compares it with the ramp at
  the wash row's own tone base, in `castWash.test.ts`. Every row passes.
- **The afterglow dries a pool.** The test read the ground wash's gauge,
  which went with the wash. It now reads the settled mass itself, and compares
  a pool a second after the feed stops with the drain and without it.

### Verification, as run

- `npm run lint` and `npm run check`: clean.
- `npm run test:unit`: 746 passed, eleven fewer than before. Nine were
  `castSkin.test.ts`, one the chip law and one the sheet deposit.
- `npm run test:golden`: 123 passed. No plan or cast baseline moved, because
  no arithmetic in the simulation was touched.
- `npm run build`, then the whole e2e suite against that build: 197 passed
  and the 4 database specs skipped. All 145 stage look frames matched their
  baselines and none was re-recorded. The 7 failures were classic look frames,
  which the next section is about.
- The 33 classic look frames again, after the change the next section
  describes, against this build and against a build of untouched `main`: all
  33 passed on both. The stage frames were not run a second time, because that
  change only alters what a classic case installs in the page.
- After the library fix reached `main` on 2026-12-07 the branch was merged
  with it and run again. Check and lint are clean, 764 unit tests and 126
  golden passed, and the whole look spec passed against a production build of
  the merged tree. That is 182 cases: 148 stage frames, 33 classic frames and
  the floor that keeps presets distinct. None was re-recorded.

Not verified: no frame was timed after the removal. The painter was already
the only thing the stage ran, so the cost in the 2026-11-28 and 2026-12-05
addenda should stand, and it was not measured again.

### The classic look frames moved, and why

Classic imports nothing that went. Seven of its 33 frozen look frames still
missed their tolerance once the mesh path was gone, where four do on `main`.
The cause was in the test and in neither engine.

The look tier seeds `Math.random` in the page so classic paints the same
particles every run. The page draws from that stream before classic does.
three.js stamps a UUID on every object it builds, four draws each, and its
modules build scratch objects as they load. `ambient.ts` was the last user of
`InstancedMesh`, whose module keeps a scratch `Mesh`. With it out of the
bundle the page draws 48 numbers before classic's first, where `main` draws
60, and every classic particle lands somewhere else. Sweeping that count on
two frames shows the frozen baselines were recorded at 76.

The tier now hands classic the stream. It restarts when the lab's effect
canvas gives out its 2d context, which classic takes once as it is built, and
it restarts 76 draws into the seed. Classic then paints the frames its
baselines hold whatever the bundle keeps. All 33 match on this tree and on a
build of untouched `main`, the four that fail there today included. No
baseline was re-recorded. The rule is in
[`tests-e2e/CLAUDE.md`](../tests-e2e/CLAUDE.md).
