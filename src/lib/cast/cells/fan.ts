/**
 * @file The fan cell: R-07's plane-hugging dispersion, and R-13's routed vessel.
 *
 * | beat      | the cell                                                      |
 * | --------- | ------------------------------------------------------------- |
 * | charge    | nothing. R-01 lets only the ambient medium manifest here.      |
 * | strike    | the sheet snaps open and its lip rears into a bow wave.        |
 * | body      | it pours out in tongues that reach, fall back and move round.  |
 * | release   | the feed has stopped. The sheet runs on as a band and slows.   |
 * | afterglow | the band fades where it stands and the wash drains.            |
 *
 * R-08 lives here as timing, not as shape. A dispersion sign contributes to
 * `(S, P, C, Gamma)` exactly as a column does, so the two cannot be told apart in
 * space. The score tells them apart by giving a fan the `leak` curve, and this
 * cell simply performs the envelope it is handed.
 *
 * Canon pours a dispersion "out on all sides of the spell, like an overflowing
 * bucket", so the pour is one ring and never wedges: where the signs sat is not
 * read. A lopsided arrangement still shows, because its lateral ink is the
 * plan's aim and the column it raises leans the whole flow.
 *
 * R-13's vessel is param-driven rather than id-driven: its fan carries a
 * `swirl` and no speed, so it stirs what it cannot spread.
 */

import { burnAt, punchAt, shapeAt, shapeOf, unrestAt, type BeatShape } from './arc.js';
import { feedLeft, hushed, reportOf } from './perform.js';
import { createFanTerm } from '../field/fan.js';
import { fingerStart } from '../field/fingers.js';
import { MOUTH } from '../volume/emitter.js';
import { mulberry32 } from '../rng.js';
import { clamp } from '../../utils/geometry.js';
import type { Cell, CellConstraint, CellContext, CellReport } from './cell.js';
import type { Track, Vec3 } from '../../types.js';

/** A sheet spreads from the seal itself. */
const SEAL_ORIGIN: Vec3 = { x: 0, y: 0, z: 0 };

/** How much of the sheet is fed, and how firmly it holds what runs in it. */
const PRESENCE: BeatShape = {
	charge: () => 0,
	strike: (t) => 0.55 + 0.45 * t,
	body: () => 1,
	release: (t) => 1 - 0.5 * t,
	afterglow: (t) => 0.5 * (1 - t)
};

/** How high the lip rears. R-07 caps the climb; this only says when it peaks. */
const LIP: BeatShape = {
	charge: () => 0,
	strike: (t) => 0.4 + 1.4 * Math.sin(Math.PI * t),
	body: (t) => 1 - 0.35 * t,
	release: (t) => 0.65 - 0.3 * t,
	afterglow: () => 0.3
};

const FAN = {
	/** Seal units the front may reach. Past two ring radii it has left the shot. */
	reach: 2,
	/** Past the drive envelope the sheet still runs, slower. */
	coast: 0.3,
	/** Seal units the pour's ring is wide, and how high its births stand. */
	mouthWidth: 0.35,
	mouthDepth: 0.1,
	/** How unevenly the pour runs by bearing, for a row that does not undulate and one that does. */
	fingers: 0.45,
	fingersLoose: 0.5,
	/** Noise cells per second the tongues change shape at. */
	fingerMorph: 0.55
} as const;

export function createFanCell(track: Track<'fan'>, ctx: CellContext): Cell {
	const params = track.params;
	const { channel } = ctx;
	const lens = Math.max(1, ctx.focus);
	const core = Math.max(0.2, params.core) / lens;
	const ceiling = params.ceiling / lens;
	const fingerSeed = fingerStart(mulberry32(ctx.seed)());
	let spreadUnits = 0;
	let swirlTurns = 0;
	let held: CellConstraint | null = null;
	const tip: Vec3 = { x: 0, y: 0, z: 0 };

	const term = createFanTerm();
	term.core = core;
	// R-29: signs that pull apart along one line pour along it.
	term.squeeze = params.squeeze;
	term.squeezeX = params.squeezeAxis.x;
	term.squeezeY = params.squeezeAxis.y;
	term.ceiling = ceiling;
	term.fingers = Math.min(0.95, FAN.fingers + FAN.fingersLoose * ctx.look.material.undulation);
	ctx.field.add(term);

	const emitter = channel.emitter;
	emitter.mouth = MOUTH.ring;
	emitter.radius = core;
	emitter.width = FAN.mouthWidth;
	emitter.depth = FAN.mouthDepth;
	emitter.throw = 0.9;
	emitter.scatter = 0.35;

	return {
		update(frame) {
			if (hushed(frame, channel)) {
				return;
			}
			const seconds = frame.dtMs / 1000;
			const punch = punchAt(frame);
			const presence = shapeAt(PRESENCE, frame);
			const carry = Math.max(frame.drive, FAN.coast * presence);
			spreadUnits += Math.abs(params.speed) * frame.drive * seconds;
			swirlTurns += (params.swirl * frame.drive * seconds) / (Math.PI * 2);

			// The sheet runs past the ring and then spends itself. Uncapped it walks
			// off the paper and stops being a spell on a seal.
			const outer = Math.min(FAN.reach, core + 0.7 + spreadUnits);
			// R-07: the fan hugs the plane however far it runs, and only its lip
			// ever leaves the paper.
			const lift = Math.min(params.rise * shapeAt(LIP, frame), ceiling);
			term.speed = Math.abs(params.speed) * lens * carry * (1 + 0.8 * punch);
			term.swirl = params.swirl * carry;
			term.outer = outer;
			term.rise = lift * 2;
			term.fingerPhase = fingerSeed + (FAN.fingerMorph * frame.tMs) / 1000;
			term.strength = presence;

			emitter.punch = punch;
			emitter.unrest = unrestAt(frame);
			emitter.burn = burnAt(frame);
			emitter.drain = frame.beat === 'afterglow' ? frame.beatT : 0;
			// It thins as it runs: the same mass over a widening ring.
			const thinning = 1 - 0.5 * clamp(spreadUnits / FAN.reach);
			emitter.rate =
				Math.min(
					0.55,
					(shapeOf(frame.emission, track.emission.gain) * presence + 0.4 * punch) * thinning
				) * feedLeft(held);
			tip.x = outer;
			tip.z = lift;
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
					outer: term.outer,
					lift: tip.z,
					spread: spreadUnits,
					stir: swirlTurns
				}
			);
		},
		dispose() {
			term.strength = 0;
			channel.reset();
		}
	};
}
