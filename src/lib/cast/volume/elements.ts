/**
 * @file The element behavior matrix: every number that makes the eight rows
 * MOVE differently. `MOTION` is how a row's matter answers the spell's flow
 * and `SKIN` is how its marching-cubes field fuses. How a row is painted lives
 * beside it in `pigment.ts`.
 *
 * The cast has one flow (`cast/field/`) and every row moves in it. What makes
 * fire fire and water water is the response: how fast matter takes up the
 * drive, what it weighs, how it churns, whether it clings to itself, and what
 * becomes of it where the spell lets go. No row owns a shape, so an art pass
 * on an element never touches a cell and a cell never names an element.
 *
 * Each row is argued from its look row's `@file` block and, since the canon
 * physics pass in `docs/animation-volume.md`, from the manga panels its
 * comment names.
 */

import type { ElementId } from '../../types.js';

/** The rows this table carries: the five elements, two sigils, and the fallback. */
export type VolumeElement =
	| 'fire'
	| 'water'
	| 'wind'
	| 'earth'
	| 'light'
	| 'crystal'
	| 'aeroform'
	| 'inert';

/**
 * The row a cast performs with, resolved the way the look table resolves art:
 * sigil row, else element row, else the designed `inert` default (R-11).
 */
export function volumeElementFor(sigil: string | null, element: ElementId | null): VolumeElement {
	if (sigil && sigil in MOTION) {
		return sigil as VolumeElement;
	}
	if (element && element in MOTION) {
		return element as VolumeElement;
	}
	return 'inert';
}

/** Floor behavior for the rows whose matter stays where it lands. */
export interface PoolSpec {
	/** Seal units above the paper the floor sits at. */
	floorZ: number;
	/** Fraction of impact speed kept on the bounce. */
	bounce: number;
	/**
	 * The most of a hard landing's speed that goes back up and out sideways. A
	 * drop that falls from a height splashes, and one that is set down does not.
	 */
	splash: number;
	/** Outward acceleration of the settled mass. Water spreads; earth does not. */
	spread: number;
	/**
	 * Seal units where the settled spread runs out. Without it a long fed cast
	 * grows its puddle to the volume grid's own walls, and the skin clips it
	 * into a straight-edged glass slab.
	 */
	edge: number;
	/** Per-second horizontal damping once settled. */
	dragXY: number;
	/** 0..1, how freely settled matter slides with the flow over the paper. */
	slide: number;
	/**
	 * Seal units per second of updraft that lifts settled matter off again. A
	 * whirl standing in its own puddle draws it back up the wall.
	 */
	liftoff: number;
	/** How fast settled mass ages relative to airborne mass. Low is persistent. */
	ageRate: number;
	/** Extra ageing at full drain, so the afterglow dries the ground out. */
	drainAgeRate: number;
	/**
	 * Seal units of thickness the landed mass heaps to where it crowds
	 * (`HEAP` in tuning.ts says how many neighbours that takes). Earth mounds;
	 * a puddle lies all but flat.
	 */
	heap: number;
	/**
	 * 0..1 share of its channel's seats the settled mass keeps. Past that it
	 * gives its oldest matter back to a mouth that has run out of seats, so a
	 * long cast never chokes on its own puddle and never drinks all of it.
	 */
	keeps: number;
	/**
	 * How much taller the heap stands per seal unit per second of push up
	 * through it. Earth moved by a column is a pillar for as long as the column
	 * pushes and a mound again when it lets go. A puddle does not stand.
	 */
	stand: number;
	/**
	 * Speed below which airborne matter sets where it stands, seal units per
	 * second. Zero settles on the floor alone. Crystal's growth that has
	 * stopped is lattice, and lattice does not drift or melt.
	 */
	settleSpeed: number;
	/**
	 * Seal units per second set matter is thrown apart at when the spell lets
	 * go of it (R-38). Zero on every row whose matter does not set.
	 */
	shatter: number;
}

/**
 * Motion: how one element's matter answers the flow. Speeds are shares of the
 * flow's own speed where the matter stands, and accelerations are seal units
 * per second squared.
 */
