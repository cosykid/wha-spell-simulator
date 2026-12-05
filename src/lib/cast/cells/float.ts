/**
 * @file The float cell: R-26's suspension, matter hung weightless through the
 * air over the seal.
 *
 * | beat      | the cell                                                        |
 * | --------- | --------------------------------------------------------------- |
 * | charge    | nothing. R-01 lets only the ambient medium manifest here.        |
 * | strike    | matter lifts off the seal. The suspension fills from the paper.  |
 * | body      | it hangs through the whole height, turning, every body bobbing.  |
 * | release   | nothing more appears. What hangs still hangs.                    |
 * | afterglow | its weight comes back, and it thins as it sinks.                 |
 *
 * A float sign grips nothing, so there is no ball and no ceiling here. The
 * mouth is the whole space the suspension fills, and the term gathers what
 * appears in it into bodies that each hang where they are.
 */

import { burnAt, shapeAt, shapeOf, unrestAt, type BeatShape } from './arc.js';
import { hushed, reportOf } from './perform.js';
import { createFloatTerm } from '../field/float.js';
import { MOUTH } from '../volume/emitter.js';
import { smooth01 } from '../volume/noise.js';
import type { Cell, CellContext, CellReport } from './cell.js';
import type { Track, Vec3 } from '../../types.js';

/** Share of its height the suspension has filled. */
const FILL: BeatShape = {
	charge: () => 0,
	strike: (t) => 0.15 + 0.85 * t,
	body: () => 1,
	release: () => 1,
	afterglow: () => 1
};

/** How much of its weight the air still bears. */
const BEARING: BeatShape = {
	charge: () => 0,
	strike: (t) => 0.6 + 0.4 * t,
	body: () => 1,
	release: () => 1,
	afterglow: (t) => 1 - t
};

const FLOAT = {
	/** Emission gain at which the suspension has its full say in the cast's flow. */
	fullGain: 60,
	/** Share of its row's feed a suspension draws. Its bodies are kept and not thrown, so little fills them. */
	feed: 0.5,
	/** Seal units off the paper the lowest of it appears, and the share of the height births fill. */
	clear: 0.04,
	mouthThrough: 0.92,
	mouthAcross: 0.95,
	/** What hangs lasts, so it lives this many of its row's lives. */
	lifeMul: 2,
	throw: 0.2,
	scatter: 0.6,
	/** Share of its element's unrest a hanging body shows. */
	unrest: 0.35
} as const;

const SEAL_ORIGIN: Vec3 = { x: 0, y: 0, z: 0 };

export function createFloatCell(track: Track<'float'>, ctx: CellContext): Cell {
	const params = track.params;
	const { channel } = ctx;
	const say = smooth01(track.emission.gain / FLOAT.fullGain);
	const tip: Vec3 = { x: 0, y: 0, z: 0 };

	const term = createFloatTerm();
	term.radius = params.radius;
	term.turn = params.turn;
	ctx.field.add(term);

	const emitter = channel.emitter;
	emitter.mouth = MOUTH.disc;
	emitter.z = FLOAT.clear;
	// The whole breadth of the suspension, whatever share its row's mouth takes.
	emitter.radius = (FLOAT.mouthAcross * params.radius) / channel.mouth;
	emitter.throw = FLOAT.throw;
	emitter.scatter = FLOAT.scatter;
	emitter.lifeMul = FLOAT.lifeMul;

	return {
		update(frame) {
			if (hushed(frame, channel)) {
				return;
			}
			const bearing = shapeAt(BEARING, frame);
			term.height = params.height * shapeAt(FILL, frame);
			term.turned += (params.turn * frame.dtMs) / 1000;
			term.clockS = frame.tMs / 1000;
			term.strength = bearing * say;
			tip.z = term.height;

			emitter.depth = FLOAT.mouthThrough * term.height;
			emitter.unrest = FLOAT.unrest * unrestAt(frame);
			emitter.burn = burnAt(frame);
			emitter.drain = frame.beat === 'afterglow' ? frame.beatT : 0;
			emitter.rate =
				FLOAT.feed * Math.min(0.94, shapeOf(frame.emission, track.emission.gain) * bearing) * say;
		},
		report(): CellReport {
			return reportOf(
				channel,
				emitter.rate,
				SEAL_ORIGIN,
				{ ...tip },
				{
					height: term.height,
					girth: term.radius,
					turned: term.turned
				}
			);
		},
		dispose() {
			term.strength = 0;
			channel.reset();
		}
	};
}
