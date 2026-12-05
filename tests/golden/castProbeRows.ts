/**
 * @file How a probe row is written: the moments of a 4-second cast a row may
 * name, and the helpers that group rows by the cast they probe. Both probe
 * tables read it, so a moment means the same thing in each.
 *
 * @example
 * ...on('float', [{ atMs: BODY_MS, of: 'float', expect, rulingId: 'R-26', claim }])
 */

import { LAB_PRESETS } from '../../src/lib/ui/spellEffectLabPresets.js';
import type { CastProbe } from './castProbeMetrics.js';

/** Inside the 980ms charge beat, on a whole frame of the stage's step. */
export const CHARGE_MS = 850;
/** Early in the body of a 4-second cast, while the strike's throw still shows. */
export const EARLY_BODY_MS = 1600;
/** Late in the body of a 4-second cast, where the slow forms have arrived. */
export const BODY_MS = 2600;
/** Inside the release, where the drive has eased and a grip can take hold. */
export const RELEASE_MS = 3000;
/** The end of the release, where what coasted has had time to come to rest. */
export const LATE_RELEASE_MS = 3550;

/** Loud enough to be a mark on the paper rather than a rounding artefact. */
export const SILENT = 1e-9;

/** Rows that all probe one subject, so the name is written once per group. */
export function on(subject: string, rows: Array<Omit<CastProbe, 'subject'>>): CastProbe[] {
	return rows.map((row) => ({ subject, ...row }));
}

/** A row every lab preset owes, because R-10's world is the same in all of them. */
export function onEveryPreset(row: Omit<CastProbe, 'subject'>): CastProbe[] {
	return LAB_PRESETS.map((preset) => ({ subject: preset.id, ...row }));
}
