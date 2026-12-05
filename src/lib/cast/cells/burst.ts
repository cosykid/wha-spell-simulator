/**
 * @file The burst cell: R-01's strike, made visible. One impulse thrown off the
 * seal, and nothing else.
 *
 * | beat      | the cell                                                     |
 * | --------- | ------------------------------------------------------------ |
 * | charge    | nothing. R-01 lets only the ambient medium manifest here.     |
 * | strike    | the whole spend: a violent fan born across the seal.          |
 * | body      | what is left coasts out and burns; its splash dries in place. |
 * | release   | a thinning residue where the front passed.                    |
 * | afterglow | gone, with the front's own reach still recorded.              |
 *
 * It is brief on purpose. The score confines its emission to one hump inside the
 * strike (R-01 gives that beat "the impulse: burst ring"), so a burst that were
 * still arriving at the body would be a slug rather than a shock.
 *
 * It needs no steering. Ground truth section 3 bends the burst along the
 * column aggregate so a driven seal makes one steered flow, and here that is
 * simply true: the strike and the column are terms of one flow, and matter
 * born in both is thrown by both.
 */

import { burnAt, punchAt, shapeAt, shapeOf, type BeatShape } from './arc.js';
import { feedLeft, hushed, reportOf } from './perform.js';
import { createBurstTerm } from '../field/burst.js';
import { fingerStart } from '../field/fingers.js';
import { MOUTH } from '../volume/emitter.js';
import { mulberry32 } from '../rng.js';
import { clamp } from '../../utils/geometry.js';
import type { Cell, CellConstraint, CellContext, CellReport } from './cell.js';
import type { Track, Vec3 } from '../../types.js';

/** The strike is thrown off the aperture itself, so its form is rooted there. */
const SEAL_ORIGIN: Vec3 = { x: 0, y: 0, z: 0 };

/** What is still in the air. The strike is everything and the rest is residue. */
const PRESENCE: BeatShape = {
	charge: () => 0,
	strike: (t) => 0.4 + 0.6 * Math.sin(Math.PI * Math.min(1, t * 1.35)),
	body: (t) => 0.34 * (1 - t) ** 2,
	release: (t) => 0.09 * (1 - t) ** 1.5,
	// A residue where the front passed, thinning to nothing. The score confines
	// the burst's emission to the strike, so what shows here is the cell's own
	// decay rather than anything the envelope reaches into (R-02).
	afterglow: (t) => 0.03 * (1 - t)
};

/** How much of the drive a spent shock still carries. A wave does not stop dead. */
const COAST = 0.22;

/** The short fuse: the impulse burns out where it stands, whatever the element. */
const SHOCK_LIFE = 0.4;

/** How widely the strike's launch speeds spread, so no coherent front survives. */
const SHOCK_SCATTER = 0.8;

/** How ragged the shock is by bearing. Its spikes stand where they first stood. */
const SHOCK_FINGERS = 0.8;

export function createBurstCell(track: Track<'burst'>, ctx: CellContext): Cell {
	const params = track.params;
	const { channel } = ctx;
	const lens = Math.max(1, ctx.focus);
	let held: CellConstraint | null = null;
	let frontUnits = 0;
	const tip: Vec3 = { x: 0, y: 0, z: 0 };

	const term = createBurstTerm();
	term.reach = params.reach;
	term.focus = lens;
	term.fingers = SHOCK_FINGERS;
	term.fingerPhase = fingerStart(mulberry32(ctx.seed)());
	ctx.field.add(term);

	const emitter = channel.emitter;
	emitter.mouth = MOUTH.disc;
	emitter.scatter = SHOCK_SCATTER;
	emitter.lifeMul = SHOCK_LIFE;
	emitter.depth = 0.08;

	return {
		update(frame) {
			if (hushed(frame, channel)) {
				return;
			}
			const punch = punchAt(frame);
			const presence = shapeAt(PRESENCE, frame);
			// Weight is felt twice: it leans into the strike and then drags with
			// distance, so a heavy element's shock is slower and shorter.
			const material = ctx.look.material;
			const attack = frame.beat === 'strike' ? 1 - material.weight * 0.4 * (1 - frame.beatT) : 1;
			const drag = 1 / (1 + material.weight * 0.32 * frontUnits);
			const carry = Math.max(frame.drive, COAST * presence) * attack * drag;
			frontUnits += params.speed * carry * (frame.dtMs / 1000);

			term.speed = params.speed * lens * carry * (0.6 + 1.4 * punch);
			term.strength = clamp(presence);

			emitter.radius = 0.34 + frontUnits * 0.62;
			emitter.throw = 1 + 1.4 * punch;
			emitter.punch = Math.max(punch, frame.beat === 'strike' ? 0.35 : 0);
			emitter.burn = burnAt(frame) * 1.4;
			// An impulse leaves no standing puddle: what the splash lands, the
			// paper drinks through the body. Left to the element's own pool
			// clock, the scattered drops ride the pool spread to its edge and
			// stand the whole cast as a ring of countable beads.
			emitter.drain =
				frame.beat === 'strike' ? 0 : frame.beat === 'body' ? 0.3 + 0.7 * frame.beatT : 1;
			emitter.rate =
				Math.min(0.94, shapeOf(frame.emission, track.emission.gain) * presence + 0.7 * punch) *
				feedLeft(held);
			// The fan lifts a little as it spreads, so it is a wave and not a decal.
			tip.z = Math.min(params.rise * frontUnits * 0.06, 0.14);
			tip.x = frontUnits;
		},
		bind(constraint) {
			held = constraint;
		},
		report(): CellReport {
			return reportOf(channel, clamp(emitter.rate), SEAL_ORIGIN, { ...tip }, { front: frontUnits });
		},
		dispose() {
			term.strength = 0;
			channel.reset();
		}
	};
}
