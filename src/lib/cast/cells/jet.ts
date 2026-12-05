/**
 * @file The jet cell: R-05's aimed column, and R-11's quiet plume.
 *
 * | beat      | the cell                                                        |
 * | --------- | --------------------------------------------------------------- |
 * | charge    | nothing. R-01 lets only the ambient medium manifest here.        |
 * | strike    | the punch: the tube snaps open wide and births crowd into it.    |
 * | body      | it erupts past its height, settles, and stands on its own push.  |
 * | release   | the feed has stopped. The column falls back down its own axis    |
 * |           | and a ring runs out from its foot over the page (R-37).          |
 * | afterglow | the ring runs on, thinning, and the tube lets go.                |
 *
 * R-11's plume has no collapse. It is too faint to fall: it coasts up and
 * burns out where it rose. A column a grip has caught has none either. R-18
 * gives the coast to the grip, so what it caught hangs there.
 *
 * `axis` is the plan's aim vector, which points where the long sign points and
 * never toward where it sits (R-05), so there is no lean term left to invert.
 *
 * The cell says how far the push lasts and how wide the tube is. How the
 * column looks is the element's answer to that push: fire rides it and tears
 * where it ends, water is thrown by it and falls back around it.
 */

import { burnAt, punchAt, shapeAt, shapeOf, unrestAt, type BeatShape } from './arc.js';
import { COAST, EXTENT, PRESENCE } from './columnBeats.js';
import { feedLeft, hushed, reportOf } from './perform.js';
import { createValveCell } from './valve.js';
import { createJetTerm } from '../field/jet.js';
import { createRingTerm } from '../field/ring.js';
import { MOUTH } from '../volume/emitter.js';
import { smooth01 } from '../volume/noise.js';
import { normalize3 } from '../vec3.js';
import { clamp } from '../../utils/geometry.js';
import type { Cell, CellConstraint, CellContext, CellFrame, CellReport } from './cell.js';
import type { Track, Vec3 } from '../../types.js';

/** How wide the tube is. The hump in the strike is the punch flaring it open. */
const GIRTH: BeatShape = {
	charge: () => 0,
	strike: (t) => 0.45 + 0.55 * t + 0.55 * Math.sin(Math.PI * t),
	body: () => 1,
	release: (t) => 1 + 0.35 * t,
	afterglow: (t) => 1.35 + 0.5 * t
};

interface JetForm {
	length: number;
	girth: number;
	alpha: number;
	/** Emission gain at which the form has its full say in the cast's flow. */
	fullGain: number;
	/** R-37. Whether the form falls and runs out as a ring when it is let go. */
	collapses: boolean;
}

/** R-05: the drawn columns' own beam, rooted in the seal. */
const COLUMN: JetForm = { length: 1, girth: 1, alpha: 1, fullGain: 75, collapses: true };
/** R-11: "manifests nothing" is a look. A quiet plume, and never absent. */
const PLUME: JetForm = { length: 0.55, girth: 0.72, alpha: 0.5, fullGain: 45, collapses: false };

/** R-37. How far a column has given way. It goes at once, so its ring has the release to run in. */
const COLLAPSE: BeatShape = {
	charge: () => 0,
	strike: () => 0,
	body: () => 0,
	release: (t) => smooth01(t / 0.14),
	afterglow: () => 1
};

/** R-37. How strongly the ring that runs out from its foot carries. */
const RING: BeatShape = {
	charge: () => 0,
	strike: () => 0,
	body: () => 0,
	release: (t) => smooth01((t - 0.08) / 0.16),
	afterglow: (t) => 1 - 0.6 * t
};

const FALL = {
	/** Seal units per second a column that has given way is driven down its axis. */
	speed: 3.4,
	/** Seal units per second the ring runs out, and how wide and how high its crest is in footprints. */
	ringSpeed: 2.5,
	ringWide: 0.55,
	ringCrest: 0.42,
	/** Share of a footprint the ring starts out at. */
	ringFrom: 0.6,
	/** How firmly the tube still holds once it has given way, as a share of its full hold. */
	holds: 0.9
} as const;

const SEAL_ORIGIN: Vec3 = { x: 0, y: 0, z: 0 };

/** A column is thrown at its mouth harder than its tube carries it. */
const COLUMN_THROW = 1.35;

/**
 * R-29. Share of a squeezed column's turning that winds it along its length.
 * The rest carries what rides it round, which is what keeps matter in a
 * blade that is both turning and wound.
 */
const WOUND = 0.7;
/** Seal units per second below which a column's rise is not worth winding by. */
const SLOWEST_RISE = 0.6;

