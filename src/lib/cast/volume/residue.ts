/**
 * @file Residue: what a cast's matter leaves behind it (R-39), and the table
 * that says what each element leaves.
 *
 * Two things, and both are the element's. A stain on the paper under where
 * matter stood or lay (`stain.ts`), and a veil in the air of what matter turns
 * into when it is spent or comes down hard (`veil.ts`). Flame chars the page
 * and smokes. Water wets it and throws mist where it falls. Stone dusts it and
 * raises more dust. Lattice frosts it. Light leaves a bleached mark that is
 * gone in a moment, and wind leaves nothing at all.
 *
 * A kind never asks for any of it. The substrate tells the residue what
 * happened to a tracer, and the row decides whether that leaves anything.
 * Nothing here pushes on matter, so no residue can change where a cast goes.
 *
 * @example
 * const residue = new Residue('fire', seed);
 * residue.spent(x, y, z, vx, vy, vz);
 * residue.step(populations, step);
 */

import type { Lying } from './lying.js';
import { Stain } from './stain.js';
import { STEP_S } from './tuning.js';
import { Veil, VEIL } from './veil.js';
import { mulberry32 } from '../rng.js';
import type { VolumeElement } from './elements.js';

/** How a row marks the paper. */
export interface StainSpec {
	/** Seal units above the paper within which matter marks it. */
	reach: number;
	/** Per second: how fast matter lying on the paper marks it, and how fast it warms the mark. */
	lays: number;
	warms: number;
	/** Per second: how fast a mark fades by itself, and how fast its heat does. */
	dries: number;
	cools: number;
	/** 0..1 share of itself a mark passes to the paper beside it. Frost creeps and char does not. */
	creeps: number;
}

/** What throws a puff: matter that burnt out, matter that came down hard, lattice that broke. */
export type VeilCause = 'spent' | 'landed' | 'broke';

/** What a row's matter turns into in the air. */
export interface VeilSpec {
	from: VeilCause;
	/** 0..1 share of such events that throw a puff. */
	share: number;
	/** Seal units above the paper below which spent matter throws none. Smoke comes off a crown. */
	above: number;
	/** Seal units per second a landing has to arrive at to throw one. */
	hard: number;
	/** Share of its matter's own motion a puff leaves with. */
	carried: number;
	/** Share of an impact's speed a puff is thrown outward along the paper at. */
	spreads: number;
	/** Seal units per second squared it rises at. Smoke climbs and dust barely does. */
	rise: number;
	/** Per second: how fast the air slows it. */
	drag: number;
	lifeLo: number;
	lifeHi: number;
	/** Seal units across a puff when it is thrown, and the share of that it grows by each second. */
	size: number;
	grows: number;
}

export interface ResidueSpec {
	stain: StainSpec | null;
	veil: VeilSpec | null;
}

const NOTHING: ResidueSpec = { stain: null, veil: null };

export const RESIDUE: Record<VolumeElement, ResidueSpec> = {
	// Flame chars what it stands on, and the char glows for a moment after the
	// flame has gone. What burns out leaves the crown as smoke.
	fire: {
		stain: { reach: 0.3, lays: 1.6, warms: 7, dries: 0.03, cools: 0.8, creeps: 0.6 },
		veil: {
			from: 'spent',
			share: 0.07,
			above: 0.45,
			hard: 0,
			carried: 0.4,
			spreads: 0,
			rise: 0.9,
			drag: 1.1,
			lifeLo: 1.3,
			lifeHi: 2.4,
			size: 0.1,
			grows: 1.1
		}
	},
	// Water wets the page where it lies and the damp seeps a little past it,
	// then dries. Where it comes down hard it throws mist.
	water: {
		stain: { reach: 0.07, lays: 6, warms: 6, dries: 0.3, cools: 1.6, creeps: 0.45 },
		veil: {
			from: 'landed',
			share: 0.3,
			above: 0,
			hard: 1.1,
			carried: 0.6,
			spreads: 0.3,
			rise: 0.25,
			drag: 1.6,
			lifeLo: 0.7,
			lifeHi: 1.3,
			size: 0.07,
			grows: 1.6
		}
	},
	wind: NOTHING,
	// Stone leaves its dust where it lay, and that stays. A fall of it raises
	// more, which hangs low and spreads.
	earth: {
		stain: { reach: 0.1, lays: 2.2, warms: 0, dries: 0.02, cools: 3, creeps: 0.3 },
		veil: {
			from: 'landed',
			share: 0.4,
			above: 0,
			hard: 0.9,
			carried: 0.5,
			spreads: 0.35,
			rise: 0.12,
			drag: 1.3,
			lifeLo: 1.1,
			lifeHi: 2,
			size: 0.09,
			grows: 1.3
		}
	},
	// Light bleaches the page it stands over, and the mark is gone in a moment.
	light: {
		stain: { reach: 0.6, lays: 2.5, warms: 4, dries: 2.4, cools: 4, creeps: 0 },
		veil: null
	},
	// Lattice frosts the paper it stands on, and the frost creeps out from it.
	// When it breaks it leaves a glitter in the air.
	crystal: {
		stain: { reach: 0.3, lays: 1.6, warms: 2, dries: 0.02, cools: 0.4, creeps: 0.86 },
		veil: {
			from: 'broke',
			share: 0.5,
			above: 0,
			hard: 0,
			carried: 0,
			spreads: 0.5,
			rise: 0.05,
			drag: 1.4,
			lifeLo: 0.6,
			lifeHi: 1.1,
			size: 0.06,
			grows: 1.5
		}
	},
	aeroform: NOTHING,
	inert: NOTHING
};

