/**
 * @file Two lab presets drawn on one seal. The lab offers every preset as a
 * second ingredient, so any pair of sign sets can be cast together without a
 * preset of its own.
 *
 * The second set is turned as a whole to where it sits furthest from the
 * first, the way a hand would fit more signs into the gaps of a ring. Turning
 * a whole set keeps every sign facing the seal the way it did.
 *
 * @example
 * combineSigns(presetById('column-balanced').signs, presetById('billowing').signs);
 */

import { normalizeAngleDeg } from '../utils/geometry.js';
import type { Recognition } from '../types.js';

const FULL_TURN_DEG = 360;
/** The turns a second set may take. Fine enough to clear any preset's signs. */
const TURN_STEP_DEG = 15;

/** Degrees between two bearings, the short way round. */
function apartDeg(a: number, b: number): number {
	const gap = normalizeAngleDeg(a - b);
	return Math.min(gap, FULL_TURN_DEG - gap);
}

/** One sign carried round the ring by `turnDeg`, still facing the seal as it did. */
export function turnSign(sign: Recognition, turnDeg: number): Recognition {
	if (turnDeg === 0) return sign;
	const facingDeg = normalizeAngleDeg((sign.directedOrientationDeg ?? 0) + turnDeg);
	return {
		...sign,
		candidateId: `${sign.candidateId}+${turnDeg}`,
		angleDeg: normalizeAngleDeg(sign.angleDeg + turnDeg),
		orientationDeg: facingDeg % (FULL_TURN_DEG / 2),
		directedOrientationDeg: facingDeg,
		rotationOffsetDeg: normalizeAngleDeg((sign.rotationOffsetDeg ?? 0) - turnDeg)
	};
}

/** The turn that seats `extra` furthest from every sign of `base`. The smallest wins a tie. */
export function clearestTurnDeg(base: Recognition[], extra: Recognition[]): number {
	if (!base.length || !extra.length) return 0;
	let best = 0;
	let clearance = -1;
	for (let turn = 0; turn < FULL_TURN_DEG; turn += TURN_STEP_DEG) {
		let nearest = Infinity;
		for (const added of extra) {
			for (const seated of base) {
				nearest = Math.min(nearest, apartDeg(added.angleDeg + turn, seated.angleDeg));
			}
		}
		if (nearest > clearance) {
			clearance = nearest;
			best = turn;
		}
	}
	return best;
}

/** Both sets on one ring, the second turned clear of the first. */
export function combineSigns(base: Recognition[], extra: Recognition[]): Recognition[] {
	const turn = clearestTurnDeg(base, extra);
	return [...base, ...extra.map((sign) => turnSign(sign, turn))];
}
