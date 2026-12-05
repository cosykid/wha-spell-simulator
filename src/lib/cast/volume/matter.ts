/**
 * @file The matter laws: what one tracer does in one step, in each of its
 * states. Every tracer of every track obeys these and nothing else, which is
 * what makes a cast one body.
 *
 * There are three laws because there are three states. Matter in the air
 * flies: the spell's flow pulls it along, the air drags it back, and its
 * element decides the rest. Matter on the paper slides. Matter that has set
 * stays. A fourth function is the neighbours' say, shared by a whole group.
 * Two more are a flight's ends: the launch a birth leaves its mouth with, and
 * what the floor does to matter that comes down on it.
 *
 * The flight law is two pulls and a sum. Where the spell holds matter it takes
 * up the flow at its element's `follow`. Everywhere, the air slows it at its
 * `drag`. Light matter is carried and heavy matter is thrown, and that one
 * ratio is most of why fire and water never look alike in the same spell.
 */

import { smooth01 } from './noise.js';
import { SPIKES, spikeDirection, spikeFor, spikeReach } from './spikes.js';
import type { MotionSpec, PoolSpec } from './elements.js';
import type { Emitter } from './emitter.js';
import type { Neighbourhood } from './neighbourhood.js';
import type { Unrest } from './unrest.js';
import type { FieldSample } from '../field/field.js';

/** One tracer, loaded out of its arrays for the length of a step. */
export interface Parcel {
	x: number;
	y: number;
	z: number;
	vx: number;
	vy: number;
	vz: number;
}

/** What a flying tracer brings to the law beside the field sample. */
export interface Flight {
	/** The churn at this tracer, as the curl noise last gave it. */
	curlX: number;
	curlY: number;
	curlZ: number;
	/** 0..1 through its life. Young matter is hot and old matter churns. */
	age: number;
	/** The emitter's multipliers on weight and churn. One unless a weave is letting go. */
	weight: number;
	churn: number;
	/** 1 once the spell has let go of its matter and 0 before. A row's `shed` weighs by it. */
	shed: number;
	/** The sideways push of its element's unrest where this tracer flies (`unrest.ts`). */
	bendX: number;
	bendY: number;
}

export const MATTER = {
	/** How much more old matter churns than young. A crown turns over and a foot does not. */
	churnYoung: 0.55,
	churnAged: 0.9,
	/** Share of the churn that acts vertically, so a body billows more than it bounces. */
	churnRise: 0.7,
	/** The feed below which a melting row starts to lose its body. */
	meltFed: 0.25,
	/** Seal units over which a settled spread runs out before its edge. */
	spreadSoft: 0.35,
	/** Share of the updraft a tracer lifted off the paper leaves with. */
	liftoffShare: 0.5
} as const;

/** Matter in the air: carried by the flow, slowed by the air, moved by its own nature. */
export function fly(
	parcel: Parcel,
	sample: FieldSample,
	spec: MotionSpec,
	flight: Flight,
	dt: number
): void {
	const pull = spec.follow * sample.hold;
	const rate = pull + spec.drag;
	const carried = (pull / rate) * spec.haste;
	const stir =
		spec.churn *
		flight.churn *
		(1 - sample.calm) *
		(MATTER.churnYoung + MATTER.churnAged * flight.age);
	const k = 1 - Math.exp(-rate * dt);
	parcel.vx += (sample.ux * carried + flight.curlX * stir - parcel.vx) * k;
	parcel.vy += (sample.uy * carried + flight.curlY * stir - parcel.vy) * k;
	parcel.vz += (sample.uz * carried + flight.curlZ * stir * MATTER.churnRise - parcel.vz) * k;

	// Weight and heat, by whatever share a levitation pair leaves of them. The
	// pair bears what has arrived and not what is still driven past it (R-18),
	// so a column thrown through a grip arcs over and is caught on its way back.
	const heat = Math.pow(1 - flight.age, 1.15);
	const leaving = parcel.vx * sample.awayX + parcel.vy * sample.awayY + parcel.vz * sample.awayZ;
	const weigh = (1 - sample.lift * (1 - smooth01(leaving - 1))) * flight.weight;
	// The spell has not let go of what a grip still holds (R-38 under R-18).
	const shed = spec.shed * flight.shed * (1 - sample.grip);
	parcel.vx += sample.ax * dt;
	parcel.vy += sample.ay * dt;
	parcel.vz += (sample.az + (spec.buoyancy * heat - spec.gravity) * weigh - shed) * dt;

	// The whip. A coherent form quiets it the way it quiets the churn, so a
	// wall that matter rides and a ball a grip holds bend less than a plume.
	const bent = (1 - sample.calm) * dt;
	parcel.vx += flight.bendX * bent;
	parcel.vy += flight.bendY * bent;
}

/**
 * Matter on the paper: a puddle spreads, a mound holds, and the flow over the
 * paper carries either by as much as its row slides. Returns whether an
 * updraft took it back into the air.
 */
