/**
 * @file Every dial the volume substrate shares across elements, in one place.
 * The per-element numbers live in `elements.ts`, `pigment.ts` and
 * `wash/rows/`. This file is the machinery they multiply.
 */

/** Tracers the whole cast shares, divided once among its tracks (`pool.ts`). */
export const TRACER_BUDGET = 2600;

/** The fixed step both halves advance on, in seconds. The stage owns the clock. */
export const STEP_S = 1 / 120;

/** Steps of the stage's 120Hz clock between paints. Two: 60Hz. */
export const PAINT_EVERY = 2;

/**
 * Paints one `render` call may take, however many steps it advances. One: the
 * painter is stateless per paint (every image is redrawn from the live
 * tracers), so a call that fell behind simulates silently and paints only its
 * final state. Painting every caught-up step is the catch-up spiral the
 * prototype diagnosed.
 */
export const PAINT_BURST = 1;

/**
 * Steps between refreshes of each tracer's churn and of the neighbourhood.
 * Curl noise and the neighbour pass are the advection's whole cost, and a
 * 25ms cadence is far below anything a viewer resolves. The neighbour forces
 * land as impulses at this multiple of their gain, so the time average is
 * unchanged.
 */
export const CHURN_STRIDE = 3;

/**
 * Seconds a tracer's wake trails it by. The painter smears a dab back toward
 * its wake, so fast matter reads as a strand along the path it actually took.
 */
export const WAKE_S = 0.18;

/**
 * The strike's overpressure window, as fractions of the 320ms strike beat.
 * Carried over from the hybrid engine digit for digit: R-02 fixes the beat, so
 * a fraction of it is a fixed number of milliseconds.
 */
export const PUNCH = {
	windowT: 0.78,
	fallT: 0.275,
	riseT: 0.08
} as const;

/**
 * Excluded volume, ground truth section 8's global mechanic: manifested magic
 * occupies room. Airborne tracers of one group push apart inside `radius`
 * seal units, at up to `strength` seal units per second squared for a full
 * overlap and never past `cap` times that however dense the crowd, on the
 * churn stride at its compensating gain. A held ball keeps the size its
 * content dictates instead of being squeezed to a point by its own spring, and
 * focus packs against this floor by shrinking the radius rather than removing
 * it. `cell` is the neighbourhood hash's bucket size and has to cover this
 * radius, the kin radius and the heap's.
 */
export const EXCLUDED = {
	radius: 0.085,
	strength: 1.8,
	cap: 2,
	cell: 0.17
} as const;

/**
 * Kin: the neighbours an airborne tracer clings to and moves with, inside
 * `radius` seal units. Cohesion draws it toward their centre and viscosity
 * toward their motion, each by its element's own measure. Wider than the
 * excluded radius, so matter that has been pushed apart still belongs to a
 * body.
 *
 * Kin passing each other faster than `passing` seal units per second start to
 * count as two streams, and past `passed` neither takes up the other's motion
 * at all. Without it what a column threw falls back through the column and
 * the two average to a standstill over the mouth.
 */
export const KIN = {
	radius: 0.17,
	passing: 0.8,
	passed: 1.8
} as const;

/**
 * How settled mass heaps: a heap stands its row's `heap` thickness above the
 * floor where a landed tracer has `crowd` settled neighbours lying within
 * `radius` of it on the paper. A mound has height; a puddle has next to none.
 */
export const HEAP = {
	radius: 0.17,
	crowd: 35
} as const;

/**
 * Rigidity per unit of lens above one (ground truth section 8): focused magic
 * "packs tightly together and becomes somewhat rigid", so a tracer's velocity
 * relaxes toward its neighbourhood's mean at this rate per second and the
 * blob moves as one body instead of a swarm. Zero with no convergence ink.
 */
export const RIGIDITY_PER_FOCUS = 4;

/**
 * Seal units from the seal axis, and above the paper, past which matter has
 * left the cast. Wide on purpose: a bolt, a wave and a thrown arc all leave
 * the seal and have a page to cross (R-30, R-31).
 */
export const BOUNDS = {
	radius: 6.5,
	top: 5.5,
	/** The paper is a slip wall for every row: nothing sinks through it. */
	floor: 0.01
} as const;

/**
 * Seal units from the seal axis a form that keeps to its page may run to. A
 * moat and a rim pinch stand around the seal. Only what is thrown leaves it.
 */
export const PAGE_ROOM = 2.1;
