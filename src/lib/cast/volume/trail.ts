/**
 * @file Where each tracer has been: a short history of every seat's path,
 * sampled on a stride. The painter draws its brush strokes along it, so a
 * stroke bends the way the matter really went.
 *
 * Nothing in the simulation reads it. It is sampled by step count alone, so a
 * fresh replay and an incremental one remember the same path.
 *
 * @example
 * const trail = new Trail(capacity);
 * trail.seed(i, x, y, z);
 * trail.advance(pos, alive);
 * trail.at(i, pos, 0.1, out, 0);
 */

import { STEP_S } from './tuning.js';

export const TRAIL = {
	/** Samples kept per seat. */
	samples: 8,
	/** Steps between two samples. */
	stride: 5
} as const;

const STRIDE_S = TRAIL.stride * STEP_S;

/** Seconds of path every seat remembers at the least. */
export const TRAIL_SPAN_S = (TRAIL.samples - 1) * STRIDE_S;

export class Trail {
	readonly #points: Float32Array;
	readonly #capacity: number;
	/** The ring slot holding the latest sample. */
	#newest = 0;
	#stepsSinceSample = 0;

	constructor(capacity: number) {
		this.#capacity = capacity;
		this.#points = new Float32Array(capacity * TRAIL.samples * 3);
	}

	reset(): void {
		this.#newest = 0;
		this.#stepsSinceSample = 0;
	}

	/** A newborn has been nowhere but its birth site. */
	seed(i: number, x: number, y: number, z: number): void {
		const base = i * TRAIL.samples * 3;
		for (let k = 0; k < TRAIL.samples; k += 1) {
			this.#points[base + k * 3] = x;
			this.#points[base + k * 3 + 1] = y;
			this.#points[base + k * 3 + 2] = z;
		}
	}

	/** One step has passed. Every few, each live seat's place is written down. */
	advance(pos: Float32Array, alive: Uint8Array): void {
		this.#stepsSinceSample += 1;
		if (this.#stepsSinceSample < TRAIL.stride) return;
		this.#stepsSinceSample = 0;
		this.#newest = (this.#newest + 1) % TRAIL.samples;
		for (let i = 0; i < this.#capacity; i += 1) {
			if (!alive[i]) continue;
			const slot = (i * TRAIL.samples + this.#newest) * 3;
			this.#points[slot] = pos[i * 3];
			this.#points[slot + 1] = pos[i * 3 + 1];
			this.#points[slot + 2] = pos[i * 3 + 2];
		}
	}

	/**
	 * Writes where seat `i` was `ageS` seconds ago into `out` at `offset`. `pos`
	 * is the population's live positions, which is where the path ends.
	 */
	at(i: number, pos: Float32Array, ageS: number, out: Float32Array, offset: number): void {
		const points = this.#points;
		const newestAge = this.#stepsSinceSample * STEP_S;
		let ax: number;
		let ay: number;
		let az: number;
		let older: number;
		let share: number;
		if (ageS <= newestAge) {
			ax = pos[i * 3];
			ay = pos[i * 3 + 1];
			az = pos[i * 3 + 2];
			older = 0;
			share = newestAge > 0 ? ageS / newestAge : 0;
		} else {
			const back = Math.min((ageS - newestAge) / STRIDE_S, TRAIL.samples - 1);
			const whole = Math.min(Math.floor(back), TRAIL.samples - 2);
			const from = this.#slot(i, whole);
			ax = points[from];
			ay = points[from + 1];
			az = points[from + 2];
			older = whole + 1;
			share = back - whole;
		}
		const to = this.#slot(i, older);
		out[offset] = ax + (points[to] - ax) * share;
		out[offset + 1] = ay + (points[to + 1] - ay) * share;
		out[offset + 2] = az + (points[to + 2] - az) * share;
	}

	/** Where the sample `back` samples before the newest sits in the ring. */
	#slot(i: number, back: number): number {
		const ring = (this.#newest - back + TRAIL.samples) % TRAIL.samples;
		return (i * TRAIL.samples + ring) * 3;
	}
}
