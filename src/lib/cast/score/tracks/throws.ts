/**
 * @file The thrown tracks: R-30's volley and R-31's wave. The two ways a seal
 * sends its matter off the ring it was drawn in.
 *
 * Both are read off ink the plan already resolved. A gate whose exhaust lies
 * in the paper has nowhere to stand a column, so it shoots. An aim with no
 * height in it has nowhere to stand one either, so it runs as fronts.
 */

import { aboveFloor, saturate } from './gain.js';
import { FLAT_AIM, isLateralGate, JET_TUNING, standingShare } from './jet.js';
import { isPresent, normalize3 } from '../../vec3.js';
import { clamp } from '../../../utils/geometry.js';
import type { Population, SpellPlan, Track, Vec3 } from '../../../types.js';

export const THROW_TUNING = {
	volley: {
		rate: 210,
		/** Seal units per second along the paper, and the share the weakest gate keeps. */
		speed: 3.1,
		speedFloor: 0.55,
		/** Height a bolt gains per seal unit as it leaves. */
		loft: 0.34,
		size: 0.36,
		periodMs: 760
	},
	wave: {
		rate: 230,
		speed: 2.3,
		speedFloor: 0.6,
		breadth: 1.25,
		crest: 0.72,
		periodMs: 940
	}
} as const;

/** R-31. Whether an aim lies along the paper, with no height to stand a column in. */
export function isFlatAim(aim: Vec3): boolean {
	const size = Math.hypot(aim.x, aim.y, aim.z);
	return isPresent(aim) && aim.z < FLAT_AIM * size;
}

/** R-31. A flat aim runs as fronts across the seal and on over the page. */
export function waveTrack(plan: SpellPlan, population: Population): Track<'wave'> | null {
	const share = standingShare(plan);
	if (!isFlatAim(plan.aim) || share <= 0) {
		return null;
	}
	const flat = Math.hypot(plan.aim.x, plan.aim.y);
	const strength = saturate(flat * share, JET_TUNING.halfAim);
	const { rate, speed, speedFloor, breadth, crest, periodMs } = THROW_TUNING.wave;
	return {
		id: 'wave-aim',
		kind: 'wave',
		population,
		params: {
			heading: { x: plan.aim.x / flat, y: plan.aim.y / flat },
			speed: speed * aboveFloor(speedFloor, strength),
			breadth: breadth * aboveFloor(speedFloor, strength),
			crest: crest * aboveFloor(speedFloor, strength),
			periodMs
		},
		emission: { from: 'strike', to: 'body', curve: 'hold', gain: rate * strength },
		drive: { from: 'strike', to: 'release', curve: 'hold', gain: 1 },
		look: 'body'
	};
}

/** R-30. A gate that exhausts along the paper throws bolts off the seal. */
export function volleyTrack(plan: SpellPlan, population: Population): Track<'volley'> | null {
	if (!isLateralGate(plan)) {
		return null;
	}
	const lateral = Math.hypot(plan.exhaust.x, plan.exhaust.y);
	const strength = clamp(plan.hardness);
	const { rate, speed, speedFloor, loft, size: across, periodMs } = THROW_TUNING.volley;
	return {
		id: 'volley-exhaust',
		kind: 'volley',
		population,
		params: {
			axis: normalize3({
				x: plan.exhaust.x / lateral,
				y: plan.exhaust.y / lateral,
				z: loft
			}),
			// R-09's staging: extra aligned ink throws further, so it throws faster.
			speed: speed * aboveFloor(speedFloor, strength) * Math.sqrt(plan.reach),
			size: across,
			periodMs
		},
		emission: { from: 'strike', to: 'body', curve: 'hold', gain: rate * strength },
		drive: { from: 'strike', to: 'release', curve: 'hold', gain: 1 },
		look: 'body'
	};
}
