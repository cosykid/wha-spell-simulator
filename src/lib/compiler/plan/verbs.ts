/**
 * @file R-24 to R-28: the five sign families that used to pay power and
 * nothing else, each as the one number its verb is sized from.
 *
 * Billowing raises a cloud, collection rains matter in, float hangs it
 * weightless, crush breaks it to grains and repetition rewinds it. None of
 * them is a force pair, so none of them folds: orientation is ignored the way
 * the lens ignores it, and only the drawn length counts. Crush is the one
 * exception, because the dictionary rules an inverted crush that reforms.
 *
 * @example
 * resolveVerbs({ billow, gather, float, crush, echo }).crush; // negative reforms
 */

import { foldAggregate } from './columns.js';
import type { SignReading, SignVerbs } from '../../types.js';

/** The families this file sizes, as `resolvePlan` gathered them. */
export interface VerbInk {
	billow: SignReading[];
	gather: SignReading[];
	float: SignReading[];
	crush: SignReading[];
	echo: SignReading[];
}

/** Outward convergence past this reads as a crush drawn inverted. */
const INVERTED_BELOW = -1e-6;

function inkOf(signs: SignReading[]): number {
	return signs.reduce((total, sign) => total + sign.length, 0);
}

/**
 * R-27. A crush sign breaks matter apart, and drawn inverted it reforms what
 * was broken. Inverted is read the way R-07 reads a fan: the family's own
 * convergence is negative when its signs face out of the seal.
 */
function resolveCrush(signs: SignReading[]): number {
	const ink = inkOf(signs);
	return foldAggregate(signs).convergence < INVERTED_BELOW ? -ink : ink;
}

export function resolveVerbs(ink: VerbInk): SignVerbs {
	return {
		billow: inkOf(ink.billow),
		gather: inkOf(ink.gather),
		float: inkOf(ink.float),
		crush: resolveCrush(ink.crush),
		echo: inkOf(ink.echo)
	};
}

/** A plan that carries none of the five verbs. */
export const NO_VERBS: SignVerbs = { billow: 0, gather: 0, float: 0, crush: 0, echo: 0 };
