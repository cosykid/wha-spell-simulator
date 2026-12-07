/**
 * @file The verb tracks: R-24's cloud, R-25's rain, R-26's suspension and
 * R-27's crumbling, one track for each of the plan's sign verbs.
 *
 * None of these families is a force pair, so each track is sized from its own
 * ink alone and from nothing the column family drew. A verb with no ink
 * authors no track. Nor does a cloud, a rain or a suspension drawn beside a
 * twisting pull, which R-44 holds back.
 */

import { aboveFloor, NEGLIGIBLE_INK, saturate } from './gain.js';
import { columnCrown } from './jet.js';
import type { Population, PrimitiveParams, SpellPlan, Track } from '../../../types.js';

export const VERB_TUNING = {
	/** Ink at which a verb is half as strong as it gets. One sign is about that much. */
	halfInk: 0.5,
	/** Share of its full size the faintest verb still has. */
	sizeFloor: 0.55,
	cloud: { rate: 150, height: 1.4, radius: 1.3, thick: 0.34, roll: 1.05, rain: 1 },
	gather: { rate: 130, radius: 2.3, speed: 2.9, mound: 0.5 },
	float: { rate: 120, radius: 1.2, height: 2.3, turn: 0.22 },
	crumble: { rate: 170, height: 1.05, size: 0.34, periodMs: 1300, shatter: 3 },
	/**
	 * R-36. A bank on a column's crown: how much broader it is than one drawn
	 * alone, how much harder it rains, and the share of its feed it still needs
	 * with a column filling it from below.
	 */
	thunderhead: { spread: 1.25, rain: 1.8, feed: 0.6 },
	/** R-41. How much harder a lump throws its grains when the seal pours them, and how much sooner it breaks. */
	shrapnel: { throw: 2.3, sooner: 0.75 }
} as const;

type VerbKind = 'cloud' | 'gather' | 'float' | 'crumble';

/** One verb track. They share a clock: fed from the strike through the body, driven to the release. */
function verbTrack<K extends VerbKind>(
	kind: K,
	strength: number,
	params: PrimitiveParams[K],
	population: Population
): Track<K> {
	return {
		id: `${kind}-sign`,
		kind,
		population,
		params,
		emission: {
			from: 'strike',
			to: 'body',
			curve: 'hold',
			gain: VERB_TUNING[kind].rate * strength
		},
		drive: { from: 'strike', to: 'release', curve: 'hold', gain: 1 },
		look: 'body'
	};
}

/** 0 at no ink and approaching 1, or null where the verb was not drawn. */
function strengthOf(ink: number): number | null {
	return Math.abs(ink) <= NEGLIGIBLE_INK ? null : saturate(ink, VERB_TUNING.halfInk);
}

/** R-44. A twisting pull holds back the bodies a verb would raise over the seal. */
function heldBack(plan: SpellPlan): boolean {
	return plan.forms.includes('eye');
}

/** R-24. Billowing ink raises a cloud bank. */
export function cloudTrack(plan: SpellPlan, population: Population): Track<'cloud'> | null {
	const strength = strengthOf(plan.verbs.billow);
	if (strength === null || heldBack(plan)) return null;
	const size = aboveFloor(VERB_TUNING.sizeFloor, strength);
	const { height, radius, thick, roll, rain } = VERB_TUNING.cloud;
	// R-36: over a standing column the bank is that column's crown.
	const crowned = plan.forms.includes('thunderhead') ? VERB_TUNING.thunderhead : null;
	const crown = crowned ? columnCrown(plan) : null;
	return verbTrack(
		'cloud',
		strength,
		{
			height: crown ? crown.z : height * size,
			radius: radius * size * (crowned?.spread ?? 1),
			thick: thick * size,
			roll: roll * size,
			over: crown ? { x: crown.x, y: crown.y } : { x: 0, y: 0 },
			rain: rain * (crowned?.rain ?? 1),
			feed: crowned?.feed ?? 1
		},
		population
	);
}

/** R-25. Collection ink rains matter in from above and around. */
export function gatherTrack(plan: SpellPlan, population: Population): Track<'gather'> | null {
	const strength = strengthOf(plan.verbs.gather);
	// R-43: with float on the seal the two are one ring of bodies (`orbit.ts`).
	if (strength === null || plan.forms.includes('moons') || heldBack(plan)) return null;
	const size = aboveFloor(VERB_TUNING.sizeFloor, strength);
	const { radius, speed, mound } = VERB_TUNING.gather;
	return verbTrack(
		'gather',
		strength,
		{ radius: radius * size, speed: speed * size, mound: mound * size },
		population
	);
}

/** R-26. Float ink hangs matter weightless over the seal. */
export function floatTrack(plan: SpellPlan, population: Population): Track<'float'> | null {
	const strength = strengthOf(plan.verbs.float);
	if (strength === null || plan.forms.includes('moons') || heldBack(plan)) return null;
	const size = aboveFloor(VERB_TUNING.sizeFloor, strength);
	const { radius, height, turn } = VERB_TUNING.float;
	return verbTrack(
		'float',
		strength,
		{ radius: radius * size, height: height * size, turn },
		population
	);
}

/** R-27. Crush ink raises a lump and breaks it, and drawn inverted it reforms one. */
export function crumbleTrack(plan: SpellPlan, population: Population): Track<'crumble'> | null {
	const strength = strengthOf(plan.verbs.crush);
	if (strength === null) return null;
	const size = aboveFloor(VERB_TUNING.sizeFloor, strength);
	const { height, size: across, periodMs, shatter } = VERB_TUNING.crumble;
	// R-41: with dispersion on the seal the grains are thrown as its spray.
	const thrown = plan.forms.includes('shrapnel') ? VERB_TUNING.shrapnel : null;
	return verbTrack(
		'crumble',
		strength,
		{
			height: height * size,
			size: across * size,
			periodMs: periodMs * (thrown?.sooner ?? 1),
			shatter: shatter * size * (thrown?.throw ?? 1),
			reform: plan.verbs.crush < 0
		},
		population
	);
}
