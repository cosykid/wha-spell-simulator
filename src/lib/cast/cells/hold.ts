/**
 * @file The hold cell: R-13's spring, and the one place R-20 lives.
 *
 * | beat      | the cell                                                        |
 * | --------- | --------------------------------------------------------------- |
 * | charge    | nothing. R-01 lets only the ambient medium manifest here.        |
 * | strike    | the grip snaps shut and the first mass is drawn up into it.      |
 * | body      | the ball fills toward capacity, breathing, turning on its spin.  |
 * | release   | the grip does not let go: the ball rides with its feed shut.     |
 * | afterglow | the grip loosens, and the ball dims and sinks where it hung.     |
 *
 * Three rulings are visible in it. **R-16**: `spin` turns the shell whether or
 * not anything is gripped, so a levitation pinwheel is a rotor with no tension
 * in it. **R-20**: the seal feeds the ball from its own disc, the grip keeps
 * what arrives, and the feed closes as the held mass nears `capacity`, so the
 * visible spell is a fill transient and then a suspended ball. **R-18** is two
 * small facts and no precedence rule. The spring is one term of the cast's
 * flow, so a live column outruns it. And the pair bears and counts only what
 * has arrived, so a column driven through the grip keeps its weight, arcs over
 * and is caught on its way back, and the grip closes on what it caught and not
 * on what is passing. A live whirl cannot outrun a spring, so the term gives
 * back its draw on what the whirl is turning (`field/hold.ts`).
 *
 * The fill is measured, not kept in a ledger. R-20 is a claim about a
 * population, so the cell reads what is inside its own shell off the shared
 * volume each step. That counts whatever the grip caught, whichever track
 * threw it, and it is why a replay recomputes the same fill from the same
 * state.
 *
 * Section 6's per-element grip shows here too, without the cell naming an
 * element: the channel says what purchase the pair gets on what it emits. A
 * wind hold is a fan, and a fan never fills.
 *
 * (R-17's inverted case never reaches here: the plan resolves no hold at all, so
 * the score builds no track and the stage builds no cell.)
 */

import { burnAt, punchAt, shapeAt, shapeOf, unrestAt, type BeatShape } from './arc.js';
import { hushed, reportOf } from './perform.js';
import { createHoldTerm } from '../field/hold.js';
import { MOUTH } from '../volume/emitter.js';
import { smooth01 } from '../volume/noise.js';
import { mulberry32 } from '../rng.js';
import { clamp } from '../../utils/geometry.js';
import type { Cell, CellConstraint, CellContext, CellReport } from './cell.js';
import type { Track, Vec3 } from '../../types.js';

/** How much of the ball is fed, and how firmly the pair still holds it. */
const PRESENCE: BeatShape = {
	charge: () => 0,
	strike: (t) => 0.45 + 0.55 * t,
	body: () => 1,
	release: (t) => 1 - 0.3 * t,
	afterglow: (t) => 0.7 * (1 - t)
};

/** How big the shell is at nothing held, and at brim full. */
const SHELL = { empty: 0.7, full: 1.55 } as const;

/**
 * Capacity at which the grip reads fully closed, from the score's own
 * `capacityPerGrip`. R-16's rotor arrives with a capacity of about 1e-15 rather
 * than a clean zero, because the plan's spin and grip are trigonometry, and half
 * a parcel of capacity is not a grip.
 */
const FULL_CAPACITY = 45;
const GRIP_FLOOR = 0.01;

/**
 * R-16's rotor stance. A gripless hold is a flat swirl at the hover height, not
 * a held pea: it stands wider than the ball the same ink would grip and its
 * shell is squashed toward the equator, so it reads as a turning disc. It
 * lifts nothing, so its matter is born in the disc and not on the seal. It has
 * no tension either, so nothing makes the disc rigid: matter drifts out across
 * it at `shed` of its turn, the turn winds whatever is uneven in it into a
 * spiral, and the rim lets it go.
 */
