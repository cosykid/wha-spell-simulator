/**
 * @file The fan term: R-07's dispersion as a sheet of drive hugging the paper.
 *
 * The push peaks off the centre and thins as it runs, the way one flow
 * spreads over a widening ring, and a lid keeps it on the plane. R-13's
 * routed vessel uses the same sheet with a `swirl` and no push, so it stirs
 * what it cannot spread.
 *
 * The pour is uneven by bearing (`fingers.ts`), so it runs out in tongues that
 * reach and fall back, and never as a ring that grows.
 */

import { joinHold, type FieldSample, type FieldTerm } from './field.js';
import { tongueAt } from './fingers.js';
import { smooth01 } from '../volume/noise.js';

export interface FanTerm extends FieldTerm {
	/** Seal units per second outward at the core radius. */
	speed: number;
	/** Tangential seal units per second at the core radius. */
	swirl: number;
	/** Radius where the push peaks, so the centre is not a singularity. */
	core: number;
	/** Seal units above the paper the sheet may stand. */
	ceiling: number;
	/** Seal units the front has reached. The push ends there. */
	outer: number;
	/** Seal units per second the lip lifts off the paper. */
	rise: number;
	/** 0..1, how unevenly the sheet runs by bearing, and the phase its tongues move on. */
	fingers: number;
	fingerPhase: number;
	/** 0..1, the drive this step. */
	strength: number;
	/** R-29. 0 an even pour to 1 a pour along one line, and that unit line in the paper. */
	squeeze: number;
	squeezeX: number;
	squeezeY: number;
}

/** Share of its speed and reach a full squeeze adds along its line and takes off across it. */
const POUR_ALONG = 0.7;

/** Per second: how hard the lid pushes back what climbs over the ceiling. */
const LID = 5;

/** Share of its reach a full tongue runs past the front, and a slack bearing falls short by. */
const TONGUE_REACH = 0.45;

export function createFanTerm(): FanTerm {
	return {
		group: 'own',
		speed: 0,
		swirl: 0,
		core: 0.4,
		ceiling: 0.35,
		outer: 1,
		rise: 0,
		fingers: 0,
		fingerPhase: 0,
		strength: 0,
		squeeze: 0,
		squeezeX: 1,
		squeezeY: 0,
		add(sample: FieldSample): void {
			if (this.strength <= 0) return;
			const rho = Math.hypot(sample.x, sample.y);
			const outX = rho > 1e-4 ? sample.x / rho : 0;
			const outY = rho > 1e-4 ? sample.y / rho : 0;
			const core = Math.max(0.05, this.core);
			const ratio = rho / core;
			// One at the core radius, falling as one over the radius beyond it.
			const profile = (2 * ratio) / (1 + ratio * ratio);
			// A tongue runs faster and further than the bearing beside it.
			const fingered = this.fingers > 0 ? this.fingers * tongueAt(outX, outY, this.fingerPhase) : 0;
			// Signs that pull apart along one line pour along it: one at a bearing
			// on the line, minus one square across it, and nothing counted between.
			const onLine = outX * this.squeezeX + outY * this.squeezeY;
			const poured = this.squeeze * POUR_ALONG * (2 * onLine * onLine - 1);
			const tongue = Math.max(-0.95, fingered + poured);
			const outer = this.outer * (1 + TONGUE_REACH * tongue);
			const front = 1 - smooth01((rho - outer) / 0.45);
			const ceiling = Math.max(0.05, this.ceiling);
			const low = sample.z / ceiling;
			const sheet = Math.exp(-low * low);
			const run = this.speed * (1 + tongue) * profile * front * sheet;
			const stir = this.swirl * profile * sheet;
			sample.ux += outX * run - outY * stir;
			sample.uy += outY * run + outX * stir;
			// The lip rears where the front is, and the lid holds the rest down.
			sample.uz += this.rise * smooth01((rho - outer + 0.5) / 0.4) * front * sheet;
			if (sample.z > ceiling) sample.uz -= (sample.z - ceiling) * LID * this.strength;
			joinHold(sample, this.strength * sheet * front * Math.min(1, 1.6 * profile));
		}
	};
}
