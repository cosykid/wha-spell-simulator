/**
 * @file The frame: how a score's envelopes become the {@link CellFrame}s a
 * cell is advanced by, and the clock they are sampled on.
 *
 * Two rules, and both are why the golden tier can stand on a cast. Time
 * advances in **whole steps counted as integers**, so `tMs` is a product and
 * never a running sum. And every cell gets the same fixed `dtMs`, so anything
 * integrated is integrated the same way at every frame rate. Together they
 * give the contract:
 *
 * **Stepping fresh to `targetMs` is identical to stepping there incrementally.**
 *
 * It is also where the score's declared couplings are resolved. A cell may not
 * read another cell, so a holder's grip has to travel through the one thing
 * that sees both. The loop that carries it is `advanceCast` in `cast.ts`.
 *
 * @example
 * bindCouplings(performers);
 * const frame = cellFrameFor(score, track, clock.tMs);
 */

import { beatAt, progressThrough } from '../score/beats.js';
import { evaluateEnvelope } from '../score/envelopes.js';
import type { Cell, CellFrame } from '../cells/cell.js';
import type { ScoreTrack, SpellScore } from '../../types.js';

export const STAGE = {
	/** The redesign's fixed step (section 4). 120Hz, independent of frame rate. */
	stepsPerSecond: 120,
	stepMs: 1000 / 120
} as const;

/** One track and the cell performing it, paired once when the cast is built. */
export interface Performer {
	track: ScoreTrack;
	cell: Cell;
	/**
	 * The performer whose grip this one meets, resolved once by
	 * {@link bindCouplings} from the track's `capturedBy`. Absent on everything the
	 * plan did not declare a coupling for, which is almost every track.
	 */
	holder?: Performer;
}

/**
 * Resolve the score's declared couplings into performer pairs, once, when the
 * cast is built. `capturedBy` is written by the score from a plan `Coupling`, so
 * the cross-track path stays something a plan text golden can see.
 *
 * This is the whole of the stage's side of the ruling: the holder publishes a
 * grip, the stage carries it, and the captured cell applies it to its own
 * feed. Nothing here reads into either cell.
 */
export function bindCouplings(performers: readonly Performer[]): void {
	for (const performer of performers) {
		const holderId = performer.track.capturedBy;
		performer.holder = holderId
			? performers.find((candidate) => candidate.track.id === holderId)
			: undefined;
	}
}

/** How far through the cast the stage has stepped. */
export interface StageClock {
	/** Always `steps * STAGE.stepMs`: a product, never a running sum. */
	tMs: number;
	steps: number;
}

/** Whole steps that reach `atMs`. Sampled timestamps must land on a step boundary. */
export function stepsFor(atMs: number): number {
	return Math.round(atMs / STAGE.stepMs);
}

/** A cast at rest, with the clock at zero. */
export function newStageClock(): StageClock {
	return { tMs: 0, steps: 0 };
}

/**
 * One track's frame at one millisecond on the cast clock. This is the whole of
 * what a cell may know: its own two envelopes, where it sits among the beats,
 * and how long the step is.
 */
export function cellFrameFor(score: SpellScore, track: ScoreTrack, tMs: number): CellFrame {
	const beat = beatAt(score.beats, tMs);
	return {
		tMs,
		beat,
		beatT: progressThrough(score.beats[beat], tMs),
		emission: evaluateEnvelope(track.emission, score.beats, tMs),
		drive: evaluateEnvelope(track.drive, score.beats, tMs),
		dtMs: STAGE.stepMs
	};
}

/**
 * What the pigment does with a step the cast has just taken. The stage passes
 * one; the headless golden tier passes none, because in plain Node there is no
 * GPU to advance and no buffer to paint into.
 *
 * `stepsLeft` is how many steps of this call are still to come, which is the one
 * thing only the loop knows and the only thing a paint budget needs.
 */
/**
 * R-38. How far the spell has let go of its matter: nothing until the release,
 * all of it from the release's end. The substrate hears it once a step.
 */
export function letGoAt(score: SpellScore, tMs: number): number {
	const beat = beatAt(score.beats, tMs);
	if (beat === 'release') return progressThrough(score.beats.release, tMs);
	return beat === 'afterglow' ? 1 : 0;
}

/** How far through the afterglow the cast is, zero before it. What a cast leaves goes with it. */
export function spentAt(score: SpellScore, tMs: number): number {
	return beatAt(score.beats, tMs) === 'afterglow' ? progressThrough(score.beats.afterglow, tMs) : 0;
}

export type StepListener = (clock: StageClock, stepsLeft: number) => void;
