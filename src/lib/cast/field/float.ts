/**
 * @file The float term: R-26's suspension. Matter over the seal weighs
 * nothing, and it hangs in the air as bodies of its own.
 *
 * A float sign is non-directional and grips nothing, so this is the opposite
 * of a levitation pair's one held ball. Everything in the air over the seal
 * weighs nothing. That air is cut into rooms, and some rooms gather a body.
 * Matter in a room that gathers none drifts to a body next door, so the
 * suspension is bodies with clear air between them and never a haze. Which
 * rooms gather, and where in each, is noise: a scatter with no row or column
 * to it. The paper under the lowest room is kept clear, so what appears on it
 * is lifted and nothing is left lying. The whole suspension turns slowly and
 * every body in it bobs on its own beat, so nothing in it stands still.
 */

import { bear, joinHold, type FieldSample, type FieldTerm } from './field.js';
import { draw3, smooth01 } from '../volume/noise.js';

export interface FloatTerm extends FieldTerm {
	/** Seal units from the seal axis, and above the paper, the suspension fills. */
	radius: number;
	height: number;
	/** Radians the suspension has turned, and seconds on its clock. The cell writes both. */
	turned: number;
	clockS: number;
	/** Radians per second it turns at. */
	turn: number;
	/** 0..1, the drive this step. */
	strength: number;
}

const FLOAT_TUNING = {
	/** Seal units across a room. */
	room: 0.7,
	/** Share of the rooms that gather a body. */
	filled: 0.42,
	/** Share of a room a body may sit off its middle by. */
	offCentre: 0.5,
	/** Seal units of clear air kept between the paper and the lowest room. */
	under: 0.3,
	/** Per second: how fast a room gathers what is in it. */
	gathers: 4,
	/** Seal units per second the gathering never exceeds. */
	paceCap: 1.3,
	/** Seal units a body bobs, and how fast in radians per second. */
	bob: 0.07,
	bobRate: 1.5,
	/** Seal units over which the suspension ends at its side and its top. */
	edgeSoft: 0.3,
	holds: 0.7,
	keeps: 0.86,
	/** Share of its churn a gathered body quiets, and the size it does so within. */
	calms: 0.7,
	bodySize: 0.2
} as const;

/** A number in 0..1 that is one room's own, and a different one for each `salt`. */
function roomDraw(ix: number, iy: number, iz: number, salt: number): number {
	return draw3(ix + salt * 0.37, iy - salt * 0.61, iz + salt * 0.83);
}

/** The six rooms that share a wall with one. */
const NEXT_DOOR = [
	[1, 0, 0],
	[-1, 0, 0],
	[0, 1, 0],
	[0, -1, 0],
	[0, 0, 1],
	[0, 0, -1]
] as const;

/** Where the room last asked about hangs its body, in the suspension's own frame. */
const spot = { x: 0, y: 0, z: 0, ix: 0, iy: 0, iz: 0 };

/**
 * Whether a room gathers a body, with where into `spot`. A room whose body
 * would hang outside the suspension gathers none, so nothing is drawn to an
 * edge that would only drop it.
 */
function gathers(term: FloatTerm, ix: number, iy: number, iz: number): boolean {
	if (iz < 0 || roomDraw(ix, iy, iz, 0) >= FLOAT_TUNING.filled) return false;
	const { room, offCentre: off } = FLOAT_TUNING;
	const x = (ix + 0.5 + off * (roomDraw(ix, iy, iz, 1) - 0.5)) * room;
	const y = (iy + 0.5 + off * (roomDraw(ix, iy, iz, 2) - 0.5)) * room;
	const z = (iz + 0.5 + off * (roomDraw(ix, iy, iz, 3) - 0.5)) * room;
	if (Math.hypot(x, y) > term.radius || z + FLOAT_TUNING.under > term.height) return false;
	spot.x = x;
	spot.y = y;
	spot.z = z;
	spot.ix = ix;
	spot.iy = iy;
	spot.iz = iz;
	return true;
}

