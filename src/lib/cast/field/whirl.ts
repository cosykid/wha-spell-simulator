/**
 * @file The whirl term: R-05's circulation as one funnel.
 *
 * A Rankine swirl about a wall that flares from the foot to the crown, with
 * the secondary cell that makes it a whirl instead of a flat stir: the floor
 * feeds matter in to the wall, the wall carries it up, and the crown spills it
 * out. The wall is where matter rides, so the eye stays hollow without a rule
 * saying so.
 *
 * Rotation shows because angular rate falls as the wall widens. Anything
 * uneven in the mass is wound into a helix on its way up, so the funnel reads
 * as turning without the field ever sorting matter into arms.
 *
 * The wall bears weight where it leans. The turn that presses matter onto a
 * leaning wall also pushes it up the lean, so a funnel carries a heavy row
 * that a pipe would drop, and lets it fall as the turn winds down.
 *
 * A funnel is a rope and not a cone on a lathe. Its foot may stand off the
 * seal's centre, and its axis bends twice over, one winding against the
 * other, so the body writhes as it turns and no bend comes round the same way.
 */

import { joinHold, type FieldSample, type FieldTerm } from './field.js';
import { smooth01 } from '../volume/noise.js';

export interface WhirlTerm extends FieldTerm {
	/** Tangential speed on the wall. Positive turns the way `volume/tracers.ts` counts positive. */
	spin: number;
	/** Wall radius at the paper and at the crown, seal units. */
	foot: number;
	crown: number;
	/** Seal units the crown stands at. */
	height: number;
	/** Seal units per second up the wall, in along the floor, and out at the crown. */
	updraft: number;
	feed: number;
	spill: number;
	/** 0..1, the drive this step. Sets how firmly the whirl holds its matter. */
	strength: number;
	/** Seal units the crown leans off the axis, and the phase the lean turns on. */
	sway: number;
	swayPhase: number;
	/** Where the foot stands on the paper, seal units off the seal's centre. */
	footX: number;
	footY: number;
}

const WHIRL_TUNING = {
	/** How fast the swirl falls off outside the wall. One is a free vortex. */
	falloff: 0.8,
	/** Seal units over which the flow onto the wall eases to rest on it. */
	inflowSoft: 0.22,
	/** Share of the inflow that still acts well above the paper. */
	inflowAloft: 0.35,
	/** Seal units of height the floor layer is thick. */
	floorLayer: 0.4,
	/** Radius past which the whirl stops drawing matter in. */
	drawRadius: 1.7,
	/** Radians the lean winds over the funnel's height, so it reads as an S. */
	swayTwist: 2.6,
	/**
	 * The second bend, as a share of the first. It winds the other way and
	 * tighter, and turns at its own pace, so the rope writhes and does not
	 * simply precess.
	 */
	writhe: 0.5,
	writheTwist: 1.9,
	writheTurn: -0.63,
	/** How the wall opens with height. Above one it stays narrow low and flares late. */
	flare: 1.6,
	/** How fast the wall keeps opening past the crown, per funnel height. */
	overflare: 0.7,
	/**
	 * Share of its ageing the wall suspends. What rides the wall is fed by the
	 * whirl, so it lasts to the crown, and what is thrown off it does not.
	 */
	keeps: 0.6,
	/** The most the leaning wall bears, seal units per second squared. */
	bears: 2.6
} as const;

/** The wall's radius at a height given as a fraction of the funnel. */
function wallRadius(term: WhirlTerm, zn: number): number {
	if (zn <= 1) {
		return term.foot + (term.crown - term.foot) * Math.pow(Math.max(0, zn), WHIRL_TUNING.flare);
	}
	return term.crown * (1 + WHIRL_TUNING.overflare * (zn - 1));
}

/** How fast the wall opens there, in seal units of radius per funnel height. */
function wallSlope(term: WhirlTerm, zn: number): number {
	if (zn <= 1) {
		return (
			(term.crown - term.foot) *
			WHIRL_TUNING.flare *
			Math.pow(Math.max(0, zn), WHIRL_TUNING.flare - 1)
		);
	}
	return term.crown * WHIRL_TUNING.overflare;
}

