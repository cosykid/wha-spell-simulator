/**
 * @file Deterministic value noise and curl for the CPU tracers. Hash-based,
 * and its only state is a memo of pure hashes, so a fresh replay and an
 * incremental one sample the identical field. Carried over from the approved
 * prototype digit for digit.
 */

function hash3(x: number, y: number, z: number): number {
	let h = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453;
	h -= Math.floor(h);
	return h;
}

/**
 * A number in 0..1 that belongs to three numbers and to nothing else. For a
 * choice that has to come out the same at every replay without a stream to
 * draw it from: which room of a suspension gathers, where a drop starts in.
 */
export function draw3(x: number, y: number, z: number): number {
	return hash3(x, y, z);
}

/**
 * The lattice hash is a pure function of three integers, and a cast's tracers
 * share a few hundred lattice points between them, so remembering each one
 * spares nearly every `Math.sin`. A slot holds whichever point last landed in
 * it and is checked against the full coordinate, so a remembered value is the
 * value `hash3` would compute again.
 */
const MEMO_SLOTS = 4096;
const memoAt = new Int32Array(MEMO_SLOTS * 3).fill(-0x80000000);
const memoValue = new Float64Array(MEMO_SLOTS);

function latticeHash(ix: number, iy: number, iz: number): number {
	const slot =
		(Math.imul(ix, 73856093) ^ Math.imul(iy, 19349663) ^ Math.imul(iz, 83492791)) &
		(MEMO_SLOTS - 1);
	const at = slot * 3;
	if (memoAt[at] === ix && memoAt[at + 1] === iy && memoAt[at + 2] === iz) {
		return memoValue[slot];
	}
	const value = hash3(ix, iy, iz);
	memoAt[at] = ix;
	memoAt[at + 1] = iy;
	memoAt[at + 2] = iz;
	memoValue[slot] = value;
	return value;
}

function fade(t: number): number {
	return t * t * t * (t * (t * 6 - 15) + 10);
}

/** Trilinear value noise in [-1, 1]. */
export function vnoise(x: number, y: number, z: number): number {
	const ix = Math.floor(x);
	const iy = Math.floor(y);
	const iz = Math.floor(z);
	const fx = fade(x - ix);
	const fy = fade(y - iy);
	const fz = fade(z - iz);
	const n000 = latticeHash(ix, iy, iz);
	const n100 = latticeHash(ix + 1, iy, iz);
	const n010 = latticeHash(ix, iy + 1, iz);
	const n110 = latticeHash(ix + 1, iy + 1, iz);
	const n001 = latticeHash(ix, iy, iz + 1);
	const n101 = latticeHash(ix + 1, iy, iz + 1);
	const n011 = latticeHash(ix, iy + 1, iz + 1);
	const n111 = latticeHash(ix + 1, iy + 1, iz + 1);
	const x00 = n000 + (n100 - n000) * fx;
	const x10 = n010 + (n110 - n010) * fx;
	const x01 = n001 + (n101 - n001) * fx;
	const x11 = n011 + (n111 - n011) * fx;
	return (
		(x00 + (x10 - x00) * fy + (x01 + (x11 - x01) * fy - (x00 + (x10 - x00) * fy)) * fz) * 2 - 1
	);
}

const E = 0.34;

function potX(x: number, y: number, z: number): number {
	return vnoise(x, y, z);
}
function potY(x: number, y: number, z: number): number {
	return vnoise(x + 41.7, y + 41.7, z + 41.7);
}
function potZ(x: number, y: number, z: number): number {
	return vnoise(x - 27.3, y - 27.3, z - 27.3);
}

/**
 * Curl of a noise potential into `out`: divergence-free, so the flow folds
 * instead of spraying. Forward differences without the divide, so one
 * turbulence gain means one thing everywhere it is read.
 */
export function curl(
	x: number,
	y: number,
	z: number,
	out: { x: number; y: number; z: number }
): void {
	const x0 = potX(x, y, z);
	const y0 = potY(x, y, z);
	const z0 = potZ(x, y, z);
	const zdy = potZ(x, y + E, z) - z0;
	const ydz = potY(x, y, z + E) - y0;
	const xdz = potX(x, y, z + E) - x0;
	const zdx = potZ(x + E, y, z) - z0;
	const ydx = potY(x + E, y, z) - y0;
	const xdy = potX(x, y + E, z) - x0;
	out.x = zdy - ydz;
	out.y = xdz - zdx;
	out.z = ydx - xdy;
}

/** The smoothstep both halves of the boundary math share. */
export function smooth01(t: number): number {
	const v = t < 0 ? 0 : t > 1 ? 1 : t;
	return v * v * (3 - 2 * v);
}

const WANDER = {
	/** How much slower the second axis runs than the first. Off one, so the path never closes. */
	crossPace: 1.37,
	/** How many of its own turns each axis takes to swell and fade once. */
	swellX: 3.1,
	swellY: 2.3,
	/** The least an axis reaches, and how much further it reaches at its fullest. */
	least: 0.65,
	more: 0.35
} as const;

/**
 * A point that wanders the unit square and does not circle it: two paces that
 * never line up, each swelling and fading on a third. `seeds` are four phases,
 * and `phase` is the only clock.
 *
 * @example
 * wander((Math.PI * 2 * tSec) / periodS, seeds, lean);
 */
export function wander(
	phase: number,
	seeds: readonly number[],
	out: { x: number; y: number }
): void {
	out.x =
		Math.sin(phase + seeds[0]) *
		(WANDER.least + WANDER.more * Math.sin(phase / WANDER.swellX + seeds[2]));
	out.y =
		Math.sin(phase / WANDER.crossPace + seeds[1]) *
		(WANDER.least + WANDER.more * Math.sin(phase / WANDER.swellY + seeds[3]));
}
