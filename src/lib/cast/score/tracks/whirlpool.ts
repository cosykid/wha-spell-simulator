/**
 * @file The whirlpool track: R-35, a pull that draws straight in.
 *
 * Pull "draws matching matter, such as water, air, or fire, toward the seal".
 * Anything that drains to a point turns as it goes, so a straight pull winds
 * the page's matter in flat, faster the nearer it comes, and swallows it at
 * the seal. It is the world's matter and never the spell's own (R-10), which
 * is why this builder takes no population.
 *
 * A slanted pull keeps R-13's intake, which climbs as a hollow vortex, and so
 * does one turned out of the seal, which pushes.
 */

import { aboveFloor, NEGLIGIBLE_INK, saturate } from './gain.js';
import { INTAKE_TUNING } from './intake.js';
import type { SpellPlan, Track } from '../../../types.js';

export const WHIRLPOOL_TUNING = {
	/** Parcels per second at full strength. It has a page to fill. */
	rate: 420,
	/** Seal units per second inward at the rim and around it, and the share the faintest keeps. */
	draw: 0.75,
	turn: 1.7,
	speedFloor: 0.55,
	/** Seal units from the seal the pool reaches, and the radius of its eye. */
	rim: 1.85,
	eye: 0.3
} as const;

/** R-35. A straight pull winds the page's matter in and swallows it. */
export function whirlpoolTrack(plan: SpellPlan): Track<'whirlpool'> | null {
	const intake = plan.intake;
	if (!intake || !plan.forms.includes('whirlpool')) {
		return null;
	}
	// Canon's default pull is inward, so pull ink with no trusted facing still drains.
	const draw = Math.abs(intake.draw) <= NEGLIGIBLE_INK ? INTAKE_TUNING.defaultDraw : intake.draw;
	const strength = saturate(draw, INTAKE_TUNING.halfDraw);
	const pace = aboveFloor(WHIRLPOOL_TUNING.speedFloor, strength);
	return {
		id: 'whirlpool-pull',
		kind: 'whirlpool',
		population: 'ambient',
		params: {
			// What slant the arrows have picks the way round. With none the cast picks.
			// R-42: a spout standing in it turns one way, so the drain turns that way too.
			sense:
				Math.abs(intake.swirl) > NEGLIGIBLE_INK
					? Math.sign(intake.swirl)
					: plan.forms.includes('waterspout')
						? 1
						: 0,
			draw: WHIRLPOOL_TUNING.draw * pace,
			turn: WHIRLPOOL_TUNING.turn * pace,
			rim: WHIRLPOOL_TUNING.rim,
			eye: WHIRLPOOL_TUNING.eye
		},
		emission: {
			from: 'strike',
			to: 'body',
			curve: 'hold',
			gain: WHIRLPOOL_TUNING.rate * strength
		},
		drive: { from: 'strike', to: 'release', curve: 'hold', gain: 1 },
		look: 'body'
	};
}
