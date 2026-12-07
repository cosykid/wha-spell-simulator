# Spell Behavior Specification

Status: draft, 2026-08-22. This is the "Section 5" the original design PDF left
as TBD: what a cast spell does, in space and in time. The architecture that
implements it lives in [`animation-redesign.md`](animation-redesign.md). How the
stage style moves and paints matter below the score is ruled in
[`animation-flow.md`](animation-flow.md) and
[`animation-volume.md`](animation-volume.md).

Every ruling carries a stable id (`R-xx`) and a status tag so a law test can
cite the ruling it pins:

- `[canon]` — anchored in source material (see [`ground-truth.md`](ground-truth.md)
  and its wiki captures for citations).
- `[ruled]` — decided here for the simulator. Changing one is a deliberate,
  visible edit, never a tuning drift.
- `[deferred]` — not built yet, with a stated default so the engine never hits
  an undefined case.

## R-01, R-02 — Timing and beats `[ruled]`

A cast is a one-shot performance. Time is structured into five beats:

| Beat        | Length  | Elastic | Content                                                             |
| ----------- | ------- | ------- | ------------------------------------------------------------------- |
| `charge`    | 980 ms  | no      | Equals the portal tilt. Ink brightens, ambient medium draws inward. |
| `strike`    | 320 ms  | no      | The impulse: burst ring, first parcels at peak drive.               |
| `body`      | elastic | **yes** | The spell's character.                                              |
| `release`   | 760 ms  | no      | Emission stops, drive decays, parcels coast.                        |
| `afterglow` | 420 ms  | no      | Alpha to zero, ink cools.                                           |

`totalMs = clamp(spellIR.duration * 1000, 3080, 8480)` and
`bodyMs = clamp(totalMs - 2480, 600, 6000)`.

**R-02: only `body` stretches.** Attack and release read as events. Stretching
them reads as slow motion. This is the direct fix for the failed attempts'
"tornado peaks after the spell fades": nothing may still be charging when
`release` begins.

The `charge` beat is content, not dead time. Today the canvas is idle for the
980 ms tilt, which wastes 17% of the cast.

## R-03, R-04 — Canvas-to-world mapping `[ruled]`

Seal space: origin at ring center, one unit = ring radius, x right, y
screen-down, z out of the paper. World space: the seal plane is the ground,
`(x, y, z)_seal maps to (X, Z, Y)_world` with +Y up. One conversion function,
owned by the portal module.

**R-04: one context only.** The simulator's world is a seal on a surface with
the portal facing the viewer. Canon cases where context redirects the spell
(Wall Breaker affecting the ground below despite upward columns) are out of
scope, declared rather than silently assumed.

## R-05, R-06 — The column vector law `[canon + ruled]`

The PDF's worked example `(1,0,1) + (-1,0,1) = (0,0,2)` does not type-check:
nothing is drawn out of the page, so the third component cannot be an input.
**It is the output of the clash.** Correct formulation, 2D in, 3D out:

```ts
interface ColumnAggregate {
	budget: number; // S
	lateral: Vec2; // P
	convergence: number; // C
	circulation: number; // Gamma
}

// Per sign i: position p_i, unit facing u_i, length l_i,
//   rHat = normalise(p_i), tHat = perp(rHat), w_i = min(|p_i|, 1)
// S     = sum( l_i )
// P     = sum( l_i * u_i )                          in-plane net momentum
// C     = -sum( l_i * w_i * dot(u_i, rHat_i) )      convergence (scalar)
// Gamma =  sum( l_i * w_i * dot(u_i, tHat_i) )      circulation (scalar)

export function aimVector(a: ColumnAggregate): Vec3 {
	return { x: a.lateral.x, y: a.lateral.y, z: Math.max(a.convergence, 0) };
}
export function dispersionScalar(a: ColumnAggregate): number {
	return Math.max(-a.convergence, 0);
}
```

Worked check: two opposed inward columns at +x and -x with `l = 1, w = 1` give
`P = 0`, `C = 2`, so the aim is `(0, 0, 2)` — exactly the PDF's answer, with a
2D input. Rotation is `Gamma`, sign convention positive = counter-clockwise
viewed from +z, mapped to a vortex track's spin rate.

Note the jet tilts **where the long sign points**, not toward the long sign's
position. The first force-field implementation shipped this lean inverted,
pinned in place by its own tests, which is why the law test in
[`../tests/spellPlan.test.ts`](../tests/spellPlan.test.ts) states the direction
in words and a probe row measures it on the parcels.

**R-06: sloppy drawings add power, not direction.** A sign whose facing trust
falls below the floor contributes `length` to `S` only, never to `P`, `C`, or
`Gamma`.

## R-07, R-08 — Inverted column and dispersion `[ruled]`

There is no separate "inverted column" behavior. There is one aim vector and
one fan term:

