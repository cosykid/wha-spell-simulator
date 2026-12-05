/**
 * The motions that are not the steady flow's. How a standing form refuses to
 * stand still (`volume/unrest.ts`), how a front refuses to stay a circle
 * (`field/fingers.ts`), a funnel that stands off the seal's centre, and what a
 * hard landing does. Each is pinned as the law it is, on the smallest cast
 * that shows it.
 */

import assert from 'node:assert/strict';
import test from 'node:test';

import { createBurstTerm } from '../src/lib/cast/field/burst.js';
import { createFanTerm } from '../src/lib/cast/field/fan.js';
import { OPEN_DISC } from '../src/lib/cast/field/aperture.js';
import { blankSample, type FieldTerm } from '../src/lib/cast/field/field.js';
import { tongueAt } from '../src/lib/cast/field/fingers.js';
import { createWhirlTerm } from '../src/lib/cast/field/whirl.js';
import { MOTION, type VolumeElement } from '../src/lib/cast/volume/elements.js';
import { MOUTH } from '../src/lib/cast/volume/emitter.js';
import { Unrest, UNREST } from '../src/lib/cast/volume/unrest.js';
import { advanceTo, castFor, disposeCast, performerOf, scoreFor } from './castHarness.js';
import { column, eachLive, rigFor, run, type Rig } from './volumeRig.js';

const ELEMENTS = Object.keys(UNREST) as VolumeElement[];

/** What one term pushes with at a point. */
function pushAt(term: FieldTerm, x: number, y: number, z: number) {
	const sample = blankSample();
	sample.x = x;
	sample.y = y;
	sample.z = z;
	term.add(sample, 0);
	return sample;
}

/** How far the matter above a height stands off the seal's axis. */
function crownOffset(rig: Rig, above: number): number {
	let x = 0;
	let y = 0;
	let count = 0;
	eachLive(rig.pop, (i) => {
		if (rig.pop.pos[i * 3 + 2] < above) return;
		x += rig.pop.pos[i * 3];
		y += rig.pop.pos[i * 3 + 1];
		count += 1;
	});
	return count > 20 ? Math.hypot(x / count, y / count) : 0;
}

/** A column's worst lean over a few seconds, with its channel asking for `asked` unrest. */
function worstLean(element: VolumeElement, asked: number): number {
	const rig = rigFor(element, 600, 41, { unrest: new Unrest(element, 3) });
	column(rig);
	rig.emitter.unrest = asked;
	let worst = 0;
	for (let k = 0; k < 30; k += 1) {
		run(rig, 0.15);
		worst = Math.max(worst, crownOffset(rig, 0.8));
	}
	return worst;
}

test('unrest: every element has a row, and every row is a bounded response', () => {
	assert.deepEqual(Object.keys(UNREST).sort(), Object.keys(MOTION).sort());
	for (const element of ELEMENTS) {
		const row = UNREST[element];
		// A mouth that slackened past empty would feed backwards.
		assert.ok(row.surge >= 0 && row.surge < 1, `${element} surge`);
		assert.ok(row.heave >= 0 && row.heave < 1, `${element} heave`);
		assert.ok(row.swing >= 0 && row.swing < 1, `${element} swing`);
		assert.ok(row.beatS > 0 && row.swingS > 0, `${element} periods`);
		assert.ok(row.whip >= 0 && row.whipLength > 0, `${element} whip`);
	}
});

test('unrest: what is thrown swings at the mouth, and only what is carried whips', () => {
	for (const element of ELEMENTS) {
		// A row that lands is thrown. Nothing bends it once it is in the air.
		if (MOTION[element].pool) assert.equal(UNREST[element].whip, 0, `${element} whips`);
	}
	assert.ok(UNREST.water.swing > UNREST.fire.swing);
	// Growth keeps to its own bearings and a beam holds its line.
	assert.equal(UNREST.crystal.swing, 0);
	assert.ok(UNREST.light.swing < 0.1 && UNREST.light.whip === 0);
});

