/**
 * How a row shapes what the flow sends it along: the path habits that make a
 * column of light a bolt and a column of water a serpent, the spikes a row
 * that sets grows in, and the teeth a pushed heap rises in.
 *
 * None of the three adds a force. A habit and a spike are a row's own way of
 * following the one flow, and a heap's teeth are where landed matter stands,
 * so each is pinned here as geometry: bounded, replayable, and never a count
 * of anything a fluid leaves its mouth in.
 */

import assert from 'node:assert/strict';
import test from 'node:test';

import { MOTION, type VolumeElement } from '../src/lib/cast/volume/elements.js';
import { HABIT, habitOffset, strandOf } from '../src/lib/cast/volume/habit.js';
import { heapGain, heapTop, placeIn, TEETH, toothAt } from '../src/lib/cast/volume/heap.js';
import { SPIKES, spikeDirection, spikeFor, spikeReach } from '../src/lib/cast/volume/spikes.js';

const ELEMENTS = Object.keys(MOTION) as VolumeElement[];

function offsetOf(
	element: VolumeElement,
	strand: number,
	travelled: number,
	tSec: number,
	seed = 7
): { x: number; y: number; z: number } {
	const out = { x: 0, y: 0, z: 0 };
	habitOffset(HABIT[element]!, strand, travelled, tSec, seed, out);
	return out;
}

function sizeOf(offset: { x: number; y: number; z: number }): number {
	return Math.hypot(offset.x, offset.y, offset.z);
}

// ---------------------------------------------------------------------------
// Habits
// ---------------------------------------------------------------------------

test('only the rows that flow or burn have a habit: what heaps or sets goes where it is sent', () => {
	for (const element of ['earth', 'crystal', 'inert'] as const) {
		assert.equal(HABIT[element], null, `${element} bends its own path`);
	}
	for (const element of ['fire', 'water', 'wind', 'light', 'aeroform'] as const) {
		assert.ok(HABIT[element], `${element} has no habit`);
	}
	// A flame parts into tongues that leave its foot, and a rope of water never forks.
	assert.ok(HABIT.fire!.strands > 1 && HABIT.fire!.branchSlope > 0);
	assert.equal(HABIT.water!.branchSlope, 0);
	// A row that sets grows spikes instead, and no row does both.
	for (const element of ELEMENTS) {
		assert.ok(!(HABIT[element] && MOTION[element].facets > 0), `${element} bends and sets`);
	}
});

test('a path leaves its mouth where it was born and never stands off further than its row says', () => {
	for (const element of ELEMENTS) {
		const spec = HABIT[element];
		if (!spec) continue;
		for (let strand = 0; strand < spec.strands; strand += 1) {
			assert.equal(sizeOf(offsetOf(element, strand, 0, 0.4)), 0, `${element} is born off its path`);
			for (let travelled = 0.05; travelled < 4; travelled += 0.13) {
				for (const tSec of [0, 0.37, 1.9]) {
					const off = sizeOf(offsetOf(element, strand, travelled, tSec));
					// Each axis wanders inside its sway, and a branch leaves at its slope.
					const most =
						Math.sqrt(3) * (spec.sway + spec.strandSway + spec.branchSlope * travelled) + 1e-9;
					assert.ok(off <= most, `${element} strand ${strand} stands ${off} off at ${travelled}`);
				}
			}
		}
	}
});

test('a habit is a place and replays: the same seat at the same moment stands in the same spot', () => {
	for (const element of ELEMENTS) {
		if (!HABIT[element]) continue;
		assert.deepEqual(offsetOf(element, 1, 1.3, 0.8), offsetOf(element, 1, 1.3, 0.8));
	}
	// A cast's seed is its own, so two casts of light are struck along different lines.
	assert.notDeepEqual(offsetOf('light', 0, 1.3, 0.8, 7), offsetOf('light', 0, 1.3, 0.8, 8));
});

test('light is struck again along a new line, and a rope of water never is', () => {
	const strobe = HABIT.light!.strobeS;
	assert.ok(strobe > 0 && strobe < 0.3, 'a bolt is struck several times a second');
	// Inside one strike the bolt stands. Across two it has jumped.
	assert.deepEqual(
		offsetOf('light', 0, 1.1, strobe * 2.2),
		offsetOf('light', 0, 1.1, strobe * 2.8)
	);
	const jumped = sizeOf({
		x: offsetOf('light', 0, 1.1, strobe * 2.5).x - offsetOf('light', 0, 1.1, strobe * 3.5).x,
		y: offsetOf('light', 0, 1.1, strobe * 2.5).y - offsetOf('light', 0, 1.1, strobe * 3.5).y,
		z: offsetOf('light', 0, 1.1, strobe * 2.5).z - offsetOf('light', 0, 1.1, strobe * 3.5).z
	});
	assert.ok(jumped > 0.02, `a bolt struck again along the same line (${jumped})`);

	assert.equal(HABIT.water!.strobeS, 0);
	// Water's bends run up the rope: the shape a moment later is the same shape further along.
	const water = HABIT.water!;
	const earlier = offsetOf('water', 0, 1.4, 0.5);
	const later = offsetOf('water', 0, 1.4 + water.travel * 0.25, 0.75);
	assert.ok(
		sizeOf({ x: earlier.x - later.x, y: earlier.y - later.y, z: earlier.z - later.z }) < 1e-9
	);
});

