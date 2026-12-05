/**
 * A stored spell is performed under today's canon. The library replays a row
 * saved months ago, and the plan saved with it has the shape and the rulings
 * of that day. When the plan gained fields, every older row stopped playing,
 * because the score compiler read fields the stored plan did not have. So the
 * replay keeps the stored reading and resolves the plan again.
 *
 * The stored reading names each sign as the dictionary authored it that day.
 * Casting the spell reads its drawing under the running dictionary, so the
 * replay names each sign from that dictionary too.
 */

import assert from 'node:assert/strict';
import test from 'node:test';

import { compileScore, scoreTracks } from '../src/lib/cast/score/compileScore.js';
import { classifyTwist } from '../src/lib/compiler/reading/facing.js';
import { resolvePlan } from '../src/lib/compiler/plan/resolvePlan.js';
import {
	replanStored,
	signManifestations,
	storedReading
} from '../src/lib/ui/library/storedReading.js';
import { signedAngleDifferenceDeg, vectorFromAngleDeg } from '../src/lib/utils/geometry.js';
import type { Dictionary, SealReading, SignReading, SpellIR, SpellPlan } from '../src/lib/types.js';
import { readRealDictionary } from './dictionaryFixtures.js';

/** What the dictionary in this checkout authors each sign as. */
const TODAY = signManifestations(readRealDictionary());

function sign(manifestation: string, atDeg: number, twistDeg = 0): SignReading {
	const facingDeg = atDeg + 180 + twistDeg;
	return {
		id: manifestation,
		manifestation,
		at: vectorFromAngleDeg(atDeg),
		length: 1,
		facing: vectorFromAngleDeg(facingDeg),
		facingClass: classifyTwist(signedAngleDifferenceDeg(atDeg + 180, facingDeg)),
		facingSource: 'ml-pose',
		facingTrust: 0.9,
		power: 0.7
	};
}

/** A whirl seal, the kind the library's top rows are: columns ringed by slanted pulls. */
function whirlReading(): SealReading {
	return {
		signs: [
			...[0, 90, 180, 270].map((atDeg) => sign('column', atDeg)),
			...[45, 135, 225, 315].map((atDeg) => sign('pull', atDeg, 45))
		],
		sigil: 'fire',
		element: 'fire',
		quality: 0.9,
		symmetry: null,
		notes: []
	};
}

/**
 * A ring of float signs as a row saved before float had a verb of its own
 * holds them, when the dictionary authored the sign as levitation.
 */
function floatRingSavedAsLevitation(): SealReading {
	return {
		signs: [0, 60, 120, 180, 240, 300].map((atDeg) => ({
			...sign('levitation', atDeg),
			id: 'float'
		})),
		sigil: 'water',
		element: 'water',
		quality: 0.9,
		symmetry: null,
		notes: []
	};
}

/** The fields a stored row carries that a replay reads. The rest of the IR rides along. */
function storedRow(reading: SealReading | undefined, plan: SpellPlan | undefined): SpellIR {
	return {
		signature: 'spell:stored',
		duration: 5,
		sigil: 'fire',
		element: 'fire',
		reading,
		plan
	} as unknown as SpellIR;
}

/** A plan as a row saved before the forms pass holds it: without the fields that pass added. */
function planSavedBeforeForms(reading: SealReading): SpellPlan {
	const {
		forms: _forms,
		verbs: _verbs,
		footprint: _footprint,
		spray: _spray,
		...older
	} = resolvePlan(reading);
	return older as SpellPlan;
}

test('a row saved under an older plan shape is planned again and performs', () => {
	const reading = whirlReading();
	const stored = storedRow(reading, planSavedBeforeForms(reading));

	const replanned = replanStored(stored, TODAY);

	assert.ok(replanned, 'a row with a reading is planned from it');
	assert.deepEqual(replanned.plan, resolvePlan(reading), 'under the canon that is running');
	const score = compileScore(replanned.plan, replanned);
	assert.ok(
		scoreTracks(score).some((track) => track.kind === 'vortex'),
		'and the whirl it drew is scored'
	);
});

