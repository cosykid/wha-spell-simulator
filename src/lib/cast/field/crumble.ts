/**
 * @file The crumble term: R-27's crush. A lump is drawn together over the
 * seal, broken, and let fall as grains.
 *
 * Three pushes, and the cell says how much of each there is this step. The
 * raise draws matter to one place and bears it, which is the lump. The break
 * throws it out from that place. The fall weighs it down whatever it is made
 * of, because a grain of flame is still a grain: it pours where a flame would
 * rise, and it does not boil on the way.
 *
 * The lump is a place that moves. Its cell forms it on the seal and lifts it,
 * so the raise carries what it holds at the lump's own speed. A heavy row
 * could never climb into a lump that waited for it in the air.
 */

import { bear, joinHold, type FieldSample, type FieldTerm } from './field.js';
import { smooth01, vnoise } from '../volume/noise.js';

export interface CrumbleTerm extends FieldTerm {
	/** Seal units above the paper the lump stands at this step, and across it. */
	z: number;
	size: number;
	/** Seal units across the lump before it was squeezed. A break reaches all of it. */
	wholeSize: number;
	/** Seal units per second the lump is being lifted at this step. */
	rising: number;
	/** 0..1 of each push this step. The cell runs them through its cycle. */
	raise: number;
	shatter: number;
	fall: number;
	/** Seal units per second the break throws at. */
	throwSpeed: number;
	/** Which break this is. Each one tears along different lines. */
	breakPhase: number;
}

const CRUMBLE_TUNING = {
	/** Per second: how fast the raise draws matter in, and the pace it never exceeds. */
	draws: 6,
	paceCap: 2.6,
	/** Per second squared: how hard the raise pulls matter to the lump, whatever it weighs. */
	well: 22,
	/** How many lump sizes away the raise still reaches. It is whole inside one. */
	reach: 2.4,
	/** Share of its ageing a lump suspends, and of its churn it quiets. */
	keeps: 0.85,
	calms: 0.85,
	/**
	 * How coarse the pieces of a break are, and how unevenly it throws them.
	 * A noise on the sphere of bearings, so a lump tears into pieces of no
	 * count: some bearings are flung and some barely leave.
	 */
	pieceGrain: 2.3,
	pieceContrast: 2.4,
	/**
	 * Per second: how fast the break gives matter its throw, whatever it
	 * weighs. A break is a blow and not a current, so a heavy row is flung by
	 * it as far as a light one.
	 */
	blow: 16,
	/** Share of its bond to its kin a break takes from matter, and a fall keeps from it. */
	breaks: 1,
	/** Seal units per second squared a grain falls at, on top of its own weight. */
	grainWeight: 5.2,
	/** Share of its churn a falling grain loses, and how much a grain is still fed. */
	grainCalms: 0.9,
	grainFed: 0.7
} as const;

export function createCrumbleTerm(): CrumbleTerm {
	return {
		group: 'own',
		z: 0.6,
		size: 0.3,
		wholeSize: 0.3,
		rising: 0,
		raise: 0,
		shatter: 0,
		fall: 0,
		throwSpeed: 2.2,
		breakPhase: 0,
		add(sample: FieldSample): void {
			if (this.raise <= 0 && this.shatter <= 0 && this.fall <= 0) return;
			const dz = sample.z - this.z;
			const dist = Math.hypot(sample.x, sample.y, dz);
			const within = dist / this.size;
			const inLump = Math.exp(-within * within);
			if (this.raise > 0) {
				const reached = this.raise * (1 - smooth01((within - 1) / (CRUMBLE_TUNING.reach - 1)));
				const pace =
					(Math.min(CRUMBLE_TUNING.paceCap, dist * CRUMBLE_TUNING.draws) / (dist || 1)) * reached;
				sample.ux -= sample.x * pace;
				sample.uy -= sample.y * pace;
				// Carried at the lump's own speed through its whole reach, or
				// the lump would leave its matter behind as it lifts.
				sample.uz += this.rising * reached - dz * pace;
				// A heavy row barely follows a drive, so the lump has a well as well.
				const well = CRUMBLE_TUNING.well * reached;
				sample.ax -= sample.x * well;
				sample.ay -= sample.y * well;
				sample.az -= dz * well;
				joinHold(sample, reached);
				bear(sample, reached);
				sample.keep = Math.max(sample.keep, CRUMBLE_TUNING.keeps * this.raise * inLump);
				sample.calm = Math.max(sample.calm, CRUMBLE_TUNING.calms * this.raise * inLump);
			}
			if (this.shatter > 0 && dist > 1e-4) {
				const grain = CRUMBLE_TUNING.pieceGrain / dist;
				const piece = vnoise(
					sample.x * grain + this.breakPhase * 7.3,
					sample.y * grain - this.breakPhase * 3.1,
					dz * grain
				);
				const flung = Math.max(0.15, 1 + CRUMBLE_TUNING.pieceContrast * piece);
				// A squeezed lump is no smaller than its matter lets it be, so the
				// break reaches the lump as it was and not the size it was asked to.
				const whole = dist / this.wholeSize;
				const inBreak = this.shatter * Math.exp(-whole * whole);
				const thrown = (this.throwSpeed * flung * inBreak) / dist;
				sample.ux += sample.x * thrown;
				sample.uy += sample.y * thrown;
				sample.uz += dz * thrown;
				sample.ax += sample.x * thrown * CRUMBLE_TUNING.blow;
				sample.ay += sample.y * thrown * CRUMBLE_TUNING.blow;
				sample.az += dz * thrown * CRUMBLE_TUNING.blow;
				joinHold(sample, inBreak);
				sample.loose = Math.max(sample.loose, CRUMBLE_TUNING.breaks * inBreak);
			}
			if (this.fall > 0) {
				sample.loose = Math.max(sample.loose, CRUMBLE_TUNING.breaks * this.fall);
				sample.az -= CRUMBLE_TUNING.grainWeight * this.fall;
				sample.calm = Math.max(sample.calm, CRUMBLE_TUNING.grainCalms * this.fall);
				joinHold(sample, 0, CRUMBLE_TUNING.grainFed * this.fall);
			}
		}
	};
}
