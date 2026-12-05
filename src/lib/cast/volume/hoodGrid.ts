/**
 * @file The hashed grid a neighbourhood sorts its tracers into, and what a
 * slot in it holds.
 *
 * Every member's live state is packed side by side, so a pass walks one set
 * of arrays whichever population a tracer came from. A bucket may hold
 * tracers of more than one cell, and each tracer keeps its own cell's key so
 * a pass can tell the ones that belong from the ones a collision put there.
 */

/** A tracer's settled state. Zero is airborne. */
export const LANDED = 1;
/** Set in the air where it stopped: crystal's lattice. It neither spreads nor heaps. */
export const FROZEN = 2;
/** A slot that holds no live tracer, in a grid's `state`. */
export const OUT = -1;

/** Buckets in the hash. A collision only adds candidates the distance test rejects. */
export const GRID_BUCKETS = 8192;
export const NO_TRACER = -1;

export function bucketOf(ix: number, iy: number, iz: number): number {
	const h = Math.imul(ix, 73856093) ^ Math.imul(iy, 19349663) ^ Math.imul(iz, 83492791);
	return (h >>> 0) & (GRID_BUCKETS - 1);
}

/** Bits of a cell's key each axis takes. Ten is 512 cells either side of the seal, far past any cast. */
const KEY_BITS = 10;
const KEY_MASK = (1 << KEY_BITS) - 1;
const KEY_HALF = 1 << (KEY_BITS - 1);

/** One cell as one number, so a tracer a bucket holds by collision is told from one that belongs. */
export function cellKey(ix: number, iy: number, iz: number): number {
	return (
		((ix + KEY_HALF) & KEY_MASK) |
		(((iy + KEY_HALF) & KEY_MASK) << KEY_BITS) |
		(((iz + KEY_HALF) & KEY_MASK) << (2 * KEY_BITS))
	);
}

/** A cell, then the half of its neighbours that come after it: every pair of cells is met once. */
export const AHEAD: number[] = [0, 0, 0];
for (let dz = -1; dz <= 1; dz += 1) {
	for (let dy = -1; dy <= 1; dy += 1) {
		for (let dx = -1; dx <= 1; dx += 1) {
			if (dz > 0 || (dz === 0 && (dy > 0 || (dy === 0 && dx > 0)))) AHEAD.push(dx, dy, dz);
		}
	}
}

/** Every member's tracers as one pass reads them. */
export interface HoodGrid {
	/** The first tracer in each bucket, and the one after each tracer in its own. */
	readonly head: Int32Array;
	readonly next: Int32Array;
	readonly pos: Float32Array;
	readonly vel: Float32Array;
	readonly fade: Float32Array;
	/** `OUT`, zero for airborne, `LANDED` or `FROZEN`. */
	readonly state: Int8Array;
	/** Each tracer's own cell, as `cellKey` packs it. */
	readonly cell: Int32Array;
}

export function createHoodGrid(capacity: number): HoodGrid {
	return {
		head: new Int32Array(GRID_BUCKETS),
		next: new Int32Array(capacity),
		pos: new Float32Array(capacity * 3),
		vel: new Float32Array(capacity * 3),
		fade: new Float32Array(capacity),
		state: new Int8Array(capacity),
		cell: new Int32Array(capacity)
	};
}
