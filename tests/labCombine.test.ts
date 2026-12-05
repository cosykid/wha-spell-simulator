/**
 * The lab's second ingredient: two presets' signs drawn on one seal. What is
 * pinned is that the second set is fitted into the gaps of the first as a
 * whole, so every sign still faces the seal the way its preset drew it, and
 * that a pair read this way resolves to the form the two make together.
 */

import assert from 'node:assert/strict';
import test from 'node:test';

import { resolvePlan } from '../src/lib/compiler/plan/resolvePlan.js';
import { readPresetSeal } from '../src/lib/ui/spellEffectLab.js';
import { clearestTurnDeg, combineSigns, turnSign } from '../src/lib/ui/spellEffectLabCombine.js';
import { presetById } from '../src/lib/ui/spellEffectLabPresets.js';
import { inward, signsAt, verbSigns } from '../src/lib/ui/spellEffectLabSigns.js';

/** Columns at these bearings, each turned into the seal. */
function columnsAt(angles: number[]) {
	return signsAt(angles, (angleDeg) => ({
		id: 'column',
		manifestation: 'column',
		facingDeg: inward(angleDeg)
	}));
}

test('a second set is turned as a whole to where it sits furthest from the first', () => {
	const base = columnsAt([90, 210, 330]);
	// Three more on the same bearings fit half way between, and the smallest such turn wins.
	assert.equal(clearestTurnDeg(base, verbSigns('billowing', 'billowing', [90, 210, 330])), 60);
	// A set that is already clear of the first stays where it was drawn.
	assert.equal(clearestTurnDeg(base, verbSigns('billowing', 'billowing', [30, 150, 270])), 0);
	// With nothing to fit round there is nothing to turn.
	assert.equal(clearestTurnDeg([], base), 0);
	assert.equal(clearestTurnDeg(base, []), 0);
});

test('a turned sign is carried round the ring and still faces the seal as it did', () => {
	const [drawn] = columnsAt([90]);
	const turned = turnSign(drawn, 60);
	assert.equal(turned.angleDeg, 150);
	assert.equal(turned.directedOrientationDeg, inward(150));
	assert.equal(turned.orientationDeg, inward(150) % 180);
	assert.equal(turned.radiusNorm, drawn.radiusNorm);
	assert.notEqual(turned.candidateId, drawn.candidateId, 'two copies of one sign share an id');
	assert.equal(turnSign(drawn, 0), drawn, 'a sign that is not turned was copied');
});

test('both sets are on the ring, the first untouched and first', () => {
	const base = columnsAt([90, 210, 330]);
	const extra = verbSigns('billowing', 'billowing', [90, 210, 330]);
	const both = combineSigns(base, extra);
	assert.deepEqual(both.slice(0, 3), base);
	assert.deepEqual(
		both.slice(3).map((sign) => sign.angleDeg),
		[150, 270, 30]
	);
	assert.equal(new Set(both.map((sign) => sign.candidateId)).size, both.length);
});

test('R-36: two presets cast together resolve to the form their signs make', () => {
	const both = combineSigns(presetById('column-balanced').signs, presetById('billowing').signs);
	const plan = resolvePlan(readPresetSeal(both, 'water'));
	assert.ok(
		plan.forms.includes('thunderhead'),
		`the pair made ${plan.forms.join(', ') || 'nothing'}`
	);
	// Each alone makes no such thing.
	const alone = resolvePlan(readPresetSeal(presetById('billowing').signs, 'water'));
	assert.ok(!alone.forms.includes('thunderhead'));
});