test('unrest: a moment of the cast is a function of its clock and its seed', () => {
	const push = { x: 0, y: 0 };
	const read = (unrest: Unrest, tSec: number) => {
		unrest.at(tSec);
		unrest.bend(1.2, push);
		return [unrest.swell, unrest.leanX, unrest.leanY, push.x, push.y];
	};
	const fresh = new Unrest('fire', 7);
	const wandered = new Unrest('fire', 7);
	// Visited after other moments, and out of order, it reads the same.
	wandered.at(9.3);
	wandered.at(0.4);
	assert.deepEqual(read(wandered, 2.75), read(fresh, 2.75));
	assert.notDeepEqual(read(new Unrest('fire', 8), 2.75), read(fresh, 2.75));
});

test('unrest: the swell and the lean stay in bounds and average to nothing', () => {
	const moments = 6000;
	for (const element of ELEMENTS) {
		const unrest = new Unrest(element, 31);
		let swell = 0;
		let leanX = 0;
		let leanY = 0;
		for (let i = 0; i < moments; i += 1) {
			unrest.at(i * 0.01);
			assert.ok(Math.abs(unrest.swell) <= 1, `${element} swell`);
			assert.ok(Math.abs(unrest.leanX) <= 1 && Math.abs(unrest.leanY) <= 1, `${element} lean`);
			swell += unrest.swell;
			leanX += unrest.leanX;
			leanY += unrest.leanY;
		}
		// A surge moves matter in time and adds none, and a lean favours no side.
		assert.ok(Math.abs(swell / moments) < 0.1, `${element} mean swell ${swell / moments}`);
		assert.ok(Math.abs(leanX / moments) < 0.1, `${element} mean lean ${leanX / moments}`);
		assert.ok(Math.abs(leanY / moments) < 0.1, `${element} mean lean ${leanY / moments}`);
	}
});

test('unrest: the whip is rooted in the seal and bounded by its row', () => {
	const push = { x: 0, y: 0 };
	for (const element of ELEMENTS) {
		const unrest = new Unrest(element, 5);
		for (let i = 0; i < 400; i += 1) {
			unrest.at(i * 0.05);
			unrest.bend(0, push);
			assert.equal(Math.hypot(push.x, push.y), 0, `${element} bends at the paper`);
			unrest.bend(0.3 + (i % 9) * 0.25, push);
			assert.ok(Math.hypot(push.x, push.y) <= UNREST[element].whip * 1.1 + 1e-9, element);
		}
	}
});

test('unrest: a channel shows none until its cell asks for it', () => {
	const plain = rigFor('fire', 500, 23);
	const unasked = rigFor('fire', 500, 23, { unrest: new Unrest('fire', 3) });
	column(plain);
	column(unasked);
	run(plain, 1.5);
	run(unasked, 1.5);
	assert.deepEqual(Array.from(unasked.pop.pos), Array.from(plain.pop.pos));
});

test('unrest: a column that is asked leaves its axis, and one that is not stands on it', () => {
	// Wind is bent whole and water is thrown off its line. Measured: 0.60
	// against 0.21 for wind, 0.94 against 0.09 for water.
	for (const element of ['wind', 'water'] as const) {
		const still = worstLean(element, 0);
		const restless = worstLean(element, 1);
		assert.ok(still < 0.3, `${element} leans ${still} with no unrest`);
		assert.ok(restless > 2 * still && restless > 0.4, `${element} leans only ${restless}`);
	}
});

