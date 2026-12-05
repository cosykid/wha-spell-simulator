/**
 * @file The emitter: what one cell tells the substrate about its own matter.
 * Where it is born, how much of it, how hard it is thrown, how long it is
 * meant to last and how it is painted.
 *
 * It says nothing about where matter goes. That is the cast's one flow
 * (`cast/field/`), which every tracer of every track obeys, so a birth is
 * launched with the flow it lands in and is part of the one motion from its
 * first step.
 *
 * Pure data and pure functions, no three.js, so a whole cast performs in
 * plain Node for the golden tier.
 */

import { draw3 } from './noise.js';
import { ribbonPoint, type RibbonFlow } from './ribbon.js';
import type { ApertureShape } from '../field/aperture.js';
import { beadAt, type Bead, type Beads } from '../field/beads.js';
import { fedAt } from '../field/fingers.js';
import { squeezedAcross, squeezedAlong } from '../field/squeeze.js';

/** The surfaces a tracer can be born from. */
export const MOUTH = {
	/** A filled disc across the emitter's axis: a column's foot, the strike, a valve. */
	disc: 'disc',
	/** A ring on the paper: a whirl's foot, a fan's core. */
	ring: 'ring',
	/** Everywhere around a mouth: the medium a pull drinks from. */
	halo: 'halo',
	/** The wide slow annulus R-10's world is seeded through. */
	medium: 'medium',
	/** A weave's material surface. */
	ribbon: 'ribbon',
	/** A shell high over the seal and around it: where collection gathers from. */
	dome: 'dome'
} as const;

export type Mouth = (typeof MOUTH)[keyof typeof MOUTH];

export interface Emitter {
	/** A weave's material surface. Absent on every other mouth. */
	ribbon?: RibbonFlow;
	mouth: Mouth;
	/** Where the mouth is centred, seal space. */
	x: number;
	y: number;
	z: number;
	/** Unit normal of a disc mouth. A jet's aim, and up for everything else. */
	axisX: number;
	axisY: number;
	axisZ: number;
	/** Seal units: a disc's radius, a ring's radius, a halo's inner edge. */
	radius: number;
	/** Seal units a ring is wide, or a halo reaches out from its inner edge. */
	width: number;
	/** Seal units of height births are spread over above the mouth. */
	depth: number;
	/**
	 * R-29. 0 round to 1 a sheet: how hard a disc mouth is squeezed, and the
	 * unit line in the paper it is squeezed along.
	 */
	squeeze: number;
	squeezeX: number;
	squeezeY: number;
	/**
	 * 0..1, how unevenly a ring's births crowd around it, and the phase the
	 * crowding drifts on. A whirl needs it: an even wall shows no turn however
	 * fast it spins, and an uneven one is wound into a helix by the flow.
	 */
	streak: number;
	streakPhase: number;
	/**
	 * The bodies a ring's births crowd onto instead, or null for a ring that
	 * feeds in streaks. A ring that gathers its matter into bodies feeds those
	 * bodies and leaves the gaps between them.
	 */
	beads: Beads | null;
	/** 0..1 share of the element's spawn rate this channel is asking for. */
	rate: number;
	/** The strike's overpressure, 0..1. It crowds births into the impulse. */
	punch: number;
	/** Share of the flow's speed a birth starts with, before its element's own launch. */
	throw: number;
	/** 0..1, how widely launch speeds spread. The strike's front has no one speed. */
	scatter: number;
	/** Multiplier on the element's tracer life. The strike runs a short fuse. */
	lifeMul: number;
	/**
	 * 0..1, how far through showing a birth already is. Matter takes a moment to
	 * show, and a needle has carried it off the page by then.
	 */
	shown: number;
	/** 0..1 weight this channel's tracers deposit into the skin at. */
	deposit: number;
	/** Multiplier on how fast airborne mass ages. Rises through the release. */
	burn: number;
	/** 0..1 how drained the ground pool is. The afterglow dries it out. */
	drain: number;
	/** Multipliers on weight and churn. A released weave reads them and nothing else does. */
	weight: number;
	churn: number;
	/**
	 * 0..1 share of its element's unrest this channel shows (`unrest.ts`). A
	 * cell asks for it by beat, and the channel takes it up over a moment.
	 */
	unrest: number;
}

