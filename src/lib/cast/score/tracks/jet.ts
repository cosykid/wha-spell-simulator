/**
 * @file The jet tracks: every aimed column a plan asks for.
 *
 * R-05 is built into the params rather than applied later. `axis` is the plan's
 * own aim vector, which points where the long sign points and never toward where
 * it sits, so there is no separate lean term left to invert the way the first
 * force field did.
 *
 * R-02 shapes the timing: emission runs from `strike` to `body` and stops there,
 * so nothing is still charging when `release` begins.
 */

import { aboveFloor, NEGLIGIBLE_INK, saturate } from './gain.js';
import { isPresent, magnitude3, normalize3, scale3, SEAL_UP } from '../../vec3.js';
import { FLAT_AIM, standsUp } from '../../../compiler/plan/columns.js';
import { clamp } from '../../../utils/geometry.js';
import type { Population, SpellPlan, Track, Vec3 } from '../../../types.js';

export const JET_TUNING = {
	/** Aim magnitude at which a jet reads half as strong as it can get. */
	halfAim: 0.64,
	/** Parcels per second at full strength. */
	rate: 150,
	/** Seal units per second at full strength. */
	speed: 2.4,
	/** Fraction of `speed` the faintest jet still keeps. */
	speedFloor: 0.4,
	// Beam footprint and chimney draft, salvaged from the deleted field engine's
	// `axial` case (its axialFootprint / axialConverge).
	footprint: 0.45,
	converge: 0.6,
	/** Seal units along the axis where the beam has spent half its push. */
	reach: 1.6,
	/** R-09's valve throws by its own numbers, so its jet reads `hardness` as strength. */
	exhaustRateScale: 0.8,
	/** R-11's designed default: faint, upward, and never absent. */
	defaultRate: 45,
	defaultSpeed: 0.7,
	/** R-30. Share of its matter a gate that shoots keeps at its own opening. */
	muzzleShare: 0.3,
	/** R-30. Share of the exhaust that has to lie in the paper for a gate to shoot. */
	lateralGate: 0.9,
	/** R-29. Radians per second a fully squeezed beam turns at under full circulation. */
	spin: 4.2,
	/** Circulation at which that turning is half of what it can be. */
	halfSpin: 0.9
} as const;

/** R-31's threshold is the plan's. `throws.ts` reads it here to raise the wave instead. */
export { FLAT_AIM };

/** Below this share of the column family's ink a column is not worth standing. */
const FAINTEST_COLUMN = 0.02;

/**
 * R-33. The share of the column family's ink that stands a body up. What the
 * dispersion signs drew is thrown as spray instead, so a seal of dispersion
 * signs alone stands nothing.
 */
export function standingShare(plan: SpellPlan): number {
	const share = 1 - (plan.spray?.share ?? 0);
	return share < FAINTEST_COLUMN ? 0 : share;
}

/**
 * R-29. Share of the plan's circulation a squeezed column winds itself up
 * with. A wall cannot stand in a round whirl, so what turns it is its own.
 */
export function woundShare(plan: SpellPlan): number {
	const stands = isPresent(plan.aim) && plan.aim.z >= FLAT_AIM * magnitude3(plan.aim);
	return stands ? plan.footprint.squeeze : 0;
}

/**
 * R-29. Radians per second a squeezed column turns at. Dust left in a
 * cancelled circulation turns nothing, the way it authors no track.
 */
function woundSpin(plan: SpellPlan): number {
	if (Math.abs(plan.circulation) <= NEGLIGIBLE_INK) {
		return 0;
	}
	return (
		Math.sign(plan.circulation) *
		JET_TUNING.spin *
		saturate(plan.circulation, JET_TUNING.halfSpin) *
		woundShare(plan)
	);
}

/**
 * R-30. Whether the valve exhausts along the paper. Such a gate has no height
 * to stand a column in, so it throws its matter off the seal as bolts.
 */
export function isLateralGate(plan: SpellPlan): boolean {
	const lateral = Math.hypot(plan.exhaust.x, plan.exhaust.y);
	return lateral > 0 && lateral >= JET_TUNING.lateralGate * Math.hypot(lateral, plan.exhaust.z);
}

/** Seal units along its aim a standing column's crown is taken to reach. */
export const COLUMN_CROWN = JET_TUNING.reach * 1.1;

/**
 * Where a standing column's crown is, or `share` of the way up to it. What a
 * form stands on a column (R-36, R-40) stands here, so it leans with the column.
 */
