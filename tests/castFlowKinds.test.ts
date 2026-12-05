/**
 * The terms R-24 to R-27 added to the cast's one flow, and the two things a
 * term may now say. Each is pinned at the claim its own file makes, on the
 * smallest sample that shows it. A term says where the spell pushes, so most
 * of these read one `FieldSample` at one place. Where the claim is about what
 * matter does with the push, a `volumeRig` population rides the term.
 *
 * The terms that leave the seal and the squeeze are in `castFlowThrows`.
 */

import assert from 'node:assert/strict';
import test from 'node:test';

import { createCloudTerm } from '../src/lib/cast/field/cloud.js';
import { createCrumbleTerm } from '../src/lib/cast/field/crumble.js';
import { bear, blankSample, FlowField, type FieldSample } from '../src/lib/cast/field/field.js';
import { createFloatTerm } from '../src/lib/cast/field/float.js';
import { createGatherTerm } from '../src/lib/cast/field/gather.js';
import { OPEN_DISC } from '../src/lib/cast/field/aperture.js';
import { MOTION } from '../src/lib/cast/volume/elements.js';
import { birthAt, blankEmitter, MOUTH, type BirthSite } from '../src/lib/cast/volume/emitter.js';
import { crowd } from '../src/lib/cast/volume/matter.js';
import type { Neighbourhood } from '../src/lib/cast/volume/neighbourhood.js';
import { mulberry32 } from '../src/lib/cast/rng.js';
import { eachLive, rigFor, run } from './volumeRig.js';

import { at, near, untouched } from './flowSample.js';

// ---------------------------------------------------------------------------
// The channels
// ---------------------------------------------------------------------------

test('a bearing lift wins by strength and has no way out', () => {
	const sample = blankSample();
	sample.lift = 0.3;
	sample.awayX = 1;
	bear(sample, 0.6);
	assert.equal(sample.lift, 0.6);
	assert.equal(sample.awayX, 0, 'a bearing lift kept another pair’s way out');
	bear(sample, 0.2);
	assert.equal(sample.lift, 0.6, 'a weaker lift took over');
	bear(sample, 1.4);
	assert.equal(sample.lift, 1, 'a lift bore more than the whole weight');
});

test('a broken bond is cleared each sample, and it takes cohesion and viscosity but never room', () => {
	const field = new FlowField();
	const sample = blankSample();
	sample.loose = 0.8;
	field.sample('own', sample, 0);
	assert.equal(sample.loose, 0, 'the last sample’s break leaked into this one');

	// One neighbour: a push away, a pull toward and a mean motion to take up.
	const hood = {
		push: Float32Array.from([0.5, 0, 0]),
		toward: Float32Array.from([0, 1, 0]),
		mean: Float32Array.from([0, 0, 4]),
		crowd: Float32Array.from([3])
	} as unknown as Neighbourhood;
	const parcelAfter = (bonded: number) => {
		const parcel = { x: 0, y: 0, z: 1, vx: 0, vy: 0, vz: 0 };
		crowd(parcel, hood, 0, MOTION.water, 0, 0.1, bonded);
		return parcel;
	};
	const whole = parcelAfter(1);
	const broken = parcelAfter(0);
	near(broken.vx, 0.05, 'broken matter stopped taking up room');
	assert.ok(whole.vy > 0 && whole.vz > 0, 'whole water neither clings nor moves with its kin');
	assert.equal(broken.vy, 0, 'grains still cling');
	assert.equal(broken.vz, 0, 'grains still move as one body');
});

// ---------------------------------------------------------------------------
// R-24: the cloud
// ---------------------------------------------------------------------------

function bank(): ReturnType<typeof createCloudTerm> {
	const term = createCloudTerm();
	term.z = 1;
	term.radius = 1;
	term.thick = 0.35;
	term.roll = 1;
	term.strength = 1;
	return term;
}

