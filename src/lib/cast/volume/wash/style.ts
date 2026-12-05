/**
 * @file `WashStyle`, the contract every row of the wash painter fills in. A
 * row is a hand, not a shape: how wide its brush is, where its edge sits, how
 * ragged that edge runs, how its wash is toned and stepped, how its ink line
 * is drawn and what leaves the body as strokes and flecks.
 *
 * Lengths are seal units, so a row looks the same on a small lab canvas and a
 * full window. Tones are positions on the row's own pigment ramp
 * (`../pigment.ts`). The rows are in `rows/`, one file each, and `table.ts`
 * keys them by element.
 */

type Rgb = readonly [number, number, number];

export interface WashStyle {
	/** Standard deviation of one tracer's dab. Wider fuses sooner and rounds more. */
	sigma: number;
	/** How far back along its path a dab smears, in multiples of its wake. */
	smear: number;
	/** The body sum at which the wash's edge sits. Lower is fatter. */
	level: number;
	/** Seal units of softness on the edge. Zero is a cut edge. */
	edgeSoft: number;
	opacity: number;
	/** Share of its opacity that spent matter keeps. Flame thins as it dies. */
	ageFade: number;
	/** What counts as heat on this row's ramp. The three shares add to one. */
	heat: { youth: number; speed: number; height: number };
	/** The wandering lookup: seal units of wander, its grain, its upward stretch, and its gain on spent matter. */
	warp: { amount: number; scale: number; stretch: number; aged: number };
	/** Rising tongues cut into the level: how deep, how many across, how long, how fast. */
	lick: { cut: number; across: number; along: number; rise: number };
	/** Round lobes swelling the edge: how far, how big, how fast they rise, and how much each is lit as a ball. */
	puff: { amount: number; size: number; rise: number; shade: number };
	/**
	 * Where on the ramp the wash sits: its base, what heat and depth add, the
	 * depth that counts as full, and how far the lit side lifts above the side
	 * turned away.
	 */
	tone: { base: number; heat: number; depth: number; span: number; lit: number };
	/** Flat steps the wash is laid in, and how soft their borders are (0..0.5). */
	bands: number;
	bandSoft: number;
	/** Pigment pooled along the edge: how much, how wide, and how far down the ramp it drops. */
	pool: { amount: number; width: number; drop: number };
	/** The ink line: width, strength, how fast its weight wanders, and how much heavier it runs away from the light. */
	line: { width: number; alpha: number; wobble: number; turned: number };
	/** Shine: strength, the band it sits in inside the lit edge, and how readily swells glint. */
	shine: { amount: number; from: number; to: number; swell: number; color: Rgb };
	/**
	 * Brush strokes along the flow, each a light ribbon with an ink edge: the
	 * sum the ribbon shows between, its strength in the body and out of it, the
	 * strength of its edge in the body and out of it, and the share of its
	 * strength a stroke round the far side of a form keeps.
	 */
	stroke: {
		from: number;
		to: number;
		inBody: number;
		loose: number;
		edge: number;
		edgeLoose: number;
		far: number;
		color: Rgb;
	};
	strokeSigma: number;
	/** Seconds of its path a stroke is drawn back over. */
	strokeSpan: number;
	/** One tracer in this many carries a stroke. */
	strokeEvery: number;
	/**
	 * Flecks that left the body: strength, the sum they show at, their tone, how
	 * much of a fleck outlasts the fading of its tracer, how strongly they speck
	 * the body itself, how far they are stars, and how deeply they twinkle.
	 */
	fleck: {
		amount: number;
		level: number;
		tone: number;
		lasts: number;
		inBody: number;
		star: number;
		twinkle: number;
	};
	fleckSigma: number;
	/** One tracer in this many throws a fleck. */
	fleckEvery: number;
	/** Seal units per second at which a tracer throws a full fleck. */
	fleckSpeed: number;
	/** The thin bleed outside the edge: strength, tone, how fast it falls off, and the tone of spent matter. */
	halo: { amount: number; tone: number; falloff: number; spent: number };
	/**
	 * What the body casts on the paper: how wide one tracer's share is, how
	 * strong, whether it is shade (0) or light (1), and how fast it saturates.
	 */
	ground: { sigma: number; amount: number; glow: number; gain: number };
	/**
	 * Pieces. One tracer in `every` is a piece (zero for a body in one piece),
	 * `reach` across and `tall` times that along its axis, a diamond at `round`
	 * one and a block above two, pointing out from the seal by `stray`. Pieces
	 * differ in tone by `contrast`, are lit as balls by `bulge`, lighten toward
	 * their tips by `grade`, and split into a lit and a dark face by `split`.
	 * `seam` is the strength of the line between two. `shards` makes the pieces
	 * the body itself, where otherwise they only break up the inside of it.
	 */
	cells: {
		every: number;
		reach: number;
		tall: number;
		round: number;
		stray: number;
		contrast: number;
		bulge: number;
		grade: number;
		split: number;
		seam: number;
		shards: boolean;
	};
	/**
	 * The ambient medium, drawn as motes: how strongly each shows as a fleck,
	 * and how strongly its path shows as a stroke.
	 */
	medium: { fleck: number; stroke: number };
	/** How much paper tooth shows through thin paint. */
	grain: number;
	/**
	 * What its matter leaves on the paper (R-39). `amount` is the mark's
	 * strength, `level` the stain at which its edge sits, `soft` the softness
	 * of that edge and `ragged` how far noise moves it. `fringe` is the
	 * strength of the thinner band outside the edge and `rim` of the line that
	 * dries just inside it. `speck` breaks the mark into specks of its accent,
	 * and `ember` is how much of it glows in that accent while it is hot.
	 * `grain` is the scale of the edge's noise, of the wash's and of the glow's.
	 */
	stain: {
		amount: number;
		level: number;
		soft: number;
		ragged: number;
		fringe: number;
		rim: number;
		speck: number;
		ember: number;
		grain: readonly [number, number, number];
		color: Rgb;
		fringeColor: Rgb;
		accent: Rgb;
	};
	/**
	 * What its matter leaves in the air (R-39): the gain on the veil's sum,
	 * the scale of its bloom, how ragged the bloom makes it, its strength, and
	 * its colour thrown and thinned out.
	 */
	veil: { gain: number; grain: number; ragged: number; amount: number; young: Rgb; old: Rgb };
	/**
	 * A row that lights the page (R-39): how dark the paper it does not reach
	 * lies, how fast its cast lifts that shade, and the shade's colour.
	 */
	lit: { shade: number; reach: number; color: Rgb };
}

/** Matter that leaves no mark on the paper. */
export const UNMARKED: WashStyle['stain'] = {
	amount: 0,
	level: 0.2,
	soft: 0.1,
	ragged: 0,
	fringe: 0,
	rim: 0,
	speck: 0,
	ember: 0,
	grain: [4, 30, 20],
	color: [0, 0, 0],
	fringeColor: [0, 0, 0],
	accent: [0, 0, 0]
};

/** Matter that leaves nothing in the air. */
export const CLEAR: WashStyle['veil'] = {
	gain: 1,
	grain: 3,
	ragged: 0,
	amount: 0,
	young: [0, 0, 0],
	old: [0, 0, 0]
};

/** Matter that does not light the page. */
export const UNLIT: WashStyle['lit'] = { shade: 0, reach: 1, color: [0, 0, 0] };

/** A body in one piece. */
export const WHOLE: WashStyle['cells'] = {
	every: 0,
	reach: 0.1,
	tall: 1,
	round: 2,
	stray: 1,
	contrast: 0,
	bulge: 0,
	grade: 0,
	split: 0,
	seam: 0,
	shards: false
};

/** An edge with no lobes. */
export const SMOOTH: WashStyle['puff'] = { amount: 0, size: 0.2, rise: 0, shade: 0 };
