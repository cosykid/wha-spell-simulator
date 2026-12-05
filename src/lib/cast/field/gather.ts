/**
 * @file The gather term: R-25's collection. Matter comes down onto the seal
 * from above and around it, and what arrives is kept there.
 *
 * It is the one term that runs inward on the spell's own matter. The pull is
 * slow far out and quick near the seal, with a fall added aloft, so what is
 * gathered comes in as streaks that steepen and converge. They end in a mound
 * that bears and keeps what reaches it, which is the store the rest of the
 * spell draws on.
 */

import { bear, joinHold, type FieldSample, type FieldTerm } from './field.js';
import { smooth01 } from '../volume/noise.js';

export interface GatherTerm extends FieldTerm {
	/** Seal units above the paper the matter arrives at. */
	z: number;
	/** Seal units from there the pull reaches. */
	radius: number;
	/** Seal units per second at the end of the fall. */
	speed: number;
	/** Seal units across the mound that keeps what arrives. */
	mound: number;
	/** 0..1, the drive this step. */
	strength: number;
	/** 0..1, how much the mound still keeps. It lets go in the afterglow. */
	keeping: number;
}

const GATHER_TUNING = {
	/** Share of its full speed the pull has at its far edge. */
	farPace: 0.6,
	/** Seal units past its radius over which the pull runs out. */
	edgeSoft: 0.3,
	/** Share of the speed added straight down aloft, and the height it is full at. */
	fall: 0.55,
	fallFrom: 0.5,
	fallFull: 1.6,
	/** How firmly an in-falling streak is steered. Firm: rain keeps its line. */
	holds: 0.85,
	keeps: 0.6,
	/** Share of its weight the pull bears on the way in, so a heavy row comes in on its line too. */
	carries: 0.9,
	/** Share of its weight the mound bears, of its ageing it suspends and of its churn it quiets. */
	bears: 0.7,
	moundKeeps: 0.9,
	moundCalms: 0.6
} as const;

export function createGatherTerm(): GatherTerm {
	return {
		group: 'own',
		z: 0.22,
		radius: 2,
		speed: 1.6,
		mound: 0.5,
		strength: 0,
		keeping: 0,
		add(sample: FieldSample): void {
			const dz = sample.z - this.z;
			const dist = Math.hypot(sample.x, sample.y, dz);
			const inMound = 1 - smooth01(dist / this.mound);
			if (this.keeping > 0 && inMound > 0) {
				const kept = this.keeping * inMound;
				bear(sample, GATHER_TUNING.bears * kept);
				sample.keep = Math.max(sample.keep, GATHER_TUNING.moundKeeps * kept);
				sample.calm = Math.max(sample.calm, GATHER_TUNING.moundCalms * kept);
				joinHold(sample, 0, kept);
			}
			if (this.strength <= 0 || dist < 1e-4) return;
			const far = dist / this.radius;
			const reach = this.strength * (1 - smooth01((dist - this.radius) / GATHER_TUNING.edgeSoft));
			if (reach <= 0) return;
			const pace =
				this.speed *
				(GATHER_TUNING.farPace + (1 - GATHER_TUNING.farPace) * (1 - Math.min(1, far))) *
				(1 - inMound);
			const inward = (-pace * reach) / dist;
			sample.ux += sample.x * inward;
			sample.uy += sample.y * inward;
			sample.uz +=
				dz * inward -
				GATHER_TUNING.fall *
					this.speed *
					reach *
					smooth01((sample.z - GATHER_TUNING.fallFrom) / GATHER_TUNING.fallFull);
			joinHold(sample, GATHER_TUNING.holds * reach * (1 - inMound), reach);
			bear(sample, GATHER_TUNING.carries * reach * (1 - inMound));
			sample.keep = Math.max(sample.keep, GATHER_TUNING.keeps * reach);
		}
	};
}
