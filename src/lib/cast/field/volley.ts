/**
 * @file The volley term: R-30's shots. A bolt is a place that travels, and the
 * matter born into it rides it off the seal.
 *
 * Nothing else in the cast leaves. Every other term stands where it was drawn,
 * so matter that outran it starved. A bolt carries its own hold, its own feed
 * and a well that pulls its stragglers back to its head, which is what lets a
 * heavy row ride it as surely as a light one. Its path droops by as much as
 * its cell says, so a heavy bolt arcs over and comes down on the page and a
 * light one flies straight off it.
 */

import { bear, joinHold, type FieldSample, type FieldTerm } from './field.js';
import { blankTrain, memberOffset, type Train } from './train.js';
import { smooth01 } from '../volume/noise.js';

export interface VolleyTerm extends FieldTerm {
	rootX: number;
	rootY: number;
	rootZ: number;
	/** Unit, in the paper. The way the bolts run. */
	headX: number;
	headY: number;
	/** Height gained per seal unit run at the mouth. */
	rise: number;
	/** How fast that rise is lost per seal unit run. Zero flies straight. */
	droop: number;
	/** Seal units across a bolt. */
	size: number;
	/** Seal units a bolt may run before it is spent. */
	range: number;
	train: Train;
	/** 0..1, the drive this step. */
	strength: number;
}

const VOLLEY_TUNING = {
	/** How much longer a bolt trails behind its head than it reaches ahead. */
	tail: 2.6,
	/** Per second squared: how hard the well pulls a straggler to the head. */
	well: 40,
	/** How much wider than the bolt the well reaches. */
	wellReach: 1.7,
	/** Share of its ageing a bolt suspends. It has a page to cross. */
	keeps: 0.82,
	/** Share of its own churn a bolt quiets. */
	calms: 0.4,
	/** Seal units before its landing over which a bolt lets go. */
	letGo: 0.35
} as const;

/** Where a drooping path comes back down to the paper, seal units along it. */
export function landingOf(term: VolleyTerm): number {
	if (term.droop <= 1e-6) return term.range;
	const down = (term.rise + Math.sqrt(term.rise * term.rise + 4 * term.droop * term.rootZ)) / 2;
	return Math.min(term.range, down / term.droop);
}

export function createVolleyTerm(): VolleyTerm {
	return {
		group: 'own',
		rootX: 0,
		rootY: 0,
		rootZ: 0.2,
		headX: 1,
		headY: 0,
		rise: 0.3,
		droop: 0,
		size: 0.3,
		range: 6,
		train: blankTrain(),
		strength: 0,
		add(sample: FieldSample): void {
			if (this.strength <= 0) return;
			const dx = sample.x - this.rootX;
			const dy = sample.y - this.rootY;
			const along = dx * this.headX + dy * this.headY;
			const off = memberOffset(this.train, along);
			if (!Number.isFinite(off)) return;
			const head = along - off;
			const landing = landingOf(this);
			if (head < 0 || head > landing) return;
			const across = dy * this.headX - dx * this.headY;
			const up = sample.z - (this.rootZ + head * this.rise - this.droop * head * head);
			const lag = off >= 0 ? off : off / VOLLEY_TUNING.tail;
			const d2 = (lag * lag + across * across + up * up) / (this.size * this.size);
			const reach = VOLLEY_TUNING.wellReach * VOLLEY_TUNING.wellReach;
			if (d2 > 4 * reach) return;
			const spent =
				this.strength *
				(1 - smooth01((head - landing + VOLLEY_TUNING.letGo) / VOLLEY_TUNING.letGo));
			const body = spent * Math.exp(-d2);
			// Carried at the head's own speed through the whole well. A drive
			// that thinned toward the edge would leave the edge behind.
			const carried = spent * Math.exp(-d2 / reach);
			const speed = this.train.speed;
			sample.ux += this.headX * speed * carried;
			sample.uy += this.headY * speed * carried;
			sample.uz += speed * (this.rise - 2 * this.droop * head) * carried;

			const well = VOLLEY_TUNING.well * carried;
			sample.ax -= (this.headX * off - this.headY * across) * well;
			sample.ay -= (this.headY * off + this.headX * across) * well;
			sample.az -= up * well;

			joinHold(sample, carried, body);
			sample.keep = Math.max(sample.keep, VOLLEY_TUNING.keeps * body);
			bear(sample, body);
			sample.calm = Math.max(sample.calm, VOLLEY_TUNING.calms * body);
		}
	};
}
