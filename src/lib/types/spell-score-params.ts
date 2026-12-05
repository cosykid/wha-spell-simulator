/**
 * @file What each primitive kind is parameterized by: one `...Params` per
 * kind, and `PrimitiveParams`, the map a `Track` reads its own from. The
 * rulings they cite are in `docs/animation-spec.md`.
 *
 * Params are plain numbers and unit vectors in seal space. A track builder in
 * `cast/score/tracks/` writes them from the plan and a cell reads them, so
 * nothing here is a behavior.
 */

import type { Vec3, Vector } from './geometry.js';

/**
 * R-05. The aimed column. The aim vector _is_ the lean: `axis` is where the long
 * sign points, never where it sits, so no separate lean term exists to invert.
 */
export interface JetParams {
	/** Unit, seal space. The beam axis, through the seal center. */
	axis: Vec3;
	/** Seal units per second at the nozzle. */
	speed: number;
	/** Seal units from the axis where the beam is still at half strength. */
	footprint: number;
	/** How hard the beam drafts surrounding parcels onto its own axis. */
	converge: number;
	/** Seal units along the axis where the beam has spent half its push. */
	reach: number;
	/** R-29. 0 round to 1 a sheet: how hard the ink's layout squeezes the beam. */
	squeeze: number;
	/** R-29. The unit line in the paper the beam is squeezed along. */
	squeezeAxis: Vector;
	/** R-29. Radians per second a squeezed beam turns at, winding it into a helix. */
	spin: number;
}

/** R-07. Plane-hugging radial dispersion, and the swirl a routed vessel stirs into it. */
export interface FanParams {
	/** Seal units per second. Negative draws inward. */
	speed: number;
	/** Tangential rate; positive is counter-clockwise seen from +z. */
	swirl: number;
	/** Seal units per second out of the paper. Small: the fan hugs the plane. */
	rise: number;
	/** Radius where the radial push peaks, so the seal center is not a singularity. */
	core: number;
	/** Seal units above the paper the fan is allowed to climb to. */
	ceiling: number;
	/** R-29. 0 an even pour to 1 a pour along one line, and that line. */
	squeeze: number;
	squeezeAxis: Vector;
}

/**
 * The strike-beat impulse every cast opens with: a front thrown off the aperture.
 *
 * No track carries the seal's fold or its drawn sites. Count pays magnitude
 * through the plan's budget (R-05) and symmetry in a seal is syntax, so a
 * performer that repeated itself around the seal would be reading anatomy into
 * grammar. R-15 needs the same thing of the burst in particular: a cancelling
 * seal has to be indistinguishable from an unmarked ring.
 */
export interface BurstParams {
	/** Seal units per second at the ring's birth. */
	speed: number;
	/** Seal units per second out of the paper. */
	rise: number;
	/** Seal units where the impulse has spent half its speed. */
	reach: number;
	/** Fraction of the impulse still pushing one second in. */
	persistence: number;
}

/**
 * R-05's circulation as a Rankine cell, salvaged from `vortex.ts` on branch
 * `tc-field-canvas-rework`: a funnel that spins solid-body inside its core and
 * as `1/r` outside it, with a secondary cell (floor inflow, wall updraft, crown
 * spill) so matter cycles through the whirl instead of orbiting a flat stir.
 */
export interface VortexParams {
	/** Tangential rate on the funnel wall; positive is counter-clockwise from +z. */
	spin: number;
	/** Seal units: the core radius at the foot. Inside it the eye stays hollow. */
	footRadius: number;
	/** Seal units: the core radius at the crown, so the funnel flares as it climbs. */
	crownRadius: number;
	/** Seal units the crown stands at. Past it the swirl fades and parcels spill. */
	height: number;
	/** Seal units per second up the funnel wall. */
	updraft: number;
	/** Seal units per second the floor boundary layer feeds toward the foot. */
	feed: number;
	/** Seal units per second the crown sheds out and down, closing the cell. */
	spill: number;
}

