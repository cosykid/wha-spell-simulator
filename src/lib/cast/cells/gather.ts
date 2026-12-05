/**
 * @file The gather cell: R-25's collection, matter rained in from above and
 * around the seal onto a mound it keeps.
 *
 * | beat      | the cell                                                        |
 * | --------- | --------------------------------------------------------------- |
 * | charge    | nothing. R-01 lets only the ambient medium manifest here.        |
 * | strike    | the first of it starts in, far out and on every side at once.    |
 * | body      | it comes in steadily, steepening, and the mound grows.           |
 * | release   | nothing more starts. What is in the air still arrives.           |
 * | afterglow | the mound is let go.                                             |
 *
 * It is the one cell whose matter is born off the seal and ends on it. Its
 * mouth is a dome over the page, so what it gathers is seen arriving.
 */

import { burnAt, shapeAt, shapeOf, unrestAt, type BeatShape } from './arc.js';
import { hushed, reportOf } from './perform.js';
import { createGatherTerm } from '../field/gather.js';
import { MOUTH } from '../volume/emitter.js';
import { smooth01 } from '../volume/noise.js';
import type { Cell, CellContext, CellReport } from './cell.js';
import type { Track, Vec3 } from '../../types.js';

/** How hard the seal still draws. It eases once nothing more is starting in. */
const DRAW: BeatShape = {
	charge: () => 0,
	strike: (t) => 0.5 + 0.5 * t,
	body: () => 1,
	release: (t) => 1 - 0.3 * t,
	afterglow: (t) => 0.7 * (1 - t)
};

/** How much the mound keeps of what has arrived. */
const KEEPING: BeatShape = {
	charge: () => 0,
	strike: (t) => t,
	body: () => 1,
	release: () => 1,
	afterglow: (t) => 1 - t
};

const GATHER = {
	/** Emission gain at which the rain has its full say in the cast's flow. */
	fullGain: 65,
	/** Seal units above the paper the matter arrives at. */
	arriveAt: 0.22,
	/** Share of the pull's radius the dome sits at, and its thickness as a share. */
	domeAt: 0.8,
	domeThick: 0.22,
	/** What is gathered has a page to cross, so it lasts this many lives. */
	lifeMul: 1.7,
	scatter: 0.3,
	/** Share of the drive the pull keeps once its envelope has ended. */
	coast: 0.5,
	/** Share of its element's unrest a streak shows. Rain keeps its line. */
	unrest: 0.3
} as const;

const ARRIVES: Vec3 = { x: 0, y: 0, z: GATHER.arriveAt };

export function createGatherCell(track: Track<'gather'>, ctx: CellContext): Cell {
	const params = track.params;
	const { channel } = ctx;
	const say = smooth01(track.emission.gain / GATHER.fullGain);
	const lens = Math.max(1, ctx.focus);

	const term = createGatherTerm();
	term.z = GATHER.arriveAt;
	term.radius = params.radius;
	// R-13's lens packs what arrives into a tighter mound.
	term.mound = params.mound / lens;
	ctx.field.add(term);

	const emitter = channel.emitter;
	emitter.mouth = MOUTH.dome;
	emitter.z = GATHER.arriveAt;
	emitter.radius = GATHER.domeAt * params.radius;
	emitter.width = GATHER.domeThick * params.radius;
	emitter.scatter = GATHER.scatter;
	emitter.lifeMul = GATHER.lifeMul;

	return {
		update(frame) {
			if (hushed(frame, channel)) {
				return;
			}
			const draw = shapeAt(DRAW, frame);
			term.strength = draw * say;
			term.keeping = shapeAt(KEEPING, frame) * say;
			term.speed = params.speed * Math.max(frame.drive, GATHER.coast * draw);

			emitter.unrest = GATHER.unrest * unrestAt(frame);
			emitter.burn = burnAt(frame);
			emitter.drain = frame.beat === 'afterglow' ? frame.beatT : 0;
			emitter.rate = Math.min(0.94, shapeOf(frame.emission, track.emission.gain) * draw) * say;
		},
		report(): CellReport {
			return reportOf(
				channel,
				emitter.rate,
				{ x: 0, y: 0, z: GATHER.arriveAt + emitter.radius },
				{ ...ARRIVES },
				{ radius: term.radius, mound: term.mound, keeping: term.keeping }
			);
		},
		dispose() {
			term.strength = 0;
			term.keeping = 0;
			channel.reset();
		}
	};
}
