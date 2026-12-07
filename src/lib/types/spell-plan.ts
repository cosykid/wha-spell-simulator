/**
 * @file SpellPlan — the Plan layer's output, and the only shape canon rulings
 * are written into. Specified in `docs/animation-redesign.md` section 2; the
 * rulings it carries are R-05 through R-13 in `docs/animation-spec.md`.
 *
 * Small, serializable and text-diffable on purpose: a plan text snapshot is the
 * cheap regression tier below PNG diffing. The redesign document writes 2D
 * vectors as `Vec2`; this repo already names that shape `Vector`.
 */

import type { Vec3, Vector } from './geometry.js';
import type { ElementId } from './dictionary.js';

/** R-10. Create-class sigils emit their own element; manipulate-only sigils move the ambient medium. */
export type PlanMode = 'create' | 'manipulate';

/**
 * The named motion primitives a plan may talk about. The Score layer types its
 * tracks on the same names, so a coupling stays readable across the seam.
 */
export type PlanPrimitive =
	| 'burst'
	| 'jet'
	| 'fan'
	| 'vortex'
	| 'hold'
	| 'intake'
	| 'vessel'
	| 'weave'
	| 'cloud'
	| 'gather'
	| 'float'
	| 'crumble'
	| 'volley'
	| 'wave'
	| 'spray'
	| 'lance'
	| 'whirlpool'
	| 'orbit';

/** R-09. Which part of the seal disc emits. Radii are in seal units. */
export type Aperture =
	| { kind: 'disc'; bias?: Vector }
	| { kind: 'annulus'; inner: number; outer: number; arcDeg?: number; bearingDeg?: number }
	| { kind: 'sector'; bearingDeg: number; halfAngleDeg: number; inner: number; outer: number }
	| { kind: 'band'; normal: Vector; offset: number; width: number }
	| { kind: 'point'; at: Vector };

/**
 * R-09. The region family's whole output: the valve. A plan spreads these four
 * fields flat so every one of them is visible in a text snapshot.
 *
 * `exhaust` is a direction in seal space. A rotationally symmetric aperture with
 * no in-plane component exhausts along its own outward normal, which is how the
 * all-outward moat (rule 3) says "radial" in a single vector.
 */
export interface Region {
	aperture: Aperture;
	exhaust: Vec3;
	/** 0..1, how strictly the aperture masks. Grows with member count. */
	hardness: number;
	/** 1 and up, how far the valve throws. Grows with member count. */
	reach: number;
}

/**
 * Where one contributing sign sat and which way it faced, in seal space. This is
 * the drawn arrangement the fold flattens away, kept so a later layer can give
 * three columns three beams instead of one averaged one.
 *
 * `facing` is the reading's in-plane unit `Vector` and not a `Vec3`, because a
 * drawn sign only ever has an in-plane facing; the out-of-plane component of a
 * plan is `aim.z`, which is the clash's output and belongs to no single sign. It
 * is zero where the reading did not trust the facing, so R-06 holds here as it
 * does in the fold: a sloppy sign contributes a position, not a direction.
 *
 * A site carries no length and no power. R-05 pays magnitude out of `budget` and
 * nothing else, and a weight here would be a second place to pay it from.
 */
export interface Site {
	at: Vector;
	facing: Vector;
}

/**
 * The two families whose drawn arrangement shapes form, each as its own list.
 * R-08 folds dispersion ink into the same `(S, P, C, Gamma)` aggregate as column
 * ink, so the fold cannot tell the two apart; the manifestation the dictionary
 * authored can, and it is the split the score needs, because the fan is
 * dispersion's track and the jet is the column's.
 *
 * The lists say what was drawn, never which scalar it ended up feeding. R-07
 * raises a fan out of outward column ink too, and that ink stays under `column`,
 * because a column is what the caster drew. Splitting on each sign's share of
 * the convergence sum instead would be a classification no ruling names.
 */
export interface PlanSites {
	column: Site[];
	dispersion: Site[];
}

/** R-13. The levitation family as a spring: where it grips and how hard. */
export interface HoldSpec {
	/** Hover locus in seal space; `z` is height above the seal plane. */
	at: Vec3;
	/**
	 * Grip strength, the levitation clash. Zero on a rotor: R-16 spins without a
	 * grip, so a hold may exist on the strength of its `spin` alone.
	 */
	grip: number;
	/** Torque about the hover axis; positive is counter-clockwise seen from +z. */
	spin: number;
	/** Levitation ink budget, kept separate from the column budget. */
	budget: number;
}

/** R-13. The pull family as the ambient coupling. */
export interface IntakeSpec {
	/** Pull ink budget, kept separate from the column budget. */
	budget: number;
	/** Radial draw: positive inhales, negative pushes the ambient medium away. */
	draw: number;
	/** Swirl about the seal axis; positive is counter-clockwise seen from +z. */
	swirl: number;
	/** Net lateral bias of the ambient stream. */
	lateral: Vector;
}

/** R-13. The orb family as a vessel. Deferred: always null in v1. */
export interface VesselSpec {
	at: Vec3;
	radius: number;
	/** Solid-body swirl of the contents. */
	stir: number;
}

export type FlowWeaveMaterial = 'water' | 'fire' | 'wind' | 'aeroform' | 'light';

/** R-22's solid samples and R-23's explicitly imagined elemental currents. */
export interface WeaveSpec {
	material: 'stone' | 'crystal' | FlowWeaveMaterial;
}

/**
 * A declared interaction between two primitives. Superposition used to make
 * these emergent and unpredictable; naming them puts them in a text golden.
 */
export interface Coupling {
	holder: PlanPrimitive;
	captures: PlanPrimitive[];
}

