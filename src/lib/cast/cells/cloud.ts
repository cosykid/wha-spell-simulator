/**
 * @file The cloud cell: R-24's billowing, a bank that hangs over the seal.
 *
 * | beat      | the cell                                                        |
 * | --------- | --------------------------------------------------------------- |
 * | charge    | nothing. R-01 lets only the ambient medium manifest here.        |
 * | strike    | wisps appear, scattered wide and low over the seal.              |
 * | body      | they gather into a bank that hangs, turns over and drifts. Once  |
 * |           | it has gathered it rains, in shafts that wander under it.        |
 * | release   | the feed has stopped. Its whole floor gives way and it comes     |
 * |           | down as one downpour.                                            |
 * | afterglow | what is left of it thins where it hung, and the rain stops.      |
 *
 * A cloud is fed from inside. Its mouth is the bank itself, so matter appears
 * all through it and the roll turns it over, which is why it reads as one
 * swelling body and never as a column that stopped.
 *
 * R-36 moves a bank. One drawn over a standing column stands on that column's
 * crown and is fed by it, so the track says where the bank stands and how
 * much of its own feed it keeps.
 */

import { burnAt, punchAt, shapeAt, shapeOf, unrestAt, type BeatShape } from './arc.js';
import { hushed, reportOf } from './perform.js';
import { createCloudTerm } from '../field/cloud.js';
import { fingerStart } from '../field/fingers.js';
import { mulberry32 } from '../rng.js';
import { MOUTH } from '../volume/emitter.js';
import { smooth01, wander } from '../volume/noise.js';
import type { Cell, CellContext, CellReport } from './cell.js';
import type { Track, Vec3 } from '../../types.js';

/** Share of its height the bank hangs at. It starts low and lifts as it is let go. */
const LIFT: BeatShape = {
	charge: () => 0,
	strike: (t) => 0.3 + 0.7 * t,
	body: () => 1,
	release: (t) => 1 + 0.25 * t,
	afterglow: (t) => 1.25 + 0.2 * t
};

/** Share of its size the bank has. */
const SWELL: BeatShape = {
	charge: () => 0,
	strike: (t) => 0.45 + 0.55 * t,
	body: () => 1,
	release: (t) => 1 + 0.3 * t,
	afterglow: (t) => 1.3 + 0.3 * t
};

/** How far the bank has drawn itself together, 0 scattered wisps to 1 a bank. */
const GATHERED: BeatShape = {
	charge: () => 0,
	strike: (t) => 0.2 * t,
	body: (t) => 0.2 + 0.8 * smooth01(t / 0.24),
	release: () => 1,
	afterglow: () => 1
};

/** How hard it rains. Not before the bank has gathered, and hardest as it is let go. */
const RAIN: BeatShape = {
	charge: () => 0,
	strike: () => 0,
	body: (t) => smooth01((t - 0.26) / 0.22),
	release: () => 1,
	afterglow: (t) => 1 - t
};

/** The share of the bank's floor that has given way altogether. */
const DOWNPOUR: BeatShape = {
	charge: () => 0,
	strike: () => 0,
	body: () => 0,
	release: (t) => smooth01(t / 0.55),
	afterglow: () => 1
};

/** How much of the bank is fed and borne. */
const PRESENCE: BeatShape = {
	charge: () => 0,
	strike: (t) => 0.6 + 0.4 * t,
	body: () => 1,
	release: (t) => 1 - 0.5 * t,
	afterglow: (t) => 0.5 * (1 - t)
};

const CLOUD = {
	/** Emission gain at which the bank has its full say in the cast's flow. */
	fullGain: 70,
	/** Seal units the bank's centre walks from the seal axis, and how fast in radians per second. */
	walk: 0.3,
	walkRate: 0.55,
	/** Noise cells per second its lumps swell and sink at, and its rain shafts wander at. */
	lumpMorph: 0.32,
	shaftMorph: 0.45,
	/** Share of the bank its mouth fills, across and through. */
	mouthAcross: 0.8,
	mouthThrough: 1.1,
	/** Matter in a bank lasts this many of its row's lives. */
	lifeMul: 1.8,
	throw: 0.5,
	scatter: 0.5,
	/** Share of its element's unrest a bank shows. It is restless enough already. */
	unrest: 0.5
} as const;

