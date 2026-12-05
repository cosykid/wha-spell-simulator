/**
 * R-28's rewind: repetition ink winds the cast's own matter back along the
 * paths it took, again and again. Pinned here are when a step is wound back,
 * what the path memory gives back, and that a rewound cast still replays
 * exactly, which is the contract every golden tier stands on.
 */

import assert from 'node:assert/strict';
import test from 'node:test';

import { STAGE, stepsFor } from '../src/lib/cast/stage/frames.js';
import { isRewinding, PathMemory, REWIND } from '../src/lib/cast/volume/rewind.js';
import { STEP_S } from '../src/lib/cast/volume/tuning.js';
import { advanceTo, castFor, reportOf, reportsOf, scoreFor, steppedTo } from './castHarness.js';

const SOURCE = { signature: 'test-rewind', duration: 4 };

/** The lengths of the first run and the first rewind, in steps, for this much ink. */
function cycleOf(echo: number): { run: number; back: number } {
	let step = 0;
	while (!isRewinding(echo, step)) step += 1;
	const run = step;
	while (isRewinding(echo, step)) step += 1;
	return { run, back: step - run };
}

test('R-28: with no repetition ink no step is ever wound back', () => {
	for (let step = 0; step < 3000; step += 1) {
		assert.equal(isRewinding(0, step), false, `step ${step}`);
	}
});

test('R-28: a cast runs, is wound back for a moment, and runs on, over and over', () => {
	const { run, back } = cycleOf(0.5);
	assert.equal(run, Math.round(REWIND.runS / STEP_S));
	assert.ok(back > 0);
	// The same beat every cycle, by the step count alone.
	for (let step = 0; step < (run + back) * 4; step += 1) {
		assert.equal(isRewinding(0.5, step), step % (run + back) >= run, `step ${step}`);
	}
	// It always runs for longer than it is taken back, so the cast still gets somewhere.
	assert.ok(run > back * 2);
});

test('R-28: more ink winds further back, and never further than is remembered', () => {
	const faint = cycleOf(0.1).back;
	const strong = cycleOf(2).back;
	assert.ok(strong > faint, 'more repetition ink rewinds no further');
	assert.ok(faint >= Math.floor(REWIND.backLeastS / STEP_S));
	assert.ok(cycleOf(1e6).back <= REWIND.samples - 2, 'a rewind outruns its own memory');
	assert.ok(cycleOf(1e6).back <= Math.round(REWIND.backMostS / STEP_S));
});

/** Seat 0 walking +x at `pace` a step for `steps` steps, written into a memory as it goes. */
function walked(memory: PathMemory, steps: number, pace = 0.1) {
	const pos = new Float32Array(6);
	const vel = new Float32Array(6);
	const alive = Uint8Array.from([1, 0]);
	memory.seed(0, 0, 0, 0);
	for (let step = 1; step <= steps; step += 1) {
		pos[0] = step * pace;
		memory.record(pos, alive);
	}
	return { pos, vel, alive };
}

test('R-28: a seat goes back along the path it took, moving the way it moved the first time', () => {
	const memory = new PathMemory(2);
	const { pos, vel, alive } = walked(memory, 20);
	// Twenty steps at a stride of two: places at 0.2, 0.4 ... 2.0.
	for (const expected of [1.8, 1.6, 1.4]) {
		assert.equal(memory.unwind(pos, vel, alive), true);
		assert.ok(Math.abs(pos[0] - expected) < 1e-6, `went back to ${pos[0]}, not ${expected}`);
		// Left moving forward at the speed it passed through at: it will run on from here.
		assert.ok(Math.abs(vel[0] - 0.1 / STEP_S) < 1e-3, `left moving at ${vel[0]}`);
	}
	assert.equal(pos[3], 0, 'a dead seat was moved');
});

test('R-28: a seat goes back no further than its birth, and a memory gives back only what it holds', () => {
	const memory = new PathMemory(2);
	const { pos, vel, alive } = walked(memory, 8);
	// Seat 1 is born late, far from where seat 0 has been.
	alive[1] = 1;
	pos[3] = 5;
	memory.seed(1, 5, 0, 0);
	let steps = 0;
	while (memory.unwind(pos, vel, alive)) steps += 1;
	assert.equal(steps, 4, 'four places were remembered');
	assert.equal(pos[3], 5, 'a newborn was wound back past its own birth');
	assert.equal(vel[3], 0);
	assert.equal(memory.unwind(pos, vel, alive), false, 'a spent memory still rewinds');

	memory.reset();
	assert.equal(memory.unwind(pos, vel, alive), false, 'a reset memory still rewinds');
});

test('R-28: a rewound cast replays exactly', () => {
	for (const sigil of ['fire', 'water']) {
		const built = scoreFor('column-repetition', sigil, SOURCE);
		assert.ok(built.echo > 0, 'the preset stopped drawing repetition');
		assert.deepEqual(
			reportsOf(steppedTo(built, [2600])),
			reportsOf(steppedTo(built, [1100, 1450, 1900, 2333, 2600])),
			sigil
		);
	}
});

test('R-28: the beam really goes back down its own path, and nothing is born while it does', () => {
	const built = scoreFor('column-repetition', 'fire', SOURCE);
	const cast = castFor(built);
	// The first rewind that starts inside the body beat.
	let step = stepsFor(built.beats.body.startMs + 200);
	while (isRewinding(built.echo, step) || !isRewinding(built.echo, step + 1)) step += 1;
	const lastRun = step;
	let end = lastRun + 1;
	while (isRewinding(built.echo, end)) end += 1;
	const lastBack = end - 1;

	advanceTo(cast, lastRun * STAGE.stepMs);
	const before = reportOf(cast, 'jet');
	advanceTo(cast, lastBack * STAGE.stepMs);
	const after = reportOf(cast, 'jet');
	assert.ok(
		after.at.z < before.at.z - 0.1,
		`the beam stood at ${before.at.z} and is at ${after.at.z}`
	);
	assert.equal(after.born, before.born, 'matter was born into a moment being taken back');

	// Then it runs on, and the mouth feeds it again.
	advanceTo(cast, (lastBack + 40) * STAGE.stepMs);
	const onward = reportOf(cast, 'jet');
	assert.ok(onward.born > after.born, 'the beam never ran on');
	assert.ok(onward.at.z > after.at.z, 'the beam stayed wound back');
});

test('R-28: a seal with no repetition ink keeps no path memory and is never wound back', () => {
	const plain = scoreFor('column-balanced', 'fire', SOURCE);
	assert.equal(plain.echo, 0);
	const cast = castFor(plain);
	let born = 0;
	for (let ms = plain.beats.body.startMs; ms < plain.beats.body.endMs; ms += 100) {
		advanceTo(cast, Math.round(ms / STAGE.stepMs) * STAGE.stepMs);
		const report = reportOf(cast, 'jet');
		assert.ok(report.born > born, `the plain beam stopped feeding at ${ms}ms`);
		born = report.born;
	}
});
