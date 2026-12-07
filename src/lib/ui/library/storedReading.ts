/**
 * @file A stored row's reading, performed under today's canon.
 *
 * A row keeps the IR it was saved with, plan included. That plan records the
 * rulings and the plan shape of the day it was saved, and the score compiler
 * reads today's. So a replay never performs a stored plan. It keeps the stored
 * reading, which says what the seal's ink is, and resolves the plan again.
 *
 * The reading also names each sign's manifestation as the dictionary authored
 * it that day, and casting the spell reads its drawing under the dictionary
 * that is running. So a replay takes each manifestation from that dictionary
 * too, and a preview shows what a cast gives.
 */
import { resolvePlan } from '../../compiler/plan/resolvePlan.js';
import type { Dictionary, SealReading, SignReading, SpellIR, Vector } from '../../types.js';

/** Sign id to the manifestation the running dictionary authors it as. */
export type SignManifestations = ReadonlyMap<string, string>;

function isVector(value: unknown): value is Vector {
	const vector = value as Vector | null;
	return !!vector && Number.isFinite(vector.x) && Number.isFinite(vector.y);
}

function isSignReading(value: unknown): value is SignReading {
	const sign = value as SignReading | null;
	return (
		!!sign &&
		typeof sign.id === 'string' &&
		typeof sign.manifestation === 'string' &&
		typeof sign.facingClass === 'string' &&
		isVector(sign.at) &&
		isVector(sign.facing) &&
		Number.isFinite(sign.length) &&
		Number.isFinite(sign.facingTrust) &&
		Number.isFinite(sign.power)
	);
}

/**
 * The row's reading, if it holds one this code can resolve. A row is JSON from
 * a database, typed on trust, so the shape is checked before it is believed.
 */
export function storedReading(stored: Partial<SpellIR>): SealReading | null {
	const reading = stored.reading;
	if (!reading || !Array.isArray(reading.signs) || !Array.isArray(reading.notes)) {
		return null;
	}
	if (!Number.isFinite(reading.quality) || !reading.signs.every(isSignReading)) {
		return null;
	}
	return reading;
}

/** What a dictionary authors each of its signs as. */
export function signManifestations(dictionary: Dictionary): SignManifestations {
	const authored = new Map<string, string>();
	for (const sign of dictionary.signs) {
		const manifestation = sign.semantic?.manifestation;
		if (manifestation != null) {
			authored.set(sign.id, manifestation);
		}
	}
	return authored;
}

/**
 * The reading with each sign named as the dictionary authors it now. A sign the
 * dictionary no longer holds keeps the name it was stored with. The stored
 * reading is not written to, and comes back itself when nothing was renamed.
 */
function readAsAuthored(reading: SealReading, authored: SignManifestations): SealReading {
	let renamed = false;
	const signs = reading.signs.map((sign) => {
		const manifestation = authored.get(sign.id) ?? sign.manifestation;
		if (manifestation === sign.manifestation) {
			return sign;
		}
		renamed = true;
		return { ...sign, manifestation };
	});
	return renamed ? { ...reading, signs } : reading;
}

/**
 * The stored IR with its reading named by the running dictionary and its plan
 * resolved again from that reading, or null when the row has no reading to
 * resolve.
 *
 * @example
 * const authored = signManifestations(await loadDictionary());
 * const ir = replanStored(detail.previewIr, authored) ?? (await rereadDrawing(detail));
 */
export function replanStored(stored: SpellIR, authored: SignManifestations): SpellIR | null {
	const kept = storedReading(stored);
	if (!kept) {
		return null;
	}
	try {
		const reading = readAsAuthored(kept, authored);
		return { ...stored, reading, plan: resolvePlan(reading) };
	} catch (error) {
		console.error('stored reading did not resolve, re-reading the drawing', error);
		return null;
	}
}