/**
 * R-13's spring: levitation as a hover ceiling with a settle. The ceiling curve
 * is the deleted field engine's `buoyancy` case moved into a kernel.
 */
export interface HoldParams {
	/** The hover locus in seal space; `z` is the ceiling the held mass parks at. */
	at: Vec3;
	/** Seal units per second of lift below that ceiling. */
	lift: number;
	/** Per second: how hard displaced parcels are drawn back onto the hover axis. */
	gather: number;
	/** Seal units of blob the mass churns in. Inside it the gather is off. */
	radius: number;
	/** Tangential rate about the hover axis; positive is counter-clockwise from +z. */
	spin: number;
	/** Radians per second of the slow bob the settled mass keeps, amplitude `radius`. */
	bobRate: number;
	/** Fastest a parcel may move and still count as arrived (R-18). */
	captureSpeed: number;
	/**
	 * R-20: parcels the ball may hold before the seal stops manifesting, section
	 * 6's `W_max`. Zero on a rotor, which grips nothing and so never fills.
	 */
	capacity: number;
}

/** R-13's ambient coupling: the pull family drawing the ambient medium in. */
export interface IntakeParams {
	/** Seal units per second inward. Negative pushes the medium away: one signed kernel. */
	draw: number;
	/** Tangential rate; positive is counter-clockwise from +z. A swirled draw is helical inflow. */
	swirl: number;
	/** Seal units per second the stream is dragged along `lateral`. */
	drift: number;
	/** Unit, in-plane: which way that drag runs. */
	lateral: Vector;
	/** Radius where the draw peaks, so arriving matter pools instead of spiking. */
	pool: number;
	/**
	 * Seal units of hollow the twist holds open at the center, so a slanted pull
	 * reads as canon's vortex. Zero for a straight pull, which pools instead.
	 */
	eye: number;
	/** Seal units per second the swirl pumps up the seal axis. */
	rise: number;
	/** Seal units above the paper the stream may climb to. */
	ceiling: number;
}

/**
 * R-10 and R-11's thin ambient medium: the world every cast happens in, and the
 * one track R-01 gives the charge beat.
 */
export interface ShimmerParams {
	/** Seal units per second a young parcel draws toward the seal. */
	drift: number;
	/** Seconds over which that draw settles into a hover. */
	settleS: number;
	/** Seal units per second of the idle curl the settled medium keeps. */
	wander: number;
	/** Seal units above the paper the medium hovers around. */
	ceiling: number;
}

/** Geometry and motion for R-23's flowing band, independent of its pigment. */
export interface WeaveCurrentParams {
	path: 'arch' | 'stream' | 'orbit' | 'loop';
	height: number;
	span: number;
	waves: number;
	wave: number;
	speed: number;
	taper: number;
	pulse: number;
	releaseWeight: number;
	releaseTurbulence: number;
	releaseFade: number;
}

/** R-22's solid deformation, or R-23's creative current when `current` is present. */
export interface WeaveParams {
	length: number;
	width: number;
	stretchMs: number;
	materialCount: number;
	current?: WeaveCurrentParams;
}

/** R-24. Billowing's cloud: a bank that hangs over the seal and rolls. */
export interface CloudParams {
	/** Seal units above the paper the bank's middle hangs at. */
	height: number;
	/** Seal units from its own centre to its edge, and from its middle to its top. */
	radius: number;
	thick: number;
	/** Seal units per second the bank turns over at. */
	roll: number;
	/** Seal space, in the paper. What the bank hangs over: the seal, or a column's crown. */
	over: Vector;
	/** 0..1, how hard it rains once it has gathered. */
	rain: number;
	/** 0..1, the share of its own feed the bank keeps. Less where something under it feeds it. */
	feed: number;
}

/** R-25. Collection's rain: matter drawn in from above and around onto the seal. */
export interface GatherParams {
	/** Seal units from the seal the matter comes in from. */
	radius: number;
	/** Seal units per second at the end of its fall. */
	speed: number;
	/** Seal units across the mound it arrives into. */
	mound: number;
}