const ROTOR = {
	stance: 3.2,
	squash: 0.85,
	shed: 0.12,
	feed: 0.6,
	/** How uneven its births are around the disc, so the turn has something to wind. */
	streak: 0.9,
	/** The band of the disc its births land in, as shares of its radius. */
	hub: 0.1,
	brim: 0.85,
	/** Its matter is born turning with the disc. */
	throw: 1
} as const;

const HOLD = {
	/** Past the drive envelope the shell still turns and still draws, slower. */
	coast: 0.3,
	/** Held magic keeps: its matter lives long, so the ball is a mass, not a stream. */
	life: 1.7,
	/** How much finer than its row's scale a held ball's churn runs. */
	grain: 2.5,
	/**
	 * Share of its seats that fills a full grip to all but 1/e of its capacity.
	 * R-20's fill is asymptotic in what is held, so the ball settles at about
	 * twice this and never reads full.
	 */
	ballShare: 0.27,
	/** How far past the brimming shell the fill is measured, in shell radii. */
	gaugeReach: 1.3,
	/** The feed a ball that is not yet full still takes once the strike's surge is spent. */
	topUp: 0.3,
	/** The feed's foot on the seal, as a share of the shell above it. A stem, not a pillar. */
	stem: 0.55,
	/**
	 * The fill at which the feed is shut, and the band below it over which it
	 * closes. It shuts short of full because what is already on its way up has
	 * not arrived yet and still will.
	 */
	brim: 0.8,
	brimBand: 0.3,
	/** Share of its element's unrest the feed keeps. A grip steadies what it draws up. */
	restless: 0.4
} as const;

