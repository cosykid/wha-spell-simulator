/**
 * @file The orbit track: R-43, float and collection drawn on one seal.
 *
 * Neither family is a force pair, so the track is sized from their ink
 * together and from which way neither faces. It stands in place of the
 * suspension and the gathering the two would have authored apart.
 */

import { aboveFloor, saturate } from './gain.js';
import type { Population, SpellPlan, Track } from '../../../types.js';

export const ORBIT_TUNING = {
	/** Ink at which the ring is half as strong as it gets. Two signs are about that much. */
	halfInk: 0.8,
	/** Share of its full size the faintest ring still has. */
	sizeFloor: 0.6,
	/** Parcels per second at full strength. */
	rate: 130,
	/** Seal units from the seal's axis to the ring, above the paper, and across a body. */
	radius: 1.15,
	height: 1.2,
	tube: 0.2,
	/** Radians per second the ring turns. */
	turn: 1.5
} as const;

/** R-43. Float with collection keeps matter aloft and going round as bodies. */
export function orbitTrack(plan: SpellPlan, population: Population): Track<'orbit'> | null {
	if (!plan.forms.includes('moons')) {
		return null;
	}
	const strength = saturate(plan.verbs.float + plan.verbs.gather, ORBIT_TUNING.halfInk);
	const size = aboveFloor(ORBIT_TUNING.sizeFloor, strength);
	return {
		id: 'orbit-moons',
		kind: 'orbit',
		population,
		params: {
			radius: ORBIT_TUNING.radius * size,
			height: ORBIT_TUNING.height * size,
			tube: ORBIT_TUNING.tube * size,
			rate: ORBIT_TUNING.turn
		},
		emission: { from: 'strike', to: 'body', curve: 'hold', gain: ORBIT_TUNING.rate * strength },
		drive: { from: 'strike', to: 'release', curve: 'hold', gain: 1 },
		look: 'body'
	};
}