export interface MotionSpec {
	/** Per second: how fast matter takes up the drive where the spell holds it. */
	follow: number;
	/** Share of the drive's speed the matter rides at. Wind outruns its spell. */
	haste: number;
	/** Mouth radius as a share of the footprint a cell asks for. */
	mouth: number;
	/** Launch speed, as a share of the drive at the mouth. */
	launchLo: number;
	launchHi: number;
	/** Launch lean across the drive, as a share of its speed. Water sprays. */
	spray: number;
	/**
	 * Spikes a row grows in (`spikes.ts`). The habit of the rows that set, and
	 * zero on every other: no fluid leaves its mouth in a counted number of
	 * streams.
	 */
	facets: number;
	/** Upward acceleration on hot mass. Fire's identity. */
	buoyancy: number;
	/** Downward acceleration. Water and earth's identity. */
	gravity: number;
	/**
	 * Downward acceleration on matter the spell has let go of, on top of its
	 * weight (R-38). Lattice weighs nothing while the spell holds it and falls
	 * as shards after.
	 */
	shed: number;
	/** Per second: how fast free matter is slowed by the air. */
	drag: number;
	/** Seal units per second of churn per unit of curl, and its spatial scale. */
	churn: number;
	turbScale: number;
	/** Pull toward the neighbours' centre. Water beads and sheets, and flame does not. */
	cohesion: number;
	/** Per second: how fast matter takes up its neighbours' motion. */
	viscosity: number;
	lifeLo: number;
	lifeHi: number;
	/** How much faster matter ages where the spell does not hold it. Flame dies unfed. */
	starve: number;
	/** 0..1 share of its body matter loses where the spell does not hold it. */
	melt: number;
	/** Floor behavior. Water pools, earth mounds, crystal sets where it stops. */
	pool: PoolSpec | null;
	/** Tracer births per second at full emission, before the pool division. */
	spawnPerSec: number;
	/**
	 * How much of the levitation pair the element's own manifestation takes:
	 * ground truth section 6's per-element grip. One is held as a ball; zero
	 * streams through the grip as an updraft, is never held, and so never fills
	 * it, which is why a wind seal keeps pumping. A hold cell reads it through
	 * its channel.
	 */
	grip: number;
}

