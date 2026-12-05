/**
 * @file The wave term: R-31's fronts. A flat aim has no height to stand a
 * column in, so it is spent as walls that leave one edge of the seal, cross
 * it and run on over the page.
 *
 * A front is a ridge that travels. It bears the matter in it, rolls its crest
 * forward over its foot, and loses height as it runs, so a wave of a heavy row
 * leaves a wet track behind it and breaks down into it.
 */

import { bear, joinHold, type FieldSample, type FieldTerm } from './field.js';
import { blankTrain, memberOffset, type Train } from './train.js';
import { smooth01 } from '../volume/noise.js';

export interface WaveTerm extends FieldTerm {
	/** Unit, in the paper. The way the fronts run. */
	headX: number;
	headY: number;
	/** Seal units along the heading the fronts leave from. Negative is upstream of the seal. */
	start: number;
	/** Seal units to either side of the heading a front spans. */
	breadth: number;
	/** Seal units a front stands tall as it leaves. */
	crest: number;
	/** Seal units a front runs before it has lost most of its height. */
	run: number;
	train: Train;
	/** 0..1, the drive this step. */
	strength: number;
}

const WAVE_TUNING = {
	/** Seal units through a front, and how much longer its back slope is. */
	thick: 0.2,
	back: 2.4,
	/** Seal units over which a front ends at its two sides. */
	sideSoft: 0.4,
	/** Share of its leaving height a front keeps however far it has run. */
	lowest: 0.35,
	/** Share of the front's speed its crest runs ahead of its foot by. */
	curl: 0.55,
	/** Share of the front's speed matter is lifted at ahead of it and dropped behind. */
	swell: 0.7,
	/** Per second squared: how hard a front pulls what lags back into itself. */
	well: 30,
	/** How many times thicker than the front the stretch it carries and pulls on is. */
	wellReach: 1.8,
	/** Share of its weight a front bears, and of its ageing it suspends. */
	bears: 0.92,
	keeps: 0.7,
	calms: 0.5
} as const;

export function createWaveTerm(): WaveTerm {
	return {
		group: 'own',
		headX: 1,
		headY: 0,
		start: -1,
		breadth: 1.4,
		crest: 0.6,
		run: 3.2,
		train: blankTrain(),
		strength: 0,
		add(sample: FieldSample): void {
			if (this.strength <= 0) return;
			const along = sample.x * this.headX + sample.y * this.headY - this.start;
			const off = memberOffset(this.train, along);
			if (!Number.isFinite(off)) return;
			const ran = along - off;
			if (ran < 0) return;
			const lag = (off >= 0 ? off : off / WAVE_TUNING.back) / WAVE_TUNING.thick;
			if (lag * lag > 9) return;
			const across = Math.abs(sample.y * this.headX - sample.x * this.headY);
			const sides = 1 - smooth01((across - this.breadth) / WAVE_TUNING.sideSoft);
			if (sides <= 0) return;
			const worn = Math.exp(-ran / this.run);
			const tall = this.crest * (WAVE_TUNING.lowest + (1 - WAVE_TUNING.lowest) * worn);
			const under = 1 - smooth01((sample.z - tall) / (0.4 * tall));
			const worth = this.strength * sides * under * (0.3 + 0.7 * worn);
			const body = worth * Math.exp(-lag * lag);
			if (worth <= 1e-4) return;
			const wide = WAVE_TUNING.wellReach * WAVE_TUNING.wellReach;
			// Carried at the front's own speed through the whole well, or the
			// back of the front is left behind by its middle.
			const carried = worth * Math.exp((-lag * lag) / wide);
			const speed = this.train.speed;
			const rolled = 1 + WAVE_TUNING.curl * (sample.z / tall - 0.5);
			sample.ux += this.headX * speed * rolled * carried;
			sample.uy += this.headY * speed * rolled * carried;
			sample.uz += speed * WAVE_TUNING.swell * Math.max(-1, Math.min(1, lag)) * body;

			const well = WAVE_TUNING.well * carried * off;
			sample.ax -= this.headX * well;
			sample.ay -= this.headY * well;

			joinHold(sample, carried, body);
			bear(sample, WAVE_TUNING.bears * body);
			sample.keep = Math.max(sample.keep, WAVE_TUNING.keeps * body);
			sample.calm = Math.max(sample.calm, WAVE_TUNING.calms * body);
		}
	};
}
