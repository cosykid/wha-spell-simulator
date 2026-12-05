/**
 * What two signs make of each other on one seal (R-36, R-40 to R-42): the
 * thunderhead a column carries its bank up into, the palm a column's crown
 * arcs out as, the shrapnel a crush makes of what a column throws, and the
 * waterspout that stands in its own pool.
 *
 * None of them is a new cell. Each is two cells the plan has told about each
 * other, so every claim here is read off the matter and set beside the plain
 * form it was made from. The cells' own contract is `cellsKinds.test.ts` and
 * `cellsForms.test.ts`, and R-43's moons, which are a cell of their own, are
 * in the second.
 */

import assert from 'node:assert/strict';
import test from 'node:test';

import { advanceTo, aloftShare, castFor, insideBeat, reportOf, scoreFor } from './castHarness.js';
import type { HeadlessCast } from './castHarness.js';

const SOURCE = { signature: 'test-forms', duration: 4 };

/** A row the flow carries and two it has to throw. */
const ROWS = ['fire', 'water', 'earth'] as const;
const HEAVY = ['water', 'earth'] as const;

/** The body beat's share by which a bank has gathered and has not yet rained. */
const GATHERED = 0.2;
/** The body beat's share by which a fed form has had time to stand. */
const LATE = 0.93;
/** The release's share by which what was let go has had time to leave. */
const LEFT = 0.9;

function cast(presetId: string, sigil: string): HeadlessCast {
	return castFor(scoreFor(presetId, sigil, SOURCE));
}

/** Two casts of one row, stepped to the same share of the same beat. */
function sideBySide(
	presets: readonly [string, string],
	sigil: string,
	beat: 'body' | 'release',
	share: number
): [HeadlessCast, HeadlessCast] {
	const pair = presets.map((preset) => cast(preset, sigil)) as [HeadlessCast, HeadlessCast];
	for (const one of pair) advanceTo(one, insideBeat(one, beat, share));
	return pair;
}

test('R-36: a column carries a billowing bank up to its crown, and the bank rains harder for it', () => {
	for (const sigil of ROWS) {
		const [storm, plain] = sideBySide(['thunderhead', 'billowing'], sigil, 'body', GATHERED);
		const head = reportOf(storm, 'cloud');
		const bank = reportOf(plain, 'cloud');
		assert.ok(
			head.detail.height > bank.detail.height * 1.3,
			`${sigil}: the bank was asked no higher`
		);
		assert.ok(
			head.at.z > bank.at.z + 0.25,
			`the ${sigil} bank hangs at ${head.at.z}, not on a crown`
		);
		// The column is still there under it.
		assert.ok(reportOf(storm, 'jet').marks > 0, `no ${sigil} column stands under the bank`);

		advanceTo(storm, insideBeat(storm, 'body'));
		advanceTo(plain, insideBeat(plain, 'body'));
		const pouring = reportOf(storm, 'cloud').detail.rain;
		assert.ok(
			pouring > reportOf(plain, 'cloud').detail.rain * 1.5,
			`the ${sigil} head rains ${pouring}`
		);
	}
});

test('R-36: let go, a thunderhead comes down on the seal', () => {
	for (const sigil of HEAVY) {
		const storm = cast('thunderhead', sigil);
		advanceTo(storm, insideBeat(storm, 'body', GATHERED));
		const hung = reportOf(storm, 'cloud').at.z;
		advanceTo(storm, insideBeat(storm, 'release', LEFT));
		assert.ok(reportOf(storm, 'cloud').at.z < hung * 0.3, `the ${sigil} head still hangs`);
		assert.ok(aloftShare(storm, 'cloud') < 0.6, `the ${sigil} head never landed`);
	}
});

test('R-40: dispersion over a column arcs out from its crown', () => {
	for (const sigil of ROWS) {
		const [palm, plain] = sideBySide(['palm', 'dispersion'], sigil, 'body', 0.5);
		const fronds = reportOf(palm, 'spray');
		const spray = reportOf(plain, 'spray');
		// The nozzle stands on the column, and so does what it throws.
		assert.ok(fronds.from.z > spray.from.z + 1, `the ${sigil} nozzle is on the paper`);
		assert.ok(fronds.at.z > spray.at.z + 1, `the ${sigil} fronds hang at ${fronds.at.z}`);
		assert.ok(reportOf(palm, 'jet').marks > 0, `the ${sigil} palm has no trunk`);
	}
});

test('R-40: the fronds of a heavy row fall away from the trunk', () => {
	for (const sigil of HEAVY) {
		const palm = cast('palm', sigil);
		advanceTo(palm, insideBeat(palm, 'body'));
		const thrown = reportOf(palm, 'spray');
		advanceTo(palm, insideBeat(palm, 'release', LEFT));
		const fallen = reportOf(palm, 'spray');
		assert.ok(fallen.at.z < thrown.at.z - 0.5, `the ${sigil} fronds still hang at ${fallen.at.z}`);
		assert.ok(
			fallen.detail.breadth > thrown.detail.breadth + 0.5,
			`the ${sigil} fronds fell on the trunk`
		);
		assert.ok(fallen.detail.breadth > 1.8, `the ${sigil} fronds reach ${fallen.detail.breadth}`);
	}
});

test('R-41: a crush over a column breaks its lump sooner and throws what it breaks', () => {
	for (const sigil of ROWS) {
		const [thrown, plain] = sideBySide(['shrapnel', 'crush'], sigil, 'body', 0.5);
		assert.ok(reportOf(thrown, 'crumble').detail.breaks >= 1, `no ${sigil} lump has broken yet`);
		assert.equal(
			reportOf(plain, 'crumble').detail.breaks,
			0,
			`a plain ${sigil} crush broke as soon`
		);

		advanceTo(thrown, insideBeat(thrown, 'body', LATE));
		advanceTo(plain, insideBeat(plain, 'body', LATE));
		const shards = reportOf(thrown, 'crumble').detail.reach;
		const grains = reportOf(plain, 'crumble').detail.reach;
		assert.ok(shards > grains * 1.5, `${sigil} shards reach ${shards} against ${grains}`);
	}
});

test('R-42: a spout stands in its pool and both turn the way the spout was drawn', () => {
	for (const sigil of ROWS) {
		const spell = cast('waterspout', sigil);
		advanceTo(spell, insideBeat(spell, 'body', LATE));
		const spout = reportOf(spell, 'vortex');
		const pool = reportOf(spell, 'whirlpool');
		const sense = Math.sign(spout.detail.spin);
		// No seed picks here. The pool takes its spout's sense.
		assert.equal(pool.detail.sense, sense, sigil);
		assert.ok(pool.detail.turn * sense > 0.8, `the ${sigil} pool turns ${pool.detail.turn}`);
		assert.ok(pool.at.z < 0.5, `the ${sigil} pool stands at ${pool.at.z}`);
		assert.ok(
			spout.detail.crest > pool.detail.crest + 1,
			`the ${sigil} spout is no taller than its pool`
		);
		assert.ok(
			spout.detail.breadth < pool.detail.breadth * 0.7,
			`the ${sigil} spout is as wide as its pool`
		);
	}
	// A row the flow carries shows the spout's own turn. Stone only rides up it.
	for (const sigil of ['fire', 'water']) {
		const spell = cast('waterspout', sigil);
		advanceTo(spell, insideBeat(spell, 'body', LATE));
		const spout = reportOf(spell, 'vortex');
		assert.ok(
			spout.detail.turn * Math.sign(spout.detail.spin) > 0.1,
			`${sigil}: ${spout.detail.turn}`
		);
	}
});
