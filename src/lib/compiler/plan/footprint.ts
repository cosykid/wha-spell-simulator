/**
 * @file R-29: the shape the column family's ink presses its body into.
 *
 * R-05 folds a family to four numbers, which is what makes three columns one
 * beam three times as strong. It also throws the arrangement away, so every
 * layout raised the same round column. This keeps one more thing: the second
 * moment of the facings. Signs squeeze the body along the line they push on.
 * Two columns driven at each other meet in a sheet across that line, the way
 * two opposed jets do, and three spread evenly squeeze from every side and
 * leave it round.
 *
 * It is a moment and never a count. Three signs and four give the same round
 * foot, and no arrangement gives a second body (`docs/animation-flow.md`).
 *
 * @example
 * resolveFootprint(twoOpposedColumns); // { squeeze: 1, axis: { x: 1, y: 0 } }
 */

import { isFacingTrusted } from '../reading/trust.js';
import type { Footprint, SignReading } from '../../types.js';

/** A round foot: nothing squeezes it. */
export const ROUND_FOOTPRINT: Footprint = { squeeze: 0, axis: { x: 1, y: 0 } };

/** Below this much trusted ink there is no line to squeeze along. */
const NEGLIGIBLE = 1e-6;

/**
 * The squeeze and the line it acts along. The axis is a line and not an
 * arrow, so it is written with `x` positive and a plan serializes one way.
 */
export function resolveFootprint(columnFamily: SignReading[]): Footprint {
	let xx = 0;
	let xy = 0;
	let yy = 0;
	for (const sign of columnFamily) {
		// R-06: an untrusted facing adds power and no direction.
		if (!isFacingTrusted(sign)) continue;
		xx += sign.length * sign.facing.x * sign.facing.x;
		xy += sign.length * sign.facing.x * sign.facing.y;
		yy += sign.length * sign.facing.y * sign.facing.y;
	}
	const total = xx + yy;
	if (total <= NEGLIGIBLE) {
		return ROUND_FOOTPRINT;
	}
	const squeeze = Math.hypot(xx - yy, 2 * xy) / total;
	if (squeeze <= NEGLIGIBLE) {
		return ROUND_FOOTPRINT;
	}
	const angle = 0.5 * Math.atan2(2 * xy, xx - yy);
	const x = Math.cos(angle);
	const y = Math.sin(angle);
	const flip = x < -NEGLIGIBLE || (Math.abs(x) <= NEGLIGIBLE && y < 0) ? -1 : 1;
	return { squeeze, axis: { x: x * flip, y: y * flip } };
}
