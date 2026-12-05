/**
 * @file The valve cell: R-09's region exhaust, the one track a seal's chevrons
 * raise.
 *
 * | beat      | the cell                                                         |
 * | --------- | ---------------------------------------------------------------- |
 * | charge    | nothing. R-01 lets only the ambient medium manifest here.         |
 * | strike    | the opening blows, and the gate bends the strike along it.        |
 * | body      | the exhaust runs the way its aperture gives it.                   |
 * | release   | the feed has stopped. The gate still steers what is in flight.    |
 * | afterglow | it lets go.                                                       |
 *
 * A region is a valve and never an engine (ground truth section 5), so this
 * cell owns no shape. The aperture decides where its matter is born and which
 * way each point of it exhausts, which is why one cell is a rising curtain on
 * a rim pinch, an outward fan on a moat, a needle on crossed chevrons and a
 * sheet along the paper on a lateral gate.
 *
 * It gates the ambient flow too. Section 7 rules that a region gates the
 * field and never the matter, so a pull on the same seal inhales through the
 * same opening.
 */

import { burnAt, punchAt, shapeAt, shapeOf, unrestAt } from './arc.js';
import { COAST, EXTENT, PRESENCE } from './columnBeats.js';
import { feedLeft, hushed, reportOf } from './perform.js';
import { createValveTerm } from '../field/valve.js';
import { MOUTH } from '../volume/emitter.js';
import { PAGE_ROOM } from '../volume/tuning.js';
import type { Cell, CellConstraint, CellContext, CellReport } from './cell.js';
import type { Track, Vec3 } from '../../types.js';

/** How far a valve's push lasts, as a share of a column's reach. A gate is gentler than a jet. */
const REACH_SHARE = 0.72;

/** Seal units of height the opening's births are spread over. */
const MOUTH_DEPTH = 0.1;

/**
 * Share of the exhaust's speed a birth leaves the opening with. An opening
 * spreads its matter over far more paper than a column's foot, so it lifts
 * each part of it less hard and a curtain of a heavy row stays a wall.
 */
const MOUTH_THROW = 0.75;

/** Share of the page's room an exhaust along the paper may run to. */
const PAPER_RUN = 0.9;

/** A point of the opening that emits, and the way it exhausts from there. */
function exhaustOf(aperture: CellContext['aperture'], at: Vec3, heading: Vec3): void {
	const site = { x: aperture.radius * 0.5, y: 0 };
	aperture.place(site, () => 0.5);
	at.x = site.x;
	at.y = site.y;
	aperture.directionAt(site.x, site.y, heading);
}

export function createValveCell(track: Track<'jet'>, ctx: CellContext): Cell {
	const params = track.params;
	const { channel, aperture } = ctx;
	const lens = Math.max(1, ctx.focus);
	const root: Vec3 = { x: aperture.center.x, y: aperture.center.y, z: 0 };
	const from: Vec3 = { x: 0, y: 0, z: 0 };
	const heading: Vec3 = { x: 0, y: 0, z: 1 };
	exhaustOf(aperture, from, heading);
	// An exhaust that leans along the paper has only the paper to run on. Its
	// reach is cut to the room it has, and its speed with it, so a moat fans out
	// gently and stays a ring instead of spraying off the page.
	const lean = Math.hypot(heading.x, heading.y);
	const full = params.reach * 1.15 * REACH_SHARE;
	const room =
		lean > 1e-3 ? Math.max(0.2, PAGE_ROOM * PAPER_RUN - Math.hypot(from.x, from.y)) / lean : full;
	const reach = Math.min(full, room);
	const gentle = reach / full;
	let held: CellConstraint | null = null;
	let standing = 0;
	const tip: Vec3 = { ...root };

	const own = createValveTerm(aperture, 'own');
	const ambient = createValveTerm(aperture, 'ambient');
	own.hardness = ctx.hardness;
	ambient.hardness = ctx.hardness;
	ctx.field.add(own);
	ctx.field.add(ambient);

	const emitter = channel.emitter;
	emitter.mouth = MOUTH.disc;
	// A disc the size of the opening. The aperture moves each birth onto the
	// part of the seal that emits, whatever shape that is.
	emitter.radius = aperture.radius;
	emitter.depth = MOUTH_DEPTH;
	emitter.throw = MOUTH_THROW;

	return {
		update(frame) {
			if (hushed(frame, channel)) {
				return;
			}
			const punch = punchAt(frame);
			const presence = shapeAt(PRESENCE, frame);
			standing = reach * shapeAt(EXTENT, frame);
			tip.x = root.x + heading.x * standing;
			tip.y = root.y + heading.y * standing;
			tip.z = heading.z * standing;

			own.speed =
				params.speed * gentle * lens * Math.max(frame.drive, COAST * presence) * (1 + punch);
			own.reach = standing;
			own.strength = presence;
			// The ambient gate drives nothing. It only steers what a pull moves.
			ambient.strength = presence;

			emitter.punch = punch;
			emitter.unrest = unrestAt(frame);
			emitter.burn = burnAt(frame);
			emitter.drain = frame.beat === 'afterglow' ? frame.beatT : 0;
			emitter.rate =
				Math.min(0.94, shapeOf(frame.emission, track.emission.gain) * presence + 0.55 * punch) *
				feedLeft(held);
		},
		bind(constraint) {
			held = constraint;
		},
		report(): CellReport {
			return reportOf(
				channel,
				emitter.rate,
				{ ...root },
				{ ...tip },
				{
					standing,
					girth: aperture.radius,
					hardness: ctx.hardness
				}
			);
		},
		dispose() {
			own.strength = 0;
			ambient.strength = 0;
			channel.reset();
		}
	};
}
