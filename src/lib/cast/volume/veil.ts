/**
 * @file The veil: what matter turns into when it is spent or comes down hard
 * (R-39). Smoke off a flame, mist off a fall of water, dust off a fall of
 * stone.
 *
 * A puff is thrown by one event and then only drifts. It rises or hangs by its
 * row, slows, wanders a little, spreads and thins. It crowds nothing, lands on
 * nothing and is never part of the body, so it costs a few numbers a puff and
 * no neighbour pass.
 *
 * @example
 * veil.puff(spec, x, y, z, vx, vy, vz, rng);
 * veil.step(spec, dt, tSec);
 */

import type { VeilSpec } from './residue.js';

export const VEIL = {
	/** Puffs a cast may have in the air at once. */
	capacity: 360,
	/** The veil moves once in this many steps. It is slow, so it needs no more. */
	stride: 2,
	/** Seal units per second squared a puff wanders by, and how fast its bearing turns. */
	wander: 0.5,
	wanderRate: 1.3,
	/** Radians between one puff's wander and the next. The golden angle, so no two drift alike. */
	phaseStep: 2.399963,
	/** Share of its life a puff takes to show. */
	fadeIn: 0.12,
	/** Seal units above the paper a puff may not sink under. */
	floor: 0.02
} as const;

export class Veil {
	readonly pos = new Float32Array(VEIL.capacity * 3);
	readonly vel = new Float32Array(VEIL.capacity * 3);
	/** Seconds since each puff was thrown, and how many it lasts. A dead seat's life is zero. */
	readonly age = new Float32Array(VEIL.capacity);
	readonly life = new Float32Array(VEIL.capacity);
	/** Seal units across each puff at this moment, as one standard deviation. */
	readonly size = new Float32Array(VEIL.capacity);
	readonly #thrownAt = new Float32Array(VEIL.capacity);
	#next = 0;
	#live = 0;

	get live(): number {
		return this.#live;
	}

	/** How much of puff `i` shows, 0..1: in quickly, then thinning to nothing. */
	shown(i: number): number {
		const t01 = this.age[i] / this.life[i];
		return Math.min(1, t01 / VEIL.fadeIn) * (1 - t01) * (1 - t01);
	}

	/** How young puff `i` is, 1 thrown to 0 gone. */
	youth(i: number): number {
		return 1 - this.age[i] / this.life[i];
	}

	/** Throws one puff, if there is a seat for it. A full veil takes no more. */
	puff(
		spec: VeilSpec,
		x: number,
		y: number,
		z: number,
		vx: number,
		vy: number,
		vz: number,
		rng: () => number
	): void {
		for (let tried = 0; tried < VEIL.capacity; tried += 1) {
			const i = (this.#next + tried) % VEIL.capacity;
			if (this.life[i] > 0) continue;
			this.#next = (i + 1) % VEIL.capacity;
			this.pos[i * 3] = x;
			this.pos[i * 3 + 1] = y;
			this.pos[i * 3 + 2] = Math.max(VEIL.floor, z);
			this.vel[i * 3] = vx;
			this.vel[i * 3 + 1] = vy;
			this.vel[i * 3 + 2] = vz;
			this.age[i] = 0;
			this.life[i] = spec.lifeLo + rng() * (spec.lifeHi - spec.lifeLo);
			this.#thrownAt[i] = this.size[i] = spec.size * (0.7 + 0.6 * rng());
			return;
		}
	}

	/** `dt` seconds of drift for every puff in the air, at `tSec` on the cast clock. */
	step(spec: VeilSpec, dt: number, tSec: number): void {
		const slow = Math.exp(-spec.drag * dt);
		const { pos, vel, age, life, size } = this;
		let live = 0;
		for (let i = 0; i < VEIL.capacity; i += 1) {
			if (life[i] <= 0) continue;
			age[i] += dt;
			if (age[i] >= life[i]) {
				life[i] = 0;
				continue;
			}
			const bearing = i * VEIL.phaseStep + tSec * VEIL.wanderRate + pos[i * 3 + 2] * 2;
			vel[i * 3] = (vel[i * 3] + Math.cos(bearing) * VEIL.wander * dt) * slow;
			vel[i * 3 + 1] = (vel[i * 3 + 1] + Math.sin(bearing) * VEIL.wander * dt) * slow;
			vel[i * 3 + 2] = (vel[i * 3 + 2] + spec.rise * dt) * slow;
			pos[i * 3] += vel[i * 3] * dt;
			pos[i * 3 + 1] += vel[i * 3 + 1] * dt;
			pos[i * 3 + 2] = Math.max(VEIL.floor, pos[i * 3 + 2] + vel[i * 3 + 2] * dt);
			size[i] = this.#thrownAt[i] * (1 + spec.grows * age[i]);
			live += 1;
		}
		this.#live = live;
	}

	reset(): void {
		this.life.fill(0);
		this.age.fill(0);
		this.#next = 0;
		this.#live = 0;
	}
}
