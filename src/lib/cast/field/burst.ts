/**
 * @file The burst term: R-01's strike, ground truth section 3's shockwave.
 *
 * A hemispherical fan from a point just under the seal, so flow near the
 * paper runs out along it and flow over the centre runs up. It decays with
 * distance, and its drive is an event the score ends early.
 *
 * It needs no steering of its own. Section 3 bends the burst along the column
 * aggregate, and here that falls out of the sum: the jet standing in the
 * burst carries the same matter, so a driven seal makes one steered flow.
 *
 * A shock is ragged. It throws harder along some bearings than others
 * (`fingers.ts`), so the strike is a splash with spikes and not a dome.
 */

import { joinHold, type FieldSample, type FieldTerm } from './field.js';
import { tongueAt } from './fingers.js';

export interface BurstTerm extends FieldTerm {
	/** Seal units per second at the seal. */
	speed: number;
	/** Seal units over which the impulse falls to 1/e. */
	reach: number;
	/** R-13's lens, one and up. It refracts the fan toward the seal axis. */
	focus: number;
	/** 0..1, how ragged the front is by bearing, and the phase that says where its spikes stand. */
	fingers: number;
	fingerPhase: number;
	/** 0..1, the drive this step. */
	strength: number;
}

/** Seal units under the paper the fan spreads from. */
const VIRTUAL_DEPTH = 0.3;

/** Seal units off the axis at which a bearing has half its say. Straight up has no bearing. */
const EVEN_CORE = 0.18;

export function createBurstTerm(): BurstTerm {
	return {
		group: 'own',
		speed: 0,
		reach: 1,
		focus: 1,
		fingers: 0,
		fingerPhase: 0,
		strength: 0,
		add(sample: FieldSample): void {
			if (this.strength <= 0) return;
			// Section 8: a focused bare ring is a narrow rising plume. The lens
			// lowers the point the fan spreads from, so every ray steepens.
			const zUp = sample.z + VIRTUAL_DEPTH * this.focus + (this.focus - 1) * 0.9;
			const length = Math.hypot(sample.x, sample.y, zUp) || 1;
			const distance = Math.hypot(sample.x, sample.y, sample.z);
			const reach = Math.max(0.1, this.reach);
			const flat = Math.hypot(sample.x, sample.y);
			const spike =
				this.fingers > 0 && flat > 1e-4
					? this.fingers *
						tongueAt(sample.x / flat, sample.y / flat, this.fingerPhase) *
						(flat / (flat + EVEN_CORE))
					: 0;
			const push = this.speed * Math.exp(-distance / reach) * (1 + spike);
			sample.ux += (sample.x / length) * push;
			sample.uy += (sample.y / length) * push;
			sample.uz += (zUp / length) * push;
			joinHold(sample, this.strength * Math.exp(-distance / (reach * 1.3)));
		}
	};
}
