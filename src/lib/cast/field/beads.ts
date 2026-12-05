/**
 * @file Beads: where a ring's matter gathers into separate bodies.
 *
 * A ring that is fed and held evenly stands as a hoop. This says how far each
 * bearing of a ring stands above its surroundings: smooth noise on the circle
 * of bearings, less what the same noise reads a little way round on either
 * side. A body stands wherever that is high, however high the noise itself
 * runs there, so no long stretch of a ring is left bare. Bodies come out a
 * few, uneven in size and unevenly apart, they change slowly, and nothing
 * counts them.
 *
 * One table serves the mouth that feeds a ring and the term that gathers what
 * is on it, so matter is born at the bodies it is drawn to.
 *
 * @example
 * drawBeads(beads, frame.tMs / 1000);
 * const { body, draw } = beadAt(beads, Math.atan2(y, x), bead);
 */

import { smooth01, vnoise } from '../volume/noise.js';

const BEADS = {
	/** Bearings the ring is read at. Fine enough that a body's edge is smooth. */
	bearings: 64,
	/** Bearings round, on each side, to the surroundings a bearing is measured against. */
	aside: 7,
	/** How coarse the bodies are round the ring. A noise scale, not a count of anything. */
	grain: 1.45,
	/** How far above its surroundings a bearing stands before it is all body. */
	full: 0.15,
	/** How hard a body draws for each unit it rises per radian. */
	pull: 2.5,
	/** Noise cells per second the bodies change by. Slow, so a moon lasts a cast. */
	morph: 0.04,
	/** Noise cells a cast's own bodies are drawn across, so no two casts bead alike. */
	casts: 64
} as const;

/** One ring's bodies. Its cell turns it and redraws it each step. */
export interface Beads {
	/** How far each bearing stands above its surroundings, about -1 to 1. */
	readonly rise: Float32Array;
	/** Radians the bodies have been carried round the ring. */
	turned: number;
	/** The noise cell this cast's bodies start from. */
	start: number;
}

export function createBeads(): Beads {
	return { rise: new Float32Array(BEADS.bearings), turned: 0, start: 0 };
}

/** Where one cast's bodies start, from a unit draw of its own seeded stream. */
export function beadStart(unit: number): number {
	return unit * BEADS.casts;
}

const noise = new Float32Array(BEADS.bearings);

/** Redraws the bodies as they stand at `tSec` on the cast clock. */
export function drawBeads(beads: Beads, tSec: number): void {
	const count = BEADS.bearings;
	const clock = beads.start + tSec * BEADS.morph;
	for (let i = 0; i < count; i += 1) {
		const bearing = (i / count) * Math.PI * 2;
		noise[i] = vnoise(Math.cos(bearing) * BEADS.grain, Math.sin(bearing) * BEADS.grain, clock);
	}
	for (let i = 0; i < count; i += 1) {
		const ahead = noise[(i + BEADS.aside) % count];
		const behind = noise[(i + count - BEADS.aside) % count];
		beads.rise[i] = noise[i] - 0.5 * (ahead + behind);
	}
}

/** One bearing of a beaded ring. */
export interface Bead {
	/** 0 a gap to 1 a body. */
	body: number;
	/** -1..1. Which way round the body lies from here, and how hard it draws. */
	draw: number;
}

/** Reads the ring at a bearing in the seal's own frame. */
export function beadAt(beads: Beads, bearing: number, out: Bead): Bead {
	const count = BEADS.bearings;
	const turns = (bearing - beads.turned) / (Math.PI * 2);
	const at = (turns - Math.floor(turns)) * count;
	const lo = Math.floor(at) % count;
	const from = beads.rise[lo];
	const step = beads.rise[(lo + 1) % count] - from;
	out.body = smooth01((from + step * (at - Math.floor(at))) / BEADS.full);
	out.draw = Math.max(-1, Math.min(1, ((step * count) / (Math.PI * 2)) * BEADS.pull));
	return out;
}
