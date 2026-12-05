/**
 * @file How a cast is built and stepped in a test, in one place, so every suite
 * builds it the way `stage/stage.ts` does: through `stage/cast.ts`.
 *
 * A helper, not a suite: the runner glob only picks up `*.test.ts`.
 *
 * @example
 * const cast = castFor(scoreFor('column-balanced', 'fire'));
 * advanceTo(cast, 2600);
 * reportOf(cast, 'jet').tip.z;
 */

import assert from 'node:assert/strict';
import { compileScore, type CastSource } from '../src/lib/cast/score/compileScore.js';
import {
	advanceCast,
	buildCast,
	disposeCast as disposeBuiltCast,
	type Cast
} from '../src/lib/cast/stage/cast.js';
import { STAGE, type Performer } from '../src/lib/cast/stage/frames.js';
import { resolvePlan } from '../src/lib/compiler/plan/resolvePlan.js';
import { readPresetSeal } from '../src/lib/ui/spellEffectLab.js';
import { presetById } from '../src/lib/ui/spellEffectLabPresets.js';
import type { CellReport } from '../src/lib/cast/cells/cell.js';
import type { ScoreTrack, SpellScore } from '../src/lib/types.js';

/** A cast in flight, with nothing to draw it. */
export type HeadlessCast = Cast;

/** The drawing quality every suite performs at, so no case is quietly special. */
export const TEST_QUALITY = 0.8;

/** One lab preset's score, on a pinned signature and a four-second clock. */
export function scoreFor(presetId: string, sigil: string, source: CastSource): SpellScore {
	return compileScore(resolvePlan(readPresetSeal(presetById(presetId).signs, sigil)), source);
}

/**
 * Every cell of a score over a substrate with no GPU behind it, built by the
 * same `buildCast` the stage calls.
 */
export function castFor(
	score: SpellScore,
	options: { quality?: number; tracks?: ScoreTrack[]; couple?: boolean } = {}
): HeadlessCast {
	return buildCast(score, { ...options, quality: options.quality ?? TEST_QUALITY });
}

/** Step the whole cast up to `atMs` in whole frames, carrying the declared couplings. */
export function advanceTo(cast: HeadlessCast, atMs: number): void {
	advanceCast(cast, atMs);
}

/** A cast stepped through each stop in order, the way a frame loop reaches one. */
export function steppedTo(
	score: SpellScore,
	stops: readonly number[],
	options: Parameters<typeof castFor>[1] = {}
): HeadlessCast {
	const cast = castFor(score, options);
	for (const stop of stops) {
		advanceTo(cast, stop);
	}
	return cast;
}

/** The performer of one kind, asserted to exist. */
export function performerOf(cast: HeadlessCast, kind: ScoreTrack['kind']): Performer {
	const performer = cast.performers.find((candidate) => candidate.track.kind === kind);
	assert.ok(performer, `expected a ${kind} track`);
	return performer;
}

/** What one kind's cell reached. */
export function reportOf(cast: HeadlessCast, kind: ScoreTrack['kind']): CellReport {
	return performerOf(cast, kind).cell.report();
}

/** Every cell's report, for the replay and reproducibility gates. */
export function reportsOf(cast: HeadlessCast): CellReport[] {
	return cast.performers.map(({ cell }) => cell.report());
}

/**
 * How strongly one kind's matter is gathered into `fold` bodies around the seal
 * axis, 0 for an even body and 1 for `fold` separate ones: the size of that
 * harmonic of its mass by bearing, inside a height band. It is the measure
 * behind every "one body, not parts" law (R-21).
 */
export function lobing(
	cast: HeadlessCast,
	kind: ScoreTrack['kind'],
	fold: number,
	band: { from: number; to: number } = { from: 0.3, to: 1.2 }
): number {
	const index = cast.performers.indexOf(performerOf(cast, kind));
	const { pos, alive, fade, capacity } = cast.substrate.channels[index].tracers;
	let along = 0;
	let across = 0;
	let mass = 0;
	for (let i = 0; i < capacity; i += 1) {
		const z = pos[i * 3 + 2];
		if (!alive[i] || z < band.from || z > band.to) continue;
		const bearing = Math.atan2(pos[i * 3 + 1], pos[i * 3]) * fold;
		along += fade[i] * Math.cos(bearing);
		across += fade[i] * Math.sin(bearing);
		mass += fade[i];
	}
	return mass > 1e-6 ? Math.hypot(along, across) / mass : 0;
}

