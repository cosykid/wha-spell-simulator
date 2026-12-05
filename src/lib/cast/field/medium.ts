/**
 * @file The medium term: R-10's thin ambient world, the one thing every cast
 * carries.
 *
 * It gathers the medium onto a ring around the seal and never into a point,
 * because a medium that piles into the middle is a stain over the seal. Ground
 * truth section 9 makes the medium a floating suspension, so everything
 * ambient is all but weightless here whatever its element weighs.
 */

import { joinHold, type FieldSample, type FieldTerm } from './field.js';

export interface MediumTerm extends FieldTerm {
	/** Seal units per second the medium draws toward the ring. */
	draw: number;
	/** Tangential seal units per second the settled medium keeps on the ring. */
	wander: number;
	/** Radius the medium gathers onto. */
	ring: number;
	/** Seal units above the paper the medium hovers under. */
	ceiling: number;
	/** 0..1, the drive this step. */
	strength: number;
}

const MEDIUM_TUNING = {
	/** Seal units over which the draw eases to rest on the ring. */
	soft: 0.5,
	/** Per second: how hard the lid pushes back what climbs over the ceiling. */
	lid: 4,
	/** How loosely the medium is held. It drifts, it is never marched. */
	hold: 0.6,
	/** Share of its weight the medium is spared (section 9). */
	afloat: 0.88,
	/** Share of its churn the medium is spared. Weather, not boil. */
	calm: 0.65
} as const;

export function createMediumTerm(): MediumTerm {
	return {
		group: 'ambient',
		draw: 0,
		wander: 0,
		ring: 0.95,
		ceiling: 0.5,
		strength: 0,
		add(sample: FieldSample): void {
			sample.lift = Math.max(sample.lift, MEDIUM_TUNING.afloat);
			sample.calm = Math.max(sample.calm, MEDIUM_TUNING.calm);
			if (this.strength <= 0) return;
			const rho = Math.hypot(sample.x, sample.y);
			const outX = rho > 1e-4 ? sample.x / rho : 0;
			const outY = rho > 1e-4 ? sample.y / rho : 0;
			// It only gathers from outside the ring. Nothing pushes the middle
			// out, so a pull on the same seal can fill its own mouth.
			const radial =
				rho > this.ring ? -this.draw * Math.tanh((rho - this.ring) / MEDIUM_TUNING.soft) : 0;
			const ratio = rho / Math.max(0.1, this.ring);
			const turn = (this.wander * 2 * ratio) / (1 + ratio * ratio);
			sample.ux += outX * radial - outY * turn;
			sample.uy += outY * radial + outX * turn;
			if (sample.z > this.ceiling) {
				sample.uz -= (sample.z - this.ceiling) * MEDIUM_TUNING.lid;
			}
			joinHold(sample, MEDIUM_TUNING.hold * this.strength);
		}
	};
}
