/**
 * @file The lance term: R-34's needle. A line that carries matter along it and
 * has no end.
 *
 * A column's push runs out at its reach and its head spreads. A lance is what
 * the lens leaves of that: no head and no reach, only a thin line that bears
 * what rides it, draws its stragglers back onto itself and carries them off
 * the page. Thrusts run up it one after another. Inside a thrust the needle
 * is wider and faster and draws what is near it to itself, so a thrust is a
 * body that runs up a line, overtakes what is ahead of it and takes it along.
 */

import { bear, joinHold, type FieldSample, type FieldTerm } from './field.js';
import { blankTrain, memberOffset, type Train } from './train.js';

export interface LanceTerm extends FieldTerm {
	rootX: number;
	rootY: number;
	rootZ: number;
	/** Unit, seal space. */
	axisX: number;
	axisY: number;
	axisZ: number;
	/** Seal units per second along the needle between two thrusts. */
	speed: number;
	/** Seal units from the axis to the needle's edge. */
	width: number;
	/** The thrusts that run up it, and how long one is in seal units. */
	train: Train;
	thrust: number;
	/** 0..1, the drive this step. */
	strength: number;
}

export const LANCE_FLOW = {
	/** How much wider and how much faster the needle is inside a thrust. */
	swell: 1.2,
	surge: 0.25,
	/** Per second squared for each seal unit off the axis: how hard the needle draws matter onto it. */
	well: 34,
	/** Share of that draw a thrust eases. A thrust is a body and the needle between two is a line. */
	eases: 0.6,
	/** Per second squared for each seal unit along the needle: how hard a thrust draws what is in it to its middle. */
	gathers: 40,
	/** How far the well and the hold reach, in widths. */
	reach: 2.6,
	/** How firmly the needle carries what is in it. */
	holds: 0.9,
	/** Share of its ageing the needle suspends. It has a page to leave. */
	keeps: 0.85,
	/** Share of its own churn the needle quiets. A needle is straight. */
	calms: 0.92
} as const;

export function createLanceTerm(): LanceTerm {
	return {
		group: 'own',
		rootX: 0,
		rootY: 0,
		rootZ: 0,
		axisX: 0,
		axisY: 0,
		axisZ: 1,
		speed: 4,
		width: 0.1,
		train: blankTrain(),
		thrust: 0.4,
		strength: 0,
		add(sample: FieldSample): void {
			if (this.strength <= 0) return;
			const dx = sample.x - this.rootX;
			const dy = sample.y - this.rootY;
			const dz = sample.z - this.rootZ;
			const along = dx * this.axisX + dy * this.axisY + dz * this.axisZ;
			if (along < -this.width) return;
			const px = dx - along * this.axisX;
			const py = dy - along * this.axisY;
			const pz = dz - along * this.axisZ;
			const off = memberOffset(this.train, along);
			const lag = Number.isFinite(off) ? off / this.thrust : 4;
			const inThrust = Math.exp(-lag * lag);
			const radius = this.width * (1 + LANCE_FLOW.swell * inThrust);
			const wide = Math.hypot(px, py, pz) / (radius * LANCE_FLOW.reach);
			if (wide > 2) return;
			// Carried at the needle's own speed through its whole reach. A drive
			// that thinned toward the edge would leave the edge behind.
			const held = this.strength * Math.exp(-wide * wide);
			const forward = this.speed * (1 + LANCE_FLOW.surge * inThrust) * held;
			sample.ux += this.axisX * forward;
			sample.uy += this.axisY * forward;
			sample.uz += this.axisZ * forward;

			const well = LANCE_FLOW.well * (1 - LANCE_FLOW.eases * inThrust) * held;
			// A thrust keeps what it carries. A drive alone would let a row that
			// follows loosely fall out of the back of it.
			const gather = Number.isFinite(off) ? LANCE_FLOW.gathers * inThrust * held * off : 0;
			sample.ax -= px * well + this.axisX * gather;
			sample.ay -= py * well + this.axisY * gather;
			sample.az -= pz * well + this.axisZ * gather;

			joinHold(sample, LANCE_FLOW.holds * held, held);
			bear(sample, held);
			sample.keep = Math.max(sample.keep, LANCE_FLOW.keeps * held);
			sample.calm = Math.max(sample.calm, LANCE_FLOW.calms * held);
		}
	};
}
