/**
 * @file How aeroform is painted. Air as a body: a cloud you can see through.
 * Scalloped puffs lit as balls and a soft line, laid thin enough to read the
 * seal under it. The thinness is the 2026-12-07 bake-off's ruling
 * (`docs/animation-volume.md`).
 */

import { CLEAR, UNLIT, UNMARKED, WHOLE, type WashStyle } from '../style.js';

export const aeroform: WashStyle = {
	sigma: 0.1,
	smear: 0.9,
	level: 1.4,
	edgeSoft: 0.03,
	opacity: 0.3,
	ageFade: 0.5,
	heat: { youth: 0.5, speed: 0.2, height: 0.3 },
	warp: { amount: 0.05, scale: 2.6, stretch: 1, aged: 1.3 },
	lick: { cut: 0, across: 5, along: 5, rise: 0.3 },
	puff: { amount: 0.5, size: 0.3, rise: 0.1, shade: 0.24 },
	tone: { base: 0.8, heat: 0.08, depth: 0.1, span: 5, lit: 0.12 },
	bands: 3,
	bandSoft: 0.5,
	pool: { amount: 0.4, width: 0.05, drop: 0.2 },
	line: { width: 0.01, alpha: 0.5, wobble: 3, turned: 0.4 },
	shine: { amount: 0, from: 0.02, to: 0.05, swell: 0.5, color: [1, 1, 1] },
	stroke: {
		from: 0.45,
		to: 0.9,
		inBody: 0.3,
		loose: 0,
		edge: 0,
		edgeLoose: 0,
		far: 0.5,
		color: [0.98, 1, 1]
	},
	strokeSigma: 0.016,
	strokeSpan: 0.26,
	strokeEvery: 5,
	fleck: { amount: 0, level: 0.6, tone: 0.6, lasts: 0, inBody: 0, star: 0, twinkle: 0 },
	fleckSigma: 0.02,
	fleckEvery: 4,
	fleckSpeed: 1,
	halo: { amount: 0.22, tone: 0.85, falloff: 1.3, spent: 0.7 },
	ground: { sigma: 0.14, amount: 0.14, glow: 0, gain: 0.4 },
	cells: WHOLE,
	medium: { fleck: 0.75, stroke: 1 },
	grain: 0.1,
	stain: UNMARKED,
	veil: CLEAR,
	lit: UNLIT
};