test('fingers: a bearing is a bounded push that favours no side', () => {
	let sum = 0;
	let lowest = 1;
	let highest = -1;
	let count = 0;
	for (let phase = 0; phase < 40; phase += 0.37) {
		let last = tongueAt(1, 0, phase);
		for (let step = 1; step <= 360; step += 1) {
			const angle = (step / 360) * Math.PI * 2;
			const tongue = tongueAt(Math.cos(angle), Math.sin(angle), phase);
			assert.ok(tongue >= -1 && tongue <= 1);
			// Smooth round the circle, so a tongue is a tongue and not a spoke.
			assert.ok(Math.abs(tongue - last) < 0.2, `a jump of ${tongue - last} in one degree`);
			last = tongue;
			sum += tongue;
			lowest = Math.min(lowest, tongue);
			highest = Math.max(highest, tongue);
			count += 1;
		}
	}
	assert.ok(lowest < -0.8 && highest > 0.8, 'the circle is never even');
	assert.ok(Math.abs(sum / count) < 0.1, `fingers lean ${sum / count} on the whole`);
});

test('fingers: a sheet pours in tongues, and without them it is a ring', () => {
	const fan = createFanTerm();
	fan.speed = 1.2;
	fan.core = 0.4;
	fan.outer = 1.4;
	fan.strength = 1;
	const speedsRound = (): number[] =>
		Array.from({ length: 24 }, (_, k) => {
			const angle = (k / 24) * Math.PI * 2;
			const sample = pushAt(fan, Math.cos(angle) * 0.8, Math.sin(angle) * 0.8, 0.05);
			return Math.hypot(sample.ux, sample.uy);
		});
	const even = speedsRound();
	assert.ok(Math.max(...even) - Math.min(...even) < 1e-9);
	fan.fingers = 0.8;
	fan.fingerPhase = 3.1;
	const fingered = speedsRound();
	assert.ok(Math.max(...fingered) > 1.5 * Math.min(...fingered));
	// The tongues move: the same bearing runs differently a moment later.
	fan.fingerPhase = 4.4;
	const later = speedsRound();
	assert.ok(later.some((speed, k) => Math.abs(speed - fingered[k]) > 0.1));
});

test('fingers: a shock is ragged along the paper and even straight up', () => {
	const burst = createBurstTerm();
	burst.speed = 3;
	burst.reach = 1;
	burst.strength = 1;
	burst.fingers = 0.8;
	burst.fingerPhase = 12.7;
	const flat = Array.from({ length: 24 }, (_, k) => {
		const angle = (k / 24) * Math.PI * 2;
		const sample = pushAt(burst, Math.cos(angle) * 0.6, Math.sin(angle) * 0.6, 0.05);
		return Math.hypot(sample.ux, sample.uy, sample.uz);
	});
	assert.ok(Math.max(...flat) > 1.5 * Math.min(...flat));
	const up = [0, 1, 2, 3].map((k) => {
		const angle = (k / 4) * Math.PI * 2;
		return pushAt(burst, Math.cos(angle) * 0.004, Math.sin(angle) * 0.004, 0.6).uz;
	});
	assert.ok(Math.max(...up) - Math.min(...up) < 0.05 * Math.max(...up));
});

test('whirl: a foot off the centre moves the whole funnel and changes nothing else', () => {
	const funnel = () =>
		Object.assign(createWhirlTerm(), {
			spin: 2.2,
			foot: 0.2,
			crown: 0.7,
			height: 1.6,
			updraft: 2.4,
			feed: 1.5,
			spill: 1.1,
			sway: 0.3,
			swayPhase: 0.9,
			strength: 1
		});
	const centred = funnel();
	const walked = Object.assign(funnel(), { footX: 0.25, footY: -0.15 });
	for (const [x, y, z] of [
		[0.3, 0.1, 0.2],
		[-0.4, 0.5, 0.9],
		[0.05, -0.6, 1.5]
	]) {
		const there = pushAt(walked, x + 0.25, y - 0.15, z);
		const here = pushAt(centred, x, y, z);
		for (const key of ['ux', 'uy', 'uz', 'ax', 'ay', 'az', 'hold', 'calm'] as const) {
			assert.ok(Math.abs(there[key] - here[key]) < 1e-9, `${key} at ${x}, ${y}, ${z}`);
		}
	}
});

