/**
 * @file How crystal is painted. Shards. The body is its pieces: tall diamonds
 * pointing out from the seal, each a prism with a lit face, a dark face and a
 * ridge between them.
 */

import { SMOOTH, UNLIT, type WashStyle } from '../style.js';

export const crystal: WashStyle = {
	sigma: 0.06,
	smear: 0.9,
	level: 1.3,
	edgeSoft: 0,
	opacity: 0.96,
	ageFade: 1,
	heat: { youth: 0, speed: 0, height: 1 },
	warp: { amount: 0.015, scale: 9, stretch: 1, aged: 1 },
	lick: { cut: 0, across: 14, along: 5, rise: 0 },
	puff: SMOOTH,
	tone: { base: 0.66, heat: 0.22, depth: 0, span: 4, lit: 0 },
	bands: 7,
	bandSoft: 0.04,
	pool: { amount: 0, width: 0.03, drop: 0.2 },
	line: { width: 0.01, alpha: 0.92, wobble: 3, turned: 0 },
	shine: { amount: 0.85, from: 0.018, to: 0.04, swell: 0.9, color: [0.97, 0.99, 1] },
	stroke: {
		from: 0.45,
		to: 0.9,
		inBody: 0,
		loose: 0,
		edge: 0,
		edgeLoose: 0,
		far: 1,
		color: [0.9, 0.95, 1]
	},
	strokeSigma: 0.01,
	strokeSpan: 0.1,
	strokeEvery: 6,
	fleck: { amount: 1, level: 0.3, tone: 0.95, lasts: 0, inBody: 0, star: 1, twinkle: 0.8 },
	fleckSigma: 0.012,
	fleckEvery: 9,
	fleckSpeed: 0.02,
	halo: { amount: 0.08, tone: 0.6, falloff: 2, spent: 0.6 },
	ground: { sigma: 0.08, amount: 0.36, glow: 0, gain: 0.9 },
	cells: {
		every: 9,
		reach: 0.1,
		tall: 2.3,
		round: 1,
		stray: 1.1,
		contrast: 0.2,
		bulge: 0,
		grade: 0.09,
		split: 0.4,
		seam: 0.8,
		shards: true
	},
	medium: { fleck: 0.6, stroke: 1 },
	grain: 0.06,
	stain: {
		amount: 0.6,
		level: 0.24,
		soft: 0.05,
		ragged: 0.9,
		fringe: 0.3,
		rim: 0.25,
		speck: 0.3,
		ember: 0.5,
		grain: [9, 52, 20],
		color: [0.86, 0.93, 1],
		fringeColor: [0.92, 0.96, 1],
		accent: [1, 1, 1]
	},
	veil: {
		gain: 1.3,
		grain: 5,
		ragged: 0.5,
		amount: 0.5,
		young: [0.93, 0.97, 1],
		old: [0.8, 0.9, 1]
	},
	lit: UNLIT
};
