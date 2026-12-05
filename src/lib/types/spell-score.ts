/**
 * @file SpellScore — the Score layer's output: a cast as an authored timeline.
 * Specified in `docs/animation-redesign.md` section 3; the beats it is cut into
 * are R-01 and R-02 in `docs/animation-spec.md`.
 *
 * Time is the primary axis. Every track carries an emission envelope and a drive
 * envelope, and both are required fields, so **a track without timing does not
 * type-check**. That is how "timing must be authored" stops being a convention.
 *
 * What each kind is parameterized by lives in `spell-score-params.ts`.
 */

import type { Vec3 } from './geometry.js';
import type { ElementId } from './dictionary.js';
import type { Aperture } from './spell-plan.js';
import type { PrimitiveParams } from './spell-score-params.js';

/** R-01. The five beats of a cast, in order. */
export type Beat = 'charge' | 'strike' | 'body' | 'release' | 'afterglow';

/** The time-shaping curves an envelope may take. Defined in `cast/score/envelopes.ts`. */
export type CurveId = 'attack' | 'hold' | 'decay' | 'pulse' | 'leak' | 'swell';

/** One beat's window on the cast clock. */
export interface BeatWindow {
	startMs: number;
	endMs: number;
}

/**
 * A quantity shaped over a span of beats. `from` and `to` are inclusive: the
 * window runs from the start of `from` to the end of `to`.
 */
export interface Envelope {
	from: Beat;
	to: Beat;
	curve: CurveId;
	/** Peak value. Emission gains are parcels per second; drive gains are a velocity scale. */
	gain: number;
}

/** R-10. Whether a track moves the spell's own manifestation or the ambient medium. */
export type Population = 'own' | 'ambient';

/** Which look row a track's parcels are painted with. */
export type LookRole = 'core' | 'body' | 'wisp' | 'ember' | 'skin';

export type PrimitiveKind =
	| 'jet'
	| 'fan'
	| 'vortex'
	| 'hold'
	| 'intake'
	| 'vessel'
	| 'burst'
	| 'weave'
	| 'shimmer'
	| 'cloud'
	| 'gather'
	| 'float'
	| 'crumble'
	| 'volley'
	| 'wave'
	| 'spray'
	| 'lance'
	| 'whirlpool'
	| 'orbit';

/** Every primitive that plays. `vessel` is R-13's deferred orb and has no kernel yet. */
export type PlayedKind = Exclude<PrimitiveKind, 'vessel'>;

export interface Track<K extends PrimitiveKind = PlayedKind> {
	/** Stable and derived from the plan, e.g. `jet-aim`. Goldens key on it. */
	id: string;
	kind: K;
	population: Population;
	params: PrimitiveParams[K];
	/** Parcels per second. R-02: it may never reach into `release`. */
	emission: Envelope;
	/** Velocity scale on the primitive's kernel. */
	drive: Envelope;
	look: LookRole;
	/**
	 * The id of the `hold` track that captured this one, from a plan `Coupling`.
	 * The stage's only cross-track path, and it exists because the plan declared it.
	 */
	capturedBy?: string;
}

/** Any track a v1 score may hold. */
export type ScoreTrack =
	| Track<'weave'>
	| Track<'burst'>
	| Track<'jet'>
	| Track<'fan'>
	| Track<'vortex'>
	| Track<'hold'>
	| Track<'intake'>
	| Track<'shimmer'>
	| Track<'cloud'>
	| Track<'gather'>
	| Track<'float'>
	| Track<'crumble'>
	| Track<'volley'>
	| Track<'wave'>
	| Track<'spray'>
	| Track<'lance'>
	| Track<'whirlpool'>
	| Track<'orbit'>;

/**
 * R-12. The nesting hook: a score holds layers, and v1 always has exactly one.
 * The valve sits here rather than on a track because R-12 makes an inner ring
 * a modifier of the outer's element _and aperture_, so the whole layer emits
 * through one valve.
 */
export interface ScoreLayer {
	/** Which ring authored it. Always `outer` in v1. */
	id: string;
	/** R-09. The spawn surface every track in the layer draws from. */
	aperture: Aperture;
	/**
	 * R-09. The way the valve exhausts, as the plan wrote it and not normalized:
	 * an annulus reads a small vertical part as "mostly along my own normal",
	 * which is how the all-outward moat says radial. Zero with no region ink.
	 */
	exhaust: Vec3;
	/** R-09. 0..1, how strictly the aperture masks. */
	hardness: number;
	tracks: ScoreTrack[];
}

/** What the score had to say about the plan it compiled. Notes never change behavior. */
export type ScoreNote =
	/** The plan asked for a primitive with no kernel yet; the nearest built kind plays it. */
	| `routed-${PrimitiveKind}`
	/** R-11: the plan manifests nothing, so the score carries the designed default. */
	| 'manifests-nothing'
	/** R-08: dispersion ink, so its fan runs as a low, long leak. */
	| 'dispersion-leak'
	/** R-18: a hold captured other tracks, and only once they had arrived. */
	| 'coupling-soft';

export interface SpellScore {
	version: 1;
	/** Derived from `SpellIR.signature`, so the same spell always spawns the same cast. */
	seed: number;
	/** Sigil id, not element: crystal is not earth. */
	sigil: string | null;
	element: ElementId | null;
	totalMs: number;
	beats: Record<Beat, BeatWindow>;
	/** R-12. Always length 1 in v1. */
	layers: ScoreLayer[];
	notes: ScoreNote[];
	/**
	 * R-13's lens as the plan resolved it, 1 with no convergence ink. Carried
	 * for the substrate: ground truth section 8 makes focus the rigidity and
	 * packing of everything the seal emits, which no single track owns.
	 */
	focus: number;
	/**
	 * R-28's repetition ink, zero with none. Carried for the substrate the way
	 * the lens is: a rewind takes everything the seal emits, which no single
	 * track owns.
	 */
	echo: number;
	/** Identical signature means identical cast. */
	signature: string;
}
