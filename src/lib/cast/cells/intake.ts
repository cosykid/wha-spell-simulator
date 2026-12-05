/**
 * @file The intake cell: R-13's ambient coupling, the pull family.
 *
 * | beat      | the cell                                                          |
 * | --------- | ----------------------------------------------------------------- |
 * | charge    | nothing. The medium's own cell has that beat.                      |
 * | strike    | the world leans in and the first of it reaches the mouth.          |
 * | body      | steady streaming, gathered at the mouth one wave after another.    |
 * | release   | the feed has stopped. What is in flight coasts in on its own way.  |
 * | afterglow | it drifts to a stop and fades where it stands.                     |
 *
 * **The charge beat is silent.** R-01 gives the charge "ambient medium draws
 * inward", and intake is ambient by law, so the question is real. The score
 * settles it: this track's emission and drive both open at the strike, and
 * `shimmer` is the one track whose emission opens in the charge.
 *
 * Ground truth section 7's three channels are one signed sink, a lateral drag
 * along the arrows, and a twist whose sense follows their turn. Only the twist
 * lifts and only the twist holds an eye open: a straight pull is a flat inflow
 * that fills its mouth, and a slanted one is canon's hollow, apple-plucking
 * vortex. The cell asks for the three channels and the medium around the seal.
 * It draws no lane and no spiral: the halo is even on every bearing, and the
 * flow turns it.
 *
 * What it moves is the world's matter and never the spell's own, by the same
 * section, which is why an intake never swallows its own burst.
 */

import { burnAt, punchAt, shapeAt, shapeOf, type BeatShape } from './arc.js';
import { hushed, reportOf } from './perform.js';
import { createIntakeTerm } from '../field/intake.js';
import { MOUTH } from '../volume/emitter.js';
import { clamp } from '../../utils/geometry.js';
import type { Cell, CellContext, CellReport } from './cell.js';
import type { Track, Vec3 } from '../../types.js';

/** The mouth is the seal: everything the pull gathers ends up there. */
const SEAL_ORIGIN: Vec3 = { x: 0, y: 0, z: 0 };

/** How much of the stream is fed, and how firmly the pull holds what it has. */
const PRESENCE: BeatShape = {
	charge: () => 0,
	strike: (t) => 0.4 + 0.6 * t,
	body: () => 1,
	release: (t) => 1 - 0.55 * t,
	afterglow: (t) => 0.45 * (1 - t)
};

/** The mouth's flare. It blooms as the first mass lands and closes on release. */
const BLOOM: BeatShape = {
	charge: () => 0,
	strike: (t) => Math.sin(Math.PI * t * 0.85),
	body: (t) => 0.45 * (1 - t),
	release: () => 0,
	afterglow: () => 0
};

const INTAKE = {
	/** Where the medium is drawn from, in seal radii. Well outside the ring. */
	rim: 2,
	/** Below this a draw is rounding dust rather than a direction. */
	deadDraw: 1e-6,
	/** Past the drive envelope the stream still carries. */
	coast: 0.35,
	/**
	 * The medium is moved matter, never the spell's own body: its deposits are
	 * lighter, so the drawn-in stream reads as a thin wash gathering at the mouth
	 * rather than as a second manifestation.
	 */
	deposit: 0.85,
	/** How much the stream's feed swells and ebbs as it is swallowed in waves. */
	surge: 0.2
} as const;

export function createIntakeCell(track: Track<'intake'>, ctx: CellContext): Cell {
	const params = track.params;
	const { channel } = ctx;
	const lens = Math.max(1, ctx.focus);
	const outward = params.draw < -INTAKE.deadDraw;
	const mouth = clamp(Math.max(params.eye, params.pool), 0.3, 0.9) / lens;
	// One signed kernel, not two forms: reversing the draw swaps the ends of the
	// same run.
	const from = outward ? mouth : INTAKE.rim;
	const to = outward ? INTAKE.rim : mouth;
	// The wiki's flux law in the plan's own two components: pull weakens as the
	// cosine of the slant and twist grows as its sine.
	const speed = Math.hypot(params.draw, params.swirl);
	const slant = speed > 0 ? params.swirl / speed : 0;
	const twist = 1.2 * Math.PI * slant;
	const runsPerSecond = speed / Math.max(0.05, Math.abs(INTAKE.rim - mouth));
	let flowPhase = 0;
	let flash = 0;
	const tip: Vec3 = { x: 0, y: 0, z: 0 };

	const term = createIntakeTerm();
	term.mouth = mouth;
	term.eye = params.eye / lens;
	term.ceiling = params.ceiling;
	ctx.field.add(term);

	const emitter = channel.emitter;
	emitter.mouth = MOUTH.halo;
	// A pull drinks from the halo around its mouth, and a twist from a closer
	// one, because it sweeps in only what is near the paper beside it. A push is
	// the bucket read the other way: born at the brim and spilling over it.
	emitter.radius = outward ? mouth * 0.7 : mouth;
	emitter.width = outward ? 0.25 : (INTAKE.rim - mouth) * (0.55 - 0.2 * Math.abs(slant));
	emitter.depth = 0.08;
	emitter.throw = 0.6;
	emitter.scatter = 0.3;
	emitter.deposit = INTAKE.deposit;

	return {
		update(frame) {
			if (hushed(frame, channel)) {
				return;
			}
			const seconds = frame.dtMs / 1000;
			const presence = shapeAt(PRESENCE, frame);
			const carry = Math.max(frame.drive, INTAKE.coast * presence);
			flowPhase = (flowPhase + runsPerSecond * carry * seconds) % 1;
			// Flicker strobes the mouth rather than the stream: fire's intake
			// gutters where water's swallows evenly.
			const gutter =
				1 - clamp(ctx.look.material.flicker) * 0.45 * (0.5 + 0.5 * Math.sin(flowPhase * 44));
			const surge = 1 - INTAKE.surge * (0.5 + 0.5 * Math.cos(flowPhase * Math.PI * 2));
			const lift = Math.min(params.ceiling, params.rise);
			flash = shapeAt(BLOOM, frame) * (0.35 + 0.65 * clamp(ctx.look.material.emissive));

			term.draw = params.draw * lens * carry;
			term.swirl = params.swirl * lens * carry;
			term.driftX = params.lateral.x * params.drift * carry;
			term.driftY = params.lateral.y * params.drift * carry;
			term.rise = lift * carry;
			term.strength = presence;

			emitter.punch = punchAt(frame);
			emitter.burn = burnAt(frame);
			emitter.drain = frame.beat === 'afterglow' ? frame.beatT : 0;
			emitter.rate = Math.min(
				0.45,
				shapeOf(frame.emission, track.emission.gain) * presence * gutter * surge
			);
			tip.x = to;
			tip.z = lift;
		},
		report(): CellReport {
			return reportOf(
				channel,
				clamp(emitter.rate),
				SEAL_ORIGIN,
				{ ...tip },
				{
					outward: outward ? 1 : 0,
					from,
					to,
					// Asked for. The census's own `turn` says what the medium did.
					twist,
					lift: tip.z,
					flash,
					phase: flowPhase
				}
			);
		},
		dispose() {
			term.strength = 0;
			channel.reset();
		}
	};
}
