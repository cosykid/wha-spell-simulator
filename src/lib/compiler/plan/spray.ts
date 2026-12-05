/**
 * @file R-33's spray: what the dispersion signs throw.
 *
 * A dispersion sign folds into the column family exactly as a column does
 * (R-08), so the fold cannot tell the two apart. What it throws can. A column
 * stands its matter up as one body. A dispersion sign "makes the magic of a
 * seal pour or spread outward instead of firing as a focused beam", so its
 * ink leaves as arcs that come down over the page.
 *
 * Three numbers say how. The ink sizes it. The share is how much of the
 * column family's ink is dispersion's, which is how much of a standing column
 * the spray takes the place of. The loft is which way the signs face: turned
 * out of the seal they throw low and wide, and turned into it they throw up.
 *
 * @example
 * resolveSpray(columnFamilySigns)?.loft; // 0 flat, 1 straight up
 */

import { foldAggregate } from './columns.js';
import type { SignReading, SpraySpec } from '../../types.js';

/** The manifestation that sprays. Every other member of the family stands a column. */
const SPRAYS = 'dispersion';

/** Below this an ink total reads as absent rather than small. */
const NEGLIGIBLE = 1e-6;

export function resolveSpray(columnFamily: SignReading[]): SpraySpec | null {
	const thrown = columnFamily.filter((sign) => sign.manifestation === SPRAYS);
	const own = foldAggregate(thrown);
	if (own.budget <= NEGLIGIBLE) {
		return null;
	}
	const whole = columnFamily.reduce((total, sign) => total + sign.length, 0);
	// On the rim the fold's convergence runs from minus the ink, every sign
	// turned out, to plus the ink, every sign turned in. A sign drawn nearer the
	// centre counts for less of either (R-05), and an untrusted facing for neither.
	const turnedIn = own.convergence / own.budget;
	return {
		ink: own.budget,
		share: Math.min(1, own.budget / whole),
		loft: Math.min(1, Math.max(0, 0.5 + 0.5 * turnedIn))
	};
}