/**
 * The body a place in the suspension belongs to, into `spot`: its own room's,
 * or the nearest one next door. False where no room in reach gathers.
 */
function bodyFor(term: FloatTerm, fx: number, fy: number, fz: number): boolean {
	const room = FLOAT_TUNING.room;
	const ix = Math.floor(fx / room);
	const iy = Math.floor(fy / room);
	const iz = Math.floor(fz / room);
	if (gathers(term, ix, iy, iz)) return true;
	let nearest = Infinity;
	let x = 0;
	let y = 0;
	let z = 0;
	let jx = 0;
	let jy = 0;
	let jz = 0;
	for (const [dx, dy, dz] of NEXT_DOOR) {
		if (!gathers(term, ix + dx, iy + dy, iz + dz)) continue;
		const away = Math.hypot(spot.x - fx, spot.y - fy, spot.z - fz);
		if (away >= nearest) continue;
		nearest = away;
		x = spot.x;
		y = spot.y;
		z = spot.z;
		jx = spot.ix;
		jy = spot.iy;
		jz = spot.iz;
	}
	if (nearest === Infinity) return false;
	spot.x = x;
	spot.y = y;
	spot.z = z;
	spot.ix = jx;
	spot.iy = jy;
	spot.iz = jz;
	return true;
}

export function createFloatTerm(): FloatTerm {
	return {
		group: 'own',
		radius: 1,
		height: 1.9,
		turned: 0,
		clockS: 0,
		turn: 0.2,
		strength: 0,
		add(sample: FieldSample): void {
			if (this.strength <= 0) return;
			const rho = Math.hypot(sample.x, sample.y);
			const inside =
				this.strength *
				(1 - smooth01((rho - this.radius) / FLOAT_TUNING.edgeSoft)) *
				(1 - smooth01((sample.z - this.height) / FLOAT_TUNING.edgeSoft));
			if (inside <= 0) return;
			// Everything in the suspension weighs nothing, gathered or not.
			bear(sample, inside);
			const fz = sample.z - FLOAT_TUNING.under;
			if (fz < 0) {
				sample.ux -= this.turn * sample.y * inside;
				sample.uy += this.turn * sample.x * inside;
				sample.uz += FLOAT_TUNING.paceCap * inside;
				joinHold(sample, FLOAT_TUNING.holds * inside, inside);
				return;
			}
			// The rooms turn with the suspension, so they are found in its own frame.
			const cos = Math.cos(this.turned);
			const sin = Math.sin(this.turned);
			const fx = sample.x * cos + sample.y * sin;
			const fy = sample.y * cos - sample.x * sin;
			if (!bodyFor(this, fx, fy, fz)) return;
			const bob =
				FLOAT_TUNING.bob *
				Math.sin(
					this.clockS * FLOAT_TUNING.bobRate + roomDraw(spot.ix, spot.iy, spot.iz, 4) * Math.PI * 2
				);
			const tx = spot.x - fx;
			const ty = spot.y - fy;
			const tz = spot.z + bob - fz;
			const gap = Math.hypot(tx, ty, tz);
			const pace = Math.min(FLOAT_TUNING.paceCap, gap * FLOAT_TUNING.gathers) / (gap || 1);
			const near = 1 - smooth01(gap / FLOAT_TUNING.bodySize);
			sample.ux += (tx * pace * cos - ty * pace * sin - this.turn * sample.y) * inside;
			sample.uy += (ty * pace * cos + tx * pace * sin + this.turn * sample.x) * inside;
			sample.uz += tz * pace * inside;
			joinHold(sample, FLOAT_TUNING.holds * inside, inside);
			sample.keep = Math.max(sample.keep, FLOAT_TUNING.keeps * inside * near);
			sample.calm = Math.max(sample.calm, FLOAT_TUNING.calms * inside * near);
		}
	};
}