/** An emitter at rest: no births, a disc on the seal facing up. */
export function blankEmitter(): Emitter {
	return {
		mouth: MOUTH.disc,
		x: 0,
		y: 0,
		z: 0,
		axisX: 0,
		axisY: 0,
		axisZ: 1,
		radius: 0.4,
		width: 0.1,
		depth: 0.06,
		squeeze: 0,
		squeezeX: 1,
		squeezeY: 0,
		streak: 0,
		streakPhase: 0,
		beads: null,
		rate: 0,
		punch: 0,
		throw: 1,
		scatter: 0.2,
		lifeMul: 1,
		shown: 0,
		deposit: 1,
		burn: 1,
		drain: 0,
		weight: 1,
		churn: 1,
		unrest: 0
	};
}

/** Where a birth lands, and its material coordinates when it is a ribbon's. */
export interface BirthSite {
	x: number;
	y: number;
	z: number;
	u?: number;
	v?: number;
	w?: number;
}

const EMITTER_TUNING = {
	/** Seal units off the paper the lowest birth stands. */
	clear: 0.02,
	/** Draws a streaked ring may take before it accepts wherever it landed. */
	streakTries: 6,
	/** How steeply a halo crowds toward its mouth, so the far medium is wash. */
	haloCrowd: 2.1,
	/** Sine of the lowest elevation a dome's births come in from. */
	domeLow: 0.42,
	/**
	 * A dome's births come in as drops: this many places on it feed at once,
	 * each for this many seconds, and a drop is this many seal units across.
	 */
	drops: 7,
	dropS: 0.14,
	dropSize: 0.09
} as const;

const bead: Bead = { body: 1, draw: 0 };

/** How much of a streaked ring's births land at this bearing, 0..1. */
function streakAt(emitter: Emitter, angle: number, tSec: number): number {
	const fed = emitter.beads
		? beadAt(emitter.beads, angle, bead).body
		: fedAt(angle - emitter.streakPhase, tSec);
	return 1 - emitter.streak * (1 - fed);
}

/** A bearing around a ring, crowded where the streak says. */
function ringBearing(emitter: Emitter, rng: () => number, tSec: number): number {
	let angle = rng() * Math.PI * 2;
	if (emitter.streak <= 0) return angle;
	for (let tries = 1; tries < EMITTER_TUNING.streakTries; tries += 1) {
		if (rng() < streakAt(emitter, angle, tSec)) break;
		angle = rng() * Math.PI * 2;
	}
	return angle;
}

const planar = { x: 0, y: 0 };

/**
 * Presses a place on a disc mouth into the mouth's squeezed shape (R-29). The
 * thickness of a squeezed foot is its row's and its breadth is the layout's,
 * so a row with a narrow mouth still stands as a wall: the squeeze gives back
 * as much of `spread` across the line as it is strong.
 */
function squeezeFoot(emitter: Emitter, spread: number, place: { x: number; y: number }): void {
	const along = place.x * emitter.squeezeX + place.y * emitter.squeezeY;
	const across = place.y * emitter.squeezeX - place.x * emitter.squeezeY;
	const thin = along * squeezedAlong(emitter.squeeze);
	const wide = across * squeezedAcross(emitter.squeeze) * (1 + emitter.squeeze * (1 / spread - 1));
	place.x = emitter.squeezeX * thin - emitter.squeezeY * wide;
	place.y = emitter.squeezeY * thin + emitter.squeezeX * wide;
}

/**
 * Fills one birth site for this emitter's mouth. `spread` is the element's own
 * share of the mouth (`MotionSpec.mouth`), and `aperture` is the part of the
 * seal the layer emits through: a birth on the seal lands inside it.
 */
