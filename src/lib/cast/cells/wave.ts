/**
 * @file The wave cell: R-31's fronts. A flat aim has no height to stand a
 * column in, so it is spent as walls that cross the seal and run on.
 *
 * | beat      | the cell                                                        |
 * | --------- | --------------------------------------------------------------- |
 * | charge    | nothing. R-01 lets only the ambient medium manifest here.        |
 * | strike    | the first front rears at the upstream edge of the seal.          |
 * | body      | front after front leaves that edge, crosses and runs on.         |
 * | release   | no more leave. The ones running break down as they go.           |
 * | afterglow | the last is let go, and the track it left dries.                 |
 *
 * A front is fed for a moment as it leaves, from a mouth pressed into a line
 * across its heading that rides with it. After that it bears what it was
 * given, so a wave is a body that travels and never a spray that is hosed.
 */

import { burnAt, punchAt, shapeAt, shapeOf, unrestAt, type BeatShape } from './arc.js';
import { hushed, reportOf } from './perform.js';
import { resetTrain, runTrain } from './trainClock.js';
import { squeezedAcross } from '../field/squeeze.js';
import { membersOut, sinceLaunch } from '../field/train.js';
import { createWaveTerm } from '../field/wave.js';
import { MOUTH } from '../volume/emitter.js';
import { smooth01 } from '../volume/noise.js';
import type { Cell, CellContext, CellReport } from './cell.js';
import type { Track, Vec3 } from '../../types.js';

/** Share of its height a front leaves with. The first one is still rearing. */
const REAR: BeatShape = {
	charge: () => 0,
	strike: (t) => 0.55 + 0.45 * t,
	body: () => 1,
	release: () => 1,
	afterglow: () => 1
};

const WAVE = {
	/** Emission gain at which a front has its full say in the cast's flow. */
	fullGain: 120,
	/** Seal units upstream of the seal axis the fronts leave from, and how far they run. */
	start: 0.95,
	run: 3.4,
	/** Seconds a front is fed for as it leaves. */
	feedS: 0.3,
	/** Seal units off the paper its lowest births stand, and the share of its height they fill. */
	clear: 0.03,
	mouthThrough: 0.85,
	lifeMul: 2.2,
	scatter: 0.3,
	/** Share of its element's unrest a front shows. A wall holds its line. */
	unrest: 0.4
} as const;

export function createWaveCell(track: Track<'wave'>, ctx: CellContext): Cell {
	const params = track.params;
	const { channel } = ctx;
	const say = smooth01(track.emission.gain / WAVE.fullGain);
	const from: Vec3 = { x: -params.heading.x * WAVE.start, y: -params.heading.y * WAVE.start, z: 0 };
	const tip: Vec3 = { ...from };

	const term = createWaveTerm();
	term.headX = params.heading.x;
	term.headY = params.heading.y;
	term.start = -WAVE.start;
	term.breadth = params.breadth;
	term.run = WAVE.run;
	term.train.speed = params.speed;
	term.train.periodS = params.periodMs / 1000;
	ctx.field.add(term);

	const emitter = channel.emitter;
	emitter.mouth = MOUTH.disc;
	emitter.z = WAVE.clear;
	// A line across the heading, as long as the front is broad.
	emitter.squeeze = 1;
	emitter.squeezeX = params.heading.x;
	emitter.squeezeY = params.heading.y;
	// A squeezed mouth is as broad as its layout whatever share its row's mouth takes.
	emitter.radius = params.breadth / squeezedAcross(1);
	emitter.scatter = WAVE.scatter;
	emitter.lifeMul = WAVE.lifeMul;

	return {
		update(frame) {
			if (hushed(frame, channel)) {
				return;
			}
			runTrain(term.train, frame);
			term.crest = params.crest * shapeAt(REAR, frame);
			term.strength = (frame.beat === 'afterglow' ? 1 - frame.beatT : 1) * say;
			const since = sinceLaunch(term.train);
			// The mouth rides with the front it is feeding.
			const along = term.start + term.train.speed * Math.min(since, WAVE.feedS);
			emitter.x = params.heading.x * along;
			emitter.y = params.heading.y * along;
			emitter.depth = WAVE.mouthThrough * term.crest;
			tip.x = params.heading.x * (term.start + term.run);
			tip.y = params.heading.y * (term.start + term.run);

			const leaving = since < WAVE.feedS && term.train.stopS === Infinity;
			emitter.punch = punchAt(frame);
			emitter.unrest = WAVE.unrest * unrestAt(frame);
			emitter.burn = burnAt(frame);
			emitter.drain = frame.beat === 'afterglow' ? frame.beatT : 0;
			emitter.rate = leaving
				? Math.min(0.94, shapeOf(frame.emission, track.emission.gain) + 0.5 * emitter.punch) * say
				: 0;
		},
		report(): CellReport {
			return reportOf(
				channel,
				emitter.rate,
				{ ...from },
				{ ...tip },
				{
					fronts: membersOut(term.train),
					// The census measures `crest` on the matter, so the height asked for has its own name.
					height: term.crest
				}
			);
		},
		dispose() {
			term.strength = 0;
			resetTrain(term.train);
			channel.reset();
		}
	};
}
