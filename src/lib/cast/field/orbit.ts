/**
 * @file The orbit term: R-43's moons. Matter carried round the seal on one
 * ring at one height, and drawn along that ring into separate bodies.
 *
 * Float bears what is over the seal and collection draws matter in to keep
 * it. Together they keep it aloft and going round. The ring turns as one
 * piece, so everything on it keeps its place in the round. Where its bodies
 * stand is `beads.ts`, and its mouth reads the same table, so matter is born
 * at the body it is drawn to. What strays into a gap is still carried and
 * borne, and the ring spends it there, so it thins on its way to a body and
 * the gaps stay open under a row that would otherwise last.
 *
 * The ring keeps less of a body's ageing than a grip does. A body that never
 * aged would be all one heat, and a flame that is all one heat is a hoop.
 *
 * A turn needs a pull to its centre, or what it carries leaves on a tangent.
 * The ring supplies it for as long as it holds. When it lets go it throws the
 * bodies outward as it opens, they leave the way they were going, and the
 * ring feeds them on their way out. A flame it stopped feeding where it
 * stopped holding would be gone before it had left.
 */

import { beadAt, createBeads, type Bead, type Beads } from './beads.js';
import { bear, joinHold, type FieldSample, type FieldTerm } from './field.js';

export interface OrbitTerm extends FieldTerm {
	/** Seal units from the seal's axis to the ring, and above the paper. */
	radius: number;
	height: number;
	/** Seal units across a body. The ring reaches a few of these. */
	tube: number;
	/** Radians per second the ring turns, counter-clockwise seen from above when positive. */
	rate: number;
	/** Where its bodies stand. Its cell turns them at `rate` and redraws them each step. */
	readonly beads: Beads;
	/** 0..1, how far the ring's matter has been drawn into bodies. */
	bunched: number;
	/** Seal units per second squared the ring throws outward what it is letting go of. */
	fling: number;
	/** 0..1, how much of its feed the ring still gives what it has let go of. */
	parting: number;
	/** 0..1, how firmly the ring holds. */
	strength: number;
}

const ORBIT_TUNING = {
	/** Bodies across which the ring still reaches. */
	reach: 2.2,
	/** How many times further than its hold the ring feeds what leaves it, squared. */
	partsOver: 3,
	/** Reaches from its line, squared, past which the ring says nothing. */
	cutoff: 12,
	/** Per second squared for each seal unit off the ring's line: how hard it draws matter back. */
	well: 14,
	/** Seal units per second matter runs along the ring into a body, where the body draws hardest. */
	bunch: 1.6,
	/** Per second: how fast a gap spends what is still in it once the bodies have formed. */
	gapSpends: 5,
	/** How much of its weight the ring bears on its own line. Past one, so a whole body is borne. */
	bears: 1.6,
	/** How firmly the ring carries what is on it, and what it feeds, spares and quiets of it. */
	holds: 0.9,
	feeds: 0.9,
	keeps: 0.35,
	calms: 0.7
} as const;

const bead: Bead = { body: 1, draw: 0 };

export function createOrbitTerm(): OrbitTerm {
	return {
		group: 'own',
		radius: 1,
		height: 1,
		tube: 0.2,
		rate: 0,
		beads: createBeads(),
		bunched: 0,
		fling: 0,
		parting: 0,
		strength: 0,
		add(sample: FieldSample): void {
			if (this.strength <= 0 && this.fling <= 0 && this.parting <= 0) return;
			const rho = Math.hypot(sample.x, sample.y);
			const off = rho - this.radius;
			const up = sample.z - this.height;
			const across = this.tube * ORBIT_TUNING.reach;
			const far = (off * off + up * up) / (across * across);
			if (far > ORBIT_TUNING.cutoff) return;
			const near = Math.exp(-far);
			const outX = rho > 1e-4 ? sample.x / rho : 1;
			const outY = rho > 1e-4 ? sample.y / rho : 0;
			// A push and not a drive. Matter stops following a drive the moment
			// the ring lets go of it, and a heavy row barely follows one at all.
			sample.ax += outX * this.fling * near;
			sample.ay += outY * this.fling * near;
			if (this.parting > 0) {
				const leaving = this.parting * Math.exp(-far / ORBIT_TUNING.partsOver);
				joinHold(sample, 0, ORBIT_TUNING.feeds * leaving);
			}
			const held = this.strength * near;
			if (held <= 0) return;

			// Round with the ring, and along it into the nearest body.
			let along = this.rate * rho;
			let body = 1;
			if (this.bunched > 0) {
				beadAt(this.beads, Math.atan2(sample.y, sample.x), bead);
				along += ORBIT_TUNING.bunch * this.bunched * bead.draw;
				body = 1 - this.bunched * (1 - bead.body);
			}
			sample.ux -= outY * along * held;
			sample.uy += outX * along * held;

			// The pull to the centre is for the ring's own turn. A heavy row never
			// reaches the pace it is drawn into a body at, and a pull sized for
			// that pace would drag it inside the ring.
			const turn = this.rate * rho;
			const inward = (turn * turn) / Math.max(rho, 0.05) + off * ORBIT_TUNING.well;
			sample.ax -= outX * inward * held;
			sample.ay -= outY * inward * held;
			sample.az -= up * ORBIT_TUNING.well * held;

			joinHold(sample, ORBIT_TUNING.holds * held, ORBIT_TUNING.feeds * held * body);
			bear(sample, ORBIT_TUNING.bears * held);
			sample.keep = Math.max(sample.keep, ORBIT_TUNING.keeps * held * body);
			// Squared, so a small body is fed less and is not spent as a gap is.
			const gap = (1 - body) * (1 - body);
			sample.spend = Math.max(sample.spend, ORBIT_TUNING.gapSpends * held * gap);
			sample.calm = Math.max(sample.calm, ORBIT_TUNING.calms * held);
		}
	};
}
