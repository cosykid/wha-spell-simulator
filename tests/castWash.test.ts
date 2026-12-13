/**
 * The wash painter's pure parts: the style rows a paint reads and the trail a
 * stroke is drawn along. The painter's pixels are GPU work and the look tier
 * owns them. What is pinned here is what a row has to keep for a paint to be
 * sound, and that a trail is a function of the step count alone.
 */

import assert from 'node:assert/strict';
import test from 'node:test';

import { MOTION, type VolumeElement } from '../src/lib/cast/volume/elements.js';
import { INKS, rampJs } from '../src/lib/cast/volume/pigment.js';
import { RESIDUE } from '../src/lib/cast/volume/residue.js';
import { TRAIL, TRAIL_SPAN_S, Trail } from '../src/lib/cast/volume/trail.js';
import { STEP_S } from '../src/lib/cast/volume/tuning.js';
import { WASH_STYLE } from '../src/lib/cast/volume/wash/table.js';

const ELEMENTS = Object.keys(MOTION) as VolumeElement[];

/** How far the test tracer moves along x each step. */
const STRIDE_X = 0.01;

/** A one-seat trail whose tracer has flown `steps` steps along x from the origin. */
function flown(steps: number, trail = new Trail(1)): { trail: Trail; pos: Float32Array } {
	const pos = new Float32Array(3);
	const alive = new Uint8Array([1]);
	trail.seed(0, 0, 0, 0);
	for (let step = 1; step <= steps; step += 1) {
		pos[0] = step * STRIDE_X;
		trail.advance(pos, alive);
	}
	return { trail, pos };
}

/** Where the test tracer was `stepsAgo` steps ago, by its trail. */
function xAgo(flight: { trail: Trail; pos: Float32Array }, stepsAgo: number): number {
	const out = new Float32Array(3);
	flight.trail.at(0, flight.pos, stepsAgo * STEP_S, out, 0);
	return out[0];
}

test('every element row has a wash style whose strides can be walked', () => {
	for (const element of ELEMENTS) {
		const row = WASH_STYLE[element];
		assert.ok(row, `${element} has no wash style`);
		// A stride of zero never reaches the end of a population.
		for (const stride of [row.strokeEvery, row.fleckEvery]) {
			assert.ok(Number.isInteger(stride) && stride >= 1, `${element} has a stride of ${stride}`);
		}
		assert.ok(Number.isInteger(row.cells.every) && row.cells.every >= 0, `${element} cells.every`);
		assert.ok(row.sigma > 0 && row.level > 0 && row.bands >= 1, `${element} has no body to edge`);
	}
});

test('what counts as heat adds to one on every row', () => {
	for (const element of ELEMENTS) {
		const { youth, speed, height } = WASH_STYLE[element].heat;
		assert.ok(Math.abs(youth + speed + height - 1) < 1e-9, `${element} heat shares`);
	}
});

test('the ink line runs dark against the wash it is drawn on: the contour is ink, never light', () => {
	const wash = { r: 0, g: 0, b: 0 };
	for (const element of ELEMENTS) {
		const ink = INKS[element];
		rampJs(element, WASH_STYLE[element].tone.base, wash);
		const inkValue = ink[0] + ink[1] + ink[2];
		const washValue = wash.r + wash.g + wash.b;
		assert.ok(inkValue < washValue, `${element} line is brighter than its wash`);
	}
});

test('no row draws a stroke back over more path than a tracer remembers', () => {
	for (const element of ELEMENTS) {
		assert.ok(WASH_STYLE[element].strokeSpan <= TRAIL_SPAN_S, `${element} strokeSpan`);
	}
});

test('crystal is the one row painted as shards, and only it and earth are in pieces', () => {
	const shards = ELEMENTS.filter((element) => WASH_STYLE[element].cells.shards);
	const pieces = ELEMENTS.filter((element) => WASH_STYLE[element].cells.every > 0);
	assert.deepEqual(shards, ['crystal']);
	assert.deepEqual(pieces.sort(), ['crystal', 'earth']);
});

test('a row is a hand of its own: no two rows are painted alike', () => {
	const hands = new Set(ELEMENTS.map((element) => JSON.stringify(WASH_STYLE[element])));
	assert.equal(hands.size, ELEMENTS.length);
});

test('R-39: a row is painted with a stain and a veil exactly when its matter leaves one', () => {
	for (const element of ELEMENTS) {
		const { stain, veil } = WASH_STYLE[element];
		assert.equal(stain.amount > 0, RESIDUE[element].stain !== null, `${element} stain`);
		assert.equal(veil.amount > 0, RESIDUE[element].veil !== null, `${element} veil`);
		// An edge at or under no stain at all would paint the whole page.
		assert.ok(stain.level > 0 && stain.soft > 0, `${element} has a stain with no edge`);
	}
});

test('R-39: light is the one row that lights the page it stands on', () => {
	const lit = ELEMENTS.filter((element) => WASH_STYLE[element].lit.shade > 0);
	assert.deepEqual(lit, ['light']);
	assert.ok(WASH_STYLE.light.lit.reach > 0, 'the shade never lifts');
});

test('a newborn has been nowhere but its birth site', () => {
	const trail = new Trail(2);
	trail.seed(1, 0.3, -0.2, 0.7);
	const pos = new Float32Array([0, 0, 0, 0.3, -0.2, 0.7]);
	const out = new Float32Array(3);
	for (const ageS of [0, 0.05, TRAIL_SPAN_S, 10]) {
		trail.at(1, pos, ageS, out, 0);
		assert.deepEqual([...out], [...new Float32Array([0.3, -0.2, 0.7])]);
	}
});

test('a trail ends at the live tracer and runs back through where it was', () => {
	// Three steps past a sample, so the newest stretch is read off the live place.
	const steps = 103;
	const flight = flown(steps);
	const remembered = Math.round(TRAIL_SPAN_S / STEP_S);
	for (const stepsAgo of [0, 1, 3, 4, 17, remembered]) {
		const expected = (steps - stepsAgo) * STRIDE_X;
		assert.ok(Math.abs(xAgo(flight, stepsAgo) - expected) < 1e-5, `${stepsAgo} steps ago`);
	}
});

test('past its span a trail holds its oldest place', () => {
	const steps = 100;
	const flight = flown(steps);
	const oldest = (steps - (TRAIL.samples - 1) * TRAIL.stride) * STRIDE_X;
	assert.ok(Math.abs(xAgo(flight, 500) - oldest) < 1e-5);
});

test('a trail is a function of the step count: a reset one replays a fresh one', () => {
	const used = flown(13).trail;
	used.reset();
	const replayed = flown(57, used);
	const fresh = flown(57);
	for (const stepsAgo of [0, 2, 9, 21, 40]) {
		assert.equal(xAgo(replayed, stepsAgo), xAgo(fresh, stepsAgo));
	}
});