test('a stored plan is never performed, even one of the current shape', () => {
	const reading = whirlReading();
	const stale = { ...resolvePlan(reading), circulation: 99, notes: [] };

	const replanned = replanStored(storedRow(reading, stale), TODAY);

	assert.equal(replanned?.plan.circulation, resolvePlan(reading).circulation);
	assert.ok(replanned?.plan.notes.includes('spun-column'));
});

test('replanning keeps the row and its reading as they were stored', () => {
	const reading = whirlReading();
	const stored = storedRow(reading, planSavedBeforeForms(reading));

	const replanned = replanStored(stored, TODAY);

	assert.equal(replanned?.reading, reading);
	assert.equal(replanned?.signature, stored.signature);
	assert.equal(replanned?.duration, stored.duration);
	assert.equal(replanned?.sigil, 'fire');
});

test('a row with no reading is left for its drawing to be read again', () => {
	assert.equal(storedReading(storedRow(undefined, undefined)), null);
	assert.equal(replanStored(storedRow(undefined, undefined), TODAY), null);
});

test('a reading that is not one is not believed', () => {
	const whole = whirlReading();
	const noFacing = { ...whole, signs: [{ ...whole.signs[0], facing: undefined }] };
	const notANumber = { ...whole, signs: [{ ...whole.signs[0], length: Number.NaN }] };
	const noSigns = { ...whole, signs: 'eight' };

	for (const broken of [noFacing, notANumber, noSigns]) {
		const stored = storedRow(broken as unknown as SealReading, undefined);
		assert.equal(storedReading(stored), null);
		assert.equal(replanStored(stored, TODAY), null);
	}
});

test('a stored sign is named as the running dictionary authors it', () => {
	const reading = floatRingSavedAsLevitation();
	const asStored = resolvePlan(reading);

	const replanned = replanStored(storedRow(reading, asStored), TODAY);

	assert.ok(asStored.hold, 'the name it was saved with asks for a held body');
	assert.ok(replanned, 'the row still resolves');
	assert.ok(
		replanned.reading?.signs.every((entry) => entry.manifestation === 'float'),
		'every float sign is read as float'
	);
	assert.equal(replanned.plan.hold, null, 'so nothing is held');
	assert.ok(replanned.plan.verbs.float > 0, 'and the float verb is what a cast gives');
});

test('renaming a sign leaves the stored reading as it was saved', () => {
	const reading = floatRingSavedAsLevitation();

	const replanned = replanStored(storedRow(reading, undefined), TODAY);

	assert.notEqual(replanned?.reading, reading);
	assert.ok(reading.signs.every((entry) => entry.manifestation === 'levitation'));
});

test('a sign the dictionary no longer holds keeps the name it was stored with', () => {
	const whole = whirlReading();
	const reading = {
		...whole,
		signs: whole.signs.map((entry) =>
			entry.id === 'column' ? { ...entry, id: 'retired-column' } : entry
		)
	};

	const replanned = replanStored(storedRow(reading, undefined), TODAY);

	assert.equal(replanned?.reading, reading, 'nothing was renamed');
	assert.deepEqual(replanned?.plan, resolvePlan(whole), 'and it plans as the sign it was read as');
});

test('the running dictionary authors float as its own verb and names every sign', () => {
	const dictionary = readRealDictionary();

	assert.equal(TODAY.get('float'), 'float');
	assert.equal(TODAY.get('levitation'), 'levitation');
	assert.equal(TODAY.get('region'), 'directed');
	assert.equal(TODAY.size, dictionary.signs.length, 'no sign is left without a name');
});

test('a dictionary sign with no authored manifestation renames nothing', () => {
	const dictionary = {
		sigils: [],
		signs: [{ id: 'float', displayName: 'Float' }]
	} as Dictionary;
	const reading = floatRingSavedAsLevitation();

	const replanned = replanStored(storedRow(reading, undefined), signManifestations(dictionary));

	assert.equal(replanned?.reading, reading);
});
