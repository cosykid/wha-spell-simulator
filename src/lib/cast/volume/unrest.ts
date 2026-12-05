/**
 * @file Unrest: how a standing form refuses to stand still.
 *
 * The flow is steady and built round the seal, so matter that only obeys it
 * can rise, spread and turn about that centre and nothing else. What breaks a
 * real flame, fountain or gust out of that is the matter itself, and a row
 * says how in three ways. Its mouth surges: the feed and the throw swell and
 * slacken on an uneven beat, so a column goes up in rolls and a fountain in
 * heaves. Its throw swings: it leans off the drive and wanders, so what is
 * thrown arcs out one way and then another. And its body whips: a sideways
 * wave climbs through matter in the air, so a flame bends into an S that
 * travels up it.
 *
 * One `Unrest` per cast, shared by every channel of the spell's own matter, so
 * a strike, a column and a whirl on one seal surge and bend as one body. It is
 * a pure function of the cast clock and its seed, which keeps a fresh replay
 * and an incremental one in step.
 *
 * @example
 * const unrest = new Unrest('fire', seed);
 * unrest.at(tSec);
 * const feed = 1 + unrest.spec.surge * unrest.swell;
 * unrest.bend(z, push);
 */

import { smooth01, wander } from './noise.js';
import { mulberry32 } from '../rng.js';
import type { VolumeElement } from './elements.js';

/** How one element's matter breaks a steady form. Zero anywhere is stillness. */
export interface UnrestSpec {
	/** Share of its feed a mouth swells and slackens by. */
	surge: number;
	/** Share of its throw that swells with the feed. A swell thrown harder overtakes what is ahead of it and rolls. */
	heave: number;
	/** Seconds from one swell to the next, about. The beat is uneven by design. */
	beatS: number;
	/** Share of the drive at the mouth a throw leans across it by. */
	swing: number;
	/** Seconds one lean lasts, about. */
	swingS: number;
	/** Seal units per second squared the sideways wave pushes flying matter by. */
	whip: number;
	/** Seal units from one bend to the next along the body. */
	whipLength: number;
	/** Seal units per second the bends climb. */
	whipClimb: number;
}

export const UNREST: Record<VolumeElement, UnrestSpec> = {
	// A flame is never one shape. It goes up in rolls, and its upper half bends
	// like a whip, because hot gas outruns the air beside it.
	fire: {
		surge: 0.5,
		heave: 0.3,
		beatS: 0.52,
		swing: 0.14,
		swingS: 1.7,
		whip: 3.2,
		whipLength: 1.5,
		whipClimb: 1.7
	},
	// Thrown, so its unrest is all at the mouth. A fountain heaves and its arc
	// wanders, and nothing bends water once it is in the air.
	water: {
		surge: 0.45,
		heave: 0.22,
		beatS: 0.85,
		swing: 0.55,
		swingS: 1.0,
		whip: 0,
		whipLength: 1,
		whipClimb: 1
	},
	// The whip is the element. A long fast wave bends the whole body at once,
	// which is what a gust is.
	wind: {
		surge: 0.3,
		heave: 0.15,
		beatS: 0.7,
		swing: 0.22,
		swingS: 1.4,
		whip: 6,
		whipLength: 2.1,
		whipClimb: 2.6
	},
	// A heave. Stone leaves the seal in volleys, each thrown a little off the
	// last, and lies where it lands.
	earth: {
		surge: 0.7,
		heave: 0.3,
		beatS: 1.15,
		swing: 0.32,
		swingS: 2.8,
		whip: 0,
		whipLength: 1,
		whipClimb: 1
	},
	// A beam holds its line. Its light arrives in quick pulses that run up it.
	light: {
		surge: 0.55,
		heave: 0.08,
		beatS: 0.38,
		swing: 0.04,
		swingS: 3,
		whip: 0,
		whipLength: 1,
		whipClimb: 1
	},
	// Growth comes in spurts and keeps to its own bearings.
	crystal: {
		surge: 0.8,
		heave: 0.3,
		beatS: 0.62,
		swing: 0,
		swingS: 1,
		whip: 0,
		whipLength: 1,
		whipClimb: 1
	},
	// Wind as a volume: the same wave, slower and half as hard, and a mouth
	// that breathes.
	aeroform: {
		surge: 0.4,
		heave: 0.2,
		beatS: 1.05,
		swing: 0.16,
		swingS: 2.4,
		whip: 3,
		whipLength: 2.4,
		whipClimb: 1.4
	},
	// Quiet on purpose, like the row it belongs to. Smoke that drifts.
	inert: {
		surge: 0.3,
		heave: 0.15,
		beatS: 0.9,
		swing: 0.1,
		swingS: 2.2,
		whip: 1.4,
		whipLength: 1.6,
		whipClimb: 1
	}
};