/**
 * What the plan had to say about the seal it resolved. Notes never change
 * behavior here; they are how a later layer (and a reviewer) sees which ruling
 * or open question shaped a plan.
 */
export type PlanNote =
	/** R-22: a supplied solid sample and an illustrative pull, not autonomous emission. */
	| 'weave-solid-demo'
	/** R-23: user-authorized creative extension, not a canon spell. */
	| 'weave-imagined'
	/** R-22: no supported solid target for this sigil. */
	| 'weave-needs-solid'
	/** Passed through from the reading: at least one sign's facing is not evidence (R-06). */
	| 'facing-untrusted'
	/** R-08: dispersion ink is present, so the body beat runs as a slow leak. */
	| 'dispersion-leak'
	/** Budget with no aim, no fan and no swirl. R-15: it fires the bare shockwave. */
	| 'inert-quadrupole'
	/** Levitation ink whose convergence points outward, so it grips nothing (R-17). */
	| 'levitation-inverted'
	/** Levitation ink with neither a grip nor a rotor to show for it (R-16, R-17). */
	| 'levitation-inert'
	/** Pull is the only budget-bearing family, so the seal manifests nothing of its own (R-11). */
	| 'intake-only'
	/** A helical intake spun the clash column into a single vortex, consuming both (R-21). */
	| 'spun-column'
	/** Chevrons in an arrangement R-09's table does not name; the default disc applies. */
	| 'region-unruled'
	/** A manifestation with no ruling yet. Its ink still pays into the budget (PDF defect I). */
	| `unmodeled-${string}`;

/**
 * R-24 to R-28. What the five verb families ask for, each as its own ink in
 * seal units and zero where none was drawn. `crush` is signed: negative is the
 * sign drawn inverted, which reforms what a crush breaks.
 */
export interface SignVerbs {
	/** R-24. Billowing: a rolling cloud bank. */
	billow: number;
	/** R-25. Collection: matter rained in from above and around. */
	gather: number;
	/** R-26. Float: matter hung weightless in the air. */
	float: number;
	/** R-27. Crush: matter broken to grains, or reformed where negative. */
	crush: number;
	/** R-28. Repetition: the seal's own matter rewound, again and again. */
	echo: number;
}

/**
 * R-33. What the dispersion signs throw. They fold into the column family
 * as columns do (R-08), so this is the one place their ink is told apart.
 */
export interface SpraySpec {
	/** Seal units of dispersion ink. */
	ink: number;
	/** 0..1, the share of the column family's ink that is dispersion's. One with no plain column. */
	share: number;
	/** 0 thrown flat along the paper to 1 thrown straight up, read off which way the signs face. */
	loft: number;
}

/**
 * The named things a plan's ink makes that no one family makes alone. A form
 * is a ruling: it says which tracks the score writes in place of the ones
 * each family would have written by itself. R-34 onward.
 */
export type PlanForm =
	/** R-34. The lens with a standing column, or with nothing else on the seal. */
	| 'lance'
	/** R-35. A pull that draws straight in. */
	| 'whirlpool'
	/** R-44. A twisting pull beside a spray or a verb's body: that body is held back. */
	| 'eye'
	/** R-36. Billowing over a standing column: a bank on the column's crown, which rains. */
	| 'thunderhead'
	/** R-40. Dispersion over a standing column: the spray is thrown from the column's crown. */
	| 'palm'
	/** R-41. Crush with dispersion: the lump's grains are what the seal throws. */
	| 'shrapnel'
	/** R-42. A straight pull under a standing column: the column is wound up as a spout. */
	| 'waterspout'
	/** R-43. Float with collection: matter kept aloft, going round as bodies. */
	| 'moons';

/**
 * R-29. The shape the column family's ink presses its body into: how hard it
 * is squeezed, 0 round to 1 a sheet, and the line it is squeezed along.
 */
export interface Footprint {
	squeeze: number;
	/** A unit line in the paper, written with `x` positive. */
	axis: Vector;
}

export interface SpellPlan {
	version: 1;
	/** Sigil id, not element: crystal is not earth. */
	sigil: string | null;
	element: ElementId | null;
	mode: PlanMode;
	/** R-05. In-plane lateral momentum plus the clash's vertical component. */
	aim: Vec3;
	/** R-05/R-07. The plane-hugging radial fan; positive only. */
	dispersion: number;
	/** R-05. Swirl about the seal axis; positive is counter-clockwise seen from +z. */
	circulation: number;
	/** R-05. The burst budget: column ink plus ink that only pays power (R-13). */
	budget: number;
	/**
	 * The ink behind `aim`, `dispersion` and `circulation`, as drawn. Count keeps
	 * paying magnitude through `budget` (R-05); sites only say where it sat.
	 */
	sites: PlanSites;
	/** R-29. How that ink's layout shapes the body it raises. */
	footprint: Footprint;
	/** R-24 to R-28. The verbs of the five families beside it. */
	verbs: SignVerbs;
	/** R-33. What the dispersion signs throw. Null with none drawn. */
	spray: SpraySpec | null;
	/** R-34 onward. What the families make together, sorted. Empty for most seals. */
	forms: PlanForm[];
	/** R-09. The four `Region` fields, spread flat so a text snapshot shows each one. */
	aperture: Aperture;
	exhaust: Vec3;
	hardness: number;
	reach: number;
	hold: HoldSpec | null;
	intake: IntakeSpec | null;
	vessel: VesselSpec | null;
	weave: WeaveSpec | null;
	/** R-13. The lens factor: 1 is no convergence ink, higher packs everything tighter. */
	focus: number;
	/** The drawing's overall precision, carried from the reading. */
	quality: number;
	/** The n-fold snap, carried from the reading. Null where the signs are not evenly spaced. */
	symmetry: number | null;
	couplings: Coupling[];
	notes: PlanNote[];
}
