/**
 * @file The volley cell: R-30's shots, bolts thrown off the seal one after
 * another through a gate that exhausts along the paper.
 *
 * | beat      | the cell                                                        |
 * | --------- | --------------------------------------------------------------- |
 * | charge    | nothing. R-01 lets only the ambient medium manifest here.        |
 * | strike    | the first bolt leaves with the punch.                            |
 * | body      | bolt after bolt, each fed as it leaves and gone off the seal.    |
 * | release   | no more leave. The ones in the air fly on.                       |
 * | afterglow | the last of them are let go.                                     |
 *
 * A bolt is fed for a moment at the mouth and then carries what it was given,
 * so a volley is separate bodies in flight and never a hose. How far a bolt's
 * path droops is its row's weight: a heavy one arcs over and lands on the
 * page, and a light one flies straight off it.
 */

import { burnAt, punchAt, shapeOf } from './arc.js';
import { hushed, reportOf } from './perform.js';
import { resetTrain, runTrain } from './trainClock.js';
import { membersOut, sinceLaunch } from '../field/train.js';
import { createVolleyTerm, landingOf } from '../field/volley.js';
import { MOUTH } from '../volume/emitter.js';
import { smooth01 } from '../volume/noise.js';
import { BOUNDS } from '../volume/tuning.js';
import type { Cell, CellContext, CellReport } from './cell.js';
import type { Track, Vec3 } from '../../types.js';

const VOLLEY = {
	/** Emission gain at which a bolt has its full say in the cast's flow. */
	fullGain: 110,
	/** Seal units above the paper a bolt leaves from. */
	rootZ: 0.2,
	/** Seconds a bolt is fed for as it leaves. */
	feedS: 0.17,
	/** Rise lost per seal unit run, per unit of its row's weight. */
	droop: 0.085,
	/** Share of the stage's radius a bolt may run to. */
	range: 0.96,
	/** Share of a bolt's size its mouth is across. */
	mouthAcross: 0.8,
	depth: 0.08,
	/** A bolt has a page to cross, so what rides it lasts this many lives. */
	lifeMul: 2.6,
	scatter: 0.25
} as const;

export function createVolleyCell(track: Track<'volley'>, ctx: CellContext): Cell {
	const params = track.params;
	const { channel } = ctx;
	const say = smooth01(track.emission.gain / VOLLEY.fullGain);
	const lens = Math.max(1, ctx.focus);
	const flat = Math.hypot(params.axis.x, params.axis.y) || 1;
	const root: Vec3 = { x: ctx.aperture.center.x, y: ctx.aperture.center.y, z: VOLLEY.rootZ };
	const tip: Vec3 = { ...root };

	const term = createVolleyTerm();
	term.rootX = root.x;
	term.rootY = root.y;
	term.rootZ = root.z;
	term.headX = params.axis.x / flat;
	term.headY = params.axis.y / flat;
	term.rise = params.axis.z / flat;
	term.droop = VOLLEY.droop * ctx.look.material.weight;
	// R-13's lens packs a bolt tighter.
	term.size = params.size / lens;
	term.range = VOLLEY.range * BOUNDS.radius - Math.hypot(root.x, root.y);
	term.train.speed = params.speed;
	term.train.periodS = params.periodMs / 1000;
	ctx.field.add(term);

	const emitter = channel.emitter;
	emitter.mouth = MOUTH.disc;
	emitter.x = root.x;
	emitter.y = root.y;
	emitter.z = root.z;
	emitter.axisX = params.axis.x;
	emitter.axisY = params.axis.y;
	emitter.axisZ = params.axis.z;
	emitter.radius = (VOLLEY.mouthAcross * term.size) / channel.mouth;
	emitter.depth = VOLLEY.depth;
	emitter.scatter = VOLLEY.scatter;
	emitter.lifeMul = VOLLEY.lifeMul;

	return {
		update(frame) {
			if (hushed(frame, channel)) {
				return;
			}
			runTrain(term.train, frame);
			term.strength = (frame.beat === 'afterglow' ? 1 - frame.beatT : 1) * say;
			const landing = landingOf(term);
			tip.x = root.x + term.headX * landing;
			tip.y = root.y + term.headY * landing;
			tip.z = Math.max(0, root.z + landing * term.rise - term.droop * landing * landing);

			const leaving = sinceLaunch(term.train) < VOLLEY.feedS && term.train.stopS === Infinity;
			emitter.punch = punchAt(frame);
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
				{ ...root },
				{ ...tip },
				{
					bolts: membersOut(term.train),
					landing: landingOf(term)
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
