/**
 * @file The ring term: a front that runs out from a centre along the paper and
 * takes what lies inside it along.
 *
 * It is what a column leaves when it is let go (R-37). A column that falls
 * comes down on its own foot, and matter that comes down on a point has to go
 * somewhere, so it runs out over the page as one crest. Everything inside the
 * front is carried out faster than its own share of the way would have it,
 * which is what gathers it into a crest and keeps it from thinning to a disc.
 * The front carries its matter at a height, bears it, and draws its
 * stragglers back to its line.
 */

import { bear, joinHold, type FieldSample, type FieldTerm } from './field.js';

export interface RingTerm extends FieldTerm {
	/** The centre it runs out from, seal space. */
	x: number;
	y: number;
	/** Seal units from the centre the front stands at. Its cell runs it out. */
	radius: number;
	/** Seal units per second it runs at. */
	speed: number;
	/** Seal units across the front, and above the paper its crest rides. */
	width: number;
	crest: number;
	/** 0..1, the drive this step. */
	strength: number;
}

const RING_TUNING = {
	/**
	 * The power of its share of the way out that matter inside the front is
	 * carried at. Under one, so what is inside catches the front up.
	 */
	catchUp: 0.4,
	/** Seal units from the centre inside which that share is not allowed to fall to nothing. */
	hub: 0.1,
	/** How many crests of height the front reaches up through. */
	layer: 2.4,
	/** Per second squared for each seal unit off the crest: how hard the front draws matter onto it. */
	well: 16,
	/** Per second: how hard the front lifts what lies under its crest. Enough to take a puddle up. */
	lifts: 18,
	/** How firmly the front carries what is in it, and what it bears and spares of it. */
	holds: 0.8,
	bears: 0.9,
	keeps: 0.85,
	calms: 0.7
} as const;

export function createRingTerm(): RingTerm {
	return {
		group: 'own',
		x: 0,
		y: 0,
		radius: 0.3,
		speed: 2,
		width: 0.2,
		crest: 0.2,
		strength: 0,
		add(sample: FieldSample): void {
			if (this.strength <= 0) return;
			const tall = sample.z / (this.crest * RING_TUNING.layer);
			if (tall > 2) return;
			const dx = sample.x - this.x;
			const dy = sample.y - this.y;
			const rho = Math.hypot(dx, dy);
			const off = rho - this.radius;
			const ahead = off / this.width;
			if (ahead > 2.5) return;
			const low = this.strength * Math.exp(-tall * tall);
			const inFront = low * Math.exp(-ahead * ahead);
			const outX = rho > 1e-4 ? dx / rho : 1;
			const outY = rho > 1e-4 ? dy / rho : 0;
			const carried = off < 0 ? low : inFront;
			const share =
				off < 0
					? Math.pow(Math.min(1, (rho + RING_TUNING.hub) / this.radius), RING_TUNING.catchUp)
					: 1;
			const run = this.speed * share * carried;
			sample.ux += outX * run;
			sample.uy += outY * run;
			sample.uz += Math.max(0, this.crest - sample.z) * RING_TUNING.lifts * inFront;

			const well = RING_TUNING.well * inFront;
			sample.ax -= outX * off * well;
			sample.ay -= outY * off * well;
			sample.az -= (sample.z - this.crest) * well;

			joinHold(sample, RING_TUNING.holds * carried, carried);
			bear(sample, RING_TUNING.bears * inFront);
			sample.keep = Math.max(sample.keep, RING_TUNING.keeps * carried);
			sample.calm = Math.max(sample.calm, RING_TUNING.calms * inFront);
		}
	};
}