test('R-24: a bank bears what is in it and holds it loosely', () => {
	const middle = at(bank(), 0, 0, 1);
	assert.ok(middle.lift > 0.9, `the middle of the bank bears ${middle.lift}`);
	assert.ok(middle.keep > 0.7, 'a bank does not keep what is in it');
	assert.ok(middle.hold > 0.3 && middle.hold < 0.7, 'a bank grips like a pipe or not at all');
	assert.ok(untouched(at(bank(), 4, 0, 1)), 'the bank reaches far past its edge');
	assert.ok(untouched(at(bank(), 0, 0, 3)), 'the bank reaches far over its top');
	const quiet = bank();
	quiet.strength = 0;
	assert.ok(untouched(at(quiet, 0, 0, 1)));
});

test('R-24: one roll turns the bank over: up its middle, out over its top, down its rim, in along its base', () => {
	const term = bank();
	assert.ok(at(term, 0, 0, 1).uz > 0, 'the middle does not rise');
	const outAt = (x: number, z: number) => at(term, x, 0, z).ux;
	assert.ok(outAt(0.5, 1.2) > 0, 'the top does not run outward');
	assert.ok(outAt(0.5, 0.92) < 0, 'the base does not run inward');
	assert.ok(at(term, 0.9, 0, 1).uz < 0, 'the rim does not sink');
});

test('R-24: the edge of a bank is lumped by bearing, and the lumps move', () => {
	const liftRound = (lumpPhase: number) => {
		const term = bank();
		term.lumpPhase = lumpPhase;
		return Array.from({ length: 24 }, (_, k) => {
			const bearing = (k / 24) * Math.PI * 2;
			return at(term, Math.cos(bearing), Math.sin(bearing), 1).lift;
		});
	};
	const round = liftRound(0);
	assert.ok(Math.max(...round) - Math.min(...round) > 0.1, 'the bank is a disc');
	const later = liftRound(1.5);
	const moved = round.reduce((sum, lift, k) => sum + Math.abs(lift - later[k]), 0);
	assert.ok(moved > 0.3, 'the lumps stand still');
});

// ---------------------------------------------------------------------------
// R-25: the gather
// ---------------------------------------------------------------------------

function pull(): ReturnType<typeof createGatherTerm> {
	const term = createGatherTerm();
	term.z = 0.22;
	term.radius = 2;
	term.speed = 2;
	term.mound = 0.5;
	term.strength = 1;
	term.keeping = 1;
	return term;
}

test('R-25: the pull runs inward and down from every side', () => {
	const term = pull();
	for (let k = 0; k < 8; k += 1) {
		const bearing = (k / 8) * Math.PI * 2;
		const x = 1.5 * Math.cos(bearing);
		const y = 1.5 * Math.sin(bearing);
		const sample = at(term, x, y, 1);
		assert.ok(sample.ux * x + sample.uy * y < 0, `bearing ${k} runs outward`);
		assert.ok(sample.uz < 0, `bearing ${k} runs upward`);
		// Steeper than the straight line in: a fall is added aloft.
		const inwardSpeed = -(sample.ux * x + sample.uy * y) / 1.5;
		assert.ok(-sample.uz / inwardSpeed > (1 - term.z) / 1.5, `bearing ${k} does not fall`);
		assert.ok(sample.lift > 0.5, 'the pull drops a heavy row on the way in');
	}
	assert.ok(untouched(at(term, 3, 0, 0.5)), 'the pull reaches past its radius');
});

test('R-25: the pull quickens toward the seal and stops in the mound, which keeps what arrives', () => {
	const term = pull();
	const speedAt = (x: number) => {
		const sample = at(term, x, 0, term.z);
		return Math.hypot(sample.ux, sample.uy, sample.uz);
	};
	assert.ok(speedAt(0.8) > speedAt(1.8), 'the pull is quicker far out than near');
	assert.ok(speedAt(0.05) < speedAt(0.8) * 0.2, 'the pull drives through its own mound');

	const mound = at(term, 0.02, 0, term.z);
	assert.ok(mound.lift > 0.6, 'the mound does not bear');
	assert.ok(mound.keep > 0.85, 'the mound does not keep');
	assert.ok(mound.calm > 0.5, 'the mound does not quiet');

	// The mound outlasts the pull: it keeps on after nothing more is drawn in.
	term.strength = 0;
	assert.ok(at(term, 0.02, 0, term.z).keep > 0.85);
	assert.ok(untouched(at(term, 1.5, 0, 1)), 'a spent pull still draws');
	term.keeping = 0;
	assert.ok(untouched(at(term, 0.02, 0, term.z)));
});

