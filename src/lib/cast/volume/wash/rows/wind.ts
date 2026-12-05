/**
 * @file How wind is painted. Lines, not a body. The wash is a pale veil and the
 * strokes are the picture: long arcs along the paths the air took, white ones
 * and ink ones, fainter round the far side so a whirl reads as a funnel.
 */

import { CLEAR, SMOOTH, UNLIT, UNMARKED, WHOLE, type WashStyle } from '../style.js';

export const wind: WashStyle = {
	sigma: 0.085,
	smear: 1.6,
	level: 1.5,
	edgeSoft: 0.09,
	opacity: 0.26,
	ageFade: 0.5,
	heat: { youth: 0.6, speed: 0.4, height: 0 },
	warp: { amount: 0.06, scale: 2, stretch: 1, aged: 1.4 },
	lick: { cut: 0, across: 6, along: 2, rise: 0.6 },
	puff: SMOOTH,
	tone: { base: 0.8, heat: 0.14, depth: 0.1, span: 6, lit: 0.05 },
	bands: 3,
	bandSoft: 0.4,
	pool: { amount: 0.3, width: 0.04, drop: 0.2 },
	line: { width: 0.008, alpha: 0.12, wobble: 4, turned: 0.3 },
	shine: { amount: 0, from: 0.02, to: 0.05, swell: 0.5, color: [1, 1, 1] },
	stroke: {
		from: 0.45,
		to: 0.7,
		inBody: 1,
		loose: 1,
		edge: 0.9,
		edgeLoose: 0.9,
		far: 0.25,
		color: [0.97, 1, 0.98]
	},
	strokeSigma: 0.011,
	strokeSpan: 0.29,
	strokeEvery: 2,
	fleck: { amount: 0, level: 0.6, tone: 0.6, lasts: 0, inBody: 0, star: 0, twinkle: 0 },
	fleckSigma: 0.02,
	fleckEvery: 4,
	fleckSpeed: 1,
	halo: { amount: 0.12, tone: 0.8, falloff: 1.3, spent: 0.6 },
	ground: { sigma: 0.14, amount: 0.12, glow: 0, gain: 0.4 },
	cells: WHOLE,
	medium: { fleck: 0.75, stroke: 1 },
	grain: 0.14,
	stain: UNMARKED,
	veil: CLEAR,
	lit: UNLIT
};
