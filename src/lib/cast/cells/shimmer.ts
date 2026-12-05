/**
 * @file The shimmer cell: R-10's thin ambient medium, and the only cell R-01
 * gives the charge beat to.
 *
 * | beat      | the medium                                                    |
 * | --------- | ------------------------------------------------------------- |
 * | charge    | draws inward onto the ring, gathering. Its own beat.           |
 * | strike    | thinned and dimmed as the spell takes over.                    |
 * | body      | gathered and breathing, well under everything the seal makes.  |
 * | release   | drifting and thinning.                                         |
 * | afterglow | returning to where it was before the cast, then gone.          |
 *
 * There is no charge gate here and there must not be: the charge is this cell's
 * beat, and R-01 makes it content rather than dead time.
 *
 * In the volume vocabulary the medium is **washes, never body**: its deposit
 * weight is zero, so it can never merge into the manifestation it surrounds,
 * and the stage draws its tracers as a few large, faint granulated washes
 * (`volume/ambient.ts`). Pigment, not light, and it may never dominate a frame.
 *
 * Its term is the world's own weather, so anything else ambient feels it too.
 * A pull on the same seal draws these washes in with everything it gathers,
 * which is section 7's medium streaming to the seal.
 */

import { burnAt, shapeAt, shapeOf, type BeatShape } from './arc.js';
import { reportOf } from './perform.js';
import { createMediumTerm } from '../field/medium.js';
import { MOUTH } from '../volume/emitter.js';
import { clamp } from '../../utils/geometry.js';
import type { Cell, CellContext, CellReport } from './cell.js';
import type { Track, Vec3 } from '../../types.js';

/** The world has no root of its own; it is measured against the seal. */
const SEAL_ORIGIN: Vec3 = { x: 0, y: 0, z: 0 };

/** How hard the medium is drawing inward. The charge is where it gathers. */
const INHALE: BeatShape = {
	charge: (t) => t * t,
	strike: (t) => 1 - 0.45 * t,
	body: () => 0.55,
	release: (t) => 0.55 - 0.3 * t,
	afterglow: (t) => 0.25 * (1 - t)
};

/** How much of the medium is in the air. */
const PRESENCE: BeatShape = {
	charge: (t) => 0.35 + 0.65 * t,
	strike: (t) => 1 - 0.66 * t,
	body: () => 0.34,
	release: (t) => 0.34 - 0.14 * t,
	afterglow: (t) => 0.2 * (1 - t)
};

/**
 * The loudest the medium may ever paint, and a law rather than an intention: a
 * world that reads as brightly as the manifestation it surrounds has stopped
 * being the background of the shot. The wash alpha in `volume/tuning.ts` is
 * sized against it.
 */
const CAP = 0.1;

/** The ring the medium gathers onto, and the annulus it is seeded through. */
const MEDIUM = { ring: 0.95, inner: 0.5, span: 1.1 } as const;

export function createShimmerCell(track: Track<'shimmer'>, ctx: CellContext): Cell {
	const params = track.params;
	const { channel } = ctx;
	// A sloppier seal stirs a slacker medium. Form roughness, never strength.
	const density = clamp(ctx.look.material.garnishDensity) * clamp(ctx.quality);
	let inhale = 0;
	const tip: Vec3 = { x: 0, y: 0, z: params.ceiling };

	const term = createMediumTerm();
	term.ring = MEDIUM.ring;
	term.ceiling = params.ceiling;
	term.wander = params.wander * 0.8;
	ctx.field.add(term);

	const emitter = channel.emitter;
	emitter.mouth = MOUTH.medium;
	emitter.radius = MEDIUM.inner;
	emitter.width = MEDIUM.span;
	emitter.depth = 0.45 * params.ceiling;
	emitter.throw = 0.4;
	emitter.scatter = 0.5;
	// Washes only: the medium never deposits into the body it surrounds.
	emitter.deposit = 0;

	return {
		update(frame) {
			inhale = shapeAt(INHALE, frame);
			const presence = shapeAt(PRESENCE, frame);
			term.draw = params.drift * inhale;
			term.strength = 1;

			emitter.burn = burnAt(frame);
			emitter.drain = frame.beat === 'afterglow' ? frame.beatT : 0;
			emitter.rate =
				0.7 * shapeOf(frame.emission, track.emission.gain) * presence * (0.5 + 0.5 * density);
		},
		report(): CellReport {
			// Loudness is what the medium paints, not how many motes it runs: the
			// washes are laid at a fraction of the substrate's own opacity.
			return reportOf(
				channel,
				emitter.rate * 0.25,
				SEAL_ORIGIN,
				{ ...tip },
				{
					inhale,
					presence: emitter.rate,
					cap: CAP
				}
			);
		},
		dispose() {
			term.strength = 0;
			channel.reset();
		}
	};
}