- Outward columns give `C < 0`, so dispersion `D > 0`: a plane-hugging radial
  fan (canon Snugstone's dispersal).
- A central column with `w` near 0 gives `C` near 0 with large `P`: a flat
  directed push (canon Flame Shot).

Both "conflicting" canon readings fall out of the same two numbers.

**R-08: column versus dispersion is a timing distinction.** The dispersion sign
contributes identically to `(S, P, C, Gamma)` but its tracks carry the `leak`
curve: lower gain, longer body. The PDF's unresolved spatial ambiguity resolves
in the time domain.

**Amended by R-33.** The fan is what outward columns raise, and only they. A
dispersion sign still folds exactly as a column does, and its ink is now thrown
as spray. R-08's timing is the spray's timing: it is fed at a steady rate for
the whole body, where a column front-loads its push.

## R-09 — Region grammar `[ruled]`

The region sign's uncaptioned 10-case diagram, as a real function:

```ts
export type Aperture =
	| { kind: 'disc'; bias?: Vec2 }
	| { kind: 'annulus'; inner: number; outer: number; arcDeg?: number; bearingDeg?: number }
	| { kind: 'sector'; bearingDeg: number; halfAngleDeg: number; inner: number; outer: number }
	| { kind: 'band'; normal: Vec2; offset: number; width: number }
	| { kind: 'point'; at: Vec2 };

export interface Region {
	aperture: Aperture; // which part of the seal disc emits
	exhaust: Vec3; // emission direction
	hardness: number; // how strictly the aperture masks
	reach: number;
}

export function resolveRegion(chevrons: SignReading[]): Region;
```

Resolution is a **ranked rule table** over `(count, radial position class,
facing class)`. Matching on classes rather than on fused geometry is what keeps
neighbouring arrangements reading alike: wherever a set already resolves to a
row, one degree of separation cannot move it to another.

R-19 is the single exception, and it is deliberate. Ground truth section 5 fuses
a radial ring only once its members span 60 degrees of azimuth, so a pair does
flip at that gate. The threshold is a stated rule with a citation, not a tuning
constant, and its position is pinned by a law test.

| #   | Chevrons         | Position | Facing      | Aperture               | Exhaust                        |
| --- | ---------------- | -------- | ----------- | ---------------------- | ------------------------------ |
| 1   | 0                | -        | -           | `disc`                 | omnidirectional                |
| 2   | 2+, spread 60°+  | rim      | all inward  | `disc`                 | up                             |
| 3   | 2+, spread 60°+  | rim      | all outward | `annulus(1.0, 1.5)`    | outward plus small up          |
| 4   | 2+ opposed pairs | rim      | paired      | `annulus(0.85, 1.05)`  | up                             |
| 5   | 2+ opposed pairs | one arc  | paired      | `annulus(..., arcDeg)` | up                             |
| 6   | any              | center   | crossed     | `point(0,0)`           | up                             |
| 7   | 1                | rim      | inward      | `disc` biased opposite | up                             |
| 8   | 1                | center   | outward     | `sector` far side      | lateral outward                |
| 9   | 1                | mid      | outward     | `band` at mid radius   | lateral outward                |
| 10  | 2+ collinear     | any      | agreeing    | `disc`                 | lateral along facing, n scales |

Rows 2 and 3 carry R-19's fusion rule: two members complete a fence when they
span at least 60 degrees of azimuth, and an opposed pair (row 4) means two
direction classes, never two antipodal positions of the same sense.

`hardness` and `reach` grow with member count. Chevron size has no canon:
`[deferred, default: size scales hardness only, never geometry]`.

## R-10, R-11 — Create versus modify, and the world `[ruled]`

The world contains exactly three things: the spell's **own** manifestation, a
thin **ambient medium** of the seal's element seeded through the domain, and
the **substrate** (the paper). Create-class sigils emit into the `own`
population. Manipulate-only sigils (earth, wind) always emit into `ambient`.
Sigil class is a data-table column, not a code branch.

**R-11: "manifests nothing" is a look, not an absence.** A pull-only seal
manifests no element by law, but the product renders the ambient medium
visibly streaming inward. The renderer has no empty path and no ownership
boolean, which structurally kills the past "spell active but blank canvas"
bug.

## R-12 — Nesting `[deferred]`

Default: only the outermost complete ring compiles. Inner rings are recognized
and reported as unsimulated. The hook exists from day one: a score holds a
list of layers, always length 1 in v1. When built, nesting is **simultaneous**,
inner-as-modifier of the outer's element and aperture (the "in tandem" canon
reading wins over "inner activates first", because sequential composition
needs a second timeline).

## R-13 — Composition order `[ruled]`

The PDF's Type 1/2/3 precedence scheme is unnecessary. Each sign family
contributes to a **separate budget** and owns a different verb:

- column: engine (aim, dispersion, circulation)
- region: valve (aperture, exhaust)
- levitation: spring (hold)
- pull: ambient coupling (intake)
- convergence: lens (focus)
- orb: vessel `[deferred]`
- billowing, collection, float, crush, repetition: a verb each (R-24 to R-28)

Nothing overrides anything, so no precedence rule is needed. The term
"direction sign" is abolished: four families were being called directional
with four different meanings. Crush forcing whole-spell modify mode is
`[deferred, default: crush acts on the spell's own matter, R-27]`.

## R-14 — Unopposed convergence `[ruled]`

Convergence is not gated on opposition. `C` enters the aim exactly as R-05
states it, whether or not another sign cancels the flux that produced it.

A half-ring of inward columns is therefore a **steep diagonal geyser**, not a
ground-hugging surge: three signs spanning 180 degrees lift at 71.6 degrees,
nine at 60.8, and the continuous limit is `atan(pi/2)` = 57.5. A lone rim sign
is the shallow end of the same law at 45 degrees, and the `column-unbalanced`
preset, whose sign sits at radius 0.8, at 38.7.

This ratifies the standing choice in [`ground-truth.md`](ground-truth.md)
section 4 ("Kept as flux law **[agreed]**"), which weighed the alternative
clash-bookkeeping reading `V = S - |P|` and kept flux because Flame Shot's
column sits at `w = 0.6` to `0.75`, so a diagonally rising flame matches the
panel. The revisit trigger it attached, "if it feels wrong in the sim", is
discharged here: section 4 was uneasy about the _lone_ sign at 45 degrees, but
the arrangement this spec asked about is the half-ring, and a half-ring reads
as a geyser leaning off its open side rather than as a 45-degree compromise.

Sections 6 and 7 bind levitation and pull to whatever the column gets, so R-14
rules `hold.ts` and `intake.ts` too.

## R-15 — Cancelled ink `[ruled]`

Ink whose moments cancel **fires the bare shockwave and buys nothing with it**.

Section 3 fixes half of this already: the burst is "the default spend, not an
unconditional one", and the list of seals that suppress it is closed — pull-only
seals, and orb-bearing seals. Cancelled columns are budget-bearing column ink,
so the ring fires. With `A = P + C₊ẑ = 0` there is nothing to steer it, so it
fires isotropically.

R-15 adds the loudness: cancelled flux does **not** convert to impulse. At the
burst, a cancelling seal is indistinguishable from an unmarked ring.

The reason is that section 1 already spends the bare shockwave on a neighbouring
failure — a seal below the quality threshold "fizzles into the bare shockwave".
Cancelled ink is a second cause of the same outcome, and the caster learns one
reading for both. Scaling the burst by `S` instead would teach that
contradictory ink is rewarded, and it is not what the previous engine did: its
burst magnitude carried no `S` term at all.

The budget still survives on the plan, so the arrangement stays legible in a
plan text and to any later ruling.

## R-16 — The levitation rotor `[ruled]`

Tangential levitation circulation **spins without a grip**. `resolveHold`
returns a hold whenever `|Γ_lev|` clears the floor, with `grip` at zero, and the
hold track carries the spin.

Both source statements support it and neither gates spin on the grip. Section 6:
"`Γ_lev` exchanges angular momentum: held mass spins about the hover axis. A
levitation pinwheel is a **rotor**." Section 10 states the spin term as an
independent addend, not a factor inside `C_lev,+`. The previous implementation
nested spin inside the grip and its own preset called that a defect, so the dud
this engine inherited is that bug rather than that spec.

