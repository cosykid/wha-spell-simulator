/**
 * The page's edge: the paper is the only floor a cast has. Each case builds the
 * smallest cast that shows its law, on a page whose edge runs through the foot
 * of a column, so half of what the column throws comes down past it.
 */

import assert from 'node:assert/strict';
import test from 'node:test';

import { LANDED } from '../src/lib/cast/volume/neighbourhood.js';
import {
	onPage,
	OPEN_PAGE,
	PAGE_DROP,
	pageAround,
	shownAt,
	type Page
} from '../src/lib/cast/volume/page.js';
import { column, eachLive, rigFor, run, type Rig } from './volumeRig.js';

/** A page whose right edge runs through a column's own foot. */
const EDGED: Page = { minX: -3, maxX: 0.15, minY: -3, maxY: 3 };

/** Seconds a rig's water column takes to come back down. Nothing reaches an edge before it. */
const FALLS_BACK_S = 2;

function waterColumnOn(page: Page | undefined, seconds: number): Rig {
	const rig = rigFor('water', 500, 23, { page });
	column(rig);
	return run(rig, seconds);
}

/** What a population's matter is doing about the edge of one page. */
function census(rig: Rig, page: Page) {
	const { pop } = rig;
	let landedOff = 0;
	let landedOn = 0;
	let under = 0;
	let deepest = 0;
	eachLive(pop, (i) => {
		const x = pop.pos[i * 3];
		const y = pop.pos[i * 3 + 1];
		const z = pop.pos[i * 3 + 2];
		if (pop.pooled[i] === LANDED) {
			if (onPage(page, x, y)) landedOn += 1;
			else landedOff += 1;
		}
		if (z < 0) {
			under += 1;
			deepest = Math.min(deepest, z);
		}
	});
	return { landedOff, landedOn, under, deepest };
}

test('a page is read off the ring drawn on it, in ring radii from the ring’s centre', () => {
	assert.deepEqual(pageAround({ x: 500, y: 400 }, 250, 1000, 800), {
		minX: -2,
		maxX: 2,
		minY: -1.6,
		maxY: 1.6
	});
	// A ring drawn off-centre leaves more page on one side than the other.
	const offCentre = pageAround({ x: 300, y: 600 }, 100, 1000, 800);
	assert.deepEqual(offCentre, { minX: -3, maxX: 7, minY: -6, maxY: 2 });
	assert.ok(
		onPage(offCentre, 6.9, 1.9) && !onPage(offCentre, 7.1, 0) && !onPage(offCentre, 0, 2.1)
	);
	// A ring with no size has no page to speak of, and still does not divide by nothing.
	assert.ok(Number.isFinite(pageAround({ x: 10, y: 10 }, 0, 100, 100).maxX));
});

test('an open page has no edge', () => {
	for (const [x, y] of [
		[0, 0],
		[1e6, -1e6],
		[-40, 900]
	]) {
		assert.ok(onPage(OPEN_PAGE, x, y));
	}
});

test('matter under the paper thins as it drops, and is gone a drop below', () => {
	assert.equal(shownAt(0), 1);
	assert.equal(shownAt(2), 1);
	assert.equal(shownAt(-PAGE_DROP), 0);
	assert.equal(shownAt(-PAGE_DROP * 3), 0);
	let last = 1;
	for (let z = 0; z >= -PAGE_DROP; z -= PAGE_DROP / 10) {
		assert.ok(shownAt(z) <= last, `matter showed more at ${z} than above it`);
		last = shownAt(z);
	}
});

test('the paper is the only floor: nothing lands past its edge, and what comes down there falls on', () => {
	// On an open page the column's water comes down on both sides of where the edge would be.
	const open = census(waterColumnOn(undefined, 3), EDGED);
	assert.ok(open.landedOff > 20, `only ${open.landedOff} tracers came down past the edge`);
	assert.equal(open.under, 0, 'matter sank through an open page');

	// On the edged one nothing lies past the edge at any moment of the cast.
	const rig = waterColumnOn(EDGED, FALLS_BACK_S);
	let fell = 0;
	for (let tenth = 0; tenth < 15; tenth += 1) {
		run(rig, 0.1);
		const now = census(rig, EDGED);
		assert.equal(now.landedOff, 0, `${now.landedOff} tracers lie past the edge`);
		assert.ok(now.deepest >= -PAGE_DROP, `matter still lives ${now.deepest} under the paper`);
		fell = Math.max(fell, now.under);
	}
	assert.ok(fell > 10, `only ${fell} tracers ever fell off the page`);
	assert.ok(census(rig, EDGED).landedOn > 20, 'the paper itself kept no puddle');
});

test('what has fallen under the paper shows less of itself, and never comes back up', () => {
	const rig = waterColumnOn(EDGED, FALLS_BACK_S + 0.5);
	const { pop } = rig;
	const sunk: number[] = [];
	eachLive(pop, (i) => {
		const z = pop.pos[i * 3 + 2];
		if (z >= -0.02) return;
		sunk.push(i);
		assert.ok(pop.fade[i] <= shownAt(z) + 1e-6, `a tracer at ${z} shows ${pop.fade[i]}`);
	});
	assert.ok(sunk.length > 10, `only ${sunk.length} tracers were under the paper to look at`);
	// A step later each is lower still, or gone. None is back on the floor.
	const before = sunk.map((i) => pop.pos[i * 3 + 2]);
	run(rig, 1 / 120);
	sunk.forEach((i, k) => {
		if (!pop.alive[i]) return;
		assert.ok(pop.pos[i * 3 + 2] < 0, 'a tracer under the paper was floored again');
		assert.ok(pop.pos[i * 3 + 2] <= before[k] + 1e-4, 'a tracer under the paper rose');
	});
});
