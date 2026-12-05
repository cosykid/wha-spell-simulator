/**
 * @file How earth is painted. Stones. A craggy edge under the heaviest line in
 * the table, a body broken into blocks that are each lit as a boulder, pebbles
 * where it breaks and pale dust around it.
 */

import { SMOOTH, UNLIT, type WashStyle } from '../style.js';

export const earth: WashStyle = {
	sigma: 0.07,
	smear: 0.5,
	level: 1.5,
	edgeSoft: 0,
	opacity: 1,
	ageFade: 1,
	heat: { youth: 0, speed: 0.2, height: 0.8 },
	warp: { amount: 0.04, scale: 7, stretch: 1, aged: 1 },
	lick: { cut: 0.3, across: 11, along: 11, rise: 0 },
	puff: SMOOTH,
	tone: { base: 0.44, heat: 0.26, depth: 0.12, span: 5, lit: 0.24 },
	bands: 6,
	bandSoft: 0.1,
	pool: { amount: 0.6, width: 0.04, drop: 0.18 },
	line: { width: 0.016, alpha: 0.9, wobble: 7, turned: 0.7 },
	shine: { amount: 0, from: 0.02, to: 0.05, swell: 0.5, color: [1, 1, 1] },
	stroke: {
		from: 0.45,
		to: 0.9,
		inBody: 0,
		loose: 0,
		edge: 0,
		edgeLoose: 0,
		far: 1,
		color: [0.9, 0.82, 0.66]
	},
	strokeSigma: 0.012,
	strokeSpan: 0.1,
	strokeEvery: 6,
	fleck: { amount: 1, level: 0.45, tone: 0.42, lasts: 0, inBody: 0, star: 0, twinkle: 0 },
	fleckSigma: 0.028,
	fleckEvery: 3,
	fleckSpeed: 0.5,
	halo: { amount: 0.3, tone: 0.8, falloff: 1.2, spent: 0.8 },
	ground: { sigma: 0.09, amount: 0.42, glow: 0, gain: 0.9 },
	cells: {
		every: 9,
		reach: 0.15,
		tall: 1.2,
		round: 3,
		stray: 6,
		contrast: 0.22,
		bulge: 0.2,
		grade: 0,
		split: 0,
		seam: 0.6,
		shards: false
	},
	medium: { fleck: 0.5, stroke: 1 },
	grain: 0.2,
	stain: {
		amount: 0.5,
		level: 0.2,
		soft: 0.14,
		ragged: 0.7,
		fringe: 0.25,
		rim: 0,
		speck: 0.6,
		ember: 0,
		grain: [6, 44, 16],
		color: [0.5, 0.4, 0.29],
		fringeColor: [0.66, 0.57, 0.44],
		accent: [0.28, 0.22, 0.16]
	},
	veil: {
		gain: 1.2,
		grain: 3.5,
		ragged: 0.7,
		amount: 0.5,
		young: [0.58, 0.48, 0.36],
		old: [0.74, 0.67, 0.56]
	},
	lit: UNLIT
};
