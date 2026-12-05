/**
 * A standing form is a steady flow: the laws that keep a fed body standing for
 * as long as its spell runs, from `docs/animation-flow.md`. Each case builds
 * the smallest cast that shows its law.
 */

import assert from 'node:assert/strict';
import test from 'node:test';

import { blankSample } from '../src/lib/cast/field/field.js';
import { createJetTerm } from '../src/lib/cast/field/jet.js';
import { createWhirlTerm, type WhirlTerm } from '../src/lib/cast/field/whirl.js';
import { MOTION } from '../src/lib/cast/volume/elements.js';
import { LANDED, Neighbourhood, type Crowded } from '../src/lib/cast/volume/neighbourhood.js';
import { HEAP, KIN } from '../src/lib/cast/volume/tuning.js';
import { column, columnOf, eachLive, rigFor, run } from './volumeRig.js';
import type { TracerPop } from '../src/lib/cast/volume/tracers.js';

/** How high the settled mass of a population stands. */
function heapTop(pop: TracerPop): number {
	let top = 0;
	eachLive(pop, (i) => {
		if (pop.pooled[i] === LANDED) top = Math.max(top, pop.pos[i * 3 + 2]);
	});
	return top;
}

test('the feed draws on what has settled, so a long column never chokes on its own mound', () => {
	// 150 seats and a mouth that fills them in a fraction of a second, fed for eight.
	const earth = columnOf('earth', 150, 31, 8).pop;
	assert.ok(earth.born > earth.capacity * 4, `births stopped at ${earth.born}`);
	// It never takes the whole mound: the row keeps its share on the paper,
	// and no more than its share, because the rest is the column's.
	const kept = MOTION.earth.pool!.keeps * earth.capacity;
	assert.ok(Math.abs(earth.settled - kept) < kept * 0.15, `${earth.settled} settled of ${kept}`);

	// Water is longer in the air, so its seats come back more slowly. They
	// still come back, and the puddle keeps its share too.
	const water = columnOf('water', 150, 31, 8).pop;
	assert.ok(water.born > water.capacity * 2.5, `births stopped at ${water.born}`);
	const puddle = MOTION.water.pool!.keeps * water.capacity;
	assert.ok(water.settled >= puddle * 0.8, `only ${water.settled} of ${puddle} left on the paper`);
});

test('growth that has stopped holds: set lattice is never given back to the mouth', () => {
	const { pop } = columnOf('crystal', 150, 31, 6);
	assert.ok(pop.settled > pop.capacity * 0.8, 'the spires never set');
	// With every seat set, the mouth has nothing to draw on and stops.
	assert.ok(pop.born < pop.capacity * 1.2, `lattice was recycled into ${pop.born} births`);
});

/** Two airborne kin a short way apart, closing on each other at a given speed. */
function kinClosingAt(speed: number): { hood: Neighbourhood; pair: Crowded } {
	const pair: Crowded = {
		pos: Float32Array.from([0, 0, 1, 0.05, 0, 1]),
		vel: Float32Array.from([0, 0, speed / 2, 0, 0, -speed / 2]),
		fade: Float32Array.from([1, 1]),
		alive: Uint8Array.from([1, 1]),
		pooled: Uint8Array.from([0, 0]),
		capacity: 2,
		hoodBase: 0
	};
	const hood = new Neighbourhood(2);
	hood.refresh([pair], 1);
	return { hood, pair };
}

test('a stream is not its crossing: kin that pass each other fast lend each other no motion', () => {
	const drifting = kinClosingAt(KIN.passing * 0.5);
	// Kin moving together take up each other's motion: the first is offered the second's.
	assert.ok(Math.abs(drifting.hood.mean[2] - drifting.pair.vel[5]) < 1e-6);

	const crossing = kinClosingAt(KIN.passed * 1.2);
	// Past each other they are two streams, and each keeps its own.
	assert.ok(Math.abs(crossing.hood.mean[2] - crossing.pair.vel[2]) < 1e-6);
	assert.ok(Math.abs(crossing.hood.mean[5] - crossing.pair.vel[5]) < 1e-6);
	// They still take up room and still cling.
	assert.equal(crossing.hood.crowd[0], 1);
	assert.ok(crossing.hood.push[0] < 0, 'the crossing kin no longer push apart');
	assert.ok(crossing.hood.toward[0] > 0, 'the crossing kin no longer cling');
});

test('a column rises through its own falling spray instead of stalling in it', () => {
	// Water thrown up a column comes back down the same rope. Three seconds in,
	// the rising half still rises: the mass is not standing still over the mouth.
	// Seats for the whole run, so the feed never waits on a landing. With too
	// few the mouth pulses, and this reads whichever half of the pulse it lands in.
	const { pop } = columnOf('water', 1600, 13, 3);
	let rising = 0;
	let stalled = 0;
	const live = eachLive(pop, (i) => {
		if (pop.pooled[i]) return;
		if (pop.vel[i * 3 + 2] > 0.8) rising += 1;
		if (Math.hypot(pop.vel[i * 3], pop.vel[i * 3 + 1], pop.vel[i * 3 + 2]) < 0.25) stalled += 1;
	});
	assert.ok(rising > live * 0.1, `only ${rising} of ${live} still rise`);
	assert.ok(stalled < live * 0.25, `${stalled} of ${live} hang still in the air`);
});

