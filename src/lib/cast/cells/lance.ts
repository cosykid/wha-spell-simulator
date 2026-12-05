/**
 * @file The lance cell: R-34's needle, a column under the lens.
 *
 * | beat      | the cell                                                        |
 * | --------- | --------------------------------------------------------------- |
 * | charge    | nothing. R-01 lets only the ambient medium manifest here.        |
 * | strike    | the first thrust leaves with the punch and runs off the page.    |
 * | body      | the needle stands, thin, and thrust after thrust runs up it.     |
 * | release   | no more leave. The needle empties upward from its foot.          |
 * | afterglow | the last of it is gone off the page.                             |
 *
 * A lance has no reach. A column's push runs out and its head spreads, which
 * is what makes it a body that stands. This carries what rides it straight
 * off the page, so the form is a line and what moves on it is the thrusts.
 *
 * The lens is the cast's own number (R-13). A stronger one makes the needle
 * thinner and faster and changes nothing else about it.
 */

import { burnAt, punchAt, shapeAt, shapeOf, unrestAt, type BeatShape } from './arc.js';
import { hushed, reportOf } from './perform.js';
import { resetTrain, runTrain } from './trainClock.js';
import { createLanceTerm, LANCE_FLOW } from '../field/lance.js';
import { membersOut, sinceLaunch } from '../field/train.js';
import { MOUTH } from '../volume/emitter.js';
import { smooth01 } from '../volume/noise.js';
import { BOUNDS } from '../volume/tuning.js';
import { normalize3 } from '../vec3.js';
import type { Cell, CellContext, CellReport } from './cell.js';
import type { Track, Vec3 } from '../../types.js';

/** How firmly the needle holds. It lets go from the release on, and what is in it flies off. */
const PRESENCE: BeatShape = {
	charge: () => 0,
	strike: (t) => 0.6 + 0.4 * t,
	body: () => 1,
	release: (t) => 1 - 0.35 * t,
	afterglow: (t) => 0.65 * (1 - t)
};

const LANCE = {
	/** Emission gain at which the needle has its full say in the cast's flow. */
	fullGain: 55,
	/** Seal units above the paper the needle is rooted at. */
	rootZ: 0.05,
	/** Seconds a thrust is fed for as it leaves, and the share of that feed the needle gets between two. */
	feedS: 0.09,
	idle: 0.22,
	/** Seal units a thrust is long. */
	thrust: 0.4,
	/** The mouth, in needle widths, and the height its births fill in seal units. */
	mouthAcross: 1.1,
	depth: 0.12,
	/** The needle is fast, and what rides it lasts the whole of it. */
	lifeMul: 2.2,
	/** How far through showing a birth is. A needle is gone before matter would have shown, so it is seen from its foot. */
	shown: 1,
	scatter: 0.12,
	/** Share of its element's unrest a needle shows. */
	unrest: 0.25
} as const;

export function createLanceCell(track: Track<'lance'>, ctx: CellContext): Cell {
	const params = track.params;
	const { channel } = ctx;
	const axis = normalize3(params.axis);
	const say = smooth01(track.emission.gain / LANCE.fullGain);
	// R-13: widths divide by the lens and speeds rise with it.
	const lens = Math.max(1, ctx.focus);
	const speed = params.speed * Math.sqrt(lens);
	const root: Vec3 = { x: ctx.aperture.center.x, y: ctx.aperture.center.y, z: LANCE.rootZ };
	// The needle runs to wherever the stage ends.
	const run = BOUNDS.top / Math.max(0.2, axis.z);
	const tip: Vec3 = {
		x: root.x + axis.x * run,
		y: root.y + axis.y * run,
		z: root.z + axis.z * run
	};

	const term = createLanceTerm();
	term.rootX = root.x;
	term.rootY = root.y;
	term.rootZ = root.z;
	term.axisX = axis.x;
	term.axisY = axis.y;
	term.axisZ = axis.z;
	term.width = params.width / lens;
	term.thrust = LANCE.thrust;
	term.train.periodS = params.periodMs / 1000;
	ctx.field.add(term);

	const emitter = channel.emitter;
	emitter.mouth = MOUTH.disc;
	emitter.x = root.x;
	emitter.y = root.y;
	emitter.z = root.z;
	emitter.axisX = axis.x;
	emitter.axisY = axis.y;
	emitter.axisZ = axis.z;
	emitter.radius = (LANCE.mouthAcross * term.width) / channel.mouth;
	emitter.depth = LANCE.depth;
	emitter.scatter = LANCE.scatter;
	emitter.lifeMul = LANCE.lifeMul;
	emitter.shown = LANCE.shown;
	emitter.throw = 1 / channel.launch;

	return {
		update(frame) {
			if (hushed(frame, channel)) {
				return;
			}
			const presence = shapeAt(PRESENCE, frame);
			const punch = punchAt(frame);
			term.speed = speed * (1 + 0.4 * punch);
			// A thrust travels with the matter it swells, so it is not outrun.
			term.train.speed = term.speed * (1 + LANCE_FLOW.surge);
			runTrain(term.train, frame);
			term.strength = presence * say;

			const leaving = sinceLaunch(term.train) < LANCE.feedS && term.train.stopS === Infinity;
			emitter.punch = punch;
			emitter.unrest = LANCE.unrest * unrestAt(frame);
			emitter.burn = burnAt(frame);
			emitter.drain = frame.beat === 'afterglow' ? frame.beatT : 0;
			emitter.rate =
				Math.min(0.94, shapeOf(frame.emission, track.emission.gain) + 0.5 * punch) *
				(leaving ? 1 : LANCE.idle) *
				say;
		},
		report(): CellReport {
			return reportOf(
				channel,
				emitter.rate,
				{ ...root },
				{ ...tip },
				{
					width: term.width,
					thrusts: membersOut(term.train)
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
