/**
 * @file The whirlpool cell: R-35's straight pull, the page's matter wound in
 * flat and swallowed at the seal.
 *
 * | beat      | the cell                                                        |
 * | --------- | --------------------------------------------------------------- |
 * | charge    | nothing. The medium's own cell has that beat.                    |
 * | strike    | the page's matter leans in from the rim and begins to turn.      |
 * | body      | arms wind in, faster the nearer they come, and go down the eye.  |
 * | release   | nothing more is fed. The pool runs faster and drains.            |
 * | afterglow | the eye takes the last of it.                                    |
 *
 * The cell feeds a ring round the rim unevenly and lets the flow wind that
 * into arms. It never draws an arm: how many there are is whatever the
 * crowding happens to be, and it drifts.
 *
 * Which way a pool turns is the slant of its arrows. Arrows with no slant say
 * nothing, so the cast picks, from its own seed, and the same drawing always
 * turns the same way.
 */

import { burnAt, punchAt, shapeAt, shapeOf, type BeatShape } from './arc.js';
import { hushed, reportOf } from './perform.js';
import { createWhirlpoolTerm } from '../field/whirlpool.js';
import { mulberry32 } from '../rng.js';
import { MOUTH } from '../volume/emitter.js';
import { smooth01 } from '../volume/noise.js';
import type { Cell, CellContext, CellReport } from './cell.js';
import type { Track, Vec3 } from '../../types.js';

/** The pool is the seal's: everything it winds in ends there. */
const SEAL_ORIGIN: Vec3 = { x: 0, y: 0, z: 0 };

/** How firmly the pool holds what is in it. */
const PRESENCE: BeatShape = {
	charge: () => 0,
	strike: (t) => 0.5 + 0.5 * t,
	body: () => 1,
	release: () => 1,
	afterglow: (t) => 1 - 0.5 * t
};

/** How much faster than its own pace the pool runs. Let go, it drains. */
const PACE: BeatShape = {
	charge: () => 0,
	strike: (t) => 0.6 + 0.4 * t,
	body: () => 1,
	release: (t) => 1 + 1.1 * t,
	afterglow: () => 2.1
};

const WHIRLPOOL = {
	/** Emission gain at which the pool has its full say in the cast's flow. */
	fullGain: 150,
	/** Share of the way out to its rim the pool's nearest births stand, and their height. */
	fedFrom: 0.45,
	depth: 0.12,
	/** How unevenly births crowd round the rim, and the radians per second the crowding goes round at. */
	streak: 0.88,
	streakTurn: 0.35,
	/** The most of its row's spawn rate a pool asks for. A steady flow, never a flood. */
	feed: 0.8,
	/** What is wound in has a page to cross, so it lasts this many lives. */
	lifeMul: 1.6,
	throw: 0.9,
	scatter: 0.25,
	/** Per second: how fast the afterglow spends what is still in the pool. */
	lastSpend: 4
} as const;

export function createWhirlpoolCell(track: Track<'whirlpool'>, ctx: CellContext): Cell {
	const params = track.params;
	const { channel } = ctx;
	const say = smooth01(track.emission.gain / WHIRLPOOL.fullGain);
	const rng = mulberry32(ctx.seed);
	const sense = params.sense !== 0 ? Math.sign(params.sense) : rng() < 0.5 ? -1 : 1;
	// R-13's lens draws the eye tighter.
	const lens = Math.max(1, ctx.focus);
	const tip: Vec3 = { x: params.rim, y: 0, z: 0 };

	const term = createWhirlpoolTerm();
	term.sense = sense;
	term.rim = params.rim;
	term.eye = params.eye / lens;
	ctx.field.add(term);

	const emitter = channel.emitter;
	// Fed over its outer part and never at its middle. What reaches the eye
	// came in along an arm, which is what makes the arms show.
	const inner = WHIRLPOOL.fedFrom * params.rim;
	emitter.mouth = MOUTH.ring;
	emitter.radius = 0.5 * (inner + params.rim);
	emitter.width = params.rim - inner;
	emitter.depth = WHIRLPOOL.depth;
	emitter.streak = WHIRLPOOL.streak;
	emitter.streakPhase = rng() * Math.PI * 2;
	emitter.throw = WHIRLPOOL.throw;
	emitter.scatter = WHIRLPOOL.scatter;
	emitter.lifeMul = WHIRLPOOL.lifeMul;

	return {
		update(frame) {
			if (hushed(frame, channel)) {
				return;
			}
			const pace = shapeAt(PACE, frame);
			term.draw = params.draw * pace;
			term.turn = params.turn * pace;
			term.spending = frame.beat === 'afterglow' ? WHIRLPOOL.lastSpend * frame.beatT : 0;
			term.strength = shapeAt(PRESENCE, frame) * say;

			emitter.streakPhase += (sense * WHIRLPOOL.streakTurn * frame.dtMs) / 1000;
			emitter.punch = punchAt(frame);
			emitter.burn = burnAt(frame);
			emitter.drain = frame.beat === 'afterglow' ? frame.beatT : 0;
			emitter.rate = Math.min(WHIRLPOOL.feed, shapeOf(frame.emission, track.emission.gain)) * say;
		},
		report(): CellReport {
			return reportOf(channel, emitter.rate, { ...tip }, SEAL_ORIGIN, {
				sense,
				rim: term.rim,
				eye: term.eye,
				pace: term.draw / params.draw
			});
		},
		dispose() {
			term.strength = 0;
			channel.reset();
		}
	};
}