export const MOTION: Record<VolumeElement, MotionSpec> = {
	// Light, hot and turbulent. It takes the drive at once, rises on its own
	// heat, boils the whole way, and where the spell stops feeding it the
	// flame starves and melts. That is the torn crown, with no rule naming it.
	fire: {
		follow: 9,
		haste: 1,
		mouth: 1.0,
		launchLo: 0.45,
		launchHi: 1.4,
		spray: 0.1,
		facets: 0,
		buoyancy: 3.4,
		gravity: 0,
		shed: 0,
		drag: 1.6,
		churn: 2.1,
		turbScale: 1.3,
		cohesion: 0,
		viscosity: 0.6,
		lifeLo: 0.55,
		lifeHi: 1.25,
		starve: 1.6,
		melt: 0.97,
		pool: null,
		spawnPerSec: 1500,
		grip: 1
	},
	// Heavy and cohesive. It is thrown more than carried, so a column of it
	// is a fountain: launched hard, bent over by its weight, falling back
	// around the spell, pooling on the paper and spreading. It clings to
	// itself, which is what makes sheets and ropes instead of spray. It is in
	// the air for most of three seconds, so its feed is the rate a column's
	// seats can sustain. A faster mouth empties them and the fountain stalls.
	water: {
		follow: 2.6,
		haste: 1,
		mouth: 0.4,
		launchLo: 1.4,
		launchHi: 2.05,
		spray: 0.42,
		facets: 0,
		buoyancy: 0,
		gravity: 3.3,
		shed: 0,
		drag: 0.55,
		churn: 0.8,
		turbScale: 1.0,
		cohesion: 2.4,
		viscosity: 3,
		lifeLo: 1.7,
		lifeHi: 2.9,
		starve: 0,
		melt: 0,
		pool: {
			floorZ: 0.02,
			bounce: 0.14,
			splash: 0.42,
			spread: 0.85,
			edge: 1.6,
			dragXY: 2.1,
			slide: 1,
			liftoff: 1.3,
			ageRate: 0.28,
			drainAgeRate: 3.2,
			heap: 0.05,
			keeps: 0.25,
			stand: 0,
			settleSpeed: 0,
			shatter: 0
		},
		spawnPerSec: 500,
		grip: 1
	},
	// Nearly bodiless. It outruns the drive, curls at grass-blade scale and is
	// bent whole by its own unrest (`unrest.ts`). The motion is the identity:
	// the pigment barely shows. Grip zero, because wind is ambient fluid
	// streaming through a levitation pair (section 6), the sylph shoes' strut
	// and never a held ball.
	wind: {
		follow: 12,
		haste: 1.7,
		mouth: 0.5,
		launchLo: 0.9,
		launchHi: 1.3,
		spray: 0.1,
		facets: 0,
		buoyancy: 0.5,
		gravity: 0,
		shed: 0,
		drag: 0.5,
		churn: 2.0,
		turbScale: 0.55,
		cohesion: 0,
		viscosity: 0.3,
		lifeLo: 0.5,
		lifeHi: 0.95,
		starve: 1.3,
		melt: 0.97,
		pool: null,
		spawnPerSec: 1500,
		grip: 0
	},
	// A heave, never a fountain. The sigil moves stone and sand rather than
	// making it (canon shows sand bridges and bent walls, never thrown clods),
	// so it barely follows a drive, weighs the most in the table, lands almost
	// where it left and heaps into a mound the afterglow dries out. A push up
	// through the mound stands it in teeth (`heap.ts`): blunt spires that
	// thrust out of the rubble for as long as the push lasts and slump back
	// into it after. It never sets. Stone that stops is still stone that falls.
	earth: {
		follow: 1.5,
		haste: 0.85,
		mouth: 0.55,
		launchLo: 0.8,
		launchHi: 1.7,
		spray: 0.3,
		facets: 0,
		buoyancy: 0,
		gravity: 5.0,
		shed: 0,
		drag: 0.5,
		churn: 0.25,
		turbScale: 0.8,
		cohesion: 1.2,
		viscosity: 4,
		lifeLo: 2.4,
		lifeHi: 3.8,
		starve: 0,
		melt: 0,
		pool: {
			floorZ: 0.03,
			bounce: 0.08,
			splash: 0.26,
			spread: 0.08,
			edge: 1.1,
			dragXY: 8,
			slide: 0.15,
			liftoff: 2.8,
			ageRate: 0.05,
			drainAgeRate: 2.6,
			heap: 0.4,
			keeps: 0.45,
			stand: 6,
			settleSpeed: 0,
			shatter: 0
		},
		spawnPerSec: 1000,
		grip: 1
	},
	// A beam, never a plume. Light radiates rather than convects: it takes the
	// drive instantly and runs ahead of it, with next to no heat, churn or
	// sway, and it lives only while it is fed. Canon's light beam ends where
	// the spell ends and never lingers as smoke. The skin's long smear turns
	// the fast beads into the shaft. Brightness is the pigment's job.
	light: {
		follow: 14,
		haste: 1.35,
		mouth: 0.24,
		launchLo: 1.0,
		launchHi: 1.3,
		spray: 0.03,
		facets: 0,
		buoyancy: 0.2,
		gravity: 0,
		shed: 0,
		drag: 0.8,
		churn: 0.2,
		turbScale: 0.7,
		cohesion: 0,
		viscosity: 1,
		lifeLo: 0.45,
		lifeHi: 0.8,
		starve: 2.6,
		melt: 0.97,
		pool: null,
		spawnPerSec: 1400,
		grip: 1
	},
	// Grown, never carried. It takes no drive at all past its launch: matter
	// leaves along the seven spikes of its own habit at a wide spread of
	// speeds, is stopped hard by the air, and the moment it stops it sets
	// where it stands (`settleSpeed`). Each spike is a needle from its foot to
	// wherever its fastest growth reached, the way canon's petrification and
	// crystal shard grow jagged and then hold. A cluster sprouts its spikes
	// one after another and lengthens them for as long as it is fed. Set
	// lattice never melts. It stands until the afterglow drains it.
	crystal: {
		follow: 0,
		haste: 1,
		mouth: 0.4,
		launchLo: 0.35,
		launchHi: 3.1,
		spray: 0.09,
		facets: 7,
		buoyancy: 0,
		gravity: 0,
		shed: 7,
		drag: 2.0,
		churn: 0.05,
		turbScale: 0.4,
		cohesion: 0,
		viscosity: 0,
		lifeLo: 3.0,
		lifeHi: 4.2,
		starve: 0,
		melt: 0,
		pool: {
			floorZ: 0.02,
			bounce: 0,
			splash: 0,
			spread: 0,
			edge: 1.3,
			dragXY: 30,
			slide: 0,
			liftoff: Infinity,
			ageRate: 0.02,
			drainAgeRate: 3.5,
			heap: 0.12,
			keeps: 1,
			stand: 0,
			settleSpeed: 0.22,
			shatter: 2.8
		},
		spawnPerSec: 440,
		grip: 1
	},
	// Wind read as a volume rather than as a path: slower, softer, longer
	// lived and fatter. Barely inked by design. The
	// sigil creates air but does not move it, so a levitation pair gets a
	// partial grip on the body it makes: mostly a wash, part of it held.
	aeroform: {
		follow: 8,
		haste: 1.2,
		mouth: 0.7,
		launchLo: 0.9,
		launchHi: 1.3,
		spray: 0.1,
		facets: 0,
		buoyancy: 0.6,
		gravity: 0,
		shed: 0,
		drag: 0.55,
		churn: 1.4,
		turbScale: 0.5,
		cohesion: 0.5,
		viscosity: 0.8,
		lifeLo: 0.8,
		lifeHi: 1.5,
		starve: 0.7,
		melt: 0.97,
		pool: null,
		spawnPerSec: 1400,
		grip: 0.4
	},
	// R-11's designed default: a small, low-energy, desaturated mass. Present
	// on purpose, because "manifests nothing" is a look, and quiet on purpose.
	inert: {
		follow: 6,
		haste: 0.9,
		mouth: 0.6,
		launchLo: 0.5,
		launchHi: 0.9,
		spray: 0.06,
		facets: 0,
		buoyancy: 0.7,
		gravity: 0.15,
		shed: 0,
		drag: 1.4,
		churn: 0.7,
		turbScale: 1.0,
		cohesion: 0,
		viscosity: 0.5,
		lifeLo: 0.5,
		lifeHi: 1.0,
		starve: 1,
		melt: 0.97,
		pool: null,
		spawnPerSec: 850,
		grip: 1
	}
};

