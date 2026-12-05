/**
 * @file How water is painted. A cut edge, a heavy line and shine. Water is the
 * row that reads as a drawn object: lighter where it runs fast, pooled dark
 * along its edge, lit in a broken band, lined along its flow, and thrown into
 * droplets where it leaves the body.
 */

import { SMOOTH, UNLIT, WHOLE, type WashStyle } from '../style.js';

export const water: WashStyle = {
	sigma: 0.07,
	smear: 1.5,
	level: 1.5,
	edgeSoft: 0,
	opacity: 0.9,
	ageFade: 1,
	heat: { youth: 0, speed: 0.8, height: 0.2 },
	warp: { amount: 0.03, scale: 2.2, stretch: 1, aged: 1 },
	lick: { cut: 0, across: 6, along: 2, rise: 0.4 },
	puff: SMOOTH,
	tone: { base: 0.46, heat: 0.28, depth: 0.14, span: 6, lit: 0.28 },
	bands: 3,
	bandSoft: 0.22,
	pool: { amount: 0.7, width: 0.045, drop: 0.16 },
	line: { width: 0.013, alpha: 0.85, wobble: 4, turned: 0.6 },
	shine: { amount: 0.95, from: 0.02, to: 0.065, swell: 0.5, color: [0.95, 0.99, 1] },
	stroke: {
		from: 0.45,
		to: 0.9,
		inBody: 0.8,
		loose: 0,
		edge: 0.35,
		edgeLoose: 0,
		far: 0.6,
		color: [0.86, 0.96, 1]
	},
	strokeSigma: 0.011,
	strokeSpan: 0.22,
	strokeEvery: 3,
	fleck: { amount: 1, level: 0.5, tone: 0.5, lasts: 0, inBody: 0.3, star: 0, twinkle: 0 },
	fleckSigma: 0.024,
	fleckEvery: 3,
	fleckSpeed: 0.6,
	halo: { amount: 0.12, tone: 0.5, falloff: 2, spent: 0.5 },
	ground: { sigma: 0.09, amount: 0.34, glow: 0, gain: 0.8 },
	cells: WHOLE,
	medium: { fleck: 0.62, stroke: 1 },
	grain: 0.08,
	stain: {
		amount: 0.3,
		level: 0.2,
		soft: 0.06,
		ragged: 0.4,
		fringe: 0.08,
		rim: 0.3,
		speck: 0,
		ember: 0.25,
		grain: [3.5, 30, 12],
		color: [0.36, 0.44, 0.52],
		fringeColor: [0.5, 0.56, 0.62],
		accent: [0.92, 0.97, 1]
	},
	veil: {
		gain: 1.4,
		grain: 4,
		ragged: 0.6,
		amount: 0.42,
		young: [0.66, 0.8, 0.92],
		old: [0.84, 0.91, 0.97]
	},
	lit: UNLIT
};