test('R-25: a dome’s births come from above and around as drops, never from below', () => {
	const emitter = blankEmitter();
	emitter.mouth = MOUTH.dome;
	emitter.z = 0.22;
	emitter.radius = 1.6;
	emitter.width = 0.4;
	const rng = mulberry32(5);
	const site: BirthSite = { x: 0, y: 0, z: 0 };
	const quadrants = new Set<number>();
	for (let k = 0; k < 600; k += 1) {
		birthAt(emitter, 1, OPEN_DISC, rng, k / 200, site);
		const far = Math.hypot(site.x, site.y, site.z - emitter.z);
		assert.ok(far > 1.4 && far < 2.2, `a birth ${far} from where it is gathered to`);
		assert.ok(site.z > emitter.z + 0.5, `a birth at height ${site.z}`);
		quadrants.add((site.x > 0 ? 1 : 0) + (site.y > 0 ? 2 : 0));
	}
	assert.equal(quadrants.size, 4, 'the rain favors a side');

	// At one moment it is a few drops and not a shell.
	const places = new Set<string>();
	for (let k = 0; k < 200; k += 1) {
		birthAt(emitter, 1, OPEN_DISC, rng, 0.5, site);
		places.add(`${Math.round(site.x * 4)},${Math.round(site.y * 4)},${Math.round(site.z * 4)}`);
	}
	assert.ok(places.size <= 28, `one moment’s births land in ${places.size} places`);
});

// ---------------------------------------------------------------------------
// R-26: the float
// ---------------------------------------------------------------------------

function suspension(): ReturnType<typeof createFloatTerm> {
	const term = createFloatTerm();
	term.radius = 1.2;
	term.height = 2.3;
	term.turn = 0;
	term.strength = 1;
	return term;
}

/** Every place of a grid through the suspension, with what the term says there. */
function roomsOf(term: ReturnType<typeof createFloatTerm>) {
	const places: Array<{ x: number; y: number; z: number; said: FieldSample }> = [];
	// Offset so no place sits on the wall between two rooms.
	for (let x = -0.75; x <= 0.8; x += 0.2) {
		for (let y = -0.75; y <= 0.8; y += 0.2) {
			for (let z = 0.45; z <= 1.9; z += 0.2) {
				places.push({ x, y, z, said: at(term, x, y, z) });
			}
		}
	}
	return places;
}

/** Where the drive takes matter that starts at one place, followed until it stops. */
function hungFrom(term: ReturnType<typeof createFloatTerm>, x: number, y: number, z: number) {
	const place = { x, y, z };
	for (let step = 0; step < 600; step += 1) {
		const sample = at(term, place.x, place.y, place.z);
		place.x += sample.ux * 0.01;
		place.y += sample.uy * 0.01;
		place.z += sample.uz * 0.01;
	}
	return place;
}

test('R-26: everything in a suspension weighs nothing, and nearly all of it is drawn to a body', () => {
	const places = roomsOf(suspension());
	for (const place of places) {
		near(place.said.lift, 1, `weight borne at (${place.x}, ${place.y}, ${place.z})`);
	}
	const drawn = places.filter((place) => place.said.hold > 0).length / places.length;
	assert.ok(drawn > 0.85, `only ${drawn} of the air is drawn to a body`);
	assert.ok(untouched(at(suspension(), 2.5, 0, 1)), 'the suspension reaches past its side');
	assert.ok(untouched(at(suspension(), 0, 0, 3.5)), 'the suspension reaches over its top');
});

test('R-26: the paper under a suspension is kept clear', () => {
	const term = suspension();
	for (const [x, y] of [
		[0, 0],
		[0.6, -0.3],
		[-0.4, 0.8]
	]) {
		const low = at(term, x, y, 0.08);
		near(low.lift, 1, 'weight borne on the paper');
		assert.ok(low.uz > 1 && low.hold > 0.5, 'what appears on the paper is left lying');
		assert.equal(low.keep, 0, 'a body was kept on the paper');
	}
	// And no body hangs lower than the room it hangs in.
	for (const place of roomsOf(term).filter((_, k) => k % 11 === 0)) {
		if (place.said.hold === 0) continue;
		const hung = hungFrom(term, place.x, place.y, place.z);
		assert.ok(hung.z > 0.3, `a body hangs ${hung.z} off the paper`);
		assert.ok(
			Math.hypot(hung.x, hung.y) < 1.2 && hung.z < 2.3,
			'a body hangs outside the suspension'
		);
	}
});

