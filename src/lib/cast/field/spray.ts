/**
 * @file The spray term: R-33's dispersion. A nozzle that throws, and nothing
 * after it.
 *
 * Every other term carries its matter the whole way. This one lets go. Inside
 * the nozzle matter takes the throw, up and out on whatever bearing it stands
 * at. Past it nothing steers, so an arc is its row's own weight and drag from
 * there: water comes down over the page, flame drifts up and stone drops
 * short. What the spray does keep is the feed. An arc is fed for as long as
 * it flies, or a flame thrown off the seal would starve a hand's breadth out.
 *
 * How steeply the nozzle throws is uneven by bearing and the unevenness
 * moves, so a spray is arcs and never an umbrella.
 */

import { joinHold, type FieldSample, type FieldTerm } from './field.js';
import { vnoise } from '../volume/noise.js';
import { clamp } from '../../utils/geometry.js';

export interface SprayTerm extends FieldTerm {
	/** Where the nozzle stands, seal space. */
	rootX: number;
	rootY: number;
	rootZ: number;
	/** Seal units per second an arc leaves at. */
	speed: number;
	/** Sines of the lowest and the highest elevation an arc leaves at. */
	loftLo: number;
	loftHi: number;
	/** Where the unevenness is in its turning. The cell moves it with the clock. */
	phase: number;
	/** 0..1, the drive this step. */
	strength: number;
}

const SPRAY_TUNING = {
	/** Seal units from the root inside which the nozzle throws. */
	nozzle: 0.42,
	/** How many times further than its hold the nozzle's aim reaches, squared. */
	aims: 9,
	/** Seal units from the root the spray still feeds what it threw. */
	feeds: 3.2,
	/** Share of its feed an arc gets, and of its ageing the spray suspends. */
	fed: 0.9,
	keeps: 0.2,
	/** Share of its own churn an arc is spared. A thrown thing keeps its line. */
	calms: 0.4,
	/**
	 * Seal units from the root inside which what is thrown is parted from its
	 * kin. Matter that clung there would take up the mean of every bearing's
	 * throw, which is no throw at all.
	 */
	parts: 1.1,
	/** How coarse the unevenness is round the nozzle, and how hard it is stretched. */
	grain: 1.7,
	contrast: 1.9
} as const;

export function createSprayTerm(): SprayTerm {
	return {
		group: 'own',
		rootX: 0,
		rootY: 0,
		rootZ: 0.14,
		speed: 2.4,
		loftLo: 0.3,
		loftHi: 0.8,
		phase: 0,
		strength: 0,
		add(sample: FieldSample): void {
			if (this.strength <= 0) return;
			const dx = sample.x - this.rootX;
			const dy = sample.y - this.rootY;
			const dz = sample.z - this.rootZ;
			const flat = Math.hypot(dx, dy);
			const dist = Math.hypot(flat, dz);
			const far = dist / SPRAY_TUNING.feeds;
			if (far > 2) return;
			const reached = this.strength * Math.exp(-far * far);
			const near = dist / SPRAY_TUNING.nozzle;
			const thrown = this.strength * Math.exp(-near * near);
			// The throw is as hard at the nozzle's edge as at its middle, and only
			// the hold on it fades. A throw that faded with its hold would slow a
			// light row back down on its way out.
			const aimed = this.strength * Math.exp(-(near * near) / SPRAY_TUNING.aims);
			if (aimed > 1e-3) {
				const outX = flat > 1e-4 ? dx / flat : 1;
				const outY = flat > 1e-4 ? dy / flat : 0;
				const uneven = vnoise(
					outX * SPRAY_TUNING.grain + 3.1,
					outY * SPRAY_TUNING.grain - 5.7,
					this.phase
				);
				const lot = clamp(0.5 + 0.5 * uneven * SPRAY_TUNING.contrast);
				const loft = this.loftLo + (this.loftHi - this.loftLo) * lot;
				const run = this.speed * aimed;
				const along = Math.sqrt(Math.max(0, 1 - loft * loft)) * run;
				sample.ux += outX * along;
				sample.uy += outY * along;
				sample.uz += loft * run;
			}
			const close = dist / SPRAY_TUNING.parts;
			sample.loose = Math.max(sample.loose, this.strength * Math.exp(-close * close));
			joinHold(sample, thrown, Math.max(thrown, SPRAY_TUNING.fed * reached));
			sample.keep = Math.max(sample.keep, SPRAY_TUNING.keeps * reached);
			sample.calm = Math.max(sample.calm, SPRAY_TUNING.calms * reached);
		}
	};
}
