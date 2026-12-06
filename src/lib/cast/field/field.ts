/**
 * @file The flow field: the one velocity field a cast's matter moves in.
 *
 * Every track adds a {@link FieldTerm}, and the terms sum. That sum is ground
 * truth section 10's composed field, so a swirl and an updraft drawn on one
 * seal are one twisting column instead of two effects standing in each other.
 * Nothing here knows an element: a term says where the spell pushes, and
 * `volume/elements.ts` says how each kind of matter answers.
 *
 * Two groups keep section 7's exemption. The spell's own matter feels the
 * `own` terms, the ambient medium feels the `ambient` terms, and neither
 * feels the other's.
 *
 * @example
 * const field = new FlowField();
 * field.add(whirl);
 * field.sample('own', sample, tSec);
 */

/** Which matter a term acts on (ground truth section 7). */
export type FieldGroup = 'own' | 'ambient';

/**
 * One point of the field, in seal space. The caller writes the position and
 * the composition fills the rest.
 */
export interface FieldSample {
	x: number;
	y: number;
	z: number;
	/** The velocity the spell drives matter toward here, seal units per second. */
	ux: number;
	uy: number;
	uz: number;
	/**
	 * Force per unit mass that is not a drive, seal units per second squared.
	 * A whirl's low core bends orbits inward where a drive alone would let them
	 * fly straight, and its leaning wall bears matter up. A bolt, a front and a
	 * lump each pull their stragglers back with one.
	 */
	ax: number;
	ay: number;
	az: number;
	/** 0..1, how firmly the spell holds matter's motion here. Zero is free flight. */
	hold: number;
	/**
	 * 0..1, how much the spell feeds matter here. Where it does not, a flame
	 * starves and melts. It is its own number because a form can sustain what
	 * it only loosely steers: a column feeds its whole length and throws from
	 * its mouth.
	 */
	fed: number;
	/** 0..1, how much of the matter's own churn a coherent form quiets. */
	calm: number;
	/** 0..1, how much of its weight a levitation pair suspends (section 6). */
	lift: number;
	/**
	 * The way matter leaves that pair from here, as a vector one over the speed
	 * the pair still catches it at. R-18: the pair bears what has arrived and
	 * not what is being driven past it, so matter leaving faster than that
	 * keeps its weight. Zero where nothing lifts.
	 */
	awayX: number;
	awayY: number;
	awayZ: number;
	/**
	 * 0..1, how firmly a levitation pair grips matter here. Many terms bear
	 * weight and only a pair grips. R-18 gives the coast to the grip, so when
	 * the spell lets go of its matter (R-38) it keeps what a grip holds.
	 */
	grip: number;
	/**
	 * 0..1, how much of matter's motion a live whirl is turning here. R-18 gives
	 * the drive the win while it lasts. A column outruns a pair's spring and a
	 * whirl turns in place and cannot, so the pair reads this and draws only
	 * the share no whirl is turning.
	 */
	turning: number;
	/**
	 * 0..1, how much of its ageing the spell suspends here. A grip and a grasp
	 * keep what they hold (sections 6, 7), and a driven form feeds what rides it.
	 */
	keep: number;
	/**
	 * Per second, how fast the spell spends matter here, on top of its own
	 * ageing. A drain swallows what reaches it, and a ring of bodies spends
	 * what strays into the gaps between them.
	 */
	spend: number;
	/** One and up, how much finer than its own scale matter churns here. A held ball boils at the ball's size. */
	grain: number;
	/**
	 * 0..1, how much of the bond between matter and its kin the spell has
	 * broken here. What a crush breaks is grains, and grains neither cling nor
	 * move as one body, whatever their element does when it is whole.
	 */
	loose: number;
}

export function blankSample(): FieldSample {
	return {
		x: 0,
		y: 0,
		z: 0,
		ux: 0,
		uy: 0,
		uz: 0,
		ax: 0,
		ay: 0,
		az: 0,
		hold: 0,
		fed: 0,
		calm: 0,
		lift: 0,
		awayX: 0,
		awayY: 0,
		awayZ: 0,
		grip: 0,
		turning: 0,
		keep: 0,
		spend: 0,
		grain: 1,
		loose: 0
	};
}

/**
 * One track's contribution. A cell owns its term and rewrites the term's live
 * state each step, so the field always reads this step's envelopes.
 */
export interface FieldTerm {
	readonly group: FieldGroup;
	/** Adds this term at the sample's position. Never resets what others wrote. */
	add(sample: FieldSample, tSec: number): void;
	/**
	 * Reshapes the summed drive, for a term that is a valve rather than an
	 * engine (R-09). Runs after every `add`.
	 */
	gate?(sample: FieldSample): void;
}

/**
 * Joins a second hold onto a first: either one is enough to hold matter. A
 * term that feeds more than it steers says so with `fed`.
 */
export function joinHold(sample: FieldSample, hold: number, fed = hold): void {
	sample.hold = 1 - (1 - sample.hold) * (1 - Math.min(1, Math.max(0, hold)));
	sample.fed = 1 - (1 - sample.fed) * (1 - Math.min(1, Math.max(0, fed)));
}

/**
 * Bears a share of matter's weight whichever way it moves. The strongest lift
 * wins and brings its own way out, and this one has none: a cloud or a bolt
 * carries what is in it and catches nothing.
 */
export function bear(sample: FieldSample, lift: number): void {
	if (lift <= sample.lift) return;
	sample.lift = Math.min(1, lift);
	sample.awayX = 0;
	sample.awayY = 0;
	sample.awayZ = 0;
}

/** The composed field. One per cast, shared by every channel. */
export class FlowField {
	readonly #terms: FieldTerm[] = [];

	add(term: FieldTerm): void {
		this.#terms.push(term);
	}

	/** Fills `sample` with everything `group`'s terms say at its position. */
	sample(group: FieldGroup, sample: FieldSample, tSec: number): void {
		sample.ux = 0;
		sample.uy = 0;
		sample.uz = 0;
		sample.ax = 0;
		sample.ay = 0;
		sample.az = 0;
		sample.hold = 0;
		sample.fed = 0;
		sample.calm = 0;
		sample.lift = 0;
		sample.awayX = 0;
		sample.awayY = 0;
		sample.awayZ = 0;
		sample.grip = 0;
		sample.turning = 0;
		sample.keep = 0;
		sample.spend = 0;
		sample.grain = 1;
		sample.loose = 0;
		const terms = this.#terms;
		for (let i = 0; i < terms.length; i += 1) {
			if (terms[i].group === group) terms[i].add(sample, tSec);
		}
		for (let i = 0; i < terms.length; i += 1) {
			const term = terms[i];
			if (term.group === group && term.gate) term.gate(sample);
		}
		// The disc wall (section 1): the paper is a slip wall, so no drive
		// pushes matter down through it.
		if (sample.z < WALL_SKIN && sample.uz < 0) {
			sample.uz *= Math.max(0, sample.z / WALL_SKIN);
		}
	}
}

/** Seal units above the paper where a downward drive has faded to nothing. */
const WALL_SKIN = 0.08;
