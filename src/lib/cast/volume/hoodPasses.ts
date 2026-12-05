/**
 * @file The two passes over a gathered neighbourhood: what airborne kin do to
 * each other, and how crowded the landed matter lies.
 *
 * Two airborne kin are met once and each is given what the other does to it.
 * The pass is most of what a dense cast costs, and meeting every pair from
 * both ends was half of it. So its sums are symmetric by construction, and
 * anything only one of a pair feels belongs in the settling that follows.
 *
 * Landed matter is counted where it lies and not where its heap draws it. A
 * crowd counted at its drawn height thins toward the top of anything tall, so
 * a heap could never keep a point.
 */

import { AHEAD, bucketOf, cellKey, LANDED, NO_TRACER, type HoodGrid } from './hoodGrid.js';
import { EXCLUDED, HEAP, KIN } from './tuning.js';

/** What a pass adds up for each tracer before it is settled into the public arrays. */
export const SUMS = 11;
export const PUSH = 0;
export const MEAN = 3;
export const TOWARD = 6;
export const MASS = 9;
export const MOVING = 10;

/** Every pair of airborne kin, met once, with what each does to the other added to both. */
export function meetAirborne(
	grid: HoodGrid,
	sum: Float64Array,
	crowd: Uint16Array,
	total: number,
	focus: number
): void {
	const { head, next, pos, vel, fade, state, cell } = grid;
	const inv = 1 / EXCLUDED.cell;
	// Focus packs against the excluded volume by shrinking it, never by
	// removing it: section 8 raises density toward the incompressible limit.
	const roomRadius = EXCLUDED.radius / Math.cbrt(Math.max(1, focus));
	const roomRadius2 = roomRadius * roomRadius;
	const kinRadius2 = KIN.radius * KIN.radius;
	const passing2 = KIN.passing * KIN.passing;
	const passed2 = KIN.passed * KIN.passed;
	for (let i = 0; i < total; i += 1) {
		if (state[i] !== 0) continue;
		const x = pos[i * 3];
		const y = pos[i * 3 + 1];
		const z = pos[i * 3 + 2];
		const vx = vel[i * 3];
		const vy = vel[i * 3 + 1];
		const vz = vel[i * 3 + 2];
		const wi = fade[i];
		const cx = Math.floor(x * inv);
		const cy = Math.floor(y * inv);
		const cz = Math.floor(z * inv);
		const mine = i * SUMS;
		for (let c = 0; c < AHEAD.length; c += 3) {
			const nx = cx + AHEAD[c];
			const ny = cy + AHEAD[c + 1];
			const nz = cz + AHEAD[c + 2];
			const wanted = cellKey(nx, ny, nz);
			// In its own cell a tracer meets only those after it, or the pair would be met twice.
			const after = c === 0 ? i : -1;
			for (let j = head[bucketOf(nx, ny, nz)]; j !== NO_TRACER; j = next[j]) {
				if (j <= after || state[j] !== 0 || cell[j] !== wanted) continue;
				const ox = x - pos[j * 3];
				const oy = y - pos[j * 3 + 1];
				const oz = z - pos[j * 3 + 2];
				const d2 = ox * ox + oy * oy + oz * oz;
				if (d2 >= kinRadius2) continue;
				const theirs = j * SUMS;
				const wj = fade[j];
				crowd[i] += 1;
				crowd[j] += 1;
				if (d2 < roomRadius2 && d2 > 1e-8) {
					const d = Math.sqrt(d2);
					const s = (EXCLUDED.strength * (1 - d / roomRadius)) / d;
					sum[mine + PUSH] += ox * s * wj;
					sum[mine + PUSH + 1] += oy * s * wj;
					sum[mine + PUSH + 2] += oz * s * wj;
					sum[theirs + PUSH] -= ox * s * wi;
					sum[theirs + PUSH + 1] -= oy * s * wi;
					sum[theirs + PUSH + 2] -= oz * s * wi;
				}
				// Kin that pass each other fast are two streams, and
				// neither takes up the other's motion.
				const rx = vel[j * 3] - vx;
				const ry = vel[j * 3 + 1] - vy;
				const rz = vel[j * 3 + 2] - vz;
				const past = (rx * rx + ry * ry + rz * rz - passing2) / (passed2 - passing2);
				const along = past <= 0 ? 1 : past >= 1 ? 0 : 1 - past * past * (3 - 2 * past);
				sum[mine + MEAN] += vel[j * 3] * along * wj;
				sum[mine + MEAN + 1] += vel[j * 3 + 1] * along * wj;
				sum[mine + MEAN + 2] += vel[j * 3 + 2] * along * wj;
				sum[mine + MOVING] += along * wj;
				sum[theirs + MEAN] += vx * along * wi;
				sum[theirs + MEAN + 1] += vy * along * wi;
				sum[theirs + MEAN + 2] += vz * along * wi;
				sum[theirs + MOVING] += along * wi;
				sum[mine + TOWARD] -= ox * wj;
				sum[mine + TOWARD + 1] -= oy * wj;
				sum[mine + TOWARD + 2] -= oz * wj;
				sum[mine + MASS] += wj;
				sum[theirs + TOWARD] += ox * wi;
				sum[theirs + TOWARD + 1] += oy * wi;
				sum[theirs + TOWARD + 2] += oz * wi;
				sum[theirs + MASS] += wi;
			}
		}
	}
}

/**
 * How many landed tracers lie round each landed one, on the paper. A heap is
 * as tall as it gets at `HEAP.crowd`, so the count stops there.
 */
export function countLanded(grid: HoodGrid, crowd: Uint16Array, total: number): void {
	const { head, next, pos, state, cell } = grid;
	const inv = 1 / EXCLUDED.cell;
	const heapRadius2 = HEAP.radius * HEAP.radius;
	for (let i = 0; i < total; i += 1) {
		if (state[i] !== LANDED) continue;
		const x = pos[i * 3];
		const y = pos[i * 3 + 1];
		const cx = Math.floor(x * inv);
		const cy = Math.floor(y * inv);
		let count = 0;
		for (let dy = -1; dy <= 1 && count < HEAP.crowd; dy += 1) {
			for (let dx = -1; dx <= 1 && count < HEAP.crowd; dx += 1) {
				const wanted = cellKey(cx + dx, cy + dy, 0);
				let j = head[bucketOf(cx + dx, cy + dy, 0)];
				for (; j !== NO_TRACER && count < HEAP.crowd; j = next[j]) {
					if (j === i || state[j] !== LANDED || cell[j] !== wanted) continue;
					const ox = x - pos[j * 3];
					const oy = y - pos[j * 3 + 1];
					if (ox * ox + oy * oy < heapRadius2) count += 1;
				}
			}
		}
		crowd[i] = count;
	}
}
