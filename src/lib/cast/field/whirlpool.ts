/**
 * @file The whirlpool term: R-35's straight pull. The page's matter wound in
 * flat, faster the nearer it comes, and swallowed at the seal.
 *
 * It is a drain. Matter fed at the rim is drawn in and carried round, and
 * both speeds rise toward the eye the way anything that drains to a point
 * speeds up. The pool has a surface, which dishes down to the paper at the
 * eye, and what reaches the eye is spent there. That is what keeps a pool
 * from piling up on its own seal.
 *
 * Like the intake it stands in for, it acts on the world's matter and never
 * on the spell's own (ground truth section 7).
 */

import { bear, joinHold, type FieldSample, type FieldTerm } from './field.js';
import { smooth01 } from '../volume/noise.js';

export interface WhirlpoolTerm extends FieldTerm {
	/** The way it turns: 1 counter-clockwise seen from +z, -1 clockwise. */
	sense: number;
	/** Seal units per second inward at the rim, and around it there. */
	draw: number;
	turn: number;
	/** Seal units from the axis the pool reaches, and the radius of its eye. */
	rim: number;
	eye: number;
	/** Per second: how fast the whole pool is spent. Zero until it is let go. */
	spending: number;
	/** 0..1, the drive this step. */
	strength: number;
}

const WHIRLPOOL_TUNING = {
	/** How steeply the turn and the draw rise toward the eye, as powers of rim over radius. */
	turnGain: 0.8,
	drawGain: 0.3,
	/**
	 * Seal units above the paper the pool's surface stands at its rim. It
	 * dishes down from there to the paper at the eye, by this power of the way
	 * out, so a pool is a bowl and never a puddle.
	 */
	surface: 0.42,
	dish: 1.4,
	/** Per second: how hard matter is brought to that surface. */
	level: 6,
	/** Seal units above its own surface the pool still reaches. */
	layer: 0.4,
	/** Seal units past the rim over which the pool takes hold of what is fed to it. */
	lip: 0.5,
	/** How firmly the pool carries what is in it, and how much of its ageing and churn it spares. */
	holds: 0.85,
	keeps: 0.75,
	calms: 0.7,
	/** Per second: how fast the eye spends what reaches it. */
	swallows: 24
} as const;

export function createWhirlpoolTerm(): WhirlpoolTerm {
	return {
		group: 'ambient',
		sense: 1,
		draw: 0.8,
		turn: 0.6,
		rim: 1.8,
		eye: 0.16,
		spending: 0,
		strength: 0,
		add(sample: FieldSample): void {
			if (this.strength <= 0) return;
			const rho = Math.hypot(sample.x, sample.y);
			const past = (rho - this.rim) / WHIRLPOOL_TUNING.lip;
			if (past > 2) return;
			const out = Math.min(1, Math.max(0, (rho - this.eye) / (this.rim - this.eye)));
			const surface = WHIRLPOOL_TUNING.surface * Math.pow(out, WHIRLPOOL_TUNING.dish);
			const over = Math.max(0, sample.z - surface) / WHIRLPOOL_TUNING.layer;
			const held = this.strength * (past > 0 ? Math.exp(-past * past) : 1) * Math.exp(-over * over);
			if (held < 1e-3) return;
			const outX = rho > 1e-4 ? sample.x / rho : 1;
			const outY = rho > 1e-4 ? sample.y / rho : 0;
			// Inside the eye the pool turns as one body and has nowhere left to draw to.
			const inEye = rho < this.eye ? rho / this.eye : 1;
			const near = this.rim / Math.max(rho, this.eye);
			const around =
				this.sense * this.turn * Math.pow(near, WHIRLPOOL_TUNING.turnGain) * inEye * held;
			const inward = this.draw * Math.pow(near, WHIRLPOOL_TUNING.drawGain) * inEye * held;
			sample.ux += -outX * inward - outY * around;
			sample.uy += -outY * inward + outX * around;
			sample.uz += (surface - sample.z) * WHIRLPOOL_TUNING.level * held;
			// The pool carries its own surface, or a heavy row would lie on the paper.
			bear(sample, held);
			// The turn is held on its circle, or heavy matter would fly the bend.
			if (rho > 0.03) {
				const bend = (around * around) / rho;
				sample.ax -= outX * bend;
				sample.ay -= outY * bend;
			}

			joinHold(sample, WHIRLPOOL_TUNING.holds * held, held);
			sample.calm = Math.max(sample.calm, WHIRLPOOL_TUNING.calms * held);
			const swallowed = 1 - smooth01((rho - this.eye) / (0.5 * this.eye));
			sample.keep = Math.max(sample.keep, WHIRLPOOL_TUNING.keeps * held * (1 - swallowed));
			sample.spend = Math.max(
				sample.spend,
				(WHIRLPOOL_TUNING.swallows * swallowed + this.spending) * held
			);
		}
	};
}