/** R-26. Float's suspension: matter hung weightless through the air over the seal. */
export interface FloatParams {
	/** Seal units from the seal axis, and above the paper, the suspension fills. */
	radius: number;
	height: number;
	/** Radians per second the whole suspension turns at. */
	turn: number;
}

/** R-27. Crush's cycle: a lump raised, broken to grains and let fall. */
export interface CrumbleParams {
	/** Seal units above the paper the lump is raised to, and across it. */
	height: number;
	size: number;
	/** Milliseconds from one break to the next. */
	periodMs: number;
	/** Seal units per second the grains are thrown at. */
	shatter: number;
	/** The sign drawn inverted: grains fuse into a lump that is never broken. */
	reform: boolean;
}

/** R-30. A lateral gate's shots: bolts thrown one after another off the seal. */
export interface VolleyParams {
	/** Unit, seal space. The way a bolt leaves. */
	axis: Vec3;
	/** Seal units per second along the paper. */
	speed: number;
	/** Seal units across a bolt. */
	size: number;
	/** Milliseconds from one bolt to the next. */
	periodMs: number;
}

/** R-31. A flat aim's waves: fronts that cross the seal and run on off it. */
export interface WaveParams {
	/** Unit line in the paper the fronts run along. */
	heading: Vector;
	/** Seal units per second. */
	speed: number;
	/** Seal units to either side of the heading a front spans, and its height. */
	breadth: number;
	crest: number;
	/** Milliseconds from one front to the next. */
	periodMs: number;
}

/** R-33. Dispersion's spray: matter thrown off a nozzle in arcs that come down over the page. */
export interface SprayParams {
	/** Seal space. Where the nozzle stands: on the seal, or on the crown of the column under it. */
	root: Vec3;
	/** Seal units per second an arc leaves at. */
	speed: number;
	/** Sines of the lowest and the highest elevation an arc leaves at. */
	loftLo: number;
	loftHi: number;
}

/** R-34. The lens with a column to focus, or with nothing but itself: a needle that leaves the page. */
export interface LanceParams {
	/** Unit, seal space. The way the needle runs. */
	axis: Vec3;
	/** Seal units per second along it. */
	speed: number;
	/** Seal units from its axis to its edge. */
	width: number;
	/** Milliseconds from one thrust up it to the next. */
	periodMs: number;
}

/** R-43. Float with collection: matter kept aloft on a ring, going round the seal as bodies. */
export interface OrbitParams {
	/** Seal units from the seal's axis to the ring, and above the paper. */
	radius: number;
	height: number;
	/** Seal units across a body. */
	tube: number;
	/** Radians per second the ring turns. Positive is counter-clockwise from +z. */
	rate: number;
}

/** R-35. A straight pull's whirlpool: the page's matter wound in flat and swallowed at the seal. */
export interface WhirlpoolParams {
	/** The way it turns: 1 counter-clockwise from +z, -1 clockwise, 0 for the cast to choose. */
	sense: number;
	/** Seal units per second inward at the rim, and around it there. */
	draw: number;
	turn: number;
	/** Seal units from the seal the pool reaches, and the radius of the eye that swallows it. */
	rim: number;
	eye: number;
}

/**
 * Params by kind. `vessel` is R-13's deferred orb and maps to `never`, so a
 * track of the one unbuilt kind cannot be constructed until its params land.
 */
export interface PrimitiveParams {
	weave: WeaveParams;
	burst: BurstParams;
	jet: JetParams;
	fan: FanParams;
	vortex: VortexParams;
	hold: HoldParams;
	intake: IntakeParams;
	shimmer: ShimmerParams;
	cloud: CloudParams;
	gather: GatherParams;
	float: FloatParams;
	crumble: CrumbleParams;
	volley: VolleyParams;
	wave: WaveParams;
	spray: SprayParams;
	lance: LanceParams;
	whirlpool: WhirlpoolParams;
	orbit: OrbitParams;
	vessel: never;
}
