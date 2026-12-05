/**
 * @file The spray cell: R-33's dispersion, matter thrown off the seal in arcs
 * that come down over the page.
 *
 * | beat      | the cell                                                        |
 * | --------- | --------------------------------------------------------------- |
 * | charge    | nothing. R-01 lets only the ambient medium manifest here.        |
 * | strike    | the nozzle opens with the punch and throws on every bearing.     |
 * | body      | arc after arc, crowded on bearings that drift round the nozzle.  |
 * | release   | nothing more is thrown. What is in the air comes down.           |
 * | afterglow | the last of it lands, and the spray lets go of it.               |
 *
 * The cell throws and never carries. Where an arc goes after the nozzle is
 * its row's own weight, so one spray is a sprinkler, a sparkler and a hail of
 * stones without the cell knowing which. It asks only that every row leave
 * the nozzle about as fast, which it does by dividing its throw by what the
 * channel says its row launches at.
 */

import { burnAt, punchAt, shapeAt, shapeOf, unrestAt, type BeatShape } from './arc.js';
import { hushed, reportOf } from './perform.js';
import { fingerStart } from '../field/fingers.js';
import { createSprayTerm } from '../field/spray.js';
import { mulberry32 } from '../rng.js';
import { MOUTH } from '../volume/emitter.js';
import { smooth01 } from '../volume/noise.js';
import type { Cell, CellContext, CellReport } from './cell.js';
import type { Track, Vec3 } from '../../types.js';

/** How much of the spray is fed, and how far it still feeds what it threw. */
const PRESENCE: BeatShape = {
	charge: () => 0,
	strike: (t) => 0.6 + 0.4 * t,
	body: () => 1,
	release: (t) => 1 - 0.4 * t,
	afterglow: (t) => 0.6 * (1 - t)
};

const SPRAY = {
	/** Emission gain at which the spray has its full say in the cast's flow. */
	fullGain: 90,
	/** The nozzle's mouth in seal units: the ring births stand on, its width, and their height. */
	ring: 0.1,
	ringWide: 0.1,
	depth: 0.1,
	/** How unevenly births crowd round that ring, and the radians per second the crowding drifts. */
	streak: 0.97,
	streakDrift: 1.1,
	/** Noise cells per second the lofts change at. */
	morph: 0.8,
	/** An arc has a page to cross, so what rides it lasts a little past its row's life. */
	lifeMul: 1.15,
	scatter: 0.3,
	/** Share of its element's unrest an arc shows. A thrown thing keeps its line. */
	unrest: 0.35
} as const;

export function createSprayCell(track: Track<'spray'>, ctx: CellContext): Cell {
	const params = track.params;
	const { channel } = ctx;
	const say = smooth01(track.emission.gain / SPRAY.fullGain);
	const rng = mulberry32(ctx.seed);
	const loftSeed = fingerStart(rng());
	const root: Vec3 = { ...params.root };
	const tip: Vec3 = { ...params.root };

	const term = createSprayTerm();
	term.rootX = root.x;
	term.rootY = root.y;
	term.rootZ = root.z;
	term.loftLo = params.loftLo;
	term.loftHi = params.loftHi;
	ctx.field.add(term);

	const emitter = channel.emitter;
	emitter.mouth = MOUTH.ring;
	emitter.x = root.x;
	emitter.y = root.y;
	emitter.z = root.z;
	emitter.radius = SPRAY.ring;
	emitter.width = SPRAY.ringWide;
	emitter.depth = SPRAY.depth;
	emitter.streak = SPRAY.streak;
	emitter.streakPhase = rng() * Math.PI * 2;
	emitter.scatter = SPRAY.scatter;
	emitter.lifeMul = SPRAY.lifeMul;
	// Every row leaves the nozzle about as fast, whatever its own launch is.
	emitter.throw = 1 / channel.launch;

	return {
		update(frame) {
			if (hushed(frame, channel)) {
				return;
			}
			const seconds = frame.dtMs / 1000;
			const presence = shapeAt(PRESENCE, frame);
			const punch = punchAt(frame);
			term.speed = params.speed * (1 + 0.35 * punch);
			term.phase = loftSeed + (SPRAY.morph * frame.tMs) / 1000;
			term.strength = presence * say;
			// The mean arc, for the report: half way up the lofts, as far as it flies level.
			const loft = 0.5 * (params.loftLo + params.loftHi);
			tip.z = root.z + term.speed * loft * 0.5;
			tip.x = root.x + term.speed * Math.sqrt(1 - loft * loft) * 0.5;

			emitter.streakPhase += SPRAY.streakDrift * seconds;
			// The strike throws on every bearing at once. The crowding comes after.
			emitter.streak = SPRAY.streak * unrestAt(frame);
			emitter.punch = punch;
			emitter.unrest = SPRAY.unrest * unrestAt(frame);
			emitter.burn = burnAt(frame);
			emitter.drain = frame.beat === 'afterglow' ? frame.beatT : 0;
			emitter.rate =
				Math.min(0.94, shapeOf(frame.emission, track.emission.gain) * presence + 0.5 * punch) * say;
		},
		report(): CellReport {
			return reportOf(
				channel,
				emitter.rate,
				{ ...root },
				{ ...tip },
				{
					thrown: term.speed,
					loftLo: term.loftLo,
					loftHi: term.loftHi
				}
			);
		},
		dispose() {
			term.strength = 0;
			channel.reset();
		}
	};
}
