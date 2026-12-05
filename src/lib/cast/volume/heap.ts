/**
 * @file The heap: how high landed matter stands above the paper.
 *
 * Where the landed crowd is dense a row stands its own `heap` thickness, so a
 * mound has height and a puddle has next to none. A push up through a mound
 * stands it taller, and it does not rise as one pillar. Stone heaved from
 * below comes up in teeth: a scatter of spires, each on a place of its own
 * and each to a height of its own, that grow as matter lands on them, thrust
 * up for as long as the push lasts and slump back into the mound when it lets
 * go.
 *
 * The teeth are a scatter and never a count. Where they stand is drawn per
 * cast, so no two heaves raise the same crown.
 *
 * @example
 * nz += (heapTop(pool, dense, push, seat, x, y, salt) - nz) * heapGain(dt);
 */

import { draw3 } from './noise.js';
import type { PoolSpec } from './elements.js';

export const TEETH = {
	/** Seal units between one tooth and the next, about. */
	pitch: 0.22,
	/** Share of that pitch a tooth's foot reaches from its point. */
	foot: 0.6,
	/** Share of the tallest tooth's height the shortest still reaches. */
	least: 0.35,
	/** How much of the stood height a tooth's point reaches. Over one, so a crown outgrows the pillar it replaced. */
	point: 1.9,
	/** Share of the stood height the rubble between teeth keeps. */
	rubble: 0.12
} as const;

/** How fast a landed tracer rises onto its heap, per second. */
const HEAP_RATE = 5;

/** A tracer's own share of the height a stood heap gains, 0..1 and fixed by its seat. */
export function placeIn(seat: number): number {
	return (seat * 0.6180339887) % 1;
}

/** Share of the way a landed tracer closes on its heap's height in one step. */
export function heapGain(dt: number): number {
	return Math.min(1, HEAP_RATE * dt);
}

/**
 * How tall a stood heap is at one place on the paper, as a share of its plain
 * stood height: a tooth's point where one stands, the rubble between them
 * everywhere else. `salt` is the cast's own, so the crown is its own too.
 */
export function toothAt(x: number, y: number, salt: number): number {
	const gx = x / TEETH.pitch;
	const gy = y / TEETH.pitch;
	const ix = Math.floor(gx);
	const iy = Math.floor(gy);
	let tallest = 0;
	for (let cx = ix - 1; cx <= ix + 1; cx += 1) {
		for (let cy = iy - 1; cy <= iy + 1; cy += 1) {
			const away = Math.hypot(gx - cx - draw3(cx, cy, salt), gy - cy - draw3(cx, cy, salt + 1.7));
			if (away >= TEETH.foot) continue;
			const height = TEETH.least + (1 - TEETH.least) * draw3(cx, cy, salt + 3.1);
			tallest = Math.max(tallest, height * (1 - away / TEETH.foot));
		}
	}
	return TEETH.rubble + (TEETH.point - TEETH.rubble) * tallest;
}

/**
 * The height a landed tracer stands at. `dense` is how crowded the landed
 * mass lying round it is, 0..1, and `push` the updraft under it in seal units
 * per second. Each tracer keeps its own place in the height of the heap it is
 * part of, so a heap is filled from the paper up and not a shell.
 */
export function heapTop(
	pool: PoolSpec,
	dense: number,
	push: number,
	seat: number,
	x: number,
	y: number,
	salt: number
): number {
	const stood = push > 0 ? pool.stand * push * toothAt(x, y, salt) : 0;
	return pool.floorZ + pool.heap * dense * placeIn(seat) * (1 + stood);
}
