/**
 * @file The orbit cell: R-43's moons, matter that float bears and collection
 * keeps, going round the seal as separate bodies.
 *
 * | beat      | the cell                                                        |
 * | --------- | --------------------------------------------------------------- |
 * | charge    | nothing. R-01 lets only the ambient medium manifest here.        |
 * | strike    | matter appears all round the ring, already turning.              |
 * | body      | the ring turns, its matter draws into bodies of uneven size, and |
 * |           | the mouth feeds those bodies and leaves the gaps between them.   |
 * | release   | the ring opens and throws its bodies outward. They leave the way |
 * |           | they were going and come down round the seal.                    |
 * | afterglow | what left thins out, in the air or where it fell.                |
 *
 * The mouth is the ring itself, so a heavy row has nowhere to climb to: its
 * matter is born where it is borne.
 */

import { burnAt, shapeAt, shapeOf, unrestAt, type BeatShape } from './arc.js';
import { hushed, reportOf } from './perform.js';
import { beadStart, drawBeads } from '../field/beads.js';
import { createOrbitTerm } from '../field/orbit.js';
import { MOUTH } from '../volume/emitter.js';
import { smooth01 } from '../volume/noise.js';
import { mulberry32 } from '../rng.js';
import type { Cell, CellContext, CellReport } from './cell.js';
import type { Track, Vec3 } from '../../types.js';

/** How firmly the ring holds what is on it. */
const HELD: BeatShape = {
	charge: () => 0,
	strike: (t) => 0.5 + 0.5 * t,
	body: () => 1,
	release: (t) => 1 - smooth01(t / 0.3),
	afterglow: () => 0
};

/** How far its matter has been drawn into bodies. */
const BUNCHED: BeatShape = {
	charge: () => 0,
	strike: () => 0,
	body: (t) => smooth01(t / 0.2),
	release: () => 1,
	afterglow: () => 1
};

/** How hard the ring throws its bodies outward: one push as it opens, and none after. */
const FLUNG: BeatShape = {
	charge: () => 0,
	strike: () => 0,
	body: () => 0,
	release: (t) => (t < 0.3 ? Math.sin((Math.PI * t) / 0.3) : 0),
	afterglow: () => 0
};

/** How much the ring still feeds what it has let go of. */
const PARTING: BeatShape = {
	charge: () => 0,
	strike: () => 0,
	body: () => 0,
	release: (t) => smooth01(t / 0.3),
	afterglow: (t) => 1 - t
};

const ORBIT = {
	/** Emission gain at which the ring has its full say in the cast's flow. */
	fullGain: 60,
	/** Share of its row's feed a ring draws. Its bodies are kept, so little fills them. */
	feed: 0.55,
	/** Share of its seats the bodies fill. The mouth closes toward it, so a row that lasts cannot overfill them. */
	fills: 0.45,
	/** The ring's mouth, in bodies across and through. */
	mouthWide: 1.3,
	mouthDeep: 1,
	/** A body lasts, so it lives this many of its row's lives. */
	lifeMul: 1.6,
	scatter: 0.25,
	/** Share of its element's unrest a body shows. */
	unrest: 0.3,
	/** How far births crowd onto the bearings the bodies gather at, once they have gathered. */
	streak: 0.98,
	/** Seal units per second squared the ring throws its bodies outward at as it opens. */
	fling: 11
} as const;

export function createOrbitCell(track: Track<'orbit'>, ctx: CellContext): Cell {
	const params = track.params;
	const { channel } = ctx;
	const say = smooth01(track.emission.gain / ORBIT.fullGain);
	const root: Vec3 = { x: 0, y: 0, z: params.height };
	const tip: Vec3 = { x: params.radius, y: 0, z: params.height };

	const term = createOrbitTerm();
	term.radius = params.radius;
	term.height = params.height;
	term.tube = params.tube;
	term.rate = params.rate;
	const beads = term.beads;
	beads.start = beadStart(mulberry32(ctx.seed)());
	ctx.field.add(term);

	const emitter = channel.emitter;
	emitter.mouth = MOUTH.ring;
	emitter.radius = params.radius;
	emitter.width = ORBIT.mouthWide * params.tube;
	emitter.z = params.height - 0.5 * ORBIT.mouthDeep * params.tube;
	emitter.depth = ORBIT.mouthDeep * params.tube;
	// A birth leaves at the ring's own pace, whatever its row's launch is.
	emitter.throw = 1 / channel.launch;
	emitter.scatter = ORBIT.scatter;
	emitter.lifeMul = ORBIT.lifeMul;
	emitter.beads = beads;

	return {
		update(frame) {
			if (hushed(frame, channel)) {
				return;
			}
			const held = shapeAt(HELD, frame);
			beads.turned += (params.rate * frame.dtMs) / 1000;
			drawBeads(beads, frame.tMs / 1000);
			term.bunched = shapeAt(BUNCHED, frame);
			term.fling = ORBIT.fling * shapeAt(FLUNG, frame) * say;
			term.parting = shapeAt(PARTING, frame) * say;
			term.strength = held * say;
			tip.x = Math.cos(beads.turned) * params.radius;
			tip.y = Math.sin(beads.turned) * params.radius;

			// The strike feeds all round the ring. After it the mouth feeds the bodies.
			emitter.streak = ORBIT.streak * term.bunched;

			emitter.unrest = ORBIT.unrest * unrestAt(frame);
			emitter.burn = burnAt(frame);
			emitter.drain = frame.beat === 'afterglow' ? frame.beatT : 0;
			const room = Math.max(0, 1 - channel.live / (ORBIT.fills * channel.parcels));
			emitter.rate =
				ORBIT.feed *
				Math.min(0.94, shapeOf(frame.emission, track.emission.gain) * held) *
				say *
				room;
		},
		report(): CellReport {
			return reportOf(
				channel,
				emitter.rate,
				{ ...root },
				{ ...tip },
				{
					held: term.strength,
					bunched: term.bunched,
					turned: beads.turned,
					fling: term.fling
				}
			);
		},
		dispose() {
			term.strength = 0;
			term.fling = 0;
			term.parting = 0;
			channel.reset();
		}
	};
}