export function createJetCell(track: Track<'jet'>, ctx: CellContext): Cell {
	// R-09's exhaust is a valve, not a column. The score names its own tracks.
	if (track.id === 'jet-exhaust') {
		return createValveCell(track, ctx);
	}
	const params = track.params;
	const { channel } = ctx;
	const form = track.id === 'jet-default' ? PLUME : COLUMN;
	const axis = normalize3(params.axis);
	const lens = Math.max(1, ctx.focus);
	const reach = params.reach * 1.15 * form.length;
	// A column has the say its ink paid for. The aim an uneven whirl leaves
	// over is a fraction of a column, so it leans the whirl and never stands
	// beside it as a second body.
	const say = smooth01(track.emission.gain / form.fullGain);
	// R-18: the plan declared this column caught, and what a grip has caught
	// does not give way under it.
	const collapses = form.collapses && !track.capturedBy;
	let held: CellConstraint | null = null;
	let standing = 0;
	let ringRun = 0;
	const tip: Vec3 = { x: 0, y: 0, z: 0 };

	const term = createJetTerm();
	term.axisX = axis.x;
	term.axisY = axis.y;
	term.axisZ = axis.z;
	// The plan's converge drafts the surrounding matter onto the axis.
	term.draft = 0.3 + 0.6 * params.converge;
	// R-29: the layout squeezes the tube, and a squeezed tube that spins is
	// wound back by how far it turns while its matter climbs a seal unit.
	term.squeeze = params.squeeze;
	term.squeezeX = params.squeezeAxis.x;
	term.squeezeY = params.squeezeAxis.y;
	term.twist = (WOUND * params.spin) / Math.max(SLOWEST_RISE, params.speed);
	term.spin = (1 - WOUND) * params.spin;
	ctx.field.add(term);

	const ring = createRingTerm();
	ring.speed = FALL.ringSpeed;
	if (collapses) ctx.field.add(ring);

	const emitter = channel.emitter;
	emitter.mouth = MOUTH.disc;
	emitter.axisX = axis.x;
	emitter.axisY = axis.y;
	emitter.axisZ = axis.z;
	// Quality is form roughness and never magnitude: a sloppier seal throws a
	// more ragged column rather than a weaker one.
	emitter.scatter = 0.15 + 0.45 * (1 - clamp(ctx.quality));
	// The quiet plume runs a thinner body, not a smaller pool: its deposits are
	// lighter, so only its established tracers reach the skin.
	emitter.deposit = Math.sqrt(form.alpha);
	emitter.throw = COLUMN_THROW;
	emitter.squeeze = params.squeeze;
	emitter.squeezeX = params.squeezeAxis.x;
	emitter.squeezeY = params.squeezeAxis.y;

	return {
		update(frame) {
			if (hushed(frame, channel)) {
				return;
			}
			const punch = punchAt(frame);
			const presence = shapeAt(PRESENCE, frame);
			standing = reach * shapeAt(EXTENT, frame);
			tip.x = axis.x * standing;
			tip.y = axis.y * standing;
			tip.z = axis.z * standing;

			term.speed =
				params.speed * lens * say * Math.max(frame.drive, COAST * presence) * (1 + 0.5 * punch);
			term.footprint = params.footprint * form.girth * shapeAt(GIRTH, frame);
			term.reach = standing;
			// R-37: a column that is let go keeps its tube for as long as it takes
			// what is in it down.
			const fallen = collapses ? shapeAt(COLLAPSE, frame) : 0;
			term.fall = FALL.speed * fallen * say;
			term.strength = Math.max(presence, FALL.holds * fallen * (1 - ringShare(frame))) * say;
			if (fallen > 0) {
				ringRun += (FALL.ringSpeed * frame.dtMs) / 1000;
				ring.radius = FALL.ringFrom * params.footprint + ringRun;
				ring.width = FALL.ringWide * params.footprint;
				ring.crest = FALL.ringCrest * params.footprint;
			}
			ring.strength = collapses ? shapeAt(RING, frame) * say : 0;
			if (params.spin !== 0) {
				// The foot turns with the blade it feeds.
				term.turned += (params.spin * frame.dtMs) / 1000;
				const cos = Math.cos(term.turned);
				const sin = Math.sin(term.turned);
				emitter.squeezeX = params.squeezeAxis.x * cos - params.squeezeAxis.y * sin;
				emitter.squeezeY = params.squeezeAxis.y * cos + params.squeezeAxis.x * sin;
			}

			emitter.radius = term.footprint;
			emitter.punch = punch;
			emitter.unrest = unrestAt(frame);
			emitter.burn = burnAt(frame);
			emitter.drain = frame.beat === 'afterglow' ? frame.beatT : 0;
			emitter.rate =
				Math.min(
					0.94,
					shapeOf(frame.emission, track.emission.gain) * presence * form.alpha + 0.55 * punch
				) *
				say *
				feedLeft(held);
		},
		bind(constraint) {
			held = constraint;
		},
		report(): CellReport {
			return reportOf(
				channel,
				emitter.rate,
				SEAL_ORIGIN,
				{ ...tip },
				{
					standing,
					girth: term.footprint,
					squeeze: term.squeeze,
					turned: term.turned,
					fall: term.fall,
					ring: ring.strength > 0 ? ring.radius : 0
				}
			);
		},
		dispose() {
			term.strength = 0;
			ring.strength = 0;
			channel.reset();
		}
	};
}

/** How far through the afterglow a frame is, zero before it. The tube lets go by then. */
function ringShare(frame: CellFrame): number {
	return frame.beat === 'afterglow' ? frame.beatT : 0;
}
