/**
 * @file The forms: what a plan's families make together that none of them
 * makes alone. R-34 onward.
 *
 * R-13 keeps every family's budget apart and lets each speak its own verb, so
 * two families on one seal used to be two effects standing in each other. A
 * form is the ruling that says otherwise for one pairing. The score reads the
 * list and writes the form's tracks in place of the ones each family would
 * have written by itself.
 *
 * A form is named here and nowhere else. Its name shows in the plan's text, so
 * a seal that makes one says so where a reviewer reads it. R-44's eye is the
 * one form that writes no track: it holds back bodies the seal would raise.
 *
 * Each rule quotes the dictionary note it is argued from. Canon shows none of
 * these pairings, so every one is a simulator extension, and the spec says so.
 *
 * @example
 * resolveForms(plan); // ['lance'] for a column under the lens
 */

import { standsUp } from './columns.js';
import type { PlanForm, SpellPlan } from '../../types.js';

/** Below this a component reads as absent rather than small. */
const NEGLIGIBLE = 1e-6;

/**
 * R-35. Sine of the slant under which a pull still draws straight in. Past it
 * the pull is canon's twisting one, which climbs as a hollow vortex.
 */
const STRAIGHT_PULL = 0.3;

/**
 * R-44. Swirl below this is a hand's incidental twist and not a twisting pull.
 * It is the floor R-21 asks of a helix drawn on purpose.
 */
const DELIBERATE_SWIRL = 0.55;

/** Below this share of the column family's ink there is no column to speak of (R-33). */
const FAINTEST_COLUMN = 0.02;

/** What a plan resolved before its forms were read. */
type Formless = Omit<SpellPlan, 'forms' | 'couplings' | 'notes'>;

function hasVerb(plan: Formless): boolean {
	const { billow, gather, float, crush } = plan.verbs;
	return billow > NEGLIGIBLE || gather > NEGLIGIBLE || float > NEGLIGIBLE || crush !== 0;
}

/** Whether the seal's own ink raises anything at all (R-11). */
function manifests(plan: Formless): boolean {
	return (
		Math.hypot(plan.aim.x, plan.aim.y, plan.aim.z) > NEGLIGIBLE ||
		plan.dispersion > NEGLIGIBLE ||
		Math.abs(plan.circulation) > NEGLIGIBLE ||
		Math.hypot(plan.exhaust.x, plan.exhaust.y, plan.exhaust.z) > NEGLIGIBLE ||
		plan.spray !== null ||
		plan.hold !== null ||
		plan.intake !== null ||
		plan.vessel !== null ||
		plan.weave !== null ||
		hasVerb(plan)
	);
}

/**
 * R-34. The lens focuses a standing column to a needle. With nothing on the
 * seal to focus it focuses the seal's own default spend, which R-11 would
 * otherwise raise as a faint plume.
 */
function isLance(plan: Formless): boolean {
	if (plan.focus <= 1 + NEGLIGIBLE) {
		return false;
	}
	return standsUp(plan.aim) || !manifests(plan);
}

/**
 * R-35. A pull that draws straight in turns as it drains. A slanted pull
 * already climbs (R-13), and one turned out of the seal pushes.
 */
function isWhirlpool(plan: Formless): boolean {
	const intake = plan.intake;
	if (!intake || intake.draw < -NEGLIGIBLE) {
		return false;
	}
	const slant = Math.hypot(intake.draw, intake.swirl);
	return slant <= NEGLIGIBLE || Math.abs(intake.swirl) <= STRAIGHT_PULL * slant;
}

/**
 * Whether the seal's pull is the notes' twisting one: slanted on purpose, past
 * where R-35's straight pull ends, and not turned out of the seal. A pull whose
 * outward part is more than that same sine of its slant pushes.
 */
function pullTwists(plan: Formless): boolean {
	const intake = plan.intake;
	if (!intake) {
		return false;
	}
	const slant = Math.hypot(intake.draw, intake.swirl);
	return (
		Math.abs(intake.swirl) >= DELIBERATE_SWIRL &&
		Math.abs(intake.swirl) > STRAIGHT_PULL * slant &&
		intake.draw >= -STRAIGHT_PULL * slant
	);
}

/**
 * R-44. An angled pull "likely adds a twisting pull", and a seal that twists
 * keeps its eye clear. The spray and the verb bodies its other signs would
 * stand over it are held back. Canon says nothing of this. The 2026-12-07
 * bake-off on the library's wind Tornado ruled it, as a look.
 *
 * It reads the pull and never the whirl. That seal's own circulation is 0.283
 * against a vortex dead band of 0.25, so a whirl would gate it by the hand's luck.
 */
function isEye(plan: Formless): boolean {
	const { billow, gather, float } = plan.verbs;
	const raisesBodies =
		plan.spray !== null || billow > NEGLIGIBLE || gather > NEGLIGIBLE || float > NEGLIGIBLE;
	return raisesBodies && pullTwists(plan);
}

/** Whether the seal stands a column that is its own, and not a lance. */
function standsColumn(plan: Formless): boolean {
	const drawn = 1 - (plan.spray?.share ?? 0) > FAINTEST_COLUMN;
	return drawn && standsUp(plan.aim) && !isLance(plan);
}

/**
 * R-36. Billowing "lets a spell produce a fluffy cloud". Drawn over a standing
 * column, the column is what the cloud is made from, so the bank stands on
 * the column's crown.
 */
function isThunderhead(plan: Formless): boolean {
	return plan.verbs.billow > NEGLIGIBLE && standsColumn(plan);
}

/**
 * R-41. Crush "breaks things apart", and dispersion makes a seal's magic
 * "pour or spread outward". On one seal the pieces are what is poured. An
 * inverted crush reforms and breaks nothing, so it throws nothing.
 */
function isShrapnel(plan: Formless): boolean {
	return plan.spray !== null && plan.verbs.crush > NEGLIGIBLE;
}

/**
 * R-40. Dispersion beside a standing column has that column to pour from, so
 * the spray leaves its crown. A bank or a crush has already taken the pour.
 */
function isPalm(plan: Formless): boolean {
	return plan.spray !== null && standsColumn(plan) && !isThunderhead(plan) && !isShrapnel(plan);
}

/**
 * R-42. A straight pull turns as it drains (R-35), and a column standing in
 * that drain is turned with it.
 */
function isWaterspout(plan: Formless): boolean {
	return isWhirlpool(plan) && standsColumn(plan);
}

/**
 * R-43. Float "makes things float in midair" and collection "gathers material
 * from above and around the seal". What is gathered and cannot fall goes
 * round.
 */
function isMoons(plan: Formless): boolean {
	return plan.verbs.float > NEGLIGIBLE && plan.verbs.gather > NEGLIGIBLE;
}

/** Every form the plan's ink makes, in a fixed order. */
export function resolveForms(plan: Formless): PlanForm[] {
	const forms: PlanForm[] = [];
	if (isLance(plan)) forms.push('lance');
	if (isWhirlpool(plan)) forms.push('whirlpool');
	if (isEye(plan)) {
		// R-44: the forms below are made of a body the eye holds back, or need a straight pull.
		return [...forms, 'eye'];
	}
	if (isThunderhead(plan)) forms.push('thunderhead');
	if (isPalm(plan)) forms.push('palm');
	if (isShrapnel(plan)) forms.push('shrapnel');
	if (isWaterspout(plan)) forms.push('waterspout');
	if (isMoons(plan)) forms.push('moons');
	return forms;
}