test('R-26: matter is drawn to one place, held there, and a room with no body hands it next door', () => {
	const term = suspension();
	const drawn = roomsOf(term).filter(
		(place) => place.said.hold > 0 && Math.hypot(place.x, place.y) < 0.6
	);
	assert.ok(drawn.length > 20, 'almost nothing is drawn anywhere');
	let nextDoor = 0;
	let together = 0;
	const bodies = new Set<string>();
	for (const place of drawn) {
		// Three starts close together, each followed along the drive.
		const ends = [
			[0.02, 0.02, 0.02],
			[-0.03, 0.01, 0.04],
			[0.01, -0.04, -0.02]
		].map(([dx, dy, dz]) => hungFrom(term, place.x + dx, place.y + dy, place.z + dz));
		const apart = Math.max(
			...ends
				.slice(1)
				.map((end) => Math.hypot(end.x - ends[0].x, end.y - ends[0].y, end.z - ends[0].z))
		);
		// Starts that straddle the line between two bodies part company, and only those.
		if (apart < 0.02) {
			together += 1;
		}
		const body = at(term, ends[0].x, ends[0].y, ends[0].z);
		assert.ok(Math.hypot(body.ux, body.uy, body.uz) < 0.05, 'a gathered body is still driven');
		assert.ok(body.keep > 0.8 && body.calm > 0.6, 'a gathered body is not kept or quieted');
		// A body further off than a room is across was reached through a wall.
		if (Math.hypot(ends[0].x - place.x, ends[0].y - place.y, ends[0].z - place.z) > 0.62) {
			nextDoor += 1;
		}
		bodies.add(ends[0].x.toFixed(1) + ',' + ends[0].y.toFixed(1) + ',' + ends[0].z.toFixed(1));
	}
	assert.ok(
		together > drawn.length * 0.85,
		`only ${together} of ${drawn.length} places hang together`
	);
	assert.ok(nextDoor > 0, 'no room handed its matter to a body next door');
	// Bodies with clear air between them: far fewer than there are places to start from.
	assert.ok(bodies.size >= 3 && bodies.size < drawn.length / 4, `${bodies.size} bodies`);
});

test('R-26: the rooms turn with the suspension', () => {
	const still = suspension();
	const turned = suspension();
	turned.turned = 0.5;
	const cos = Math.cos(0.5);
	const sin = Math.sin(0.5);
	for (const place of roomsOf(still).filter((_, k) => k % 37 === 0)) {
		const x = place.x * cos - place.y * sin;
		const y = place.y * cos + place.x * sin;
		const said = at(turned, x, y, place.z);
		near(said.hold, place.said.hold, 'a room did not turn', 1e-9);
		near(said.uz, place.said.uz, 'a body did not turn with its room', 1e-9);
	}
	// And what hangs in it is carried round.
	const spinning = suspension();
	spinning.turn = 0.4;
	const gathering = roomsOf(spinning).find((place) => place.said.hold > 0 && place.x > 0.3)!;
	const carried = at(spinning, gathering.x, gathering.y, gathering.z);
	const plain = at(suspension(), gathering.x, gathering.y, gathering.z);
	near(carried.uy - plain.uy, 0.4 * gathering.x, 'the turn it is carried at', 1e-9);
});

// ---------------------------------------------------------------------------
// R-27: the crumble
// ---------------------------------------------------------------------------

function lump(): ReturnType<typeof createCrumbleTerm> {
	const term = createCrumbleTerm();
	term.z = 0.8;
	term.size = 0.3;
	term.wholeSize = 0.3;
	return term;
}

