/**
 * @file The vortex cell: R-05's circulation, and R-21's spun column. One
 * funnel, and never a count of anything.
 *
 * | beat      | the cell                                                        |
 * | --------- | --------------------------------------------------------------- |
 * | charge    | nothing. R-01 lets only the ambient medium manifest here.        |
 * | strike    | the funnel is thrown up past where it settles, and spins up.     |
 * | body      | it turns, writhes as one rope and walks the seal on its foot.    |
 * | release   | the feed has stopped and the turn winds down. It stretches tall. |
 * | afterglow | it unwinds, widening and losing its wall as it goes.             |
 *
 * Strength arrives as one number, the height the score asked for, and it buys
 * stature, tightness of foot and winding together, so a weak swirl is a flat
 * wide whirl and a strong one a tall tight column.
 *
 * The cell asks for a funnel and for an uneven feed, and the flow does the
 * rest. The wall turns faster at its narrow foot than at its wide crown, so
 * whatever is uneven in the feed is wound into a helix as it climbs. That is
 * what shows the turn. The seal's fold is not read: three signs and four turn
 * the same whirl, at the strength their ink paid for (R-05).
 */

import { burnAt, punchAt, shapeAt, shapeOf, unrestAt, type BeatShape } from './arc.js';
import { feedLeft, hushed, reportOf } from './perform.js';
import { createWhirlTerm } from '../field/whirl.js';
import { MOUTH } from '../volume/emitter.js';
import { wander } from '../volume/noise.js';
import { mulberry32 } from '../rng.js';
import { clamp } from '../../utils/geometry.js';
import type { Cell, CellConstraint, CellContext, CellReport } from './cell.js';
import type { Track, Vec3 } from '../../types.js';

/** The funnel stands on the seal, however far its crown flares. */
const SEAL_ORIGIN: Vec3 = { x: 0, y: 0, z: 0 };

/**
 * How tall the funnel stands, as a multiple of the height the score asked for.
 * The strike throws it up past where it settles, the body holds it, and the
 * release lets it stretch as it lets go of the floor.
 */
const STATURE: BeatShape = {
	charge: () => 0,
	strike: (t) => 0.45 + 1.5 * Math.sin(Math.PI * t) + 0.65 * t,
	body: (t) => 1.1 + 0.2 * t,
	release: (t) => 1.3 + 0.35 * t,
	afterglow: (t) => 1.65 * (1 - 0.5 * t)
};

/** How far the crown flares. A spun body widens as it unwinds. */
const FLARE: BeatShape = {
	charge: () => 0,
	strike: (t) => 0.7 + 0.3 * t,
	body: () => 1,
	release: (t) => 1 + 0.25 * t,
	afterglow: (t) => 1.25 + 0.5 * t
};

/** How much of the wall is fed, and how firmly it holds what rides it. */
const PRESENCE: BeatShape = {
	charge: () => 0,
	strike: (t) => 0.5 + 0.5 * t,
	body: () => 1,
	release: (t) => 1 - 0.45 * t,
	afterglow: (t) => 0.55 * (1 - t)
};

const VORTEX = {
	/** Past the drive envelope a spun body still turns, slower. */
	coast: 0.4,
	/**
	 * Per second: how fast the turn takes up its drive, and how slowly it gives
	 * it back. A spun body has to wind down.
	 */
	spinUp: 12,
	windDown: 1.5,
	/**
	 * Share of the wall's own motion a birth joins it with. Thrown harder, a
	 * heavy row leaves the wall on its own line and stands as separate ropes
	 * instead of one turning spout.
	 */
	joins: 0.6,
	/** How uneven the feed is around the foot. The flow winds it into the helix. */
	streak: 0.94,
	/** How fast the unevenness drifts around the foot, as a share of the wall's own turn. */
	streakDrift: 0.7,
	/** Seal units the crown leans off the axis per unit of height, at a perfect drawing. */
	sway: 0.17,
	/** Radians per second the bends travel at a full turn. */
	swayRate: 2.1,
	/** Seal units the foot walks off the centre of its opening, before its row's undulation scales it. */
	walk: 0.2,
	/** Share of its foot a funnel breathes by, for a row at full undulation. */
	breath: 0.12,
	/** Radians per second the walk wanders at, and per second it takes its stride up. */
	walkRate: 0.9,
	walkEase: 1.4,
	/** Share of the funnel's height its births are spread over. */
	mouthDepth: 0.14
} as const;

