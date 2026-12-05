/**
 * @file The cast: one score built into everything that performs it, and the
 * one loop that steps it.
 *
 * The stage and the headless test tiers both build a cast here, so they can
 * never disagree about how one is seeded, coupled or advanced.
 *
 * A step has three parts, in this order. Every cell reads its own track's
 * envelopes and rewrites its term of the flow and its emitter. The plan's
 * declared couplings are handed over. Then the substrate moves every tracer of
 * every track once, in the flow the cells have just written, and is told how
 * far the spell has let go (R-38). A cell never
 * steps matter itself, which is what lets two primitives on one seal be one
 * body.
 *
 * @example
 * const cast = buildCast(score, { quality });
 * advanceCast(cast, tMs);
 */

import { cellFor } from '../cells/registry.js';
import { lookRow } from '../looks/table.js';
import { scoreTracks } from '../score/compileScore.js';
import type { Page } from '../volume/page.js';
import { VolumeSubstrate } from '../volume/substrate.js';
import {
	STAGE,
	bindCouplings,
	cellFrameFor,
	letGoAt,
	newStageClock,
	spentAt,
	stepsFor,
	type Performer,
	type StageClock,
	type StepListener
} from './frames.js';
import { hashSeed } from '../rng.js';
import { clamp } from '../../utils/geometry.js';
import type { ScoreTrack, SpellScore } from '../../types.js';

/** A cast in flight: the score, who performs it, what they perform on, and how far in. */
export interface Cast {
	score: SpellScore;
	substrate: VolumeSubstrate;
	performers: Performer[];
	clock: StageClock;
}

export interface CastOptions {
	/** The seal's drawing quality, 0..1. Form roughness, never magnitude. */
	quality: number;
	/** The tracks to perform, for a test that isolates some. Every track by default. */
	tracks?: readonly ScoreTrack[];
	/** False leaves the plan's couplings unbound, for a test of the uncoupled case. */
	couple?: boolean;
	/** The paper the seal was drawn on, in seal units. Absent, the page has no edge. */
	page?: Page;
}

export function buildCast(score: SpellScore, options: CastOptions): Cast {
	const look = lookRow({ sigil: score.sigil, element: score.element });
	const quality = clamp(options.quality);
	const tracks = options.tracks ?? scoreTracks(score);
	// R-12: v1 has exactly one layer, so its valve is the cast's.
	const layer = score.layers[0];
	// One substrate for the whole cast: one flow, one tracer budget divided by
	// what each track has to fill, and one merged body per element.
	const substrate = new VolumeSubstrate(
		tracks,
		{
			sigil: score.sigil,
			element: score.element,
			focus: score.focus,
			echo: score.echo,
			page: options.page,
			aperture: layer.aperture,
			exhaust: layer.exhaust
		},
		score.signature
	);
	const performers: Performer[] = tracks.map((track, index) => {
		const channel = substrate.channels[index];
		return {
			track,
			cell: cellFor(track, {
				// One stream per track, so adding a cell cannot shift another's form.
				seed: hashSeed(`${score.signature}:${index}`),
				look,
				quality,
				channel,
				field: substrate.field,
				aperture: substrate.aperture,
				hardness: clamp(layer.hardness),
				focus: substrate.focus,
				// A cell may measure the matter it belongs to, whichever track threw it.
				gauge: {
					massCaught: (x, y, z, radius, catchSpeed) =>
						substrate.massCaught(channel.group, x, y, z, radius, catchSpeed)
				}
			})
		};
	});
	if (options.couple !== false) {
		bindCouplings(performers);
	}
	return { score, substrate, performers, clock: newStageClock() };
}

/**
 * Advance the whole cast to `targetMs` in whole steps. Stepping there in one
 * call or in several is the same state, which is what makes a screenshot
 * independent of the frames sampled before it.
 */
export function advanceCast(cast: Cast, targetMs: number, onStep?: StepListener): void {
	const { score, performers, substrate, clock } = cast;
	const target = stepsFor(targetMs);
	while (clock.steps < target) {
		clock.steps += 1;
		clock.tMs = clock.steps * STAGE.stepMs;
		for (const { track, cell } of performers) {
			cell.update(cellFrameFor(score, track, clock.tMs));
		}
		// A grip is only meaningful once its holder has performed the step that
		// set it, so the couplings pass runs after every cell.
		for (const { cell, holder } of performers) {
			if (holder) {
				cell.bind?.(holder.cell.constraint?.() ?? null);
			}
		}
		substrate.step(clock.tMs, letGoAt(score, clock.tMs), spentAt(score, clock.tMs));
		onStep?.(clock, target - clock.steps);
	}
}

/** Give back everything the cast built. */
export function disposeCast(cast: Cast): void {
	for (const { cell } of cast.performers) {
		cell.dispose();
	}
}