/** What the tracers' step tells the residue. Each is one tracer's event. */
export interface ResidueSink {
	/** A tracer in flight ran out of life at this place, moving this way. */
	spent(x: number, y: number, z: number, vx: number, vy: number, vz: number): void;
	/** A tracer came down on the paper at `impact`, where the flow over the paper ran `ux, uy`. */
	landed(x: number, y: number, impact: number, ux: number, uy: number): void;
	/** A piece of set matter broke off at this place. */
	broke(x: number, y: number, z: number): void;
}

const RESIDUE_TUNING = {
	/** The stain is laid and dried once in this many steps. */
	stainStride: 4,
	/** A creeping mark creeps once in this many of those. */
	creepEvery: 4,
	/** Share of its speed a puff is thrown up at when its matter came down hard. */
	kickedUp: 0.12,
	/** Seal units per second a puff off a break or a burn-out is jostled by. */
	jostle: 0.35
} as const;

export class Residue implements ResidueSink {
	readonly spec: ResidueSpec;
	readonly stain: Stain | null;
	readonly veil: Veil | null;
	readonly #seed: number;
	#rng: () => number;

	constructor(element: VolumeElement, seed: number) {
		this.spec = RESIDUE[element];
		this.stain = this.spec.stain ? new Stain() : null;
		this.veil = this.spec.veil ? new Veil() : null;
		this.#seed = seed;
		this.#rng = mulberry32(seed);
	}

	spent(x: number, y: number, z: number, vx: number, vy: number, vz: number): void {
		const spec = this.spec.veil;
		if (!spec || spec.from !== 'spent' || z < spec.above || this.#rng() > spec.share) return;
		const rng = this.#rng;
		const jostle = RESIDUE_TUNING.jostle;
		this.veil!.puff(
			spec,
			x,
			y,
			z,
			vx * spec.carried + (rng() - 0.5) * jostle,
			vy * spec.carried + (rng() - 0.5) * jostle,
			vz * spec.carried,
			rng
		);
	}

	landed(x: number, y: number, impact: number, ux: number, uy: number): void {
		const spec = this.spec.veil;
		if (!spec || spec.from !== 'landed' || impact < spec.hard || this.#rng() > spec.share) return;
		const rng = this.#rng;
		const bearing = rng() * Math.PI * 2;
		const out = impact * spec.spreads * (0.5 + rng());
		this.veil!.puff(
			spec,
			x,
			y,
			0,
			ux * spec.carried + Math.cos(bearing) * out,
			uy * spec.carried + Math.sin(bearing) * out,
			impact * RESIDUE_TUNING.kickedUp * rng(),
			rng
		);
	}

	broke(x: number, y: number, z: number): void {
		const spec = this.spec.veil;
		if (!spec || spec.from !== 'broke' || this.#rng() > spec.share) return;
		const rng = this.#rng;
		const bearing = rng() * Math.PI * 2;
		const out = spec.spreads * (0.3 + rng());
		this.veil!.puff(
			spec,
			x,
			y,
			z,
			Math.cos(bearing) * out,
			Math.sin(bearing) * out,
			(rng() - 0.5) * RESIDUE_TUNING.jostle,
			rng
		);
	}

	/**
	 * One step of the cast, by its count. The stain is laid from wherever the
	 * given populations stand near the paper and then dries, and the veil
	 * drifts. Each runs on its own stride, read off the count alone.
	 */
	step(populations: readonly Lying[], step: number): void {
		const { stain, veil } = this;
		if (stain && step % RESIDUE_TUNING.stainStride === 0) {
			const spec = this.spec.stain!;
			const dt = RESIDUE_TUNING.stainStride * STEP_S;
			for (const population of populations) this.#layFrom(population, stain, spec, dt);
			const strides = step / RESIDUE_TUNING.stainStride;
			stain.settle(spec, dt, strides % RESIDUE_TUNING.creepEvery === 0);
		}
		if (veil && step % VEIL.stride === 0) {
			veil.step(this.spec.veil!, VEIL.stride * STEP_S, step * STEP_S);
		}
	}

	/** Everything of one population that stands near enough to the paper marks it. */
	#layFrom(population: Lying, stain: Stain, spec: StainSpec, dt: number): void {
		const { pos, alive, fade, capacity, laid } = population;
		if (laid <= 0) return;
		for (let i = 0; i < capacity; i += 1) {
			if (!alive[i]) continue;
			const z = pos[i * 3 + 2];
			if (z > spec.reach || z < 0) continue;
			const near = laid * fade[i] * (1 - z / spec.reach) * dt;
			stain.lay(pos[i * 3], pos[i * 3 + 1], Math.min(1, spec.lays * near), spec.warms * near);
		}
	}

	reset(): void {
		this.stain?.reset();
		this.veil?.reset();
		this.#rng = mulberry32(this.#seed);
	}
}
