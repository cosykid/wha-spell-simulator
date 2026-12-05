/**
 * @file The intake track: R-13's ambient coupling, the pull family.
 *
 * Two rulings decide everything here. **R-10**: pull manipulates, it never
 * creates, so an intake track is `ambient` whatever the sigil's own class is —
 * `docs/ground-truth.md` section 7 exempts the spell's own manifestation from
 * the pull field outright, or grasping wind would swallow its own burst. And
 * **R-11**: a pull-only seal manifests nothing of its own, and that is a look,
 * so the medium it inhales is what the viewer sees.
 *
 * The three channels are section 7's: a signed radial sink, a lateral drag along
 * the arrows, and a twist whose sense follows their turn. Only the twist lifts,
 * is the swirl lift salvaged from the deleted field engine — a straight pull is a
 * flat inflow and a slanted one is canon's helical, apple-plucking vortex.
 *
 * The twist also sizes an eye. Canon calls the slanted case a vortex, and a
 * vortex is hollow, so the deleted engine's vortex eye comes across on the same
 * terms as the swirl lift: it scales with the slant's sine, which leaves a
 * straight pull's pool exactly as it was.
 */

import { aboveFloor, NEGLIGIBLE_INK, saturate } from './gain.js';
import type { SpellPlan, Track, Vector } from '../../../types.js';

export const INTAKE_TUNING = {
	/** Draw and swirl magnitudes at which each channel reads half as strong as it can get. */
	halfDraw: 0.8,
	halfSwirl: 0.96,
	halfDrift: 0.8,
	/**
	 * Parcels per second at full strength. Well above a jet's, because a jet fills
	 * a beam and this fills the domain: at the beam's rate the hollow the twist
	 * holds reads as gaps between parcels rather than as an eye.
	 */
	rate: 300,
	/** Seal units per second at full strength, on each channel. */
	speed: 1.5,
	speedFloor: 0.3,
	/** Canon's default pull is inward, so pull ink with no trusted facing still inhales. */
	defaultDraw: 0.8,
	/** Radius where the draw peaks, from the old radial core: the center is a pool. */
	pool: 0.4,
	/** Lift per unit of swirl, from the old swirl lift, and the height it fades over. */
	swirlLift: 0.85,
	ceiling: 0.7,
	/** Seal units of hollow a pure twist holds open, from the old vortex eye. */
	eye: 0.45
} as const;

/**
 * The sine of the arrows' slant: 0 is a straight pull and 1 is section 7's pure
 * twist. It is what the old engine sized its eye with, written here in the
 * plan's own two components instead of in an angle.
 */
function twistShare(draw: number, swirl: number): number {
	const slant = Math.hypot(draw, swirl);
	// A folded plan leaves rounding dust in a cancelled swirl, and dust may not
	// hollow a pull that canon reads as straight.
	if (Math.abs(swirl) <= NEGLIGIBLE_INK || slant <= NEGLIGIBLE_INK) {
		return 0;
	}
	return Math.abs(swirl) / slant;
}

/** Unit lateral, or nothing when the arrows have no net side. */
function lateralUnit(lateral: Vector): Vector {
	const length = Math.hypot(lateral.x, lateral.y);
	if (length <= NEGLIGIBLE_INK) {
		return { x: 0, y: 0 };
	}
	return { x: lateral.x / length, y: lateral.y / length };
}

/**
 * R-13. The pull family, acting on the ambient population and only on it. The
 * population argument every other builder takes is deliberately absent: R-10
 * fixes this one.
 */
export function intakeTrack(plan: SpellPlan): Track<'intake'> | null {
	const intake = plan.intake;
	// R-35: a pull that draws straight in is a whirlpool (`whirlpool.ts`).
	if (!intake || plan.forms.includes('whirlpool')) {
		return null;
	}
	const aimless =
		Math.abs(intake.draw) <= NEGLIGIBLE_INK &&
		Math.abs(intake.swirl) <= NEGLIGIBLE_INK &&
		Math.hypot(intake.lateral.x, intake.lateral.y) <= NEGLIGIBLE_INK;
	const draw = aimless ? INTAKE_TUNING.defaultDraw : intake.draw;
	const drawStrength = saturate(draw, INTAKE_TUNING.halfDraw);
	const swirlStrength = saturate(intake.swirl, INTAKE_TUNING.halfSwirl);
	const driftStrength = saturate(
		Math.hypot(intake.lateral.x, intake.lateral.y),
		INTAKE_TUNING.halfDrift
	);
	const strength = Math.max(drawStrength, swirlStrength, driftStrength);
	const swirl = Math.sign(intake.swirl) * INTAKE_TUNING.speed * swirlStrength;
	return {
		id: 'intake-pull',
		kind: 'intake',
		population: 'ambient',
		params: {
			draw: Math.sign(draw) * INTAKE_TUNING.speed * drawStrength,
			swirl,
			drift: INTAKE_TUNING.speed * driftStrength,
			lateral: lateralUnit(intake.lateral),
			pool: INTAKE_TUNING.pool,
			eye: INTAKE_TUNING.eye * twistShare(draw, intake.swirl),
			rise: INTAKE_TUNING.swirlLift * Math.abs(swirl),
			ceiling: INTAKE_TUNING.ceiling
		},
		// The grasp charges fast and then throttles as material gathers (section 7's
		// capacitor), which in envelope terms is a steady feed and a drive that leaks.
		emission: { from: 'strike', to: 'body', curve: 'hold', gain: INTAKE_TUNING.rate * strength },
		drive: {
			from: 'strike',
			to: 'release',
			curve: 'leak',
			gain: aboveFloor(INTAKE_TUNING.speedFloor, strength)
		},
		look: 'wisp'
	};
}
