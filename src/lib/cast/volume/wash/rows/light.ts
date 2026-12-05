/**
 * @file How light is painted. Radiance. No cut edge at all: a soft pale body, a
 * white core, rays where it runs, stars that twinkle, and a warm bleed over the
 * paper around it. The body is thin and barely smeared along its path, so the
 * corners its habit runs in survive the brush and a beam reads as a bolt.
 */

import { CLEAR, SMOOTH, WHOLE, type WashStyle } from '../style.js';

export const light: WashStyle = {
	sigma: 0.055,
	smear: 0.5,
	level: 1.4,
	edgeSoft: 0.035,
	opacity: 0.86,
	ageFade: 0.5,
	heat: { youth: 0.7, speed: 0.3, height: 0 },
	warp: { amount: 0.03, scale: 2.4, stretch: 0.6, aged: 1.3 },
	lick: { cut: 0.2, across: 10, along: 1, rise: 0.8 },
	puff: SMOOTH,
	tone: { base: 0.42, heat: 0.24, depth: 0.4, span: 4, lit: 0.05 },
	bands: 4,
	bandSoft: 0.4,
	pool: { amount: 0.5, width: 0.05, drop: 0.22 },
	line: { width: 0.008, alpha: 0.3, wobble: 4, turned: 0.3 },
	shine: { amount: 0, from: 0.02, to: 0.05, swell: 0.5, color: [1, 0.98, 0.9] },
	stroke: {
		from: 0.4,
		to: 0.85,
		inBody: 0.9,
		loose: 1,
		edge: 0,
		edgeLoose: 0,
		far: 1,
		color: [1, 0.99, 0.9]
	},
	strokeSigma: 0.012,
	strokeSpan: 0.2,
	strokeEvery: 2,
	fleck: { amount: 1, level: 0.3, tone: 0.95, lasts: 0.7, inBody: 0.45, star: 1, twinkle: 0.7 },
	fleckSigma: 0.016,
	fleckEvery: 5,
	fleckSpeed: 0.5,
	halo: { amount: 0.38, tone: 0.55, falloff: 1.2, spent: 0.4 },
	ground: { sigma: 0.2, amount: 0.5, glow: 1, gain: 0.5 },
	cells: WHOLE,
	medium: { fleck: 0.75, stroke: 1 },
	grain: 0.08,
	stain: {
		amount: 0.4,
		level: 0.15,
		soft: 0.3,
		ragged: 0.2,
		fringe: 0.15,
		rim: 0,
		speck: 0,
		ember: 0,
		grain: [3, 20, 20],
		color: [1, 0.98, 0.84],
		fringeColor: [1, 0.97, 0.8],
		accent: [1, 1, 1]
	},
	veil: CLEAR,
	lit: { shade: 0.7, reach: 0.25, color: [0.19, 0.17, 0.3] }
};