export function birthAt(
	emitter: Emitter,
	spread: number,
	aperture: ApertureShape,
	rng: () => number,
	tSec: number,
	out: BirthSite
): void {
	switch (emitter.mouth) {
		case MOUTH.ribbon: {
			out.w = rng() * 2 - 1;
			out.u = rng();
			out.v = rng() * 2 - 1;
			ribbonPoint(emitter.ribbon!, out.u, out.v, out.w, out);
			return;
		}
		case MOUTH.disc: {
			// Across the axis, so an aimed column leaves a foot that faces its aim.
			const r = emitter.radius * spread * Math.sqrt(rng());
			const a = rng() * Math.PI * 2;
			const flat = Math.hypot(emitter.axisX, emitter.axisY);
			// The in-plane direction the axis leans along, and the one across it.
			const leanX = flat > 1e-6 ? emitter.axisX / flat : 1;
			const leanY = flat > 1e-6 ? emitter.axisY / flat : 0;
			const alongLean = Math.cos(a) * r * emitter.axisZ;
			const acrossLean = Math.sin(a) * r;
			planar.x = leanX * alongLean - leanY * acrossLean;
			planar.y = leanY * alongLean + leanX * acrossLean;
			if (emitter.squeeze > 0) squeezeFoot(emitter, spread, planar);
			aperture.place(planar, rng);
			out.x = emitter.x + planar.x;
			out.y = emitter.y + planar.y;
			out.z = emitter.z + EMITTER_TUNING.clear + emitter.depth * rng();
			return;
		}
		case MOUTH.ring: {
			const a = ringBearing(emitter, rng, tSec);
			const r = Math.max(0.02, emitter.radius + (rng() - 0.5) * emitter.width);
			planar.x = Math.cos(a) * r;
			planar.y = Math.sin(a) * r;
			aperture.place(planar, rng);
			out.x = emitter.x + planar.x;
			out.y = emitter.y + planar.y;
			out.z = emitter.z + EMITTER_TUNING.clear + emitter.depth * rng();
			return;
		}
		case MOUTH.halo: {
			// A seal drinks from everywhere at once, so no bearing is favored:
			// any the births favor polygonizes as a limb the seal never drew.
			const a = rng() * Math.PI * 2;
			const r = emitter.radius + emitter.width * Math.pow(rng(), EMITTER_TUNING.haloCrowd);
			out.x = emitter.x + Math.cos(a) * r;
			out.y = emitter.y + Math.sin(a) * r;
			out.z = EMITTER_TUNING.clear + emitter.depth * rng();
			return;
		}
		case MOUTH.dome: {
			// Rain is drops. A few places on the dome feed at a time and each
			// moves on in a moment, even over the cap of the sphere, so no
			// bearing and no height is favored for longer than a drop lasts.
			const drop = Math.floor(rng() * EMITTER_TUNING.drops);
			const turn = Math.floor(tSec / EMITTER_TUNING.dropS + drop / EMITTER_TUNING.drops);
			const a = draw3(turn, drop, 1) * Math.PI * 2;
			const up = EMITTER_TUNING.domeLow + (1 - EMITTER_TUNING.domeLow) * draw3(turn, drop, 2);
			const flat = Math.sqrt(1 - up * up);
			const r = emitter.radius + emitter.width * draw3(turn, drop, 3);
			const size = EMITTER_TUNING.dropSize;
			out.x = emitter.x + Math.cos(a) * flat * r + (rng() - 0.5) * size;
			out.y = emitter.y + Math.sin(a) * flat * r + (rng() - 0.5) * size;
			out.z = emitter.z + up * r + (rng() - 0.5) * size;
			return;
		}
		case MOUTH.medium: {
			const a = rng() * Math.PI * 2;
			const r = emitter.radius + emitter.width * Math.sqrt(rng());
			out.x = Math.cos(a) * r;
			out.y = Math.sin(a) * r;
			out.z = EMITTER_TUNING.clear + emitter.depth * rng();
			return;
		}
	}
}
