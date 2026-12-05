/**
 * @file Spikes: how a row that sets where it stops grows. Lattice does not
 * flow, so a habit that bends a path means nothing to it. Its matter leaves
 * the mouth along a few straight lines, stops along them and sets, and each
 * line is a spike from its foot to wherever its fastest growth reached.
 *
 * A cluster starts as a spire or two and sprouts the rest as it fills, and
 * every spike lengthens for as long as it is fed. So a growth is never the
 * same shape twice in a row and never a finished one until the feed stops.
 *
 * @example
 * const k = spikeFor(row.facets, grown, rng());
 * spikeDirection(row.facets, k, phase, ux, uy, uz, out);
 */

export const SPIKES = {
	/** Spikes a cluster has before it has grown at all. */
	first: 2,
	/** Share of its full length a spike reaches before the cluster has grown at all. */
	growFloor: 0.4,
	/** Radians the outermost spike leans off the line the matter was sent along. */
	tiltMost: 1.05,
	/** Radians between one spike's bearing and the next. The golden angle, so no two line up. */
	bearingStep: 2.399963,
	/** How strongly growth crowds toward a spike's foot. Higher tapers it to a finer point. */
	taper: 1.8
} as const;

/** Which spike a birth joins: one of those that have sprouted by the time `grown` is this far, 0..1. */
export function spikeFor(facets: number, grown: number, unit: number): number {
	const sprouted = Math.min(facets, SPIKES.first + Math.floor(grown * (facets - SPIKES.first + 1)));
	return Math.min(sprouted - 1, Math.floor(unit * sprouted));
}

/** Share of its full length a spike reaches at this much growth. */
export function spikeReach(grown: number): number {
	return SPIKES.growFloor + (1 - SPIKES.growFloor) * Math.min(1, grown);
}

/**
 * The unit direction of spike `k` about the unit direction matter was sent
 * in, into `out`. The first spike runs straight along it and each later one
 * leans further off, on a bearing of its own.
 */
export function spikeDirection(
	facets: number,
	k: number,
	phase: number,
	dx: number,
	dy: number,
	dz: number,
	out: { x: number; y: number; z: number }
): void {
	const tilt = facets > 1 ? SPIKES.tiltMost * Math.sqrt(k / (facets - 1)) : 0;
	const bearing = phase + k * SPIKES.bearingStep;
	// Two directions square to the send, from whichever world axis is least along it.
	const upright = Math.abs(dz) > 0.9;
	const rx = upright ? 1 : 0;
	const rz = upright ? 0 : 1;
	let ax = dy * rz;
	let ay = dz * rx - dx * rz;
	let az = -dy * rx;
	const size = Math.hypot(ax, ay, az) || 1;
	ax /= size;
	ay /= size;
	az /= size;
	const bx = dy * az - dz * ay;
	const by = dz * ax - dx * az;
	const bz = dx * ay - dy * ax;
	const lean = Math.sin(tilt);
	const cos = Math.cos(bearing) * lean;
	const sin = Math.sin(bearing) * lean;
	const along = Math.cos(tilt);
	out.x = dx * along + ax * cos + bx * sin;
	out.y = dy * along + ay * cos + by * sin;
	out.z = dz * along + az * cos + bz * sin;
}