test('a bolt runs in corners and a rope in curves', () => {
	// How much of a turn happens in the middle tenth of one stride, as a share of the whole turn.
	const bendMidStride = (element: 'light' | 'water') => {
		const spec = HABIT[element]!;
		const along = (share: number) => offsetOf(element, 0, (5 + share) * spec.stride, 0).x;
		const whole = Math.abs(along(1) - along(0));
		return whole > 1e-6 ? Math.abs(along(0.55) - along(0.45)) / whole : 0;
	};
	// A straight run covers a tenth of the way in a tenth of the stride. An eased one covers more.
	assert.ok(Math.abs(bendMidStride('light') - 0.1) < 1e-6, 'a bolt eases through its corners');
	assert.ok(bendMidStride('water') > 0.13, 'a rope runs straight between its bends');
});

test('a body rides in strands: the trunk carries its share and the rest is split between the others', () => {
	for (const element of ELEMENTS) {
		const spec = HABIT[element];
		if (!spec) continue;
		const counts = new Array(spec.strands).fill(0);
		for (let seat = 0; seat < 2000; seat += 1) {
			const strand = strandOf(seat, spec);
			assert.ok(
				strand >= 0 && strand < spec.strands,
				`${element} seat ${seat} rides strand ${strand}`
			);
			assert.equal(strandOf(seat, spec), strand, 'a seat changed strand');
			counts[strand] += 1;
		}
		assert.ok(
			Math.abs(counts[0] / 2000 - spec.trunk) < 0.03,
			`${element} trunk carries ${counts[0]}`
		);
		for (let strand = 1; strand < spec.strands; strand += 1) {
			assert.ok(counts[strand] > 0, `${element} strand ${strand} is empty`);
		}
	}
});

test('a branch rides its trunk as far as its fork and leaves it from there', () => {
	const spec = HABIT.light!;
	assert.ok(spec.branchSlope > 0, 'a bolt no longer forks');
	for (let strand = 1; strand < spec.strands; strand += 1) {
		const apartAt = (travelled: number) => {
			const trunk = offsetOf('light', 0, travelled, 0.05);
			const branch = offsetOf('light', strand, travelled, 0.05);
			return sizeOf({ x: branch.x - trunk.x, y: branch.y - trunk.y, z: branch.z - trunk.z });
		};
		// Before the earliest fork it differs from the trunk only by its own small wander.
		assert.ok(apartAt(spec.forkFrom * 0.9) <= Math.sqrt(3) * spec.strandSway + 1e-9);
		assert.ok(apartAt(spec.forkTo + 1.5) > apartAt(spec.forkTo), `branch ${strand} never leaves`);
	}
});

// ---------------------------------------------------------------------------
// Spikes
// ---------------------------------------------------------------------------

test('only a row that sets grows spikes, so no fluid leaves its mouth in counted streams', () => {
	for (const element of ELEMENTS) {
		const row = MOTION[element];
		const sets = (row.pool?.settleSpeed ?? 0) > 0;
		assert.equal(row.facets > 0, sets, `${element} has ${row.facets} facets and sets: ${sets}`);
	}
});

test('a cluster starts as a spire or two and sprouts the rest as it grows', () => {
	const facets = MOTION.crystal.facets;
	const sproutedAt = (grown: number) => {
		const seen = new Set<number>();
		for (let k = 0; k < 400; k += 1) seen.add(spikeFor(facets, grown, k / 400));
		return seen;
	};
	assert.equal(sproutedAt(0).size, SPIKES.first);
	assert.equal(sproutedAt(1).size, facets);
	let last = 0;
	for (let grown = 0; grown <= 1.001; grown += 0.1) {
		const count = sproutedAt(grown).size;
		assert.ok(count >= last, 'a spike that sprouted went away');
		assert.ok(Math.max(...sproutedAt(grown)) < facets);
		last = count;
	}
	// And every spike lengthens for as long as the cluster is fed.
	assert.equal(spikeReach(0), SPIKES.growFloor);
	assert.equal(spikeReach(1), 1);
	assert.ok(spikeReach(0.5) > spikeReach(0.2));
	assert.equal(spikeReach(3), 1, 'a spike outgrew its full length');
});

