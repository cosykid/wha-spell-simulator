/**
 * @file The habit: the shape a row's matter gives the path it is sent along.
 *
 * The cast's flow says where matter goes, and until now every row went there
 * the same way, so a column of light was a column of fire in another color.
 * A habit bends the path itself. Light runs it as a jagged bolt that forks and
 * is struck again, water as one rope that snakes, wind as ribbons that dart
 * round each other. It moves matter across its own motion and never along it,
 * so a habit changes what a form looks like and never how far it reaches.
 *
 * It is a place and not a push: each tracer stands off its path by an offset
 * that depends on how far it has travelled, which strand it rides and the
 * time. That is why a bolt can jump when it is struck again, which no force
 * could do in one step.
 *
 * @example
 * habitOffset(HABIT.light!, strandOf(seat, HABIT.light!), travelled, tSec, seed, out);
 */

import { smooth01 } from './noise.js';
import type { VolumeElement } from './elements.js';

export interface HabitSpec {
	/** Strands a body runs in, and the share of its matter the first of them carries. */
	strands: number;
	trunk: number;
	/** Seal units a path stands off the line it was sent along. */
	sway: number;
	/** Seal units of travel between two turns, and how sharp a turn is: 0 a curve, 1 a corner. */
	stride: number;
	kink: number;
	/** Seconds a shape stands before it is struck again. Zero is never. */
	strobeS: number;
	/** Seal units per second the shape runs along the path. A snake's body travels. */
	travel: number;
	/** Seal units of travel over which a path leaves its mouth before it may stand off. */
	anchor: number;
	/** Seal units a strand other than the trunk wanders by on its own. */
	strandSway: number;
	/**
	 * Seal units sideways per unit travelled a branch leaves the trunk at, and
	 * the stretch of travel inside which each branch forks off.
	 */
	branchSlope: number;
	forkFrom: number;
	forkTo: number;
}

/**
 * Null is a row with no habit: its matter goes where it is sent. The rows
 * that set grow spikes instead (`spikes.ts`).
 */
export const HABIT: Record<VolumeElement, HabitSpec | null> = {
	// Tongues. A flame leaves its foot as one body and parts into a few that
	// lean off it and lick, each on its own way and faster than the fire climbs.
	fire: {
		strands: 4,
		trunk: 0.4,
		sway: 0.1,
		stride: 0.5,
		kink: 0,
		strobeS: 0,
		travel: 2.4,
		anchor: 0.25,
		strandSway: 0.2,
		branchSlope: 0.28,
		forkFrom: 0.25,
		forkTo: 0.9
	},
	// One rope, and the rope snakes. The bends run up it faster than the water
	// does, so a column of it is a serpent rearing and never a fountain twice.
	water: {
		strands: 1,
		trunk: 1,
		sway: 0.34,
		stride: 0.85,
		kink: 0,
		strobeS: 0,
		travel: 1.5,
		anchor: 0.35,
		strandSway: 0,
		branchSlope: 0,
		forkFrom: 0,
		forkTo: 0
	},
	// Ribbons, each on its own way round the others, turning fast.
	wind: {
		strands: 4,
		trunk: 0.25,
		sway: 0.16,
		stride: 0.6,
		kink: 0.2,
		strobeS: 0,
		travel: 2.4,
		anchor: 0.2,
		strandSway: 0.4,
		branchSlope: 0,
		forkFrom: 0,
		forkTo: 0
	},
	earth: null,
	// A bolt. It runs in corners, forks, and is struck again several times a
	// second along a new line.
	light: {
		strands: 5,
		trunk: 0.52,
		sway: 0.22,
		stride: 0.26,
		kink: 1,
		strobeS: 0.12,
		travel: 0,
		anchor: 0.12,
		strandSway: 0.05,
		branchSlope: 0.8,
		forkFrom: 0.3,
		forkTo: 1.3
	},
	crystal: null,
	// Air made rather than moved: two slow coils of it.
	aeroform: {
		strands: 2,
		trunk: 0.5,
		sway: 0.22,
		stride: 1,
		kink: 0,
		strobeS: 0,
		travel: 0.8,
		anchor: 0.3,
		strandSway: 0.3,
		branchSlope: 0,
		forkFrom: 0,
		forkTo: 0
	},
	inert: null
};