/**
 * Volume field shaping for the marching-cubes skin. This shapes the FIELD, not
 * the color: water's low iso + smear + smoothing + cohesion is what fuses it
 * into one merged rounded body, and crystal's sparse cohesion with a high
 * loner floor is the one row where standing facets are a choice.
 */
export interface SkinSpec {
	/**
	 * Marching-cubes cells per axis. Finer turns the smallest blobs round where
	 * a coarser grid chips them, and the work grows with its cube.
	 */
	grid: number;
	/** Multiplier on the polygonizer's isolation. Lower is fatter, merges sooner. */
	isoScale: number;
	/** Multiplier on the velocity smear. High turns fast beads into strands. */
	smearScale: number;
	/**
	 * How far the field's smoothing reaches, in seal units (one standard
	 * deviation along each axis). Bridges blobs into one surface. The skin
	 * turns it into passes at the grid's resolution, so the bridge is the
	 * same width at any grid.
	 */
	smoothing: number;
	/** Multiplier on the cohesion pull toward the local centroid. */
	cohesion: number;
	/** Per-ball deposit weight. Wind's few streaks are fat so they fuse. */
	strengthScale: number;
	/** Deposit weight floor for isolated balls. Low melts loners away. */
	loner: number;
}

export const SKIN: Record<VolumeElement, SkinSpec> = {
	// The body stays raw lively metaballs, but an isolated ember melts away
	// instead of rendering as a stray grid-sized chip.
	fire: {
		grid: 72,
		isoScale: 1.0,
		smearScale: 1.05,
		smoothing: 0.025,
		cohesion: 0.5,
		strengthScale: 1,
		loner: 0.12
	},
	water: {
		grid: 72,
		isoScale: 0.5,
		smearScale: 1.5,
		smoothing: 0.059,
		cohesion: 1,
		strengthScale: 1,
		loner: 0.45
	},
	// Beads that ride a shared gust fuse into a ribbon; stragglers simply are
	// not there. The fat deposits are what make few streaks read as ribbons.
	wind: {
		grid: 72,
		isoScale: 0.9,
		smearScale: 1.15,
		smoothing: 0.034,
		cohesion: 0.35,
		strengthScale: 1.7,
		loner: 0.12
	},
	// Fat compact blobs, no streaking, light smoothing: boulders that merge
	// into rubble where they pile and stay rounded where they fly.
	earth: {
		grid: 72,
		isoScale: 0.85,
		smearScale: 0.5,
		smoothing: 0.027,
		cohesion: 0.8,
		strengthScale: 1.35,
		loner: 0.3
	},
	// A soft merged glow-mass with the longest smear in the table, so the rise
	// reads as shafts. Softness comes from the field, never from bloom.
	light: {
		grid: 72,
		isoScale: 0.75,
		smearScale: 1.8,
		smoothing: 0.038,
		cohesion: 0.55,
		strengthScale: 1.2,
		loner: 0.2
	},
	// The chip law leaned into on purpose: no smoothing, sparse cohesion, a
	// high loner floor, chunky deposits and the coarse grid that cuts them into
	// facets, so growth reads faceted. Angular here is a choice; everywhere else
	// it is the named failure.
	crystal: {
		grid: 56,
		isoScale: 1.2,
		smearScale: 0.9,
		smoothing: 0,
		cohesion: 0.18,
		strengthScale: 2.0,
		loner: 0.55
	},
	aeroform: {
		grid: 72,
		isoScale: 0.7,
		smearScale: 0.9,
		smoothing: 0.039,
		cohesion: 0.6,
		strengthScale: 1.5,
		loner: 0.15
	},
	inert: {
		grid: 72,
		isoScale: 1.0,
		smearScale: 0.8,
		smoothing: 0.029,
		cohesion: 0.5,
		strengthScale: 0.9,
		loner: 0.2
	}
};

/** The finest grid any row asks for, which the skin's buffers are sized to. */
export const FINEST_GRID = Math.max(...Object.values(SKIN).map((row) => row.grid));