export function slide(
	parcel: Parcel,
	sample: FieldSample,
	spec: MotionSpec,
	pool: PoolSpec,
	dt: number
): boolean {
	const rho = Math.hypot(parcel.x, parcel.y);
	if (rho > 1e-4) {
		// The spread runs out at the pool's edge, or a long fed cast grows its
		// puddle to the grid walls and the skin clips it flat.
		const spread = pool.spread * smooth01((pool.edge - rho) / MATTER.spreadSoft) * dt;
		parcel.vx += (parcel.x / rho) * spread;
		parcel.vy += (parcel.y / rho) * spread;
	}
	const k = 1 - Math.exp(-spec.follow * sample.hold * pool.slide * dt);
	parcel.vx += (sample.ux * spec.haste - parcel.vx) * k;
	parcel.vy += (sample.uy * spec.haste - parcel.vy) * k;
	const keep = Math.exp(-pool.dragXY * dt);
	parcel.vx *= keep;
	parcel.vy *= keep;
	const updraft = sample.uz * sample.hold;
	if (updraft > pool.liftoff) {
		parcel.vz = updraft * MATTER.liftoffShare;
		return true;
	}
	parcel.vz = 0;
	return false;
}

/**
 * The neighbours' say, as one impulse on the churn stride: the crowd's push
 * (section 8's excluded volume), the element's cohesion toward its kin, and a
 * relaxation toward their motion that is the element's viscosity plus the
 * rigidity of focused magic. `bonded` is the share of that bond the spell has
 * left whole, 0..1. Broken matter still takes up room.
 */
export function crowd(
	parcel: Parcel,
	hood: Neighbourhood,
	at: number,
	spec: MotionSpec,
	rigidity: number,
	impulse: number,
	bonded: number
): void {
	const cling = spec.cohesion * bonded;
	parcel.vx += (hood.push[at * 3] + hood.toward[at * 3] * cling) * impulse;
	parcel.vy += (hood.push[at * 3 + 1] + hood.toward[at * 3 + 1] * cling) * impulse;
	parcel.vz += (hood.push[at * 3 + 2] + hood.toward[at * 3 + 2] * cling) * impulse;
	const bond = (spec.viscosity + rigidity) * bonded;
	if (bond > 0 && hood.crowd[at] > 0) {
		const k = Math.min(1, bond * impulse);
		parcel.vx += (hood.mean[at * 3] - parcel.vx) * k;
		parcel.vy += (hood.mean[at * 3 + 1] - parcel.vy) * k;
		parcel.vz += (hood.mean[at * 3 + 2] - parcel.vz) * k;
	}
}

/** How much of its body a tracer keeps where the spell feeds it this little. */
export function bodyKept(spec: MotionSpec, fed: number): number {
	return spec.melt > 0 ? 1 - spec.melt * (1 - smooth01(fed / MATTER.meltFed)) : 1;
}

/** How fast a flying tracer ages: faster unfed, slower kept, and faster again where the spell spends it. */
export function ageRate(spec: MotionSpec, sample: FieldSample): number {
	return (1 + spec.starve * (1 - sample.fed)) * (1 - sample.keep) + sample.spend;
}

/** R-38. The share of the afterglow by which the last of what a spell made has gone. */
const GONE_BY = 0.9;

/**
 * R-38. The share of itself the spell's matter has given up this far through
 * the afterglow. It rises to all of it, so what lies on the paper or is still
 * kept in the air thins out with the cast and nothing is left to vanish at
 * its end.
 */
export function spentBy(afterglow: number): number {
	return smooth01(afterglow / GONE_BY);
}

/** R-38. How set matter comes apart when the spell lets go of it. */
export const SHATTER = {
	/** Share of the release over which a lattice's pieces break off, the first at once. */
	spread: 0.3,
	/** Share of its row's full throw the slowest piece leaves at. */
	slowest: 0.25,
	/** How far off the line out from the seal a piece may be thrown, as a share of its speed. */
	scatter: 0.7,
	/** Share of its speed a piece is thrown up with at most. */
	up: 0.8,
	/** How firmly a levitation pair has to grip lattice for none of it to break. */
	held: 0.35
} as const;

/** How far the spell must have let go before the piece in this seat breaks off. `place` is 0..1. */
export function breaksAt(place: number): number {
	return SHATTER.spread * place;
}

/**
 * Whether that piece breaks now, where a levitation pair grips by `grip`.
 * R-18 gives the coast to the grip, so what a grip holds the spell has not
 * let go of. It breaks when the grip itself loosens.
 */
export function breaksNow(letGo: number, place: number, grip: number): boolean {
	return letGo * (1 - smooth01(grip / SHATTER.held)) > breaksAt(place);
}

/**
 * A piece of set matter breaking off: thrown out from the seal, on a bearing
 * of its own and a little up, at up to `speed`. It is in flight from here.
 */
