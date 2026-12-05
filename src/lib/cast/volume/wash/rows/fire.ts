/**
 * @file How fire is painted. Tongues. The edge is cut into rising licks that
 * run more ragged as the flame spends, the wash climbs from a red rim to a pale
 * core, and what tears off the crown stays in the air as embers.
 */

import { SMOOTH, UNLIT, WHOLE, type WashStyle } from '../style.js';

export const fire: WashStyle = {
	sigma: 0.075,
	smear: 1.2,
	level: 1.6,
	edgeSoft: 0.004,
	opacity: 0.96,
	ageFade: 0.55,
	heat: { youth: 1, speed: 0, height: 0 },
	warp: { amount: 0.1, scale: 3.2, stretch: 0.45, aged: 1.9 },
	lick: { cut: 0.75, across: 9, along: 1.6, rise: 1.4 },
	puff: SMOOTH,
	tone: { base: 0.38, heat: 0.3, depth: 0.34, span: 5, lit: 0.06 },
	bands: 5,
	bandSoft: 0.18,
	pool: { amount: 0.5, width: 0.035, drop: 0.14 },
	line: { width: 0.012, alpha: 0.5, wobble: 5, turned: 0.5 },
	shine: { amount: 0, from: 0.02, to: 0.05, swell: 0.5, color: [1, 0.96, 0.82] },
	stroke: {
		from: 0.45,
		to: 0.9,
		inBody: 0.4,
		loose: 0.3,
		edge: 0,
		edgeLoose: 0,
		far: 1,
		color: [1, 0.88, 0.55]
	},
	strokeSigma: 0.011,
	strokeSpan: 0.16,
	strokeEvery: 4,
	fleck: { amount: 0.95, level: 0.55, tone: 0.78, lasts: 0.8, inBody: 0, star: 0, twinkle: 0 },
	fleckSigma: 0.02,
	fleckEvery: 6,
	fleckSpeed: 0.8,
	halo: { amount: 0.22, tone: 0.6, falloff: 1.6, spent: 0.1 },
	ground: { sigma: 0.16, amount: 0.42, glow: 1, gain: 0.5 },
	cells: WHOLE,
	medium: { fleck: 0.75, stroke: 1 },
	grain: 0.12,
	stain: {
		amount: 0.88,
		level: 0.22,
		soft: 0.1,
		ragged: 0.55,
		fringe: 0.3,
		rim: 0,
		speck: 0,
		ember: 0.95,
		grain: [5, 38, 14],
		color: [0.1, 0.08, 0.07],
		fringeColor: [0.42, 0.27, 0.15],
		accent: [1, 0.62, 0.2]
	},
	veil: {
		gain: 1.1,
		grain: 3.2,
		ragged: 0.9,
		amount: 0.5,
		young: [0.36, 0.31, 0.28],
		old: [0.6, 0.57, 0.55]
	},
	lit: UNLIT
};
