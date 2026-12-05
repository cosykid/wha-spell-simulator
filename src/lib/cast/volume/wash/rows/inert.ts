/**
 * @file How inert is painted. R-11's designed default: a quiet grey smoke, soft
 * and unremarkable.
 */

import { CLEAR, UNLIT, UNMARKED, WHOLE, type WashStyle } from '../style.js';

export const inert: WashStyle = {
	sigma: 0.075,
	smear: 0.9,
	level: 1.6,
	edgeSoft: 0.02,
	opacity: 0.6,
	ageFade: 0.4,
	heat: { youth: 1, speed: 0, height: 0 },
	warp: { amount: 0.07, scale: 3, stretch: 0.6, aged: 1.6 },
	lick: { cut: 0.2, across: 7, along: 2, rise: 0.7 },
	puff: { amount: 0.35, size: 0.22, rise: 0.25, shade: 0.2 },
	tone: { base: 0.36, heat: 0.3, depth: 0.2, span: 5, lit: 0.05 },
	bands: 3,
	bandSoft: 0.3,
	pool: { amount: 0.4, width: 0.04, drop: 0.15 },
	line: { width: 0.01, alpha: 0.4, wobble: 4, turned: 0.4 },
	shine: { amount: 0, from: 0.02, to: 0.05, swell: 0.5, color: [1, 1, 1] },
	stroke: {
		from: 0.45,
		to: 0.9,
		inBody: 0.25,
		loose: 0,
		edge: 0.2,
		edgeLoose: 0,
		far: 1,
		color: [0.85, 0.85, 0.82]
	},
	strokeSigma: 0.012,
	strokeSpan: 0.2,
	strokeEvery: 5,
	fleck: { amount: 0, level: 0.6, tone: 0.6, lasts: 0, inBody: 0, star: 0, twinkle: 0 },
	fleckSigma: 0.02,
	fleckEvery: 4,
	fleckSpeed: 1,
	halo: { amount: 0.15, tone: 0.5, falloff: 1.5, spent: 0.2 },
	ground: { sigma: 0.12, amount: 0.15, glow: 0, gain: 0.5 },
	cells: WHOLE,
	medium: { fleck: 0.75, stroke: 1 },
	grain: 0.14,
	stain: UNMARKED,
	veil: CLEAR,
	lit: UNLIT
};
