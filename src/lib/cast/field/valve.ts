/**
 * @file The valve term: R-09's region, ground truth section 5.
 *
 * A region is a valve and never an engine, so this term is two things. It
 * carries the exhaust: a channel of drive leaving the opening along the
 * direction the aperture gives each point. And it gates whatever else the
 * seal drives, section 5's louver in its three steps: clip what runs against
 * the exhaust, bias what is left along it, and conserve the speed, because
 * the blocked budget re-exits through what is open.
 *
 * The same aperture read with a different exhaust is a different
 * manifestation. A pinch on the ring raises a curtain, a moat fans outward,
 * a point is a needle and a lateral gate is a sheet along the paper.
 */

import { joinHold, type FieldGroup, type FieldSample, type FieldTerm } from './field.js';
import { smooth01 } from '../volume/noise.js';
import type { ApertureShape } from './aperture.js';

export interface ValveTerm extends FieldTerm {
	/** Seal units per second along the exhaust. Zero gates without driving. */
	speed: number;
	/** Seal units along the exhaust the push lasts. */
	reach: number;
	/** 0..1, how strictly the gate masks (R-09). */
	hardness: number;
	/** 0..1, the drive this step. */
	strength: number;
}

const VALVE_TUNING = {
	/** Exhaust this steep leaves the paper. Anything flatter runs along it. */
	rising: 0.2,
	/** Share of the reach over which the push holds before it eases. */
	sustain: 0.6,
	/** Seal units of height a sheet along the paper is thick. */
	sheet: 0.4,
	/** Seal units behind the opening where a sheet begins. */
	back: 0.3,
	/** Channeling push per unit of hardness, as a share of the gated speed. */
	bias: 1.5,
	/** Seal units from the axis the gate governs. */
	governs: 2.2,
	/** Seal units above the opening its own matter is still fed, however the exhaust leans. */
	plume: 0.9
} as const;

const direction = { x: 0, y: 0, z: 1 };

export function createValveTerm(shape: ApertureShape, group: FieldGroup): ValveTerm {
	return {
		group,
		speed: 0,
		reach: 1,
		hardness: 0,
		strength: 0,
		add(sample: FieldSample): void {
			if (this.strength <= 0 || this.speed === 0) return;
			shape.directionAt(sample.x, sample.y, direction);
			const reach = Math.max(0.05, this.reach);
			let along: number;
			let cover: number;
			if (direction.z >= VALVE_TUNING.rising) {
				// Follow the exhaust back down to the paper and ask whether it left
				// the opening there.
				along = sample.z / direction.z;
				cover = shape.covers(sample.x - direction.x * along, sample.y - direction.y * along);
			} else {
				// A sheet along the paper: the opening swept the way it exhausts.
				const planar = Math.hypot(direction.x, direction.y) || 1;
				const ex = direction.x / planar;
				const ey = direction.y / planar;
				const dx = sample.x - shape.center.x;
				const dy = sample.y - shape.center.y;
				along = dx * ex + dy * ey;
				const across = Math.abs(dy * ex - dx * ey);
				const low = sample.z / VALVE_TUNING.sheet;
				cover =
					(1 - smooth01((across - shape.radius) / (0.4 * shape.radius + 0.1))) *
					smooth01((along + shape.radius + VALVE_TUNING.back) / VALVE_TUNING.back) *
					Math.exp(-low * low);
				along = Math.max(0, along);
			}
			// What stands over the opening is still in its heat, whichever way
			// the exhaust leans. It is fed there and not carried, so a light row
			// rises off a moat as a ring of its own instead of melting in it.
			const over =
				shape.covers(sample.x, sample.y) * (1 - smooth01((sample.z - VALVE_TUNING.plume) / 0.3));
			if (cover <= 0 && over <= 0) return;
			const pushing = 1 - smooth01((along / reach - VALVE_TUNING.sustain) / 0.85);
			const run = this.speed * cover * pushing;
			sample.ux += direction.x * run;
			sample.uy += direction.y * run;
			sample.uz += direction.z * run;
			const held = this.strength * cover * (1 - smooth01((along / reach - 1.05) / 0.5));
			joinHold(sample, held, Math.max(held, this.strength * over));
		},
		gate(sample: FieldSample): void {
			const before = Math.hypot(sample.ux, sample.uy, sample.uz);
			if (before < 1e-6 || this.strength <= 0) return;
			const far = Math.hypot(sample.x, sample.y) / VALVE_TUNING.governs;
			const firm = this.hardness * this.strength * (1 - smooth01(far - 0.5));
			if (firm <= 0) return;
			shape.directionAt(sample.x, sample.y, direction);
			const against = sample.ux * direction.x + sample.uy * direction.y + sample.uz * direction.z;
			const clip = against < 0 ? -against * firm : 0;
			const push = clip + VALVE_TUNING.bias * firm * before;
			sample.ux += direction.x * push;
			sample.uy += direction.y * push;
			sample.uz += direction.z * push;
			const after = Math.hypot(sample.ux, sample.uy, sample.uz);
			if (after < 1e-6) {
				// Fully blocked: up is the one way no in-plane gate can forbid.
				sample.ux = 0;
				sample.uy = 0;
				sample.uz = before;
				return;
			}
			const keep = before / after;
			sample.ux *= keep;
			sample.uy *= keep;
			sample.uz *= keep;
		}
	};
}
