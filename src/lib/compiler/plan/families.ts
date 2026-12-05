/**
 * @file Pass one of the Plan layer: which family each sign pays its ink into.
 *
 * R-13 gives every sign family its own verb and its own budget, so nothing
 * overrides anything. A sign lands in exactly one family here, or in `power`
 * when its manifestation has no ruling yet. `resolvePlan` then resolves each
 * family on its own.
 *
 * @example
 * const budgets = gatherFamilies(reading.signs);
 * budgets.column; // every column and dispersion sign
 */

import type { SignReading } from '../../types.js';

export type Family =
	| 'column'
	| 'region'
	| 'levitation'
	| 'pull'
	| 'convergence'
	| 'weave'
	| 'billow'
	| 'gather'
	| 'float'
	| 'crush'
	| 'echo';

/**
 * Which verb a manifestation speaks. Every manifestation the dictionary can emit
 * needs a row (PDF defect I): one missing row used to mean a sign silently did
 * nothing. Anything not listed still pays its ink into the budget and says so in
 * a note, so a new sign is visible the day it is authored.
 */
const MANIFESTATION_FAMILY: Record<string, Family> = {
	column: 'column',
	// R-08: dispersion contributes identically to (S, P, C, Gamma). What differs
	// is timing, and timing is a note the score reads.
	dispersion: 'column',
	directed: 'region',
	levitation: 'levitation',
	pull: 'pull',
	convergence: 'convergence',
	weave: 'weave',
	// R-24 to R-28: the five families that once paid power and nothing else.
	billowing: 'billow',
	collection: 'gather',
	float: 'float',
	crush: 'crush',
	repetition: 'echo'
};

export interface FamilyBudgets {
	column: SignReading[];
	region: SignReading[];
	levitation: SignReading[];
	pull: SignReading[];
	convergence: SignReading[];
	weave: SignReading[];
	billow: SignReading[];
	gather: SignReading[];
	float: SignReading[];
	crush: SignReading[];
	echo: SignReading[];
	/** Signs with no ruling yet, whose only contribution is power. */
	power: SignReading[];
	/** Manifestations with no ruling yet, unique and sorted so notes stay stable. */
	unmodeled: string[];
	/** R-08: the seal carries dispersion ink, so its body beat is a slow leak. */
	leak: boolean;
}

/** Pass one: every sign lands in exactly one family's budget, or in `power`. */
export function gatherFamilies(signs: SignReading[]): FamilyBudgets {
	const budgets: FamilyBudgets = {
		column: [],
		region: [],
		levitation: [],
		pull: [],
		convergence: [],
		weave: [],
		billow: [],
		gather: [],
		float: [],
		crush: [],
		echo: [],
		power: [],
		unmodeled: [],
		leak: false
	};
	const unmodeled = new Set<string>();
	for (const sign of signs) {
		const family = MANIFESTATION_FAMILY[sign.manifestation];
		if (!family) {
			unmodeled.add(sign.manifestation);
			budgets.power.push(sign);
			continue;
		}
		budgets[family].push(sign);
		budgets.leak ||= sign.manifestation === 'dispersion';
	}
	budgets.unmodeled = [...unmodeled].sort();
	return budgets;
}