A gripless hold lifts nothing. The rotor is a flat tangential swirl at the rest
height, which is what the `hold` kernel already produces when its lift parameter
sits at the floor.

## R-17 — Inverted levitation `[ruled]`

`C_lev < 0` grips nothing, and that is the ruling: **a dud, named**.

Section 12.6 states the mechanism and then asks the only question that could
overturn it, "does canon ever show one?", and no attested case exists. The
column's inversion is ruled the other way (R-07: outward columns disperse) but
that reading is anchored in Snugstone's dispersal. Levitation has no such
anchor, so a press or a repulsor would be invented behavior rather than derived
behavior.

What R-17 changes is legibility. A gripless levitation seal now says which kind
it is: `levitation-inverted` where the convergence points outward, and
`levitation-inert` where the ink closed neither a grip nor a rotor. Before this
ruling both arrangements produced identical plans, identical tracks and one
shared note, so neither could be tested and neither could be told from the other
in a golden. Tangential ink no longer lands here at all — under R-16 it resolves
to a hold.

## R-18 — Drive versus grip `[ruled]`

**Drive wins while driven, grip wins on coast.** A hold captures a parcel only
once it has effectively arrived, so a live column passes through the grip and
only its spent parcels are caught.

R-13's separate budgets do not settle this, and never did. Under the field
engine they appeared to, because separate budgets fed one summed velocity field
and section 10's composition was literal addition, so "nothing overrides
anything" held for free. This engine deleted superposition: a parcel belongs to
one track and feels one kernel, and the only cross-track path is a positional
constraint. R-13 rules out precedence _between budgets_. It says nothing about
what a parcel does when two resolved primitives claim the same volume, and R-18
is that missing rule.

The resolution is the move R-08 makes for dispersion: a conflict with no spatial
answer gets a temporal one. `captureSpeed` is this ruling's constant rather than
a stopgap awaiting one.

**Amended 2026-12-05: a whirl is a drive too.** A column wins while driven
because it outruns the spring. A whirl turns in place and outruns nothing, so
once the flow became one sum again the spring wrung a held whirl onto the hover
locus as a spike. That was the library's held fire tornado. The pair now gives
back its draw on whatever a live whirl is turning. The whirl's wall says what it
turns, as `turning` on the flow's sample, and the hold term returns that share
of its spring once every term has been summed. Where nothing turns the sum is
what it was. As the turn winds down the grip takes the funnel in, which is the
coast this ruling already gave it.

## R-19 — Chevron fusion `[ruled]`

**Two agreeing radial chevrons complete a fence**, provided they span at least
60 degrees of azimuth. Fusion is collective, so a lone radially aligned chevron
stays a straight shutter.

This restores [`ground-truth.md`](ground-truth.md) section 5, which is tagged
`[agreed]` and states the rule directly: a radial ring is two or more radially
aligned chevrons of the same sense spread over at least 60 degrees of azimuth,
fusing into one curved fence. R-09's table discretized that to three members and
swapped the azimuth test for a widest-gap gate. R-19 puts both back. The wiki
demo panels all happen to use four chevrons, but they demonstrate rather than
state a minimum, so they bound nothing.

Completion is a threshold; **staging is not**. Section 5 keeps hardness
continuous in member count, and R-09's scalars keep that shape.

This is the one place the grammar admits a cliff, against R-09's general rule
that a class table has none. It is accepted because section 5 states the gate
outright rather than leaving it to be tuned, and because the alternative —
letting any two same-sense chevrons fuse however close together — makes a
shutter stack indistinguishable from a fence.

R-19 also repairs what hid the old threshold: opposed pairs were counted by
position alone, so two chevrons of the _same_ sense registered as a pair and
took the rim-pinch row, which made two outward chevrons exhaust upward instead
of into the moat. A pair is two direction classes, per section 5.

## R-20 — Fill to capacity `[ruled]`

A levitation seal **stops manifesting once the held mass reaches capacity**,
with `W_max ∝ η R² C_lev`. The visible spell is a fill transient and then a
suspended ball.

This is not a new ruling. Section 6 decided it on 2026-07-02, superseding an
earlier "continuously fed from the disk" reading, and it is absent from section
12's open register. Its constants are tagged tunable; its behavior is not. What
was open is mechanical: the ruled fill was implemented as a population-level
spawn throttle, and this engine's `Primitive` contract had no way to read a
population.

`Primitive` therefore gains a fourth member beside `spawn`, `velocity` and
`constrain`:

```ts
throttle?(params: PrimitiveParams, state: CastState): number;
```

It returns an emission multiplier derived from the live parcel list each step.
It never accumulates, so the fresh-versus-incremental bit-identity contract
survives: replaying to a timestamp recomputes the same gate from the same state.

Section 6's other half comes with it. The grip "sustains held magic (no
dissipation inside the blob)", so held parcels stop aging. Without that the ball
never reaches capacity on a long cast — it swells for about three seconds and
then evaporates, which is a worse failure than the breakage this question was
raised about.

## R-21 — The spun column `[ruled]`

**A strongly helical intake feeding a clash column spins the whole column into a
single vortex.** The plan consumes the jet and the intake and resolves one
whirl: the clash, the draw and the swirl pay its circulation, the vertical aim
and the `IntakeSpec` are gone, and a `spun-column` note says where they went.
One seal, one body — never a beam standing in discrete crawling inflow
branches.

Ruled 2026-08-25, on the library's fire tornado seal: inward columns ringed by
slanted pulls must read as one swirling conical body, not as parts.
[`ground-truth.md`](ground-truth.md) section 7 already reads the slanted pull as
helical inflow — canon's apple-plucking vortex — and a fire whirl is that same
coupling with the column present: ambient angular momentum organizing a driven
updraft into rotation. R-05's fold cannot see this, because pull is not column
ink and its twist never reaches `Gamma`; R-13's separate budgets are exactly why
the fusion has to be a ruling here rather than an accident of summation.

The gates keep the scope narrow. The inflow must actually feed the column
(`draw >= 0`), its swirl must clear the residue floor with a slant share that
makes the helix deliberate, and the clash must stand above its own floor. Two
neighbouring cases stay on the ruled jet-plus-intake reading rather than being
answered in passing: an outward helical push (it feeds nothing), and intake
swirl opposing circulation the columns drew themselves. Widening R-21 to either
is a new ruling.

A pull-only helix is untouched: with no clash there is no column to spin, so
Grasping Wind keeps its intake track and its hollow climbing eye (R-13,
`pull-vortex`).

