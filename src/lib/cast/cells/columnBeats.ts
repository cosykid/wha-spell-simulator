/**
 * @file The beats of a driven column, shared by the two cells that raise one:
 * the jet (R-05) and the valve (R-09). Both push matter along a direction and
 * both let it coast when the feed stops, so they keep one clock.
 */

import type { BeatShape } from './arc.js';

/** How far the push lasts, as a multiple of the column's own reach. */
export const EXTENT: BeatShape = {
	charge: () => 0,
	strike: (t) => 0.35 + 0.95 * t,
	// It erupts past its height and settles back to it.
	body: (t) => 1.2 + 0.22 * Math.exp(-t / 0.1),
	release: (t) => 1.2 + 0.25 * t,
	afterglow: (t) => 1.45 * (1 - 0.55 * t)
};

/** How much of the column is fed, and how firmly it holds what is in the air. */
export const PRESENCE: BeatShape = {
	charge: () => 0,
	strike: (t) => 0.5 + 0.5 * t,
	body: () => 1,
	release: (t) => 1 - 0.55 * t,
	afterglow: (t) => 0.45 * (1 - t)
};

/** Past the drive envelope a column still carries what it has, slower. */
export const COAST = 0.45;