test('a push up through a heap stands it up, and it slumps when the push lets go', () => {
	const rig = rigFor('earth', 500, 17);
	const term = column(rig);
	run(rig, 3);
	const stood = heapTop(rig.pop);
	const heap = MOTION.earth.pool!.heap;
	assert.ok(stood > heap * 2, `the pushed mound stands only ${stood}`);
	// The column lets go. What stood on its push is a mound again.
	term.strength = 0;
	rig.emitter.rate = 0;
	run(rig, 1.5);
	assert.ok(heapTop(rig.pop) < heap * 1.5, `the mound still stands ${heapTop(rig.pop)}`);
	// A puddle does not stand, however hard it is pushed.
	assert.ok(heapTop(columnOf('water', 500, 17, 4).pop) < 0.15, 'the puddle stood up');
});

test('a stood heap answers the push under it, so its teeth outgrow the column that raised them', () => {
	const rig = rigFor('earth', 500, 17);
	const term = column(rig);
	run(rig, 3);
	// Read at a tooth's own top, the push would fade where the column does and level every tooth there.
	assert.ok(heapTop(rig.pop) > term.reach * 1.1, `the tallest tooth stands ${heapTop(rig.pop)}`);
});

test('landed matter is counted where it lies, so a tall heap keeps its crowd to the top', () => {
	// Landed tracers over one spot of the paper, drawn up a heap three units tall.
	const stackOf = (count: number) => {
		const pos = new Float32Array(count * 3);
		for (let i = 0; i < count; i += 1) {
			pos[i * 3] = 0.3 + 0.001 * i;
			pos[i * 3 + 2] = (3 * i) / count;
		}
		return {
			pos,
			vel: new Float32Array(count * 3),
			fade: new Float32Array(count).fill(1),
			alive: new Uint8Array(count).fill(1),
			pooled: new Uint8Array(count).fill(LANDED),
			capacity: count,
			hoodBase: 0
		};
	};
	const few = stackOf(20);
	const hood = new Neighbourhood(64);
	hood.refresh([few], 1);
	for (let i = 0; i < few.capacity; i += 1) {
		assert.equal(hood.crowd[i], few.capacity - 1, `the tracer ${i} up the heap lost its crowd`);
	}
	// A heap is as tall as it gets at `HEAP.crowd`, and the count stops there.
	const many = stackOf(64);
	hood.refresh([many], 1);
	assert.equal(hood.crowd[63], HEAP.crowd);

	// In the air the same tracers crowd only what is near them.
	few.pooled.fill(0);
	hood.refresh([few], 1);
	assert.ok(hood.crowd[19] < 5, `an airborne tracer counted ${hood.crowd[19]} three units away`);
});

test('a column is thrown at its mouth and only guided after that', () => {
	const term = createJetTerm();
	term.speed = 2;
	term.reach = 1.6;
	term.strength = 1;
	const holdAt = (z: number) => {
		const sample = blankSample();
		sample.z = z;
		term.add(sample, 0);
		return { hold: sample.hold, fed: sample.fed };
	};
	const root = holdAt(0.05);
	const aloft = holdAt(1.2);
	assert.ok(root.hold < 0.5, 'the tube grips its own mouth like a pipe');
	assert.ok(aloft.hold < root.hold * 0.5, 'the tube holds as firmly aloft as at its root');
	// It still feeds its whole length, so a flame does not starve inside it.
	assert.ok(aloft.fed > 0.8, 'the column stopped feeding what rides it');
});

/** The most a whirl bears up anywhere across its wall at one height. */
function borneAt(term: WhirlTerm, z: number): number {
	let most = 0;
	for (let rho = 0.04; rho < 1.4; rho += 0.02) {
		const sample = blankSample();
		sample.x = rho;
		sample.z = z;
		term.add(sample, 0);
		most = Math.max(most, sample.az);
	}
	return most;
}

function funnel(overrides: Partial<WhirlTerm> = {}): WhirlTerm {
	return Object.assign(createWhirlTerm(), {
		spin: 1.6,
		foot: 0.2,
		crown: 0.7,
		height: 1.8,
		updraft: 1.4,
		feed: 1.1,
		spill: 0.8,
		strength: 1,
		...overrides
	});
}

test('a leaning wall bears weight: a funnel carries what a pipe drops', () => {
	const borne = borneAt(funnel(), 0.9);
	assert.ok(borne > 1, `the wall bears only ${borne}`);
	assert.ok(borne < MOTION.water.gravity, 'the wall alone outweighs water');
	// A wall that does not lean bears nothing, and neither does one that does not turn.
	assert.equal(borneAt(funnel({ crown: 0.2 }), 0.9), 0);
	assert.equal(borneAt(funnel({ spin: 0 }), 0.9), 0);
	// A slower turn bears less, so a whirl that winds down lets its matter fall.
	assert.ok(borneAt(funnel({ spin: 0.8 }), 0.9) < borne * 0.4);
});