export function createWhirlTerm(): WhirlTerm {
	return {
		group: 'own',
		spin: 0,
		foot: 0.3,
		crown: 0.6,
		height: 1,
		updraft: 0,
		feed: 0,
		spill: 0,
		strength: 0,
		sway: 0,
		swayPhase: 0,
		footX: 0,
		footY: 0,
		add(sample: FieldSample): void {
			if (this.strength <= 0) return;
			const height = Math.max(0.1, this.height);
			const zn = sample.z / height;
			// The axis leans and winds, so the funnel sways as one body.
			const lean = this.sway * Math.pow(Math.min(1.4, Math.max(0, zn)), 1.3);
			const leanAngle = this.swayPhase + WHIRL_TUNING.swayTwist * zn;
			const writheAngle =
				WHIRL_TUNING.writheTurn * this.swayPhase -
				WHIRL_TUNING.writheTwist * WHIRL_TUNING.swayTwist * zn;
			const rx =
				sample.x -
				this.footX -
				lean * (Math.cos(leanAngle) + WHIRL_TUNING.writhe * Math.cos(writheAngle));
			const ry =
				sample.y -
				this.footY -
				lean * (Math.sin(leanAngle) + WHIRL_TUNING.writhe * Math.sin(writheAngle));
			const rho = Math.hypot(rx, ry);
			const outX = rho > 1e-4 ? rx / rho : 0;
			const outY = rho > 1e-4 ? ry / rho : 0;
			const wall = wallRadius(this, zn);
			const band = 0.2 + 0.22 * wall;
			const offWall = (rho - wall) / band;
			const onWall = Math.exp(-offWall * offWall);
			// Standing below the crown, fading out above it.
			const standing = 1 - smooth01((zn - 0.95) / 0.5);
			const near = 1 / (1 + Math.pow(rho / WHIRL_TUNING.drawRadius, 4));

			const tangential =
				rho < wall
					? this.spin * (rho / wall)
					: this.spin * Math.pow(wall / rho, WHIRL_TUNING.falloff);
			const turn = tangential * standing * near;
			sample.ux += -outY * turn;
			sample.uy += outX * turn;

			// The secondary cell. Outside the wall the floor layer feeds in, inside
			// it the eye pushes back out, and past the crown everything spills.
			const floor =
				WHIRL_TUNING.inflowAloft +
				(1 - WHIRL_TUNING.inflowAloft) * Math.exp(-sample.z / WHIRL_TUNING.floorLayer);
			const ontoWall = Math.tanh((wall - rho) / WHIRL_TUNING.inflowSoft);
			const lifted = 0.4 + 0.6 * smooth01(sample.z / 0.25);
			const climb = this.updraft * onWall * standing * lifted;
			// The wall opens as it rises, so what climbs it moves out with it.
			// Without this the matter goes straight up and the funnel is a pipe.
			const radial =
				this.feed * ontoWall * (rho > wall ? floor * near : 1) * standing +
				(climb * wallSlope(this, zn)) / height +
				this.spill * smooth01((zn - 0.9) / 0.45) * near;
			sample.ux += outX * radial;
			sample.uy += outY * radial;
			sample.uz += climb;

			const grip = this.strength * Math.max(onWall * standing, 0.75 * floor * near * standing);
			joinHold(sample, grip);
			const riding = onWall * standing * this.strength;
			sample.calm = Math.max(sample.calm, 0.7 * riding);
			sample.turning = Math.max(sample.turning, riding);
			sample.keep = Math.max(sample.keep, WHIRL_TUNING.keeps * riding);
			// The low core. It bends an orbit inward by exactly what the turn
			// needs, so matter rides the wall instead of flying off it.
			if (rho > 0.03) {
				const centripetal = (turn * turn) / rho;
				const inward = centripetal * Math.min(1, grip * 1.4);
				sample.ax -= outX * inward;
				sample.ay -= outY * inward;
				// The wall leans out as it climbs, so the turn that presses matter
				// onto it also bears it up. A funnel carries weight a pipe drops.
				const lean = wallSlope(this, zn) / height;
				sample.az += Math.min(WHIRL_TUNING.bears, centripetal * lean) * riding;
			}
		}
	};
}
