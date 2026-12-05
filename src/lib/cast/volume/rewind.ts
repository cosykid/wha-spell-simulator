/**
 * @file R-28's rewind: the path every seat took, kept so it can be gone back
 * along. Repetition ink resets what a seal emits to where it was a moment
 * ago, again and again. So the cast runs, is wound back along the very paths
 * its matter took, and runs on from there.
 *
 * It is the trail's long cousin. The trail is a few samples for the painter
 * and nothing in the simulation reads it. This is most of a second of path,
 * and the substrate walks it backward.
 *
 * It is sampled and walked by step count alone, so a fresh replay and an
 * incremental one rewind to the same places.
 *
 * @example
 * if (isRewinding(echo, step)) memory.unwind(pos, vel, alive);
 * else memory.record(pos, alive);
 */

import { STEP_S } from './tuning.js';

export const REWIND = {
	/** Steps between two remembered places. */
	stride: 2,
	/** Places remembered per seat. */
	samples: 64,
	/** Seconds the cast runs between two rewinds. */
	runS: 0.85,
	/** Seconds a rewind lasts with the least ink and with the most, and the ink that is halfway. */
	backLeastS: 0.16,
	backMostS: 0.42,
	halfInk: 0.5,
	/** How many times faster than it aged matter grows young again. One place back a step is two. */
	youth: 2
} as const;

const RUN_STEPS = Math.round(REWIND.runS / STEP_S);

/** Steps one rewind lasts for this much repetition ink. Never more than is remembered. */
function backSteps(echo: number): number {
	const share = echo / (echo + REWIND.halfInk);
	const seconds = REWIND.backLeastS + (REWIND.backMostS - REWIND.backLeastS) * share;
	return Math.min(REWIND.samples - 2, Math.round(seconds / STEP_S));
}

/** Whether step number `step` of a cast is wound back, for this much repetition ink. */
export function isRewinding(echo: number, step: number): boolean {
	if (echo <= 0) return false;
	return step % (RUN_STEPS + backSteps(echo)) >= RUN_STEPS;
}

export class PathMemory {
	readonly #points: Float32Array;
	readonly #capacity: number;
	/** The ring slot holding the latest place, and how many older ones are still good. */
	#newest = 0;
	#depth = 0;
	#stepsSinceSample = 0;

	constructor(capacity: number) {
		this.#capacity = capacity;
		this.#points = new Float32Array(capacity * REWIND.samples * 3);
	}

	reset(): void {
		this.#newest = 0;
		this.#depth = 0;
		this.#stepsSinceSample = 0;
	}

	/** A newborn has been nowhere but its birth site, so that is as far back as it goes. */
	seed(i: number, x: number, y: number, z: number): void {
		const base = i * REWIND.samples * 3;
		for (let k = 0; k < REWIND.samples; k += 1) {
			this.#points[base + k * 3] = x;
			this.#points[base + k * 3 + 1] = y;
			this.#points[base + k * 3 + 2] = z;
		}
	}

	/** One step forward has passed. Every few, each live seat's place is written down. */
	record(pos: Float32Array, alive: Uint8Array): void {
		this.#stepsSinceSample += 1;
		if (this.#stepsSinceSample < REWIND.stride) return;
		this.#stepsSinceSample = 0;
		this.#newest = (this.#newest + 1) % REWIND.samples;
		this.#depth = Math.min(this.#depth + 1, REWIND.samples - 1);
		for (let i = 0; i < this.#capacity; i += 1) {
			if (!alive[i]) continue;
			const slot = (i * REWIND.samples + this.#newest) * 3;
			this.#points[slot] = pos[i * 3];
			this.#points[slot + 1] = pos[i * 3 + 1];
			this.#points[slot + 2] = pos[i * 3 + 2];
		}
	}

	/**
	 * One step back. Every live seat returns to the place before its latest,
	 * and is left moving the way it was moving when it first passed through.
	 * Returns false once nothing older is remembered.
	 */
	unwind(pos: Float32Array, vel: Float32Array, alive: Uint8Array): boolean {
		if (this.#depth <= 0) return false;
		const older = (this.#newest - 1 + REWIND.samples) % REWIND.samples;
		const perSecond = 1 / (REWIND.stride * STEP_S);
		const points = this.#points;
		for (let i = 0; i < this.#capacity; i += 1) {
			if (!alive[i]) continue;
			const from = (i * REWIND.samples + this.#newest) * 3;
			const to = (i * REWIND.samples + older) * 3;
			for (let axis = 0; axis < 3; axis += 1) {
				vel[i * 3 + axis] = (points[from + axis] - points[to + axis]) * perSecond;
				pos[i * 3 + axis] = points[to + axis];
			}
		}
		this.#newest = older;
		this.#depth -= 1;
		this.#stepsSinceSample = 0;
		return true;
	}
}
