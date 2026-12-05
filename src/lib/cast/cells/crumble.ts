/**
 * @file The crumble cell: R-27's crush. A lump is formed on the seal, lifted,
 * squeezed, broken to grains and let fall, and then another is formed.
 *
 * | beat      | the cell                                                        |
 * | --------- | --------------------------------------------------------------- |
 * | charge    | nothing. R-01 lets only the ambient medium manifest here.        |
 * | strike    | the first lump forms on the seal.                                |
 * | body      | the cycle: formed, lifted, squeezed, broken, fallen, and again.  |
 * | release   | the lump in the air is broken, and nothing is formed after it.   |
 * | afterglow | the grains lie where they fell and dry out.                      |
 *
 * The body beat stretches (R-02), so the cycle runs on the cell's own clock
 * and a longer cast breaks more lumps instead of breaking one more slowly.
 * Drawn inverted the sign reforms: one lump is formed and lifted, and it is
 * never broken.
 *
 * The lump is formed where its matter is born and lifted from there, because
 * a heavy row cannot climb to a lump that waits for it in the air.
 */

import { burnAt, shapeOf, unrestAt } from './arc.js';
import { hushed, reportOf } from './perform.js';
import { createCrumbleTerm } from '../field/crumble.js';
import { MOUTH } from '../volume/emitter.js';
import { smooth01 } from '../volume/noise.js';
import type { Cell, CellContext, CellFrame, CellReport } from './cell.js';
import type { Track, Vec3 } from '../../types.js';

const CRUMBLE = {
	/** Emission gain at which the lump has its full say in the cast's flow. */
	fullGain: 85,
	/** Shares of the cycle at which the raise ends, the squeeze ends and the break ends. */
	raised: 0.5,
	squeezed: 0.6,
	broken: 0.7,
	/** Share of the cycle a lump is fed for, and the shares between which it is lifted. */
	fed: 0.2,
	liftFrom: 0.16,
	liftTo: 0.46,
	/** Lump sizes above the paper a lump stands while it forms. */
	formed: 0.95,
	/** Share of its size a squeeze takes off the lump. */
	squeeze: 0.4,
	/** Share of the release beat the last break takes. */
	lastBreak: 0.18,
	/** The mouth, in lump sizes: across, and the height its births fill. */
	mouthAcross: 0.8,
	mouthDepth: 1.5,
	/** Seal units off the paper the lowest birth stands. */
	clear: 0.06,
	lifeMul: 1.6,
	scatter: 0.35,
	/** Share of its element's unrest a lump shows. Something being crushed is held still. */
	unrest: 0.2
} as const;

/** What the cycle asks of the term at one moment. */
interface Stage {
	raise: number;
	shatter: number;
	fall: number;
	/** Share of its full size the lump is drawn to. */
	size: number;
	/** 0..1, how much of its feed the lump is taking. */
	feed: number;
	/** 0..1 of the way from where it formed to its full height, and how fast that grows per cycle. */
	lifted: number;
	lifting: number;
}

const SEAL_ORIGIN: Vec3 = { x: 0, y: 0, z: 0 };

/** Where the crush cycle stands `phase` of the way through, 0..1. */
function crushStage(phase: number, out: Stage): void {
	out.raise = phase < CRUMBLE.squeezed ? 1 : 0;
	out.size =
		1 - CRUMBLE.squeeze * smooth01((phase - CRUMBLE.raised) / (CRUMBLE.squeezed - CRUMBLE.raised));
	out.shatter =
		phase >= CRUMBLE.squeezed && phase < CRUMBLE.broken
			? 1 - (phase - CRUMBLE.squeezed) / (CRUMBLE.broken - CRUMBLE.squeezed)
			: 0;
	out.fall = phase >= CRUMBLE.squeezed ? 1 : 0;
	out.feed = phase < CRUMBLE.fed ? 1 : 0;
	const lift = (phase - CRUMBLE.liftFrom) / (CRUMBLE.liftTo - CRUMBLE.liftFrom);
	out.lifted = smooth01(lift);
	// The slope of that smoothstep, so the term can carry at the lump's speed.
	out.lifting =
		lift > 0 && lift < 1 ? (6 * lift * (1 - lift)) / (CRUMBLE.liftTo - CRUMBLE.liftFrom) : 0;
}

