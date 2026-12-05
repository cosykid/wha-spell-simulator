/**
 * @file The lance track: R-34, the lens with something to focus.
 *
 * Convergence "focuses a spell's magic down toward a single point". A column
 * under it is that point drawn out along the aim: a needle, thin and fast,
 * that does not stop at a reach the way a column does and leaves the page.
 * With nothing else on the seal the lens focuses the seal's own default
 * spend, so a seal of convergence signs alone is a lance straight up.
 *
 * How thin and how fast is the lens's own number, which every cell is handed.
 * This builder only says where the needle points and how strongly it is fed.
 */

import { aboveFloor, saturate } from './gain.js';
import { JET_TUNING } from './jet.js';
import { magnitude3, normalize3, SEAL_UP } from '../../vec3.js';
import { standsUp } from '../../../compiler/plan/columns.js';
import type { Population, SpellPlan, Track } from '../../../types.js';

export const LANCE_TUNING = {
	/** Parcels per second at full strength. A needle is thin, so it is fed thin. */
	rate: 120,
	/** Seal units per second along the needle before the lens, and the share the faintest keeps. */
	speed: 4.2,
	speedFloor: 0.6,
	/** Seal units from the axis to the needle's edge before the lens. */
	width: 0.13,
	/** Lens above one at which a lance with no column behind it is half as strong as it gets. */
	halfLens: 0.5,
	/** Milliseconds from one thrust up the needle to the next. */
	periodMs: 380
} as const;

/** R-34. A standing column under the lens, or the lens alone, is a lance. */
export function lanceTrack(plan: SpellPlan, population: Population): Track<'lance'> | null {
	if (!plan.forms.includes('lance')) {
		return null;
	}
	const aimed = standsUp(plan.aim);
	const strength = aimed
		? saturate(magnitude3(plan.aim), JET_TUNING.halfAim)
		: saturate(plan.focus - 1, LANCE_TUNING.halfLens);
	return {
		id: 'lance-aim',
		kind: 'lance',
		population,
		params: {
			axis: aimed ? normalize3(plan.aim) : SEAL_UP,
			speed: LANCE_TUNING.speed * aboveFloor(LANCE_TUNING.speedFloor, strength),
			width: LANCE_TUNING.width,
			periodMs: LANCE_TUNING.periodMs
		},
		emission: { from: 'strike', to: 'body', curve: 'hold', gain: LANCE_TUNING.rate * strength },
		drive: { from: 'strike', to: 'release', curve: 'hold', gain: 1 },
		look: 'core'
	};
}