/** A number in 0..1 that belongs to four whole numbers. Integer arithmetic, so it is the same everywhere. */
function nodeDraw(node: number, strand: number, strike: number, salt: number): number {
	let h =
		Math.imul(node | 0, 374761393) ^
		Math.imul(strand | 0, 668265263) ^
		Math.imul(strike | 0, 1274126177) ^
		Math.imul(salt | 0, 2246822519);
	h = Math.imul(h ^ (h >>> 13), 3266489917);
	h ^= h >>> 16;
	return (h >>> 0) / 4294967296;
}

/** The strand a seat rides, fixed for the seat: the trunk for its share and the rest split evenly. */
export function strandOf(seat: number, spec: HabitSpec): number {
	const place = (seat * 0.6180339887) % 1;
	if (spec.strands <= 1 || place < spec.trunk) return 0;
	const rest = (place - spec.trunk) / (1 - spec.trunk);
	return 1 + Math.min(spec.strands - 2, Math.floor(rest * (spec.strands - 1)));
}

const AXES = 3;
const wander = [0, 0, 0];

/** A strand's own wandering at one place along it, each axis in -1..1, into `wander`. */
function wanderAt(
	spec: HabitSpec,
	strand: number,
	strike: number,
	along: number,
	salt: number
): void {
	const node = Math.floor(along);
	const part = along - node;
	// A corner keeps the straight run between two turns. A curve eases through them.
	const eased = part + (1 - spec.kink) * (smooth01(part) - part);
	for (let axis = 0; axis < AXES; axis += 1) {
		const from = nodeDraw(node, strand, strike, salt + axis);
		const to = nodeDraw(node + 1, strand, strike, salt + axis);
		wander[axis] = (from + (to - from) * eased) * 2 - 1;
	}
}

/**
 * Where a tracer stands off its path, in seal units, into `out`. `travelled`
 * is how far it has come since its mouth and `seed` is its cast's own.
 */
export function habitOffset(
	spec: HabitSpec,
	strand: number,
	travelled: number,
	tSec: number,
	seed: number,
	out: { x: number; y: number; z: number }
): void {
	const strike = (spec.strobeS > 0 ? Math.floor(tSec / spec.strobeS) : 0) + (seed & 0xffff);
	const along = (travelled - spec.travel * tSec) / spec.stride;
	const freed = smooth01(travelled / spec.anchor);
	wanderAt(spec, 0, strike, along, 0);
	out.x = wander[0] * spec.sway * freed;
	out.y = wander[1] * spec.sway * freed;
	out.z = wander[2] * spec.sway * freed;
	if (strand === 0) return;
	if (spec.strandSway > 0) {
		wanderAt(spec, strand, strike, along, 16);
		out.x += wander[0] * spec.strandSway * freed;
		out.y += wander[1] * spec.strandSway * freed;
		out.z += wander[2] * spec.strandSway * freed;
	}
	if (spec.branchSlope > 0) {
		// A branch rides the trunk as far as its fork and leaves it from there.
		const fork = spec.forkFrom + (spec.forkTo - spec.forkFrom) * nodeDraw(0, strand, strike, 32);
		const past = Math.max(0, travelled - fork) * spec.branchSlope;
		out.x += (nodeDraw(1, strand, strike, 33) * 2 - 1) * past;
		out.y += (nodeDraw(1, strand, strike, 34) * 2 - 1) * past;
		out.z += (nodeDraw(1, strand, strike, 35) * 2 - 1) * past;
	}
}