export function columnCrown(plan: SpellPlan, share = 1): Vec3 {
	return scale3(normalize3(plan.aim), COLUMN_CROWN * share);
}

/** R-29. A beam nothing squeezes and nothing turns. */
const ROUND = { squeeze: 0, squeezeAxis: { x: 1, y: 0 }, spin: 0 } as const;

interface JetShape {
	id: string;
	axis: Vec3;
	rate: number;
	speed: number;
	reach: number;
	look: Track['look'];
	/** R-29. Present on the drawn column alone: nothing shapes a valve or a default. */
	shape?: Pick<Track<'jet'>['params'], 'squeeze' | 'squeezeAxis' | 'spin'>;
}

/** One jet, with the timing every jet shares. */
function jetTrack(shape: JetShape, plan: SpellPlan, population: Population): Track<'jet'> {
	return {
		id: shape.id,
		kind: 'jet',
		population,
		params: {
			axis: shape.axis,
			speed: shape.speed,
			// R-13's lens packs the beam tighter; a sloppy drawing drafts less firmly.
			footprint: JET_TUNING.footprint / Math.max(plan.focus, 1),
			converge: JET_TUNING.converge * clamp(plan.quality),
			reach: shape.reach,
			...(shape.shape ?? ROUND)
		},
		emission: { from: 'strike', to: 'body', curve: 'attack', gain: shape.rate },
		drive: { from: 'strike', to: 'body', curve: 'hold', gain: 1 },
		look: shape.look
	};
}

/** R-05. The column's own beam, aimed where the ink points. */
export function aimJet(plan: SpellPlan, population: Population): Track<'jet'> | null {
	// R-31: an aim with no height in it is spent as waves (`throws.ts`).
	// R-34: under the lens the column is a lance (`lance.ts`).
	// R-42: over a straight pull it is a spout (`vortex.ts`).
	const share = standingShare(plan);
	const taken = plan.forms.includes('lance') || plan.forms.includes('waterspout');
	if (!standsUp(plan.aim) || taken || share <= 0) {
		return null;
	}
	const strength = saturate(magnitude3(plan.aim) * share, JET_TUNING.halfAim);
	return jetTrack(
		{
			id: 'jet-aim',
			axis: normalize3(plan.aim),
			rate: JET_TUNING.rate * strength,
			speed: JET_TUNING.speed * aboveFloor(JET_TUNING.speedFloor, strength),
			reach: JET_TUNING.reach,
			// Three columns are one beam three times as strong, never three beams:
			// their count already paid for the rate above (R-05).
			look: 'body',
			shape: {
				squeeze: plan.footprint.squeeze,
				squeezeAxis: plan.footprint.axis,
				spin: woundSpin(plan)
			}
		},
		plan,
		population
	);
}

/** R-09. The region valve's exhaust, thrown as far as its `reach` says. */
export function exhaustJet(plan: SpellPlan, population: Population): Track<'jet'> | null {
	if (!isPresent(plan.exhaust)) {
		return null;
	}
	const strength = clamp(plan.hardness);
	// R-30: a gate that shoots spends its matter on the bolts. What is left at
	// the opening is the muzzle they leave from.
	const share = isLateralGate(plan) ? JET_TUNING.muzzleShare : 1;
	return jetTrack(
		{
			id: 'jet-exhaust',
			axis: normalize3(plan.exhaust),
			rate: JET_TUNING.rate * JET_TUNING.exhaustRateScale * strength * share,
			speed: JET_TUNING.speed * aboveFloor(JET_TUNING.speedFloor, strength),
			reach: JET_TUNING.reach * plan.reach,
			look: 'body'
		},
		plan,
		population
	);
}

/**
 * R-11. "Manifests nothing" is a look, not an absence: a plan that resolved to
 * no primitive at all still gets a faint upward plume, so the renderer has no
 * empty path to fall into.
 *
 * The plume is designed rather than drawn. R-15 wants seals that manifest
 * nothing to be indistinguishable from each other, and it is.
 */
export function defaultJet(plan: SpellPlan, population: Population): Track<'jet'> {
	return jetTrack(
		{
			id: 'jet-default',
			axis: SEAL_UP,
			rate: JET_TUNING.defaultRate,
			speed: JET_TUNING.defaultSpeed,
			reach: JET_TUNING.reach,
			look: 'wisp'
		},
		plan,
		population
	);
}
