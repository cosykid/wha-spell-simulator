/**
 * @file The vortex track: R-05's circulation `Gamma`, sized into a Rankine cell.
 *
 * The sign convention is R-05's, unchanged all the way down: positive `Gamma` is
 * counter-clockwise seen from +z, and the kernel turns that way. Magnitude sets
 * how tall the funnel stands, which is `vortexHeight` from the salvaged
 * `vortex.ts` written in this layer's own vocabulary — height is authored, not
 * emergent, so a faint pinwheel is a low whirl and never a stunted tornado.
 *
 * A dead-band guards the entrance. Folding a dozen hand-drawn signs leaves a few
 * percent of incidental tangential residue in `Gamma`, and the whole reason the
 * redesign replaced superposition is that residue at that size used to author
 * behaviour. Here it authors nothing.
 */

import { aboveFloor, saturate } from './gain.js';
import { COLUMN_CROWN, JET_TUNING, standingShare, woundShare } from './jet.js';
import { magnitude3 } from '../../vec3.js';
import type { Population, SpellPlan, Track } from '../../../types.js';

export const VORTEX_TUNING = {
	/**
	 * Circulation below this is drawing noise, not a pinwheel. Four straight
	 * columns drawn ten degrees off fold about half of it, and the smallest
	 * deliberate pinwheel folds three times it.
	 */
	deadBand: 0.25,
	/** Circulation magnitude at which the whirl reads half as strong as it can get. */
	halfCirculation: 0.96,
	/** Parcels per second at full strength. */
	rate: 120,
	/** Tangential seal units per second on the funnel wall, at full strength. */
	spin: 2.2,
	spinFloor: 0.3,
	/**
	 * Seal units: the core radius at the foot and at the crown, so the funnel
	 * flares as it climbs (TWIST_R0 / TWIST_R1). Widened against the branch's
	 * ratios, because there the funnel stood in a room and here it stands on a
	 * seal one ring radius across: a foot near the salvaged `vortexEye` of 0.45
	 * is what makes the hollow read at this scale. The crown stays under the
	 * height a strong whirl reaches, because a whirl is taller than it is wide
	 * or it reads as a goblet rather than R-21's swirling cone.
	 */
	footRadius: 0.18,
	crownRadius: 0.72,
	/** Seal units the crown stands at when the circulation is at full strength. */
	height: 2.1,
	heightFloor: 0.35,
	/**
	 * The cell's three gains, per unit of spin (TWIST_LIFT, TWIST_FEED,
	 * TWIST_SPILL). The branch scaled them by a channel speed times `|Gamma|`;
	 * here the spin already carries both, so the ratios survive and the absolute
	 * sizes are seal-space numbers.
	 */
	lift: 0.9,
	feed: 0.7,
	spill: 0.5
} as const;

/** R-42. The spout a straight pull winds a standing column into. */
export const SPOUT_TUNING = {
	/** Seal units: narrower at the foot than a whirl, and no broader at the crown than a column. */
	footRadius: 0.1,
	crownRadius: 0.3,
	/** The crown, as a share of a standing column's. A spout is drawn up taller. */
	height: 1.25,
	/** Tangential seal units per second on the wall at full strength. */
	spin: 2.6,
	spinFloor: 0.55
} as const;

/**
 * R-42. A standing column over a straight pull is turned with the drain it
 * stands in. It is sized by the column's own ink and turns the way the drain
 * does.
 */
export function spoutVortex(plan: SpellPlan, population: Population): Track<'vortex'> | null {
	if (!plan.forms.includes('waterspout')) {
		return null;
	}
	const strength = saturate(magnitude3(plan.aim) * standingShare(plan), JET_TUNING.halfAim);
	const sense = Math.sign(plan.intake?.swirl ?? 0) || 1;
	const spin = sense * SPOUT_TUNING.spin * aboveFloor(SPOUT_TUNING.spinFloor, strength);
	return {
		id: 'vortex-spout',
		kind: 'vortex',
		population,
		params: {
			spin,
			footRadius: SPOUT_TUNING.footRadius,
			crownRadius: SPOUT_TUNING.crownRadius,
			height: COLUMN_CROWN * SPOUT_TUNING.height,
			updraft: VORTEX_TUNING.lift * Math.abs(spin),
			feed: VORTEX_TUNING.feed * Math.abs(spin),
			spill: VORTEX_TUNING.spill * Math.abs(spin)
		},
		emission: { from: 'strike', to: 'body', curve: 'attack', gain: VORTEX_TUNING.rate * strength },
		drive: { from: 'strike', to: 'body', curve: 'hold', gain: 1 },
		look: 'body'
	};
}

/**
 * R-05. Tangential ink turns the domain: a pinwheel of columns is a vortex. Null
 * below the dead-band, which is where a hand's incidental twist lives.
 */
export function circulationVortex(plan: SpellPlan, population: Population): Track<'vortex'> | null {
	// R-29: a squeezed column winds the circulation into its own helix, and only
	// what it leaves over turns a whirl.
	const circulation = plan.circulation * (1 - woundShare(plan));
	if (Math.abs(circulation) <= VORTEX_TUNING.deadBand) {
		return null;
	}
	const strength = saturate(circulation, VORTEX_TUNING.halfCirculation);
	const spin =
		Math.sign(circulation) * VORTEX_TUNING.spin * aboveFloor(VORTEX_TUNING.spinFloor, strength);
	return {
		id: 'vortex-circulation',
		kind: 'vortex',
		population,
		params: {
			spin,
			footRadius: VORTEX_TUNING.footRadius,
			crownRadius: VORTEX_TUNING.crownRadius,
			height: VORTEX_TUNING.height * aboveFloor(VORTEX_TUNING.heightFloor, strength),
			updraft: VORTEX_TUNING.lift * Math.abs(spin),
			feed: VORTEX_TUNING.feed * Math.abs(spin),
			// Four columns are one whirl four times as strong, never four arms: the
			// fold behind `spin` already spent their count (R-05).
			spill: VORTEX_TUNING.spill * Math.abs(spin)
		},
		// A cell has to be seen going round, so the vortex emits across the whole
		// body and drives flat: R-02 stops it at the top of release like everything else.
		emission: { from: 'strike', to: 'body', curve: 'attack', gain: VORTEX_TUNING.rate * strength },
		drive: { from: 'strike', to: 'body', curve: 'hold', gain: 1 },
		look: 'body'
	};
}