export function createCloudCell(track: Track<'cloud'>, ctx: CellContext): Cell {
	const params = track.params;
	const { channel } = ctx;
	const say = smooth01(track.emission.gain / CLOUD.fullGain);
	const rng = mulberry32(ctx.seed);
	const lumpSeed = fingerStart(rng());
	const shaftSeed = fingerStart(rng());
	const walkSeed = [rng(), rng(), rng(), rng()].map((unit) => unit * Math.PI * 2);
	const supple = 0.4 + ctx.look.material.undulation;
	const step = { x: 0, y: 0 };
	const tip: Vec3 = { x: 0, y: 0, z: 0 };
	const from: Vec3 = { x: 0, y: 0, z: 0 };
	let walkPhase = 0;

	const term = createCloudTerm();
	term.roll = params.roll;
	ctx.field.add(term);

	const emitter = channel.emitter;
	emitter.mouth = MOUTH.disc;
	emitter.throw = CLOUD.throw;
	emitter.scatter = CLOUD.scatter;
	emitter.lifeMul = CLOUD.lifeMul;

	return {
		update(frame) {
			if (hushed(frame, channel)) {
				return;
			}
			const presence = shapeAt(PRESENCE, frame);
			const swell = shapeAt(SWELL, frame);
			walkPhase += (CLOUD.walkRate * frame.dtMs) / 1000;
			wander(walkPhase, walkSeed, step);
			term.x = params.over.x + CLOUD.walk * supple * step.x;
			term.y = params.over.y + CLOUD.walk * supple * step.y;
			term.z = params.height * shapeAt(LIFT, frame);
			term.radius = params.radius * swell;
			term.thick = params.thick * swell;
			term.lumpPhase = lumpSeed + (CLOUD.lumpMorph * frame.tMs) / 1000;
			term.scattered = 1 - shapeAt(GATHERED, frame);
			term.rain = params.rain * shapeAt(RAIN, frame) * say;
			term.rainPhase = shaftSeed + (CLOUD.shaftMorph * frame.tMs) / 1000;
			term.downpour = shapeAt(DOWNPOUR, frame);
			term.strength = presence * say;
			from.x = tip.x = term.x;
			from.y = tip.y = term.y;
			from.z = term.z - term.thick;
			tip.z = term.z + term.thick;

			emitter.x = term.x;
			emitter.y = term.y;
			emitter.z = Math.max(0, term.z - 0.5 * CLOUD.mouthThrough * term.thick);
			emitter.depth = CLOUD.mouthThrough * term.thick;
			// The bank's own breadth, whatever share of a footprint its row's mouth
			// takes. Wider while it is still scattered.
			emitter.radius =
				(CLOUD.mouthAcross * term.radius * (1 + 0.6 * term.scattered)) / channel.mouth;
			emitter.punch = punchAt(frame);
			emitter.unrest = CLOUD.unrest * unrestAt(frame);
			emitter.burn = burnAt(frame);
			emitter.drain = frame.beat === 'afterglow' ? frame.beatT : 0;
			emitter.rate =
				Math.min(0.94, shapeOf(frame.emission, track.emission.gain) * presence) * params.feed * say;
		},
		report(): CellReport {
			return reportOf(
				channel,
				emitter.rate,
				{ ...from },
				{ ...tip },
				{
					height: term.z,
					girth: term.radius,
					scattered: term.scattered,
					rain: term.rain,
					downpour: term.downpour
				}
			);
		},
		dispose() {
			term.strength = 0;
			term.rain = 0;
			channel.reset();
		}
	};
}