export function breakOff(parcel: Parcel, speed: number, rng: () => number): void {
	const rho = Math.hypot(parcel.x, parcel.y);
	const bearing = rng() * Math.PI * 2;
	const outX = rho > 1e-3 ? parcel.x / rho : 0;
	const outY = rho > 1e-3 ? parcel.y / rho : 0;
	const thrown = speed * (SHATTER.slowest + (1 - SHATTER.slowest) * rng());
	parcel.vx = (outX + SHATTER.scatter * Math.cos(bearing)) * thrown;
	parcel.vy = (outY + SHATTER.scatter * Math.sin(bearing)) * thrown;
	parcel.vz = thrown * SHATTER.up * rng();
}

/** Seal units per second below which a bounce is a landing. */
const LANDING_SPEED = 0.16;
/** Seal units per second a landing has to arrive at to splash. A hop's own landing is under it. */
const SPLASH_SPEED = 1.1;

/**
 * A birth's first velocity, written into `parcel`: the flow where it is born,
 * by its element's own launch, leaning across it by the element's spray and by
 * wherever its unrest has swung the throw. `restless` is the share of that
 * unrest its channel shows. A faceted row is not thrown at all: it grows
 * along the spikes of its habit (`spikes.ts`), turned by `facetPhase` and as
 * far along as its channel has `grown`, 0..1.
 */
export function launch(
	parcel: Parcel,
	sample: FieldSample,
	spec: MotionSpec,
	emitter: Emitter,
	unrest: Unrest | null,
	restless: number,
	facetPhase: number,
	grown: number,
	rng: () => number
): void {
	const drive = Math.hypot(sample.ux, sample.uy, sample.uz);
	const heave = unrest ? 1 + unrest.spec.heave * unrest.swell * restless : 1;
	if (spec.facets > 0) {
		growAlongSpike(parcel, sample, spec, emitter, drive * heave, facetPhase, grown, rng);
		return;
	}
	const thrown =
		emitter.throw *
		spec.haste *
		heave *
		(spec.launchLo + rng() * (spec.launchHi - spec.launchLo)) *
		Math.max(0, 1 + emitter.scatter * (rng() * 2 - 1));
	const lean = drive * emitter.throw * spec.spray * (0.2 + 0.8 * rng());
	const swing = unrest ? drive * emitter.throw * unrest.spec.swing * restless : 0;
	const bearing = rng() * Math.PI * 2;
	parcel.vx = sample.ux * thrown + Math.cos(bearing) * lean + (unrest?.leanX ?? 0) * swing;
	parcel.vy = sample.uy * thrown + Math.sin(bearing) * lean + (unrest?.leanY ?? 0) * swing;
	parcel.vz = sample.uz * thrown;
}

const spike = { x: 0, y: 0, z: 0 };

/**
 * A faceted row's first velocity: along one spike of its habit, at a speed
 * that says how far up the spike this birth will stop. Slow growth is common
 * and fast growth rare, so a spike is thick at its foot and comes to a point.
 */
function growAlongSpike(
	parcel: Parcel,
	sample: FieldSample,
	spec: MotionSpec,
	emitter: Emitter,
	drive: number,
	facetPhase: number,
	grown: number,
	rng: () => number
): void {
	if (drive < 1e-6) {
		parcel.vx = parcel.vy = parcel.vz = 0;
		return;
	}
	const k = spikeFor(spec.facets, grown, rng());
	spikeDirection(
		spec.facets,
		k,
		facetPhase,
		sample.ux / drive,
		sample.uy / drive,
		sample.uz / drive,
		spike
	);
	const far = Math.pow(rng(), SPIKES.taper);
	const speed =
		drive *
		emitter.throw *
		spec.haste *
		spikeReach(grown) *
		(spec.launchLo + far * (spec.launchHi - spec.launchLo));
	// The spray is what keeps a spike from being a wire: a little off its line.
	const off = speed * spec.spray;
	parcel.vx = spike.x * speed + (rng() - 0.5) * off;
	parcel.vy = spike.y * speed + (rng() - 0.5) * off;
	parcel.vz = spike.z * speed + (rng() - 0.5) * off;
}

/**
 * The floor, for the rows whose matter stays. A parcel coming down loses most
 * of its impact on the bounce. What comes down hard also hops, out from where
 * it fell and on no bearing in particular, which is a splash and a fountain's
 * skirt. Returns true once the bounce is too slow to leave the paper.
 */
export function touchDown(parcel: Parcel, pool: PoolSpec, rng: () => number): boolean {
	const impact = -parcel.vz;
	const splashed = pool.splash > 0 && impact > SPLASH_SPEED ? pool.splash * rng() : 0;
	parcel.vz = impact * (pool.bounce + splashed);
	if (splashed > 0) {
		const bearing = rng() * Math.PI * 2;
		parcel.vx += Math.cos(bearing) * splashed * impact;
		parcel.vy += Math.sin(bearing) * splashed * impact;
	}
	if (parcel.vz >= LANDING_SPEED) return false;
	parcel.vz = 0;
	return true;
}