test('R-27: the raise draws matter to the lump, bears it, and carries it at the lump’s own speed', () => {
	const term = lump();
	term.raise = 1;
	const inside = at(term, 0.05, 0, 0.8);
	near(inside.lift, 1, 'weight borne inside the lump');
	assert.ok(inside.keep > 0.8 && inside.calm > 0.8, 'a lump is not kept or held still');
	const beside = at(term, 0.5, 0, 0.8);
	assert.ok(beside.ux < 0, 'the raise does not draw in');
	assert.ok(beside.ax < 0, 'the raise has no well for a heavy row');
	const beyond = at(term, 0.8, 0, 0.8);
	assert.equal(
		Math.hypot(beyond.ux, beyond.ax) + beyond.lift,
		0,
		'the raise reaches past its reach'
	);

	// Lifted, it carries what it holds upward with it.
	near(at(term, 0, 0, 0.8).uz, 0, 'a standing lump lifts');
	term.rising = 2;
	near(at(term, 0, 0, 0.8).uz, 2, 'a lifting lump leaves its matter behind');
});

test('R-27: the break throws outward as a blow, unevenly by bearing, and breaks the bond', () => {
	const outwardRound = (breakPhase: number) => {
		const term = lump();
		term.shatter = 1;
		term.breakPhase = breakPhase;
		return Array.from({ length: 12 }, (_, k) => {
			const bearing = (k / 12) * Math.PI * 2;
			const x = 0.15 * Math.cos(bearing);
			const y = 0.15 * Math.sin(bearing);
			const sample = at(term, x, y, 0.8);
			assert.ok(sample.ax * x + sample.ay * y > 0, `bearing ${k} is not struck outward`);
			assert.ok(sample.loose > 0.5, `bearing ${k} keeps its bond`);
			return (sample.ux * x + sample.uy * y) / 0.15;
		});
	};
	const first = outwardRound(0);
	assert.ok(Math.min(...first) > 0, 'part of the lump is thrown inward');
	assert.ok(Math.max(...first) > Math.min(...first) * 1.5, 'the lump breaks into an even shell');
	const second = outwardRound(1);
	const changed = first.reduce((sum, speed, k) => sum + Math.abs(speed - second[k]), 0);
	assert.ok(changed > 1, 'two breaks tear along the same lines');
});

test('R-27: a break reaches the whole lump however far it was asked to squeeze', () => {
	const squeezed = lump();
	squeezed.size = 0.12;
	squeezed.shatter = 1;
	// A row that would not pack stands out here, past the size it was squeezed to.
	const edge = at(squeezed, 0.3, 0, 0.8);
	assert.ok(edge.ax > 5, `the edge of the lump is struck at ${edge.ax}`);
	assert.ok(edge.loose > 0.3, 'the edge of the lump keeps its bond');
});

test('R-27: a grain falls whatever it is made of, and does not boil on the way', () => {
	const term = lump();
	term.fall = 1;
	for (const [x, y, z] of [
		[0, 0, 0.8],
		[1.5, 0.5, 0.3],
		[-2, 1, 1.7]
	]) {
		const sample = at(term, x, y, z);
		assert.ok(sample.az < -4, `a grain at ${x},${y},${z} is not weighed down`);
		assert.ok(sample.calm > 0.8, 'a grain boils');
		assert.equal(sample.loose, 1, 'a grain clings');
		assert.equal(sample.hold, 0, 'a grain is still steered');
	}

	// A flame is the row that would rise. As grains it pours.
	const fallingFlame = (falls: boolean) => {
		const rig = rigFor('fire', 200, 13);
		const fall = lump();
		fall.fall = falls ? 1 : 0;
		rig.field.add(fall);
		rig.emitter.mouth = MOUTH.disc;
		rig.emitter.z = 1;
		rig.emitter.radius = 0.2;
		rig.emitter.rate = 0.5;
		rig.emitter.throw = 0;
		run(rig, 0.1);
		rig.emitter.rate = 0;
		run(rig, 0.4);
		let z = 0;
		const live = eachLive(rig.pop, (i) => {
			z += rig.pop.pos[i * 3 + 2];
		});
		return z / live;
	};
	assert.ok(fallingFlame(false) > 1.2, 'the fixture’s flame stopped rising');
	assert.ok(fallingFlame(true) < 0.9, 'a grain of flame still rises');
});