const UNREST_TUNING = {
	/** Radians the beat's own phase wanders by. Zero is a metronome. */
	uneven: 1.1,
	/** How many beats one wander of the phase takes. */
	unevenBeats: 2.7,
	/** Seal units above the paper at which the wave has its full push. A form is rooted in the seal. */
	rooted: 0.9,
	/** Share of the wave that runs across its own plane, so a bend is never flat. */
	across: 0.45,
	/** How fast the cross wave runs against the main one, and how far behind it starts. */
	acrossPace: 0.62,
	acrossLag: 1.7,
	/** Radians per second the plane of the wave turns. */
	planeTurn: 0.35
} as const;

const TAU = Math.PI * 2;
const lean = { x: 0, y: 0 };

export class Unrest {
	readonly spec: UnrestSpec;
	/** Where the mouth is on its beat, -1 slack to 1 swollen. */
	swell = 0;
	/** The lean of the throw, inside the unit square. */
	leanX = 0;
	leanY = 0;
	readonly #phase: number[] = [];
	readonly #leanSeeds: number[];
	readonly #waveNumber: number;
	#wavePhase = 0;
	#planeCos = 1;
	#planeSin = 0;

	constructor(element: VolumeElement, seed: number) {
		this.spec = UNREST[element];
		const rng = mulberry32(seed);
		for (let i = 0; i < 8; i += 1) {
			this.#phase.push(rng() * TAU);
		}
		this.#leanSeeds = this.#phase.slice(2, 6);
		this.#waveNumber = TAU / this.spec.whipLength;
		this.at(0);
	}

	/** Moves to a moment of the cast. Once a step, before any channel reads it. */
	at(tSec: number): void {
		const spec = this.spec;
		const p = this.#phase;
		const beat = (TAU * tSec) / spec.beatS;
		this.swell = Math.sin(
			beat + p[0] + UNREST_TUNING.uneven * Math.sin(beat / UNREST_TUNING.unevenBeats + p[1])
		);
		wander((TAU * tSec) / spec.swingS, this.#leanSeeds, lean);
		this.leanX = lean.x;
		this.leanY = lean.y;
		this.#wavePhase = p[6] - this.#waveNumber * spec.whipClimb * tSec;
		const plane = p[7] + UNREST_TUNING.planeTurn * tSec;
		this.#planeCos = Math.cos(plane);
		this.#planeSin = Math.sin(plane);
	}

	/** The sideways push on flying matter at a height, as of the last `at`. */
	bend(z: number, out: { x: number; y: number }): void {
		const push = this.spec.whip * smooth01(z / UNREST_TUNING.rooted);
		const phase = this.#waveNumber * z + this.#wavePhase;
		const along = Math.sin(phase);
		const across =
			UNREST_TUNING.across * Math.sin(UNREST_TUNING.acrossPace * phase + UNREST_TUNING.acrossLag);
		out.x = push * (this.#planeCos * along - this.#planeSin * across);
		out.y = push * (this.#planeSin * along + this.#planeCos * across);
	}
}
