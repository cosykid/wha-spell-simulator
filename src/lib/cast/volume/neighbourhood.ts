/**
 * @file Which tracers crowd which: the neighbourhood every population of one
 * group reads on the churn stride. It is rebuilt from the arrays every time
 * through one hashed grid, so everything that reads it stays a pure function
 * of the state, like every other force.
 *
 * One neighbourhood spans every channel of a group, because the matter of a
 * strike and of the column standing in it is one body: it takes up one room,
 * clings to itself as one mass and moves as one. Four mechanics read it. The
 * excluded volume and the rigidity of focused magic are ground truth section
 * 8's. Cohesion and viscosity are the element's own (`MotionSpec`).
 *
 * A stream is not its crossing: kin that pass each other fast lend each other
 * no motion, so a column rises through its own falling spray instead of
 * stalling in it. They still take up room and still cling.
 *
 * Same state only: an airborne tracer collects from its airborne neighbours,
 * a landed one only counts the landed crowd it heaps on, and set lattice takes
 * part in nothing. A puddle never shoves the rain landing on it.
 *
 * A neighbour acts with its fade, not its presence: a tracer melting at a
 * crown has little matter to take room with, so a thin crown is never sprayed
 * apart by the push that fills a ball.
 *
 * `refresh` is the whole of it: gather every member into the grid
 * (`hoodGrid.ts`), run the two passes over it (`hoodPasses.ts`), and settle
 * each tracer's sums into what the matter law reads.
 */

import {
	bucketOf,
	cellKey,
	createHoodGrid,
	FROZEN,
	LANDED,
	NO_TRACER,
	OUT,
	type HoodGrid
} from './hoodGrid.js';
import { countLanded, MASS, MEAN, meetAirborne, MOVING, PUSH, SUMS, TOWARD } from './hoodPasses.js';
import { EXCLUDED, KIN } from './tuning.js';

export { FROZEN, LANDED };

/** The arrays of one population the neighbourhood reads. */
export interface Crowded {
	readonly pos: Float32Array;
	readonly vel: Float32Array;
	readonly fade: Float32Array;
	readonly alive: Uint8Array;
	readonly pooled: Uint8Array;
	readonly capacity: number;
	/** Where this population's tracers sit in the neighbourhood's own arrays. */
	hoodBase: number;
}

export class Neighbourhood {
	/** The crowd's push on each airborne tracer, seal units per second squared. */
	readonly push: Float32Array;
	/** The mean velocity of the kin moving with each airborne tracer, or its own with none. */
	readonly mean: Float32Array;
	/** From each airborne tracer to the centre of its kin, in kin radii. */
	readonly toward: Float32Array;
	/** How many neighbours in its own state each tracer has. */
	readonly crowd: Uint16Array;
	readonly #grid: HoodGrid;
	readonly #sum: Float64Array;

	constructor(capacity: number) {
		this.push = new Float32Array(capacity * 3);
		this.mean = new Float32Array(capacity * 3);
		this.toward = new Float32Array(capacity * 3);
		this.crowd = new Uint16Array(capacity);
		this.#grid = createHoodGrid(capacity);
		this.#sum = new Float64Array(capacity * SUMS);
	}

	clear(): void {
		this.push.fill(0);
		this.mean.fill(0);
		this.toward.fill(0);
		this.crowd.fill(0);
	}

	/** A slot reused by a birth starts with no neighbours until the next refresh. */
	forget(i: number): void {
		for (let c = 0; c < 3; c += 1) {
			this.push[i * 3 + c] = 0;
			this.mean[i * 3 + c] = 0;
			this.toward[i * 3 + c] = 0;
		}
		this.crowd[i] = 0;
	}

	/** Gathers every member's tracers into the hash. Dead and set ones stay out. */
	#gather(members: readonly Crowded[]): number {
		const { head, next, pos, vel, fade, state, cell } = this.#grid;
		const inv = 1 / EXCLUDED.cell;
		head.fill(NO_TRACER);
		let total = 0;
		for (const member of members) {
			const base = member.hoodBase;
			total = Math.max(total, base + member.capacity);
			for (let i = 0; i < member.capacity; i += 1) {
				const g = base + i;
				if (!member.alive[i]) {
					state[g] = OUT;
					continue;
				}
				state[g] = member.pooled[i];
				fade[g] = member.fade[i];
				for (let c = 0; c < 3; c += 1) {
					pos[g * 3 + c] = member.pos[i * 3 + c];
					vel[g * 3 + c] = member.vel[i * 3 + c];
				}
				if (member.pooled[i] === FROZEN) continue;
				// Landed matter is counted where it lies and not where its heap draws it.
				if (member.pooled[i] === LANDED) pos[g * 3 + 2] = 0;
				const ix = Math.floor(pos[g * 3] * inv);
				const iy = Math.floor(pos[g * 3 + 1] * inv);
				const iz = Math.floor(pos[g * 3 + 2] * inv);
				cell[g] = cellKey(ix, iy, iz);
				const key = bucketOf(ix, iy, iz);
				next[g] = head[key];
				head[key] = g;
			}
		}
		return total;
	}

	refresh(members: readonly Crowded[], focus: number): void {
		const total = this.#gather(members);
		this.#sum.fill(0, 0, total * SUMS);
		this.crowd.fill(0, 0, total);
		meetAirborne(this.#grid, this.#sum, this.crowd, total, focus);
		countLanded(this.#grid, this.crowd, total);
		this.#settle(total);
	}

	/** Each tracer's sums, settled into what the matter law reads. */
	#settle(total: number): void {
		const sum = this.#sum;
		const { vel, state } = this.#grid;
		const capPush = EXCLUDED.strength * EXCLUDED.cap;
		for (let i = 0; i < total; i += 1) {
			const at = i * SUMS;
			let px = sum[at + PUSH];
			let py = sum[at + PUSH + 1];
			let pz = sum[at + PUSH + 2];
			let mx = sum[at + MEAN];
			let my = sum[at + MEAN + 1];
			let mz = sum[at + MEAN + 2];
			let tx = sum[at + TOWARD];
			let ty = sum[at + TOWARD + 1];
			let tz = sum[at + TOWARD + 2];
			if (state[i] === 0) {
				// However dense the crowd, its push saturates.
				const magnitude = Math.hypot(px, py, pz);
				if (magnitude > capPush) {
					const k = capPush / magnitude;
					px *= k;
					py *= k;
					pz *= k;
				}
				const moving = sum[at + MOVING];
				if (moving > 1e-6) {
					mx /= moving;
					my /= moving;
					mz /= moving;
				} else {
					// With none moving its way it keeps its own motion.
					mx = vel[i * 3];
					my = vel[i * 3 + 1];
					mz = vel[i * 3 + 2];
				}
				const mass = sum[at + MASS];
				if (mass > 1e-6) {
					// A tracer deep in its kin has them on every side, so this sums
					// to nothing there and only the surface is drawn in.
					const reach = 1 / (mass * KIN.radius);
					tx *= reach;
					ty *= reach;
					tz *= reach;
				}
			}
			this.push[i * 3] = px;
			this.push[i * 3 + 1] = py;
			this.push[i * 3 + 2] = pz;
			this.mean[i * 3] = mx;
			this.mean[i * 3 + 1] = my;
			this.mean[i * 3 + 2] = mz;
			this.toward[i * 3] = tx;
			this.toward[i * 3 + 1] = ty;
			this.toward[i * 3 + 2] = tz;
		}
	}
}