**Amended 2026-12-05: the fusion takes the column whole.** The first reading
spent only the aim's height and kept whatever the columns leaned sideways. A
hand leaves a ring of columns unbalanced, and the library's own fire tornado
draws three of four, so that remainder was a third of the column. R-31 then
read it as an aim along the paper and threw fronts across the page out of a
seal that drew a whirl. A whirl stands where its inflow meets, and a lopsided
ring does not move that place, so the fused plan keeps no aim at all. The
`held-whirl` preset draws that ring and pins it.

## R-22 — Weave / Ribbon / Stretch `[canon effect, demonstration motion]`

**Canon effect.** Stretch softens solid material touching the seal so it can be
stretched. Richeh's Boulder Stretch Rope turns stone into a flexible ribbon. Its
seal has a central earth sigil enclosed by one Weave sign; one sign does not imply
two ribbon emitters. The anime's primer says Stretch is ineffective on liquids
and gases. Coil is a separate sign, so Weave alone does not imply automatic
coiling, braiding, targeting or binding.

Evidence checked on 2026-09-08:

- [Boulder Stretch Rope](https://witchhatatelier.telepedia.net/wiki/Boulder_Stretch_Rope)
  describes the seal and cites manga chapter 21 p4 and chapter 28 p11,19–20.
- [Crunchyroll's episode 12 recap](https://www.crunchyroll.com/news/features/2026/6/17/witch-hat-atelier-ep-12-recap)
  describes Richeh turning paving stones into a long ribbon to cross a gap.
- [Episode 11 primer transcription](https://witchhatatelier.telepedia.net/wiki/Writing/Translated_Texts#Primer_Book_6),
  Book 2 left page, 04:47, records the solids-only limitation. This is a community
  transcription of on-screen anime text.
- [Crystal Ribbon](https://witchhatatelier.telepedia.net/wiki/Crystal_Ribbon)
  describes softened, stretched crystal, while explicitly noting that the
  complete seal is not shown in the manga. The crystal+Weave combination here is
  an approximation of that effect, not a verified diagram.

**Simulator demonstration.** There is no general scene-object/contact system.
The modern renderer supplies one compact stone or crystal sample at the seal on
the strike, then shows an illustrative pull that stretches it into one continuous
band. The number of targets, pull direction, dimensions, timing and final pose
are demonstration choices. Inversion, repetition of the sign and position do not
invent extra strands or an unsupported directional law. Other families retain
their existing tracks and declared hold constraints.

The sample has a finite tracer population, seeded once. Its existing material
coordinates deform and its thickness decreases as it extends. It neither emits
new ribbons nor loses material through ordinary plume ageing. The final shape
persists through release; the whole preview fades on the existing one-shot
clock. That cleanup is not a claim that the solid disappears or that ending the
spell automatically hardens crystal. Under the mesh skin, flattened deposits
preserve the broad face inside the shared marching-cubes field. The wash
painter draws the ribbon's tracers as one band and does not yet show a broad
face. Classic remains frozen.

The compiler marks the stone and crystal demonstrations with `weave-solid-demo`.
R-23 adds explicitly imagined effects for non-solid sigils. Those extensions do
not alter this canon account or establish a general light+Weave spell.

## R-23 — Elemental Weave currents `[creative extension, user-authorized]`

The user explicitly requested invented, appropriate Weave behavior for non-solid
sigils on 2026-09-08. These effects are creative simulator extensions, including
water and air despite the canon limitation documented in R-22. Every such plan
carries `weave-imagined`, its text inspector says `creative-extension`, and the
simulator and lab both explain the effect with a “Creative extension” label.
They are not reconstructions of Light Tracer or other named canon spells.

| Sigil                 | Body                                                                 | Release                                       |
| --------------------- | -------------------------------------------------------------------- | --------------------------------------------- |
| Water                 | One liquid ribbon arches across the seal, with travelling ripples.   | Loses its support and falls back into a pool. |
| Fire                  | One tapered flame ribbon flickers upward with fast travelling bends. | Lifts, loosens and burns away.                |
| Wind / wind underfoot | One narrow current circles the seal as an open rising band.          | Scatters and dissipates.                      |
| Aeroform              | A broader, slower air band billows around the seal.                  | Loses its shape and disperses.                |
| Light                 | One upright luminous loop carries travelling pulses.                 | Fades in place by the end of release.         |

All share the original charge silence and one-shot clock. The strike opens the
current from the seal; the body remains animated for the whole cast. One evenly
sampled tracer population covers one continuous band, with moving geometry and
energy along it. On release, attachment fades and the element's own gravity,
buoyancy and turbulence resume. The solid sample remains on R-22's unchanged
path, retaining its shape. Count or placement of Weave signs never multiplies
these bands.

Profiles resolve from the plan into numeric geometry and motion parameters in
`score/tracks/weaveCurrents.ts`. Cells read those parameters, not sigil names.
The same shared tracer substrate and sheet deposits render every combination;
no second mesh or renderer is added. The orbit and pulse phases also drive their
audio motion. Classic remains frozen.

## R-24 to R-28: The five sign verbs `[creative extension, user-authorized]`

Five sign families once paid power into the strike and did nothing else:
billowing, collection, float, crush and repetition. Half the dictionary cast
the same thing. On 2026-12-01 the user asked for every sign to have an effect of
its own, invented from the dictionary's `sourceNotes` where canon is silent.
Each of the five now resolves to one number on the plan, under `verbs`, and the
score authors what that number asks for. They are simulator extensions and not
reconstructions of any named canon spell.

Four rules hold for all five.

- **None of them is a force pair, so none of them folds.** A verb is sized by
  the drawn length of its signs and by nothing else. One sign is about half of
  full strength and more ink saturates. Facing is ignored, the way the lens
  ignores it. Crush is the one exception (R-27).
- **A verb pays nothing into the strike and raises no column.** Its ink is its
  own budget (R-13). Collection is the one exception (R-25).
- **A verb beside other families adds to them.** Nothing overrides anything.
- **A verb with no ink authors nothing.** A seal that draws none carries
  `verbs none` and plays exactly as it did.

### R-24: Billowing raises a cloud

The dictionary: "Billowing is a non-directional sign that lets a spell produce a
fluffy cloud, described as comfortable to sit on."

**Billowing ink raises a bank and no column.** The bank hangs over the seal at
about one ring radius. It is lower and broader than any column, it turns over on
itself, and it drifts. It bears whatever matter is in it, so a bank of water or
stone hangs the way a bank of flame does. More ink makes it taller, broader and
thicker.

**A bank gathers, rains and comes down.** Wisps appear at the strike, scattered
wide and low, and gather into the bank. Once it has gathered it rains, in shafts
that wander under it, for as long as the body lasts. When the spell lets go
(R-38) its whole floor gives way and it comes down as one downpour.

Not built: a cloud a thing can sit on, collection converting material for it,
and billowing standing in for a sigil. The simulator has no scene objects.

### R-25: Collection rains matter in

The dictionary: "Collection gathers material from above and around the seal so
the spell can use it."

**Collection ink brings matter down onto the seal.** Its matter is born aloft, on
a dome above and around the seal. It comes inward and down, quickening as it
nears, and what arrives is kept as a mound on the seal for as long as the sign is
driven. What it gathers the spell spends, so collection's ink also pays the
strike. That is the only power any of the five pays.

The notes say collection is usually drawn open side inward and has not been
seen inverted. So no inverted reading is invented, and its facing is ignored.

### R-26: Float suspends

The dictionary: "Float is a non-directional sign that makes things float in
midair, apparently letting them ignore gravity."

**Float ink hangs matter weightless over the seal.** Everything in the air over
the seal weighs nothing. It is drawn into separate bodies that hang at heights
of their own, bob on beats of their own and turn slowly together. The paper
under them is kept clear, so nothing is left lying. Nothing is gripped and
nothing is thrown.

Float is not levitation. The dictionary once authored the float sign as
`levitation`, which made two float signs a levitation pair with a grip, a
capacity and a ceiling ([`ground-truth.md`](ground-truth.md) section 6). It now
authors `float`. A suspension publishes no constraint, so no coupling can
capture into it. The frozen classic style still reads the sign as levitation.

Not built: the notes say float usually levitates the object bearing the seal.
There is no such object here.

### R-27: Crush breaks, and inverted it reforms

The dictionary: "Crush is a semi-directional sign that breaks things apart. With
earth magic it disintegrates objects into tiny sand-like or powdered pieces;
inverted crush can reform powdered material into its original shape until the
spell ends."

**Crush ink raises a lump and breaks it, again and again.** A lump forms on the
seal and lifts off it whole. It is squeezed. It breaks, and the break looses the
bond its matter has to its kin, so even a row that clings scatters into grains.
The grains fall, and another lump forms. The cycle runs on R-02's body, so a
longer cast breaks more lumps.

**Drawn facing out of the seal, it reforms.** Inverted is read the way R-07
reads a fan: the family's own convergence is negative. An inverted crush raises
its lump once, never breaks it, and holds it until the release, which is "until
the spell ends". A crush drawn square to the seal faces neither way and keeps
the plain reading.

Still deferred: crush forcing whole-spell modify mode (R-13). The lump is the
spell's own matter.

### R-28: Repetition rewinds

The dictionary: "Repetition continually resets affected objects to a previous
state, effectively rewinding time for them."

**Repetition changes when and never what.** It authors no track. The cast's own
matter runs for most of a second, is wound back along the very paths it took,
and runs on from there, again and again. More ink winds further back each time
and never further than is remembered. While matter is wound back it grows
younger and nothing new is born. The world's own medium keeps its time (R-10).

Alone on a seal it shows nothing past the strike, because nothing is there to
rewind. The source later moved repetition from sign to sigil. The dictionary
still carries it as a sign, and this ruling follows the dictionary.

## R-29: The footprint `[ruled]`

R-05 folds the column family to four numbers. That is what makes three columns
one beam three times as strong, and it is also what made every layout raise the
same round column. On 2026-12-01 the user asked for the layout to shape the
form. The plan now keeps one more thing the fold threw away: the second moment
of the facings, as `footprint`, a `squeeze` from 0 to 1 and the line it acts
along.

**Signs squeeze the body along the line they push on.** Two columns driven at
each other squeeze it fully, and it stands as a wall across that line, the way
two opposed jets meet in a sheet. Three or more spread evenly press from every
side and leave it round.

- **It is a moment and never a count.** Doubling every sign changes nothing.
  Three signs and four raise the same round foot. No arrangement yields a second
  body or a counted number of arms.
- **One sign presses as hard as a pair.** This moment cannot tell a lone sign
  from two of half its length driven at each other, so a lone column is pressed
  into a blade across its own push. It still leans the way R-05 aims it. That
  follows from the line above and not from how a lone jet behaves.
- **Only trusted facings press** (R-06), and only the column family presses.
- **A squeezed column winds its own circulation.** A wall drawn with a slant
  turns about its axis and is wound back along its height, so it stands as a
  helix. The share of the circulation it winds equals its squeeze, and that
  share raises no whirl beside it. A round foot winds nothing and R-05's whirl
  is untouched.
- **A dispersion fan carries the squeeze.** The valve's exhaust and the designed
  default do not.

This is a simulator ruling argued from how opposed jets behave. No source
attests it.

## R-30: A gate that exhausts along the paper throws `[ruled]`

R-09's row 10 exhausts laterally along the chevrons' facing. An exhaust that
lies in the paper has no height to stand a column in, so everything it passed
used to pile up at the opening.

**Such a gate throws.** Bolts leave the opening one after another. Each flies
along the exhaust with a little loft, bears the matter in it, droops under that
matter's own weight and comes down out on the page or past its edge (R-32). A
longer cast throws more bolts (R-02), and extra aligned ink throws them faster
(R-09's reach). The opening keeps under a third of the feed as the gate's own
exhaust. A gate throws when nine tenths of its exhaust or more lies in the
paper.

## R-31: An aim with no height runs as fronts `[ruled]`

R-05's aim is the lean. Two columns that point the same way across the seal
leave an aim that lies in the paper, and a column cannot stand along the paper.

**A flat aim runs as fronts and raises no column.** Walls as broad as the seal
leave its upstream edge, cross it and run on over the page, one after another
for as long as the body lasts. A front bears what it carries and rolls its crest
forward over its foot. It loses height as it runs, so a front of a heavy row
leaves a wet track and breaks down into it. An aim is flat when the sine of its
elevation is under 0.2. A seal never raises both a column and fronts.

## R-32: The paper is the only floor `[ruled]`

R-30 and R-31 send matter off the seal, and the floor used to run on past the
paper. What a spell threw off its page landed on nothing and lay there in the
air.

**Past the page's edge there is nothing to land on.** The page is read off the
ring and the canvas it was drawn on, in ring radii from the ring's centre.
Matter that comes down past its edge falls on, thins out and is gone within half
a ring radius below the paper. Matter that lies on the paper and slides or
spreads off the edge falls the same way, so a moat or a wave pours off the page
it was drawn on. What has gone under the paper does not come back up.

The headless test tiers perform on an open page, which has no edge. The edge is
the stage's, and the look tier is where it shows.

## R-33 to R-43: Forms, endings and residue `[creative extension, user-authorized]`

On 2026-12-04 the user asked for the range to be widened four ways at once:
signs that combine into a third thing, a spectacle for signs that had none,
elements that act like materials, and casts that unfold and end. The eleven
rulings below are the answer. Canon shows none of these pairings and attests
none of these endings, so every one is a simulator extension. Where a sign is
involved the ruling quotes the dictionary `sourceNotes` it is argued from.

A **form** is what a seal's families make together that none of them makes
alone. Four rules hold for every form.

- **A form is named on the plan.** `forms` lists every one a seal's ink makes,
  in a fixed order, and the plan's text shows it. Nothing below the plan decides
  one.
- **A form stands in place of what its families would have authored apart.** It
  adds no budget. Each family's ink is still its own (R-13) and the form is
  sized from it.
- **A form is read off ink and never off a count.** Doubling every sign changes
  its strength and nothing else.
- **A seal that makes none plays as it did.** It carries `forms none`.

### R-33: Dispersion sprays

The dictionary: "Dispersion makes the magic of a seal pour or spread outward
instead of firing as a focused beam. The source notes compare it to a leaky
column effect, and both normal and inverted forms are seen with unclear
differences."

**Dispersion ink is thrown off the seal in arcs that come down over the page.**
A column stands its matter up as one body. A dispersion sign folds into
`(S, P, C, Gamma)` exactly as a column does (R-08), so the fold cannot tell the
two apart. What it throws can. The plan keeps three numbers under `spray`.

- **The ink sizes it.** One sign is about half of full strength.
- **The share is how much of a standing column it takes the place of.** It is
  dispersion's part of the column family's ink. A seal of dispersion signs alone
  stands no column at all.
- **The loft is which way the signs face.** Turned out of the seal they throw
  low and wide. Turned into it they throw nearly straight up. A sign with no
  trusted facing (R-06) throws halfway between.

The arcs leave a nozzle at the seal's centre, crowded on bearings that drift
round it, so a spray never has an even rim. Where an arc goes after the nozzle
is its row's own weight. One spray is a sprinkler under water, a sparkler under
fire and a hail of stones under earth.

The spray takes the place of the paper-hugging fan R-08 gave dispersion, which
read as a column that leaked. R-07's fan is unchanged for outward columns. The
loft is this simulator's reading of the "unclear differences" between the normal
and the inverted sign, and no source attests it.

### R-34: The lens makes a lance

The dictionary: "Convergence focuses a spell's magic down toward a single point.
It can also pack loose particles tightly enough to become somewhat rigid, as
with the compacted sand in Serpent's Bed of Sand."

**A standing column under the lens is a lance.** It is that single point drawn
out along the aim: a needle, thin and fast. A column's push runs out and its
head spreads, which is what makes it a body that stands. A lance has no reach.
It carries what rides it straight off the page (R-32), and thrust after thrust
runs up it, so a longer cast sends more of them (R-02). A thrust is a body. It
is broader than the needle, runs up it faster and keeps what it carries. A
stronger lens makes the needle thinner and faster and changes nothing else.

**A needle is seen from its foot.** Matter elsewhere takes a moment to show. A
lance has carried it off the page by then, so its matter shows as it is born.

**The lens alone is a lance straight up.** With nothing else on the seal the
lens focuses the seal's own default spend, which R-11 would otherwise raise as
a faint plume.

The lance stands in place of the aimed column. The lens is still R-13's number
and still stiffens everything else on the seal, which is the notes' second
sentence ([`ground-truth.md`](ground-truth.md) section 8). An aim with no
height under the lens still runs as fronts (R-31).

### R-35: A straight pull is a whirlpool

The dictionary: "Pull is a directional sign that draws matching matter, such as
water, air, or fire, toward the seal when its arrow portion points inward. If
angled, it likely adds a twisting pull; if inverted, it probably pushes matter
away."

**A pull that draws straight in winds the page's matter in flat and swallows it
at the seal.** Anything that drains to a point turns as it goes. Arms wind in
from a rim nearly two ring radii out, faster the nearer they come, and go down
an eye at the seal. When the spell lets go the pool runs faster and drains. It
is the world's matter and never the spell's own (R-10).

- **A pull is straight when the sine of its slant is 0.3 or less.** A slanted
  pull is the notes' twisting one and keeps R-13's intake, which climbs as a
  hollow vortex. A pull turned out of the seal pushes, and keeps the intake too.
- **The slant of the arrows picks which way it turns.** Arrows with no slant say
  nothing, so the cast picks from its own seed, and the same drawing always
  turns the same way.
- **Pull ink with no trusted facing still drains.** Canon's default pull is
  inward.
- **Nothing counts its arms.** The rim is fed unevenly and the flow winds that
  in. How many arms show is whatever the crowding happens to be, and it drifts.

### R-36: Billowing over a column is a thunderhead

**A bank drawn over a standing column stands on that column's crown.** Billowing
"lets a spell produce a fluffy cloud" (R-24), and with a column under it the
column is what the cloud is made from. The bank is a quarter broader than one
drawn alone and rains nearly twice as hard. It keeps three fifths of its own
feed, because the column fills it from below. It leans with the column it stands
on, and it gathers, rains and comes down the way R-24's bank does.

The seal has to stand a column of its own. A lance is not one (R-34), and
neither is a column whose ink is all dispersion's (R-33).

### R-37: A column erupts, falls and leaves a ring

**A standing column erupts past its height and settles back to it.** At the
strike it overshoots its own reach by about a fifth, and it stands at that reach
for the body.

**When the spell lets go, the column falls down its own axis and a ring runs out
from its foot.** It gives way at once, in the first seventh of the release, so
the ring has the release to run in. The ring is one crest. It takes what lies
inside it along over the page, thins as it runs, and pours off the page's edge
where it reaches one (R-32).

- **R-11's plume has no collapse.** It is too faint to fall. It coasts up and
  burns out where it rose.
- **A column a grip has caught has none either.** R-18 gives the coast to the
  grip, so what it caught hangs there.
- **What the ring carries is its row's answer.** Flame runs out and gutters.
  Water runs out as a wave. Stone is too heavy for the front to take up, so a
  stone column comes down as a heap where it stood, in a fall of dust (R-39).

### R-38: The spell lets go

**From the release on the spell lets go of its matter.** The plan's power is
spent at the release (R-01), so nothing new is born after it, and every kind
says in its own release beat what letting go does to it: a column falls (R-37),
a bank comes down (R-24), a pool drains (R-35), a ring of bodies opens (R-43).

**Set lattice shatters.** Crystal is the one row that sets, and set matter
neither falls nor fades, so a crystal cast used to end by vanishing. When the
spell lets go, its lattice breaks off piece by piece over the first three tenths
of the release, the first piece at once. Each piece is thrown out from the seal
on a bearing of its own and a little up, and it falls from there with a weight
it did not have while the spell held it.

**Nothing the spell made outlasts its afterglow.** A heap, a pool or a fire
still burning where it was rained down would otherwise lie there at full
strength and vanish with the cast's last frame. Through the afterglow all of the
spell's own matter thins together, and the last of it has gone before the cast
has.

- **Only the spell's own matter is let go.** The ambient medium is the world's
  and keeps its time (R-10).
- **What a levitation grip still holds the spell has not let go of.** R-18 gives
  the coast to the grip. Held lattice breaks when the grip itself loosens.
- **Nothing sets after the release.** Matter the spell has let go of does not
  freeze where it slows.
- **A woven band keeps its own ending.** R-22 and R-23 already say how each
  band ends. Its tracers neither age nor thin by this rule, and the band is
  laid thinner through the afterglow until nothing of it is drawn.

### R-39: Residue

**What matter leaves behind it is its element's.** There are two things: a stain
on the paper under where matter stood or lay, and a veil in the air of what
matter turns into when it is spent or comes down hard.

| Row                   | On the paper                                        | In the air                                |
| --------------------- | --------------------------------------------------- | ----------------------------------------- |
| fire                  | char, which glows for a moment after the flame goes | smoke, off a crown, where flame burns out |
| water                 | damp, which seeps a little past it and then dries   | mist, where it comes down hard            |
| earth                 | dust where it lay, which stays                      | more dust off a fall, hanging low         |
| crystal               | frost, which creeps out from where it stands        | glitter, where lattice breaks             |
| light                 | a lit mark that is gone in a moment                 | nothing                                   |
| wind, aeroform, inert | nothing                                             | nothing                                   |

- **No kind asks for it.** The substrate tells the residue what happened to a
  tracer: it ran out of life in flight, it came down hard, or it broke off. The
  row decides whether that leaves anything.
- **Residue pushes on nothing.** Nothing in the step reads it back, so it can
  never change where a cast goes, and a cast replays the same with it as without
  it.
- **Light lights the page.** Paint cannot add light to paper, so the paper a
  light does not reach lies in a soft shade for as long as the spell's own
  light shows. The shade is deepest beside the light and gone before the paper
  ends. It is the one mark light leaves that is not on the table above.
- **What is not drawn leaves nothing.** Matter marks the paper and lights the
  page as much as it is drawn. A woven band its cell is laying thin (R-22,
  R-23) stains and lights that much less, whatever its tracers say.
- **It goes with the cast.** Stain and veil thin through the afterglow, and a
  finished cast leaves the page as it found it.

Not built: marks that outlast a cast and build up on a page over several.

### R-40: Dispersion beside a column is a palm

**Dispersion drawn beside a standing column sprays from that column's crown.**
Dispersion makes a seal's magic "pour or spread outward" (R-33), and beside a
column it has that column to pour from. The spray leaves from four fifths of the
way up the column and keeps about a third of its loft. It has its height
already, so it arcs out and falls round the column like a crown of fronds.

The column stands on the share of the family's ink that is not dispersion's
(R-33). A bank or a crush on the same seal has already taken the pour, so a seal
that makes a thunderhead (R-36) or shrapnel (R-41) makes no palm.

### R-41: Crush with dispersion is shrapnel

**On one seal the pieces are what is poured.** Crush "breaks things apart"
(R-27) and dispersion makes a seal's magic "pour or spread outward" (R-33). The
lump breaks a quarter sooner in its cycle and its grains are thrown more than
twice as hard, out over the page. The seal authors no spray of its own.

An inverted crush reforms and breaks nothing (R-27), so it throws nothing, and
the dispersion beside it sprays as it would alone.

### R-42: A column in a straight pull is a waterspout

**A column standing in a drain is turned with it.** A straight pull turns as it
drains (R-35). The column's ink raises a spout in place of a tube: narrow at
the foot, no broader at its crown than a column, a quarter taller, and turning
the way the drain does. With no slant to say which way that is, the spout turns
one way and the drain turns with it.

The pool is still the world's matter and the spout is still the spell's own
(R-10).

### R-43: Float with collection is moons

**What is gathered and cannot fall goes round.** Float "makes things float in
midair" (R-26) and collection "gathers material from above and around the seal"
(R-25). Together they carry the seal's matter round it on one ring, about one
ring radius out and one up.

- **It appears as a ring and beads into bodies.** Matter appears all round the
  ring at the strike, already turning. In the first fifth of the body it is
  drawn along the ring into separate bodies. From then on the ring feeds its
  bodies and spends what strays into the gaps between them.
- **Nothing counts the bodies.** Where they stand is smooth noise on the circle
  of bearings, drawn from the cast's own seed. They come out three or four as a
  rule, uneven in size and unevenly apart, and they change slowly. The seal's
  fold never reaches them.
- **Let go, the ring opens and throws them.** The bodies are pushed outward as
  the ring opens, leave the way they were going, and come down round the seal or
  off its page (R-32).
- **A row that sets is not carried.** Lattice sets where it is born (R-38), so
  under crystal the ring fills in as a hanging crown, and shatters when the
  spell lets go.

The ring stands in place of R-26's suspension and R-25's rain. It is sized from
the two verbs' ink together and ignores facing, as both verbs do. Collection's
ink still pays the strike (R-25).

## R-44: A twisting pull keeps its eye clear `[creative extension, user-authorized]`

The dictionary: "Pull is a directional sign that draws matching matter, such as
water, air, or fire, toward the seal when its arrow portion points inward. If
angled, it likely adds a twisting pull; if inverted, it probably pushes matter
away."

**A seal whose pull twists raises no spray and no verb body over itself.** The
plan names it an `eye`. Dispersion's spray (R-33), billowing's bank (R-24),
collection's rain (R-25), float's suspension (R-26) and the moons the last two
make together (R-43) are held back. Everything else the seal draws plays as it
did: its strike, its column or its fronts, its whirl, its weave, its grip, and
the twisting pull itself.

Ruled 2026-12-07 by bake-off, on the library's wind Tornado. That seal draws
weave signs, a column and two pulls across the ring, with dispersion, billowing,
float and collection signs beside them. Its fold leaves a faint whirl. R-33,
R-24 and R-43 each gave the signs beside them a body of its own. The three stood
over the seal together and hid the turn the drawing is about. The owner was
shown the cast with those bodies and without them, and chose without. Canon
shows no seal like it, and the notes say only that an angled pull twists. So
this is a look and a simulator extension, as every form is.

- **The pull has to twist on purpose.** Its swirl is 0.55 or more, the floor
  R-21 asks of a helix, and the sine of its slant is above the 0.3 where R-35's
  straight pull ends. One short sign drawn across the ring is a hand's
  incidental twist and holds nothing back.
- **It may not be turned out of the seal.** A pull pushes when its outward part
  is more than 0.3 of its slant, and a push is no eye. The tolerance is there
  because no hand draws square across the ring. The Tornado's own pulls fold to
  a draw of -0.002.
- **There has to be a body to hold back.** A twisting pull alone is Grasping
  Wind and keeps R-13's intake as it was. `pull-vortex` is unmoved.
- **It reads the pull and never the whirl.** The Tornado's circulation is 0.283
  and the vortex track's dead band is 0.25. A gate on the whirl would hold
  bodies back or let them stand by the luck of the hand.
- **A pull that was spun into a whirl is no pull.** R-21 consumes the intake it
  fuses, so a fire whirl drawn with dispersion beside it still sprays.
- **What is held back still pays what it paid.** Collection's ink still pays
  the strike (R-25). Dispersion's ink keeps its share of the column family
  (R-33), so what stands beside it is fed no harder for the spray being gone,
  and no fan takes the spray's place.
- **A crush is not held back.** Its lump is raised on the seal and stands in the
  eye. With the spray held back there are no grains to pour, so a crush beside
  dispersion is a plain crush here and makes no shrapnel (R-41).
- **Repetition is not held back.** It raises no body of its own (R-28).

An eye stands in place of every form made of a body it holds back: the
thunderhead (R-36), the palm (R-40), shrapnel (R-41) and moons (R-43). A lance
is made of none of them and still stands. A waterspout needs a straight pull, so
no seal makes both. A grip beside an eye catches no spray, because there is
none to catch (R-13).

The `eye` preset pins it: a pinwheel of columns for a whirl, three pulls across
the ring, and two billowing signs whose bank never rises.

How aeroform is painted changed on the same bake-off. That half is ruled in
[`animation-volume.md`](animation-volume.md).

Not ruled: whether a twisting pull should also hold back a crush's lump. No
seal in the library draws one, so it stands.

## PDF defect register

The original design PDF's defects (A through M), each with its resolution:

| #   | Defect                                              | Resolution                                                                                                                                                                                                                                  |
| --- | --------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| A   | Animation section empty                             | This document.                                                                                                                                                                                                                              |
| B   | World mapping undefined                             | R-03, R-04.                                                                                                                                                                                                                                 |
| C   | Column vector math does not type-check              | R-05. Convergence is derived, never drawn.                                                                                                                                                                                                  |
| D   | Inverted column defined three conflicting ways      | R-07, R-08. One law, one timing switch.                                                                                                                                                                                                     |
| E   | Region is a picture with no legend                  | R-09.                                                                                                                                                                                                                                       |
| F   | Sigil-size contradiction                            | Sigil size sets `effectScale` only. Levitation's exception deferred.                                                                                                                                                                        |
| G   | Nesting sequential or simultaneous                  | R-12, default single layer.                                                                                                                                                                                                                 |
| H   | Composition order undefined                         | R-13, separate budgets.                                                                                                                                                                                                                     |
| I   | 14% sign coverage, crystal/aeriform unrepresentable | Every sign gets a table row, `unmodeled: true` yields a visible default. Looks key on sigil id, so crystal and aeroform get rows. R-24 to R-28 give the last five families a verb each. R-33 to R-43 give sign pairings forms of their own. |
| J   | Canon snapping blocked on a nonexistent library     | Seam exists, table ships empty.                                                                                                                                                                                                             |
| K   | Create-vs-modify has no simulation meaning          | R-10. Targeting signs (crosshair, diamond, window) deferred, default ignored.                                                                                                                                                               |
| L   | Linear versus non-linear processing                 | A two-pass fold (gather budgets, then resolve) over one layer.                                                                                                                                                                              |
| M   | Uncertainty markers in a build spec                 | Every statement here carries `[canon]`, `[ruled R-xx]`, or `[deferred]`.                                                                                                                                                                    |

## Open canon questions

All seven are ruled. They were raised here because this spec was written
treating [`ground-truth.md`](ground-truth.md) as unavailable; in fact it takes a
documented position on five of them, two with ruling dates. The register below
records where each landed and what actually decided it.

| Question               | Ruling | Outcome                            | Decided by                              |
| ---------------------- | ------ | ---------------------------------- | --------------------------------------- |
| Unopposed convergence  | R-14   | Flux law, ratified                 | section 4's standing `[agreed]` choice  |
| Cancelled ink          | R-15   | Bare shockwave, no impulse         | section 3 plus section 1's fizzle look  |
| Levitation rotor       | R-16   | Spins without a grip               | sections 6 and 10, against prior code   |
| Inverted levitation    | R-17   | Dud, named distinctly              | section 12.6; no attested case          |
| Column plus levitation | R-18   | Drive while driven, grip on coast  | authorial, in R-08's timing idiom       |
| Chevron fusion         | R-19   | Two members, spread 60°+           | section 5's `[agreed]` radial-ring rule |
| Fill to capacity       | R-20   | Real capacity, via a throttle hook | section 6's ruling of 2026-07-02        |

Three of these exposed defects rather than choices, and those are fixed with
their rulings: a hold declared no couplings at all on a pure levitation seal, so
the burst escaped the grip and sprayed section 6's skirt; opposed pairs were
counted by position without reading facing; and questions 3 and 4 produced
byte-identical artifacts, so neither could be tested.

Still deferred, and untouched by these rulings: nesting (R-12), crush forcing
modify mode (R-13, and R-27 does not settle it) and the orb vessel (R-13), chevron size and targeting signs (R-09,
defect K), and — upstream in ground-truth section 12 — the levitation hover
displacement sign (12.5), the sigil-size exception for levitation power (12.7,
defect F), and grasp discharge (12.8).