export function createCrumbleCell(track: Track<'crumble'>, ctx: CellContext): Cell {
	const params = track.params;
	const { channel } = ctx;
	const say = smooth01(track.emission.gain / CRUMBLE.fullGain);
	const stage: Stage = { raise: 0, shatter: 0, fall: 0, size: 1, feed: 0, lifted: 0, lifting: 0 };
	const tip: Vec3 = { x: 0, y: 0, z: params.height };
	const formedZ = CRUMBLE.clear + CRUMBLE.formed * params.size;
	const climb = Math.max(0, params.height - formedZ);
	let clockMs = 0;
	let breaks = 0;

	const term = createCrumbleTerm();
	term.z = formedZ;
	term.wholeSize = params.size;
	term.throwSpeed = params.shatter;
	ctx.field.add(term);

	const emitter = channel.emitter;
	emitter.mouth = MOUTH.disc;
	emitter.z = CRUMBLE.clear;
	emitter.depth = CRUMBLE.mouthDepth * params.size;
	emitter.radius = (CRUMBLE.mouthAcross * params.size) / channel.mouth;
	emitter.scatter = CRUMBLE.scatter;
	emitter.lifeMul = CRUMBLE.lifeMul;

	/** Where the cell stands this step, by its beat and its own cycle. */
	function stageAt(frame: CellFrame): void {
		stage.feed = stage.lifting = 0;
		if (frame.beat === 'afterglow') {
			stage.raise = stage.shatter = 0;
			stage.fall = 1;
			return;
		}
		if (params.reform) {
			// One lump, formed and lifted and never broken. It is let go with
			// everything else.
			if (frame.beat !== 'release') clockMs += frame.dtMs;
			crushStage(Math.min(CRUMBLE.raised, clockMs / params.periodMs), stage);
			stage.raise = frame.beat === 'release' ? 1 - frame.beatT : 1;
			stage.shatter = stage.fall = 0;
			if (frame.beat === 'release') stage.feed = stage.lifting = 0;
			return;
		}
		if (frame.beat === 'release') {
			stage.raise = 0;
			stage.shatter = Math.max(0, 1 - frame.beatT / CRUMBLE.lastBreak);
			stage.fall = 1;
			return;
		}
		clockMs += frame.dtMs;
		breaks = Math.floor(clockMs / params.periodMs);
		crushStage((clockMs % params.periodMs) / params.periodMs, stage);
	}

	return {
		update(frame) {
			if (hushed(frame, channel)) {
				return;
			}
			stageAt(frame);
			term.raise = stage.raise * say;
			term.shatter = stage.shatter * say;
			term.fall = stage.fall;
			term.size = params.size * stage.size;
			term.breakPhase = breaks;
			term.z = formedZ + climb * stage.lifted;
			term.rising = (climb * stage.lifting * 1000) / params.periodMs;

			emitter.unrest = CRUMBLE.unrest * unrestAt(frame);
			emitter.burn = burnAt(frame);
			emitter.drain = frame.beat === 'afterglow' ? frame.beatT : 0;
			// A lump is fed while it forms and then lifts whole. Grains are what
			// there already was.
			emitter.rate =
				Math.min(0.94, shapeOf(frame.emission, track.emission.gain)) * stage.feed * say;
		},
		report(): CellReport {
			return reportOf(
				channel,
				emitter.rate,
				SEAL_ORIGIN,
				{ ...tip },
				{
					raise: term.raise,
					shatter: term.shatter,
					fall: term.fall,
					breaks
				}
			);
		},
		dispose() {
			term.raise = term.shatter = term.fall = 0;
			channel.reset();
		}
	};
}
