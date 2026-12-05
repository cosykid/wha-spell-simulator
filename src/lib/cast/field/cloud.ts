/**
 * @file The cloud term: R-24's billowing. A bank that hangs over the seal,
 * bears what is in it and turns over.
 *
 * One roll runs through it, up its middle, out along its top, down its rim
 * and back in along its flat base, which is how a cloud that is fed from
 * below overturns. The edge the roll runs to is uneven by bearing and the
 * unevenness moves, so the bank is lumped and its lumps swell and sink. The
 * centre it stands on drifts wherever its cell walks it.
 *
 * A bank has three acts, and its cell says how far through each it is. It
 * gathers: scattered wide at first and drawn in to the bank. It rains: in a
 * few places at a time its floor gives way, and what stood over that place is
 * no longer borne and is driven down to the paper as a shaft. The places
 * wander. Let go, all of its floor gives way at once.
 */

import { bear, joinHold, type FieldSample, type FieldTerm } from './field.js';
import { tongueAt } from './fingers.js';
import { smooth01, vnoise } from '../volume/noise.js';

export interface CloudTerm extends FieldTerm {
	/** Where the bank's middle hangs, seal space. */
	x: number;
	y: number;
	z: number;
	/** Seal units from its centre to its edge, and from its middle to its top. */
	radius: number;
	thick: number;
	/** Seal units per second the roll turns at. */
	roll: number;
	/** Where the lumps are in their swelling. The cell moves it with the clock. */
	lumpPhase: number;
	/** 1 scattered wide to 0 gathered: how much of the bank is still being drawn in. */
	scattered: number;
	/** How hard it rains, past one for a bank that rains harder (R-36), and where its shafts are in their wandering. */
	rain: number;
	rainPhase: number;
	/** 0..1, the share of the bank's floor that has given way altogether. */
	downpour: number;
	/** 0..1, the drive this step. */
	strength: number;
}

const CLOUD_TUNING = {
	/** Share of its radius a lump swells the edge out by, or draws it in. */
	lump: 0.38,
	/** How much flatter the base is than the top. */
	flatBase: 2.2,
	/** Share of the radius the roll turns about. */
	core: 0.5,
	/** Share of the radius inside which the roll has no outward run to lose. */
	eye: 0.25,
	/** How firmly the bank steers what is in it. Loose: a cloud churns. */
	holds: 0.5,
	/** Share of its weight the bank bears, and of its ageing it suspends. */
	bears: 0.94,
	keeps: 0.8,
	/** How much wider than itself a bank is scattered before it gathers, and the pace it is drawn in at. */
	scatter: 0.8,
	drawIn: 1.5,
	/** How coarse the shafts are across the bank's floor, and how hard that noise is stretched. */
	shaftGrain: 2.3,
	shaftContrast: 1.7,
	/** Share of the floor that rains at once, and how soft a shaft's edge is. */
	shaftShare: 0.2,
	shaftSoft: 0.1,
	/** Share of its thickness above its middle a bank still rains from. */
	rainsFrom: 0.3,
	/** Seal units per second a shaft drives what is in it down at. */
	rainSpeed: 3.2,
	/** How firmly a shaft carries what is in it, and how much of its ageing and churn it spares. */
	rainHolds: 0.75,
	rainKeeps: 0.7,
	rainCalms: 0.8
} as const;

export function createCloudTerm(): CloudTerm {
	return {
		group: 'own',
		x: 0,
		y: 0,
		z: 0.8,
		radius: 1,
		thick: 0.35,
		roll: 0.6,
		lumpPhase: 0,
		scattered: 0,
		rain: 0,
		rainPhase: 0,
		downpour: 0,
		strength: 0,
		add(sample: FieldSample): void {
			if (this.strength <= 0 && this.rain <= 0) return;
			const dx = sample.x - this.x;
			const dy = sample.y - this.y;
			const dz = sample.z - this.z;
			const r = Math.hypot(dx, dy);
			const outX = r > 1e-4 ? dx / r : 1;
			const outY = r > 1e-4 ? dy / r : 0;
			const edge =
				this.radius *
				(1 + CLOUD_TUNING.lump * tongueAt(outX, outY, this.lumpPhase)) *
				(1 + CLOUD_TUNING.scatter * this.scattered);
			const across = r / edge;

			// Rain first. What falls is no longer the bank's to bear.
			let falling = 0;
			if (this.rain > 0 && dz < CLOUD_TUNING.rainsFrom * this.thick && across < 1.1) {
				const lot = smooth01(
					0.5 +
						vnoise(dx * CLOUD_TUNING.shaftGrain, dy * CLOUD_TUNING.shaftGrain, this.rainPhase) *
							CLOUD_TUNING.shaftContrast
				);
				const shaft = Math.max(
					this.downpour,
					smooth01((lot - (1 - CLOUD_TUNING.shaftShare)) / CLOUD_TUNING.shaftSoft)
				);
				// A bank on a column rains harder than one (R-36). That is how fast a
				// shaft falls. The share of what is here that it takes stops at all of it.
				const pour = this.rain * shaft * (1 - smooth01((across - 0.75) / 0.35));
				falling = Math.min(1, pour);
				if (falling > 1e-3) {
					sample.uz -= CLOUD_TUNING.rainSpeed * pour;
					joinHold(sample, CLOUD_TUNING.rainHolds * falling, falling);
					sample.keep = Math.max(sample.keep, CLOUD_TUNING.rainKeeps * falling);
					sample.calm = Math.max(sample.calm, CLOUD_TUNING.rainCalms * falling);
				}
			}

			const through = (dz / this.thick) * (dz < 0 ? CLOUD_TUNING.flatBase : 1);
			const d2 = across * across + through * through;
			if (d2 > 6 || this.strength <= 0) return;
			const body = this.strength * Math.exp(-d2) * (1 - falling);
			const turn = this.roll * body;
			// While it gathers, what is scattered is drawn in to where the bank will stand.
			const drawn = CLOUD_TUNING.drawIn * this.scattered * body * Math.min(1, across);
			const outward = turn * (dz / this.thick) * smooth01(r / (CLOUD_TUNING.eye * edge)) - drawn;
			sample.ux += outX * outward;
			sample.uy += outY * outward;
			sample.uz -= (turn * (r - CLOUD_TUNING.core * edge)) / (CLOUD_TUNING.core * edge);

			joinHold(sample, CLOUD_TUNING.holds * body, body);
			bear(sample, CLOUD_TUNING.bears * body);
			sample.keep = Math.max(sample.keep, CLOUD_TUNING.keeps * body);
		}
	};
}
