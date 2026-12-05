/**
 * R-18 for a whirl. A column outruns a levitation pair's spring. A whirl turns
 * in place and cannot, so summed with the spring it was wrung onto the hover
 * locus as a spike. The pair gives back its draw on whatever a live whirl is
 * turning, and draws as it always did where nothing turns.
 */

import assert from 'node:assert/strict';
import test from 'node:test';

import {
	blankSample,
	FlowField,
	type FieldSample,
	type FieldTerm
} from '../src/lib/cast/field/field.js';
import { createHoldTerm, type HoldTerm } from '../src/lib/cast/field/hold.js';
import { createWhirlTerm, type WhirlTerm } from '../src/lib/cast/field/whirl.js';
import { advanceTo, castFor, reportOf, scoreFor } from './castHarness.js';
import { at, near } from './flowSample.js';

const SOURCE = { signature: 'test-held-whirl', duration: 4 };
/** Late in the body of a four second cast, on a whole step. */
const BODY_MS = 2600;
/** A height on the funnel's wall, well under its crown and off the pair's locus. */
const WALL_Z = 0.5;

/** A funnel in the middle of its body beat. */
function liveWhirl(): WhirlTerm {
	const whirl = createWhirlTerm();
	whirl.spin = 2;
	whirl.foot = 0.2;
	whirl.crown = 0.7;
	whirl.height = 2;
	whirl.updraft = 2;
	whirl.feed = 1.5;
	whirl.spill = 1;
	whirl.strength = 1;
	return whirl;
}

/** A pair with a full grip, hovering over the seal's centre. */
function grip(): HoldTerm {
	const hold = createHoldTerm();
	hold.atZ = 1.1;
	hold.pull = 2;
	hold.strength = 1;
	return hold;
}

/** What the composed flow says at one place: every term added, then every gate. */
function flowAt(terms: FieldTerm[], x: number, z: number): FieldSample {
	const field = new FlowField();
	for (const term of terms) {
		field.add(term);
	}
	const sample = blankSample();
	sample.x = x;
	sample.z = z;
	field.sample('own', sample, 0);
	return sample;
}

/** Where the funnel's wall stands at a height: the arm at which it turns matter hardest. */
function wallAt(whirl: WhirlTerm, z: number): number {
	let wall = 0;
	let most = 0;
	for (let x = 0.02; x < 1.5; x += 0.001) {
		const turning = flowAt([whirl], x, z).turning;
		if (turning > most) {
			most = turning;
			wall = x;
		}
	}
	return wall;
}

function speed(sample: FieldSample): number {
	return Math.hypot(sample.ux, sample.uy, sample.uz);
}

test('R-18: on the wall of a live whirl the pair gives its draw back', () => {
	const whirl = liveWhirl();
	const wall = wallAt(whirl, WALL_Z);
	const alone = flowAt([whirl], wall, WALL_Z);
	const held = flowAt([whirl, grip()], wall, WALL_Z);

	assert.ok(alone.turning > 0.99, 'the wall is where the whirl turns matter');
	assert.ok(speed(at(grip(), wall, 0, WALL_Z)) > 0.5, 'and the spring alone draws hard there');
	near(held.ux, alone.ux, 'the drive across the wall is the whirl own', 0.02);
	near(held.uy, alone.uy, 'the turn is the whirl own', 0.02);
	near(held.uz, alone.uz, 'the climb is the whirl own', 0.02);
});

test('R-18: the pair still draws whatever has left the wall', () => {
	const whirl = liveWhirl();
	const outside = wallAt(whirl, WALL_Z) + 0.9;
	const alone = flowAt([whirl], outside, WALL_Z);
	const held = flowAt([whirl, grip()], outside, WALL_Z);
	const spring = at(grip(), outside, 0, WALL_Z);

	assert.ok(alone.turning < 0.05, 'nothing turns this far out');
	assert.ok(spring.ux < -0.5, 'the spring draws in toward its locus');
	near(held.ux - alone.ux, spring.ux, 'and that draw is still in the sum', 0.1);
});

test('R-18: the grip winning on coast is the same rule, with the turn wound down', () => {
	const whirl = liveWhirl();
	const wall = wallAt(whirl, WALL_Z);
	whirl.strength = 0.2;
	const coasting = flowAt([whirl, grip()], wall, WALL_Z);
	const spring = at(grip(), wall, 0, WALL_Z);
	const whirlAlone = flowAt([whirl], wall, WALL_Z);

	const kept = (coasting.ux - whirlAlone.ux) / spring.ux;
	assert.ok(kept > 0.7, `most of the spring's draw is back: ${kept}`);
});

test('the rule reads the sum, so the order the terms were added in does not matter', () => {
	const wall = wallAt(liveWhirl(), WALL_Z);
	const whirlFirst = flowAt([liveWhirl(), grip()], wall, WALL_Z);
	const holdFirst = flowAt([grip(), liveWhirl()], wall, WALL_Z);

	near(holdFirst.ux, whirlFirst.ux, 'across');
	near(holdFirst.uy, whirlFirst.uy, 'around');
	near(holdFirst.uz, whirlFirst.uz, 'up');
});

test('a pair with no whirl beside it is summed exactly as its own term says', () => {
	for (const [x, z] of [
		[0.05, 0.3],
		[0.6, 1.1],
		[1.4, 2]
	]) {
		const composed = flowAt([grip()], x, z);
		const term = at(grip(), x, 0, z);
		assert.equal(composed.turning, 0);
		assert.equal(composed.ux, term.ux);
		assert.equal(composed.uz, term.uz);
	}
});

test('R-18: a held whirl stands as tall as a free one', () => {
	const held = castFor(scoreFor('held-whirl', 'fire', SOURCE));
	const free = castFor(scoreFor('spun-column', 'fire', SOURCE));
	advanceTo(held, BODY_MS);
	advanceTo(free, BODY_MS);

	const heldCrest = reportOf(held, 'vortex').detail.crest;
	const freeCrest = reportOf(free, 'vortex').detail.crest;
	assert.ok(freeCrest > 2, `the free funnel stands over the seal: ${freeCrest}`);
	assert.ok(
		heldCrest > 0.85 * freeCrest,
		`a grip does not wring the funnel down onto its locus: ${heldCrest} against ${freeCrest}`
	);
});
