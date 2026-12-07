/**
 * @file The spray track: R-33, what the dispersion signs throw.
 *
 * A dispersion sign's ink leaves the seal as arcs that come down over the
 * page. The plan says how much of it there is and how steeply it is thrown.
 * This builder turns that into a nozzle: where it stands, how fast an arc
 * leaves it, and the elevations it throws between.
 *
 * The spray takes the place of R-08's fan. That fan hugged the paper, which
 * read as a column that leaked. Its timing survives: a spray is fed for the
 * whole body at a steady rate, where a column front-loads its push.
 */

import { aboveFloor, saturate } from './gain.js';
import { columnCrown } from './jet.js';
import type { Population, SpellPlan, Track } from '../../../types.js';

export const SPRAY_TUNING = {
	/** Dispersion ink at which a spray is half as strong as it gets. One sign is about that much. */
	halfInk: 0.5,
	/** Parcels per second at full strength. */
	rate: 200,
	/** Seal units per second an arc leaves at, and the share of it the faintest spray keeps. */
	speed: 3.2,
	speedFloor: 0.6,
	/** How much harder a spray thrown straight up leaves than one thrown flat. It has further to show. */
	upThrow: 0.45,
	/** Sines of the elevations a spray thrown flat leaves between, and one thrown up. */
	flat: { lo: 0.42, hi: 0.86 },
	up: { lo: 0.8, hi: 0.985 },
	/** Seal units above the paper a spray with no column under it leaves from. */
	rootZ: 0.14,
	/** R-40. Share of a standing column's crown a spray drawn beside it leaves from. */
	crown: 0.8,
	/** R-40. Share of its loft a spray keeps there. It has its height already, so it arcs out. */
	crownLoft: 0.35
} as const;

/** R-33. Dispersion ink throws the seal's matter in arcs over the page. */
export function sprayTrack(plan: SpellPlan, population: Population): Track<'spray'> | null {
	const spray = plan.spray;
	// R-41: with a crush on the seal the lump's grains are the spray (`verbs.ts`).
	// R-44: a twisting pull holds the spray back with the verb bodies.
	if (!spray || plan.forms.includes('shrapnel') || plan.forms.includes('eye')) {
		return null;
	}
	// R-40: beside a standing column it leaves that column's crown, and falls from there.
	const palm = plan.forms.includes('palm');
	const loft = palm ? spray.loft * SPRAY_TUNING.crownLoft : spray.loft;
	const strength = saturate(spray.ink, SPRAY_TUNING.halfInk);
	const { flat, up } = SPRAY_TUNING;
	return {
		id: 'spray-dispersion',
		kind: 'spray',
		population,
		params: {
			root: palm ? columnCrown(plan, SPRAY_TUNING.crown) : { x: 0, y: 0, z: SPRAY_TUNING.rootZ },
			speed:
				SPRAY_TUNING.speed *
				aboveFloor(SPRAY_TUNING.speedFloor, strength) *
				(1 + SPRAY_TUNING.upThrow * loft),
			loftLo: flat.lo + (up.lo - flat.lo) * loft,
			loftHi: flat.hi + (up.hi - flat.hi) * loft
		},
		emission: { from: 'strike', to: 'body', curve: 'hold', gain: SPRAY_TUNING.rate * strength },
		drive: { from: 'strike', to: 'release', curve: 'hold', gain: 1 },
		look: 'body'
	};
}