export function createHoldCell(track: Track<'hold'>, ctx: CellContext): Cell {
	const params = track.params;
	const { channel } = ctx;
	const lens = Math.max(1, ctx.focus);
	// Capacity is linear in the plan's grip, so it is the one honest read of how
	// hard this hold grips.
	const gripStrength = clamp(params.capacity / FULL_CAPACITY);
	const grips = gripStrength >= GRIP_FLOOR;
	const stance = grips ? 1 : ROTOR.stance;
	// What purchase the pair gets on this element (ground truth section 6): a
	// held one fills the grip, a streaming one washes through it and fills
	// nothing, so the seal pumps on. The substrate reads the row; the cell
	// only reads the substrate.
	const purchase = channel.grip;
	// The mass a full grip charges on, in the volume's own unit. A stronger
	// grip holds a bigger ball.
	const fullMass = channel.parcels * HOLD.ballShare * Math.sqrt(gripStrength);
	let fill = 0;
	let spinPhase = 0;
	let bobPhase = 0;
	let radius = params.radius * SHELL.empty * stance;
	// The fill is read over the shell at its brim and never at its present
	// size. A ball that measured itself by its own radius would count less of
	// itself as it shrank, and read a small loss as a collapse.
	const gaugeRadius = params.radius * SHELL.full * stance * HOLD.gaugeReach;
	// Rewritten in place each step. The stage may read it; nothing may keep it.
	const grip: CellConstraint = {
		at: { x: params.at.x, y: params.at.y, z: params.at.z },
		radius: 0,
		closed: 0
	};
	const tip: Vec3 = { x: params.at.x, y: params.at.y, z: params.at.z };

	const term = createHoldTerm();
	term.atX = params.at.x;
	term.atY = params.at.y;
	term.purchase = purchase;
	term.squash = grips ? 0 : ROTOR.squash;
	term.tension = grips ? 1 : 0;
	// A held fire is still a fire. Canon's pyreball boils in the hand: the grip
	// contains it and does not calm it, so the ball churns at its own size.
	term.grain = grips ? HOLD.grain : 1;
	term.catchSpeed = params.captureSpeed;
	ctx.field.add(term);

	const emitter = channel.emitter;
	// The seal's own disc feeds the ball (section 6), from under the locus. A
	// rotor's matter is born unevenly across its own disc, so it has a grain.
	emitter.mouth = grips ? MOUTH.disc : MOUTH.ring;
	emitter.streak = grips ? 0 : ROTOR.streak;
	emitter.streakPhase = mulberry32(ctx.seed)() * Math.PI * 2;
	emitter.x = params.at.x;
	emitter.y = params.at.y;
	emitter.depth = 0.08;
	// What the pair grips is drawn up gently. What streams through is thrown.
	emitter.throw = grips ? 0.5 + 0.5 * (1 - purchase) : ROTOR.throw;
	emitter.scatter = 0.3;
	emitter.lifeMul = HOLD.life;

	return {
		update(frame) {
			if (hushed(frame, channel)) {
				return;
			}
			const seconds = frame.dtMs / 1000;
			const punch = punchAt(frame);
			const presence = shapeAt(PRESENCE, frame);
			const carry = HOLD.coast + (1 - HOLD.coast) * frame.drive;
			// R-20. Only the share the pair has purchase on counts toward the fill,
			// and the fill approaches capacity without reaching it: each parcel
			// held closes the grip by a share of what is still open. R-18 says
			// which parcels those are. One is held once it has arrived, so what is
			// still crossing the shell counts for nothing and a live column does
			// not close the grip it passes through.
			if (grips) {
				const held = ctx.gauge.massCaught(tip.x, tip.y, tip.z, gaugeRadius, params.captureSpeed);
				fill = 1 - Math.exp((-purchase * held) / fullMass);
			}
			// R-16. The rotor turns on its own spin whether or not it grips, and
			// coasts rather than stopping dead when the drive envelope closes.
			spinPhase += (params.spin / Math.max(params.radius, 1e-3)) * carry * seconds;
			bobPhase += params.bobRate * seconds;
			const breath = 1 + 0.07 * Math.sin(bobPhase);
			radius = params.radius * (SHELL.empty + (SHELL.full - SHELL.empty) * fill) * breath * stance;
			tip.z = params.at.z + radius * 0.07 * Math.sin(bobPhase);

			term.atZ = tip.z;
			term.radius = radius;
			term.pull = params.lift * lens * carry;
			term.wash = params.lift * lens * frame.drive;
			term.spin = params.spin * lens * carry;
			term.shed = grips ? 0 : Math.abs(term.spin) * ROTOR.shed;
			term.strength = presence;

			if (grips) {
				emitter.radius = Math.max(0.1, radius * HOLD.stem);
			} else {
				emitter.z = tip.z - emitter.depth / 2;
				emitter.radius = radius * (ROTOR.hub + ROTOR.brim) * 0.5;
				emitter.width = radius * (ROTOR.brim - ROTOR.hub);
			}
			emitter.punch = punch;
			emitter.unrest = HOLD.restless * unrestAt(frame);
			emitter.burn = burnAt(frame);
			emitter.drain = frame.beat === 'afterglow' ? frame.beatT : 0;
			// R-20's fill transient and then a suspended ball: the feed closes as
			// the ball fills, and what is already held is kept, not replaced. A
			// rotor never fills, so its disc is fed steadily instead.
			// R-02: nothing is fed once the score's own emission has closed.
			const feeding = frame.emission > 0 ? HOLD.topUp : 0;
			const surge = shapeOf(frame.emission, track.emission.gain) + feeding;
			// The feed shuts a little before the brim, so a full ball hangs free of
			// the seal instead of standing on a thread of its own top-up.
			const room = grips ? smooth01((HOLD.brim - fill) / HOLD.brimBand) : ROTOR.feed;
			emitter.rate = Math.min(0.9, surge * presence) * room;

			grip.radius = radius;
			grip.closed = fill * gripStrength;
		},
		constraint(): CellConstraint | null {
			// R-16: a rotor holds nothing, so it throttles nothing.
			return grips ? grip : null;
		},
		report(): CellReport {
			// The locus never bobs: the ball moves inside a shell that stands still.
			return reportOf(
				channel,
				clamp(emitter.rate),
				{ ...params.at },
				{ ...tip },
				{
					fill,
					grip: gripStrength * fill,
					closed: grip.closed,
					purchase,
					radius,
					spin: spinPhase,
					// Unsigned, because how far a rotor has turned is a claim about the
					// rotor and the sense of it is a claim about the ink (R-05).
					turned: Math.abs(spinPhase)
				}
			);
		},
		dispose() {
			term.strength = 0;
			channel.reset();
		}
	};
}