test('whirl: its foot walks the seal, and never off the part that emits', () => {
	// Water undulates most, so it walks furthest and is the row to hold to the rule.
	const cast = castFor(scoreFor('column-pinwheel', 'water', { signature: 'walk', duration: 6 }));
	const performer = performerOf(cast, 'vortex');
	const emitter = cast.substrate.channels[cast.performers.indexOf(performer)].emitter;
	let furthest = 0;
	for (let atMs = 1500; atMs <= 4500; atMs += 250) {
		advanceTo(cast, atMs);
		const walked = Math.hypot(emitter.x, emitter.y);
		furthest = Math.max(furthest, walked);
		assert.ok(
			walked + emitter.radius <= OPEN_DISC.radius + 1e-9,
			`the mouth reaches ${walked + emitter.radius} at ${atMs}ms`
		);
	}
	assert.ok(furthest > 0.05, `the foot only walked ${furthest}`);
	disposeCast(cast);
});

test('whirl: the axis writhes, so its bends never come round the same way', () => {
	// Where the eye of the funnel stands at a height: the point the turn is about.
	const eyeAt = (swayPhase: number, z: number) => {
		const term = Object.assign(createWhirlTerm(), {
			spin: 2,
			foot: 0.2,
			crown: 0.6,
			height: 1.6,
			sway: 0.3,
			swayPhase,
			strength: 1
		});
		let best = { x: 0, y: 0, speed: Infinity };
		for (let x = -0.6; x <= 0.6; x += 0.02) {
			for (let y = -0.6; y <= 0.6; y += 0.02) {
				const sample = pushAt(term, x, y, z);
				const speed = Math.hypot(sample.ux, sample.uy);
				if (speed < best.speed) best = { x, y, speed };
			}
		}
		return best;
	};
	const offsets = [0, 1, 2, 3, 4, 5].map((k) => {
		const eye = eyeAt(k * 1.05, 1.4);
		return Math.hypot(eye.x, eye.y);
	});
	// A lean that only precessed would hold one distance from the axis.
	assert.ok(Math.max(...offsets) - Math.min(...offsets) > 0.08, offsets.join(' '));
});

test('splash: what comes down hard hops, and what is set down does not', () => {
	// Hops seen after the drop has landed: 131 and 67 from a height, none set down.
	const hopsFrom = (element: VolumeElement, height: number): number => {
		const rig = rigFor(element, 400, 9);
		rig.emitter.mouth = MOUTH.disc;
		rig.emitter.radius = 0.2;
		rig.emitter.z = height;
		rig.emitter.rate = 0.5;
		rig.emitter.throw = 0;
		run(rig, 0.25);
		rig.emitter.rate = 0;
		let hops = 0;
		for (let k = 0; k < 40; k += 1) {
			run(rig, 0.05);
			if (k <= 4) continue;
			eachLive(rig.pop, (i) => {
				const z = rig.pop.pos[i * 3 + 2];
				if (z > 0.06 && z < 0.5 && rig.pop.vel[i * 3 + 2] > 0.2) hops += 1;
			});
		}
		return hops;
	};
	for (const element of ['water', 'earth'] as const) {
		assert.ok(hopsFrom(element, 1.2) > 20, `${element} lands dead from a height`);
		assert.equal(hopsFrom(element, 0.08), 0, `${element} splashes when set down`);
	}
});

test('splash: a landing gives back less than it arrived with, and lattice never splashes', () => {
	for (const element of ELEMENTS) {
		const pool = MOTION[element].pool;
		if (!pool) continue;
		const up = pool.bounce + pool.splash;
		assert.ok(up * up + pool.splash * pool.splash < 1, `${element} gains speed by landing`);
	}
	assert.equal(MOTION.crystal.pool!.splash, 0);
});