/**
 * How far one kind's matter stands from the seal axis inside a height band,
 * fade-weighted. Read low and high, it says whether a body flares.
 */
export function girthIn(
	cast: HeadlessCast,
	kind: ScoreTrack['kind'],
	band: { from: number; to: number }
): number {
	const index = cast.performers.indexOf(performerOf(cast, kind));
	const { pos, alive, fade, capacity } = cast.substrate.channels[index].tracers;
	let girth = 0;
	let mass = 0;
	for (let i = 0; i < capacity; i += 1) {
		const z = pos[i * 3 + 2];
		if (!alive[i] || z < band.from || z > band.to) continue;
		girth += fade[i] * Math.hypot(pos[i * 3], pos[i * 3 + 1]);
		mass += fade[i];
	}
	return mass > 1e-6 ? girth / mass : 0;
}

/** The share of one kind's live matter that is in the air and not lying on the paper. */
export function aloftShare(cast: HeadlessCast, kind: ScoreTrack['kind']): number {
	const index = cast.performers.indexOf(performerOf(cast, kind));
	const { alive, pooled, capacity } = cast.substrate.channels[index].tracers;
	let live = 0;
	let airborne = 0;
	for (let i = 0; i < capacity; i += 1) {
		if (!alive[i]) continue;
		live += 1;
		if (!pooled[i]) airborne += 1;
	}
	return live ? airborne / live : 0;
}

/**
 * How much of one kind's matter shows in each of `bins` equal layers of height
 * between `from` and `to`, lowest first. It says where along a standing form
 * its matter is, and whether it stands there evenly.
 */
export function shownByHeight(
	cast: HeadlessCast,
	kind: ScoreTrack['kind'],
	layers: { from: number; to: number; bins: number }
): number[] {
	const index = cast.performers.indexOf(performerOf(cast, kind));
	const { pos, alive, fade, capacity } = cast.substrate.channels[index].tracers;
	const shown = new Array<number>(layers.bins).fill(0);
	const tall = (layers.to - layers.from) / layers.bins;
	for (let i = 0; i < capacity; i += 1) {
		if (!alive[i]) continue;
		const layer = Math.floor((pos[i * 3 + 2] - layers.from) / tall);
		if (layer >= 0 && layer < layers.bins) shown[layer] += fade[i];
	}
	return shown;
}

/**
 * How fast one kind's matter goes round the seal axis inside a band of radii,
 * in radians per second and counter-clockwise positive. Read near the axis and
 * far from it, it says whether a turn winds up.
 */
export function angularRate(
	cast: HeadlessCast,
	kind: ScoreTrack['kind'],
	ring: { from: number; to: number }
): number {
	const index = cast.performers.indexOf(performerOf(cast, kind));
	const { pos, vel, alive, capacity } = cast.substrate.channels[index].tracers;
	let rate = 0;
	let count = 0;
	for (let i = 0; i < capacity; i += 1) {
		if (!alive[i]) continue;
		const x = pos[i * 3];
		const y = pos[i * 3 + 1];
		const rho = Math.hypot(x, y);
		if (rho < ring.from || rho > ring.to) continue;
		rate += (x * vel[i * 3 + 1] - y * vel[i * 3]) / (rho * rho);
		count += 1;
	}
	return count ? rate / count : 0;
}

/** Give back everything the cast built. */
export function disposeCast(cast: HeadlessCast): void {
	disposeBuiltCast(cast);
}

/**
 * Whether `atMs` lands on a whole frame of the stage's fixed step. Asked in exact
 * arithmetic: the step is 1000/120 ms, so a whole step is any millisecond whose
 * product with 120 is a whole thousand.
 */
export function landsOnStep(atMs: number): boolean {
	return (atMs * STAGE.stepsPerSecond) % 1000 === 0;
}

/** The last whole step inside a beat, so a sample cannot land on its boundary. */
export function insideBeat(cast: HeadlessCast, beat: keyof SpellScore['beats'], at = 0.5): number {
	const window = cast.score.beats[beat];
	const wanted = window.startMs + (window.endMs - window.startMs) * at;
	return Math.round(wanted / STAGE.stepMs) * STAGE.stepMs;
}