test('the first spike runs where the matter was sent and each later one leans further off it', () => {
	const facets = MOTION.crystal.facets;
	for (const send of [
		[0, 0, 1],
		[1, 0, 0],
		[0.6, 0, 0.8],
		[0, -1, 0]
	]) {
		const spikes = Array.from({ length: facets }, (_, k) => {
			const out = { x: 0, y: 0, z: 0 };
			spikeDirection(facets, k, 0.7, send[0], send[1], send[2], out);
			assert.ok(Math.abs(sizeOf(out) - 1) < 1e-9, `spike ${k} is not a direction`);
			return out;
		});
		const alongSend = spikes.map((s) => s.x * send[0] + s.y * send[1] + s.z * send[2]);
		assert.ok(Math.abs(alongSend[0] - 1) < 1e-9, 'the first spike left the line it was sent along');
		for (let k = 1; k < facets; k += 1) {
			assert.ok(alongSend[k] < alongSend[k - 1], `spike ${k} leans no further than the one before`);
		}
		assert.ok(alongSend[facets - 1] > 0.3, 'the outermost spike points back at the mouth');
		// No two line up, or two spikes would grow as one.
		for (let a = 0; a < facets; a += 1) {
			for (let b = a + 1; b < facets; b += 1) {
				const together =
					spikes[a].x * spikes[b].x + spikes[a].y * spikes[b].y + spikes[a].z * spikes[b].z;
				assert.ok(together < 0.99, `spikes ${a} and ${b} grow as one`);
			}
		}
	}
});

// ---------------------------------------------------------------------------
// The heap's teeth
// ---------------------------------------------------------------------------

test('a stood heap rises in teeth: a scatter of points with rubble between, each to its own height', () => {
	const heights: number[] = [];
	for (let x = -1; x <= 1; x += 0.02) {
		for (let y = -1; y <= 1; y += 0.02) {
			const tooth = toothAt(x, y, 3.3);
			assert.ok(tooth >= TEETH.rubble - 1e-9 && tooth <= TEETH.point + 1e-9, `a tooth of ${tooth}`);
			heights.push(tooth);
		}
	}
	const share = (test: (h: number) => boolean) => heights.filter(test).length / heights.length;
	assert.ok(share((h) => h < 0.3) > 0.15, 'no rubble lies between the teeth');
	assert.ok(share((h) => h > 1.2) > 0.01, 'no tooth comes to a point');
	assert.ok(share((h) => h > 1.2) < 0.25, 'the teeth are a slab');
});

test('the crown is a cast’s own, and the same cast raises the same one', () => {
	assert.equal(toothAt(0.31, -0.12, 1.9), toothAt(0.31, -0.12, 1.9));
	let moved = 0;
	for (let k = 0; k < 50; k += 1) {
		const x = Math.cos(k) * 0.6;
		const y = Math.sin(k * 1.7) * 0.6;
		moved += Math.abs(toothAt(x, y, 1.9) - toothAt(x, y, 4.4));
	}
	assert.ok(moved > 5, 'two casts raised the same crown');
});

test('the teeth show only while the spell pushes, and each tracer keeps its own place in them', () => {
	const pool = MOTION.earth.pool!;
	const seats = Array.from({ length: 200 }, (_, seat) => seat);
	const top = pool.floorZ + pool.heap;

	// Nothing pushing, a mound is filled from the paper to its plain heap.
	const lying = seats.map((seat) => heapTop(pool, 1, 0, seat, 0.2, 0.1, 3.3));
	assert.ok(Math.max(...lying) <= top, 'a mound nothing pushes stands over its plain heap');
	assert.ok(Math.max(...lying) > pool.floorZ + pool.heap * 0.95, 'a mound has no top');
	assert.ok(Math.min(...lying) < pool.floorZ + pool.heap * 0.05, 'a mound is a shell');
	assert.equal(
		heapTop(pool, 1, -2, 11, 0.2, 0.1, 3.3),
		lying[11],
		'a downdraught stood the heap up'
	);
	assert.equal(heapTop(pool, 0, 2, 11, 0.2, 0.1, 3.3), pool.floorZ, 'a lone grain stood up');

	// Pushed, the heap fills the height it gains instead of lifting as a shell.
	const stood = seats.map((seat) => heapTop(pool, 1, 1.5, seat, 0.2, 0.1, 3.3));
	assert.ok(Math.min(...stood) < top * 0.2, 'nothing stays at the foot of a stood heap');
	assert.ok(Math.max(...stood) > top * 2, 'a pushed heap does not stand');
	for (const seat of seats) {
		assert.ok(placeIn(seat) >= 0 && placeIn(seat) < 1);
		assert.ok(stood[seat] >= lying[seat], 'a push sank a tracer');
	}
	// A puddle does not stand, however hard it is pushed.
	const puddle = MOTION.water.pool!;
	assert.equal(
		heapTop(puddle, 1, 3, 11, 0.2, 0.1, 3.3),
		heapTop(puddle, 1, 0, 11, 0.2, 0.1, 3.3),
		'the puddle stood up'
	);
	assert.ok(heapGain(1 / 120) > 0 && heapGain(1 / 120) < 1);
	assert.equal(heapGain(10), 1, 'a long step overshoots the heap');
});