export function createVortexCell(track: Track<'vortex'>, ctx: CellContext): Cell {
	const params = track.params;
	const { channel } = ctx;
	const rng = mulberry32(ctx.seed);
	const streakSeed = rng() * Math.PI * 2;
	const swaySeed = rng() * Math.PI * 2;
	const walkSeed = [rng(), rng(), rng(), rng()].map((unit) => unit * Math.PI * 2);
	const lens = Math.max(1, ctx.focus);
	const stature = clamp(params.height / 1.5);
	const foot = (params.footRadius * (1 + 0.34 * (1 - stature))) / lens;
	const crown = (params.crownRadius * (1 + 0.55 * (1 - stature))) / lens;
	// Radians per second on the wall. One phase, and everything reads it.
	const omega = (params.spin * lens) / Math.max(0.12, (foot + crown) / 2);
	const undulation = ctx.look.material.undulation;
	const supple = 0.4 + undulation;
	// Quality is form roughness and never magnitude: a sloppier seal's funnel
	// sways further off its axis rather than turning slower.
	const sway = VORTEX.sway * (1 + 2 * (1 - clamp(ctx.quality))) * supple;
	// The foot walks only as far as its opening has room for, so the whole
	// mouth stays on the part of the seal that emits.
	const room = ctx.aperture.radius - foot * (1 + VORTEX.breath * undulation);
	const walk = Math.max(0, Math.min(VORTEX.walk * supple, room));
	let spinPhase = 0;
	let swayPhase = 0;
	let walkPhase = 0;
	let stride = 0;
	let turn = 0;
	let held: CellConstraint | null = null;
	const tip: Vec3 = { x: 0, y: 0, z: 0 };
	const step = { x: 0, y: 0 };

	const term = createWhirlTerm();
	ctx.field.add(term);

	const emitter = channel.emitter;
	emitter.mouth = MOUTH.ring;
	emitter.streak = VORTEX.streak;
	emitter.throw = VORTEX.joins;
	emitter.scatter = 0.3;

	return {
		update(frame) {
			if (hushed(frame, channel)) {
				return;
			}
			const seconds = frame.dtMs / 1000;
			const punch = punchAt(frame);
			const presence = shapeAt(PRESENCE, frame);
			const asked = Math.max(frame.drive, VORTEX.coast * presence);
			const taking = asked > turn ? VORTEX.spinUp : VORTEX.windDown;
			turn += (asked - turn) * (1 - Math.exp(-taking * seconds));
			spinPhase += omega * turn * seconds;
			swayPhase += VORTEX.swayRate * turn * seconds;
			walkPhase += VORTEX.walkRate * turn * seconds;
			// The funnel rises on the seal's centre and only then sets off.
			stride += (unrestAt(frame) - stride) * (1 - Math.exp(-VORTEX.walkEase * seconds));
			const height = params.height * shapeAt(STATURE, frame);
			const breath = 1 + VORTEX.breath * Math.sin(swayPhase) * undulation;

			term.spin = params.spin * lens * turn;
			term.foot = foot * breath;
			term.crown = crown * shapeAt(FLARE, frame);
			term.height = height;
			term.updraft = params.updraft * 1.25 * lens * turn;
			term.feed = params.feed * turn;
			term.spill = params.spill * turn;
			term.sway = sway * height;
			term.swayPhase = swaySeed + swayPhase;
			// The foot wanders the seal and does not circle it.
			wander(walkPhase, walkSeed, step);
			term.footX = walk * stride * step.x;
			term.footY = walk * stride * step.y;
			term.strength = presence;

			emitter.x = term.footX;
			emitter.y = term.footY;
			emitter.radius = term.foot;
			emitter.width = 0.5 * term.foot;
			emitter.depth = VORTEX.mouthDepth * height;
			emitter.streakPhase = streakSeed + spinPhase * VORTEX.streakDrift;
			emitter.punch = punch;
			emitter.unrest = unrestAt(frame);
			emitter.burn = burnAt(frame);
			emitter.drain = frame.beat === 'afterglow' ? frame.beatT : 0;
			emitter.rate =
				Math.min(0.92, shapeOf(frame.emission, track.emission.gain) * presence + 0.45 * punch) *
				feedLeft(held);
			tip.z = height;
		},
		bind(constraint) {
			held = constraint;
		},
		report(): CellReport {
			return reportOf(
				channel,
				clamp(emitter.rate),
				SEAL_ORIGIN,
				{ ...tip },
				{
					foot: term.foot,
					crown: term.crown,
					height: tip.z,
					spin: spinPhase
				}
			);
		},
		dispose() {
			term.strength = 0;
			channel.reset();
		}
	};
}
