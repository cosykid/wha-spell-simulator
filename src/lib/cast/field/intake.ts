/**
 * @file The intake term: R-13's ambient coupling, ground truth section 7.
 *
 * It acts on the ambient medium and never on the spell's own matter, or
 * grasping wind would swallow its own burst. Three channels, as section 7
 * states them. A signed sink draws the medium in to the mouth or pushes it
 * away, one kernel read both ways. A drag carries it along the arrows. A twist
 * turns it the way the arrows turn, and only the twist lifts, so a straight
 * pull is a flat inflow and a slanted one is a hollow climbing vortex.
 *
 * What arrives stagnates into the grasped cushion and stops ageing there.
 */

import { joinHold, type FieldSample, type FieldTerm } from './field.js';
import { smooth01 } from '../volume/noise.js';

export interface IntakeTerm extends FieldTerm {
	/** Seal units per second inward. Negative pushes the medium away. */
	draw: number;
	/** Tangential seal units per second where the twist peaks. */
	swirl: number;
	/** Seal units per second the medium is dragged along `lateral`. */
	driftX: number;
	driftY: number;
	/** Radius of the mouth: where the grasp keeps what arrives, and where a twist peaks. */
	mouth: number;
	/** Radius a twist holds open at the centre. Zero for a straight pull, which fills the disc. */
	eye: number;
	/** Seal units per second the twist pumps up around the eye. */
	rise: number;
	/** Seal units above the paper the stream may climb to. */
	ceiling: number;
	/** 0..1, the drive this step. */
	strength: number;
}

const INTAKE_TUNING = {
	/** Seal units from the axis the coupling reaches. */
	reach: 2.2,
	/** Seal units over which the inflow eases onto the mouth. */
	soft: 0.35,
	/** Per second: how hard the lid pushes back what climbs over the ceiling. */
	lid: 5,
	/** Seal units of height the coupling is thick. */
	layer: 0.9,
	/**
	 * Share of a twist's speed the medium near the paper is swept in toward the
	 * eye at. A turning fluid over a floor always converges there, and without
	 * it a pure twist only stirs what it was born beside.
	 */
	entrain: 0.6,
	/** Seal units of height that sweep is thick. */
	floorLayer: 0.3,
	/** Share of its ageing the twist suspends in what rides its wall. */
	wallKeep: 0.6,
	/** Seal units across the wall a twist climbs. */
	wall: 0.3
} as const;

export function createIntakeTerm(): IntakeTerm {
	return {
		group: 'ambient',
		draw: 0,
		swirl: 0,
		driftX: 0,
		driftY: 0,
		mouth: 0.4,
		eye: 0,
		rise: 0,
		ceiling: 0.7,
		strength: 0,
		add(sample: FieldSample): void {
			if (this.strength <= 0) return;
			const rho = Math.hypot(sample.x, sample.y);
			const outX = rho > 1e-4 ? sample.x / rho : 0;
			const outY = rho > 1e-4 ? sample.y / rho : 0;
			const far = rho / INTAKE_TUNING.reach;
			const near = Math.exp(-far * far);
			const low = Math.exp(-sample.z / INTAKE_TUNING.layer);
			const mouth = Math.max(0.08, this.mouth);
			const eye = Math.max(0, this.eye);
			let radial: number;
			if (this.draw >= 0) {
				// The sink eases to rest where the eye begins. A straight pull has
				// no eye, so it runs to the centre and the cushion fills the disc.
				const swept =
					INTAKE_TUNING.entrain *
					Math.abs(this.swirl) *
					Math.exp(-sample.z / INTAKE_TUNING.floorLayer);
				radial =
					rho >= eye
						? -(this.draw + swept) * Math.tanh((rho - eye) / INTAKE_TUNING.soft)
						: Math.max(this.draw, Math.abs(this.swirl)) * (1 - rho / eye);
			} else {
				// The same kernel un-reversed: a push that is strongest at the brim.
				radial = -this.draw * (0.35 + 0.65 * smooth01(rho / mouth));
			}
			radial *= near * low;

			const ratio = rho / Math.max(mouth, 0.3);
			const turn = ((this.swirl * 2 * ratio) / (1 + ratio * ratio)) * near * low;
			sample.ux += outX * radial - outY * turn + this.driftX * near * low;
			sample.uy += outY * radial + outX * turn + this.driftY * near * low;

			const off = (rho - mouth) / INTAKE_TUNING.wall;
			const onWall = Math.exp(-off * off);
			const under = 1 - smooth01(sample.z / this.ceiling);
			sample.uz += this.rise * onWall * under;
			if (sample.z > this.ceiling) {
				sample.uz -= (sample.z - this.ceiling) * INTAKE_TUNING.lid * this.strength;
			}

			joinHold(sample, this.strength * near * Math.max(low, 0.4));
			sample.calm = Math.max(sample.calm, 0.7 * this.strength * near);
			// The grasp keeps what it has gathered (section 7's capacitor).
			if (this.draw > 0) {
				const grasped = 1 - smooth01((rho - mouth) / 0.4);
				sample.keep = Math.max(sample.keep, 0.85 * this.strength * grasped * low);
			}
			// What climbs a twist's wall is carried, so it lasts the climb.
			if (this.rise > 0) {
				sample.keep = Math.max(sample.keep, INTAKE_TUNING.wallKeep * this.strength * onWall);
			}
			// The turn is held on its circle below the ceiling. Above it nothing
			// holds it, so the top of a climbing twist is flung open.
			if (rho > 0.03) {
				const inward = ((turn * turn) / rho) * this.strength * under;
				sample.ax -= outX * inward;
				sample.ay -= outY * inward;
			}
		}
	};
}
