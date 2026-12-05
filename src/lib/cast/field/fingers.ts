/**
 * @file Fingers: how a front that leaves a centre refuses to stay a circle.
 *
 * A sheet or a shock that pushes evenly on every bearing arrives everywhere at
 * once, and what it carries stands as a ring. A real front runs out in
 * tongues. This reads how hard a term pushes along one bearing as smooth noise
 * on the circle of bearings, so the tongues have no count and no two sit
 * alike, and a phase the cell advances moves them.
 *
 * A ring that is fed is uneven the same way. `fedAt` says how much of its
 * feed lands at one bearing.
 *
 * @example
 * const tongue = term.fingers * tongueAt(outX, outY, term.fingerPhase);
 * const run = term.speed * (1 + tongue);
 */

import { smooth01, vnoise } from '../volume/noise.js';

const FINGERS = {
	/** How coarse the unevenness is round the circle. A noise scale, not a count of anything. */
	grain: 1.25,
	/** How hard the noise is stretched. Value noise sits near its middle. */
	contrast: 2.2,
	/** Noise cells a cast's own phase is drawn across, so no two casts finger alike. */
	phases: 64
} as const;

/** Where one cast's fingers start, from a unit draw of its own seeded stream. */
export function fingerStart(unit: number): number {
	return unit * FINGERS.phases;
}

/** How hard a front pushes along a unit bearing, -1 slack to 1 a tongue. */
export function tongueAt(outX: number, outY: number, phase: number): number {
	const uneven = vnoise(outX * FINGERS.grain + 11.3, outY * FINGERS.grain - 7.9, phase);
	return Math.max(-1, Math.min(1, uneven * FINGERS.contrast));
}

const FEED = {
	/** How coarse a ring's uneven feed is. A noise scale, not a count of anything. */
	grain: 1.3,
	/** How sharply the unevenness is cut into fed and unfed bearings. */
	contrast: 1.7,
	/** How fast the unevenness changes shape, in noise cells per second. */
	morph: 0.3
} as const;

/**
 * How much of a ring's feed lands at one bearing, 0 unfed to 1 fed, at `tSec`
 * on the cast clock. Value noise sits near its middle, so it is stretched
 * before it is read: most of a ring feeds little and a few bearings feed
 * nearly all of it. A mouth crowds its births by this, and a term that gathers
 * matter reads the same number, so a body forms where it is fed.
 */
export function fedAt(bearing: number, tSec: number): number {
	const uneven = vnoise(
		Math.cos(bearing) * FEED.grain,
		Math.sin(bearing) * FEED.grain,
		tSec * FEED.morph
	);
	return smooth01(0.5 + uneven * FEED.contrast);
}
