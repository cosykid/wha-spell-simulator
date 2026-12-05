/**
 * The terms R-33 to R-43 added to the cast's one flow: the spray's nozzle, the
 * lance, the whirlpool, the ring a fallen column leaves and the orbit. Each is
 * pinned at the claim its own file makes, on the smallest sample that shows
 * it, the way `castFlowKinds` pins the ones before them. Then the one channel
 * the pass added: `grip`, which only a levitation pair may write.
 *
 * What matter does in these terms on a real cast is `cellsForms.test.ts`.
 */

import assert from 'node:assert/strict';
import test from 'node:test';

import {
	beadAt,
	beadStart,
	createBeads,
	drawBeads,
	type Bead
} from '../src/lib/cast/field/beads.js';
import { blankSample, FlowField } from '../src/lib/cast/field/field.js';
import { createHoldTerm } from '../src/lib/cast/field/hold.js';
import { createLanceTerm, LANCE_FLOW } from '../src/lib/cast/field/lance.js';
import { createOrbitTerm } from '../src/lib/cast/field/orbit.js';
import { createRingTerm } from '../src/lib/cast/field/ring.js';
import { createSprayTerm } from '../src/lib/cast/field/spray.js';
import { createWhirlpoolTerm } from '../src/lib/cast/field/whirlpool.js';

import { at, near, untouched } from './flowSample.js';

/** Bearings round the seal, evenly, for a claim that is about all of them. */
const BEARINGS = Array.from({ length: 24 }, (_, index) => (index / 24) * Math.PI * 2);

// ---------------------------------------------------------------------------
// R-33: the spray's nozzle
// ---------------------------------------------------------------------------

function spray(strength = 1) {
	const term = createSprayTerm();
	term.strength = strength;
	return term;
}

test('R-33: a nozzle throws up and out on whatever bearing matter stands at', () => {
	const term = spray();
	assert.ok(untouched(at(spray(0), 0.2, 0, term.rootZ)), 'a spray with no drive still throws');
	for (const bearing of BEARINGS) {
		const x = 0.2 * Math.cos(bearing);
		const y = 0.2 * Math.sin(bearing);
		const thrown = at(term, x, y, term.rootZ);
		const out = (thrown.ux * x + thrown.uy * y) / 0.2;
		const round = (thrown.uy * x - thrown.ux * y) / 0.2;
		assert.ok(out > 0 && thrown.uz > 0, `nothing leaves along ${bearing}`);
		near(round, 0, 'the nozzle turns what it throws', 1e-9);
		// The loft stays between the two the plan gave it.
		const loft = thrown.uz / Math.hypot(thrown.ux, thrown.uy, thrown.uz);
		assert.ok(loft > term.loftLo - 1e-9 && loft < term.loftHi + 1e-9, `loft ${loft}`);
	}
});

test('R-33: the throw is as hard at the nozzle’s edge as at its middle, and only the hold fades', () => {
	const term = spray();
	const middle = at(term, 0.05, 0, term.rootZ);
	const edge = at(term, 0.42, 0, term.rootZ);
	const speed = (sample: typeof middle) => Math.hypot(sample.ux, sample.uy, sample.uz);
	assert.ok(speed(edge) > speed(middle) * 0.85, 'the throw faded with its hold');
	assert.ok(edge.hold < middle.hold * 0.5, 'the nozzle holds its edge as firmly as its middle');
});

test('R-33: past the nozzle nothing steers, and an arc is still fed', () => {
	const term = spray();
	const flying = at(term, 2.6, 0, 0.8);
	assert.ok(
		Math.hypot(flying.ux, flying.uy, flying.uz) < 0.05 * term.speed,
		'the spray carries an arc'
	);
	assert.ok(flying.hold < 1e-3, 'the spray holds an arc');
	assert.ok(flying.fed > 0.4, `an arc starves at ${flying.fed}`);
	assert.equal(flying.lift, 0, 'the spray bears an arc');
	assert.ok(untouched(at(term, 0, 7, 0.2)), 'the spray reaches across the page');
});

test('R-33: a spray is arcs. Its lofts are uneven by bearing and the unevenness moves', () => {
	const term = spray();
	const loftsAt = (phase: number) => {
		term.phase = phase;
		return BEARINGS.map((bearing) => {
			const thrown = at(term, 0.2 * Math.cos(bearing), 0.2 * Math.sin(bearing), term.rootZ);
			return thrown.uz / Math.hypot(thrown.ux, thrown.uy, thrown.uz);
		});
	};
	const lofts = loftsAt(0);
	const spread = Math.max(...lofts) - Math.min(...lofts);
	assert.ok(spread > 0.4 * (term.loftHi - term.loftLo), `every bearing lofts alike: ${spread}`);
	const later = loftsAt(1.3);
	const moved = Math.max(...lofts.map((loft, index) => Math.abs(loft - later[index])));
	assert.ok(moved > 0.1 * (term.loftHi - term.loftLo), 'the arcs stand where they stood');
});

test('R-33: what is thrown is parted from its kin at the nozzle and nowhere else', () => {
	const term = spray();
	assert.ok(at(term, 0.1, 0, term.rootZ).loose > 0.8, 'matter clings in the nozzle');
	assert.ok(at(term, 2.5, 0, 0.5).loose < 0.02, 'the spray breaks bonds across the page');
});

test('R-40: a nozzle throws from wherever it is rooted', () => {
	const term = spray();
	term.rootX = 0.5;
	term.rootY = -0.3;
	term.rootZ = 1.4;
	const thrown = at(term, 0.5, -0.1, 1.4);
	assert.ok(thrown.uy > 0 && thrown.uz > 0, 'the nozzle throws from the seal');
	near(thrown.ux, 0, 'the nozzle throws off its own bearing', 1e-9);
	assert.ok(at(term, 0.5, -0.3, 1.4).hold > 0.9);
	assert.ok(at(term, 0, 0, 0.14).hold < 0.01, 'the nozzle is still on the paper');
});

// ---------------------------------------------------------------------------
// R-34: the lance
// ---------------------------------------------------------------------------

function lance() {
	const term = createLanceTerm();
	term.strength = 1;
	term.speed = 4;
	term.width = 0.08;
	return term;
}

test('R-34: a lance has no reach. It carries at one speed however far along it matter is', () => {
	const term = lance();
	const low = at(term, 0, 0, 0.5);
	const high = at(term, 0, 0, 5);
	near(low.uz, term.speed, 'the needle carries', 1e-6);
	near(high.uz, low.uz, 'the needle’s push runs out', 1e-9);
	near(low.ux, 0, 'a straight needle leans');
	const idle = lance();
	idle.strength = 0;
	assert.ok(untouched(at(idle, 0, 0, 1)), 'a lance with no drive still carries');
	assert.ok(untouched(at(term, 0, 0, -0.2)), 'the needle reaches behind its root');
});

test('R-34: a lance is thin. It draws stragglers onto its line and says nothing a few widths off', () => {
	const term = lance();
	assert.ok(at(term, 0.1, 0, 2).ax < 0 && at(term, -0.1, 0, 2).ax > 0, 'no well draws to the axis');
	near(at(term, 0.1, 0, 2).az, 0, 'the well pulls along the needle', 1e-9);
	assert.ok(untouched(at(term, 6 * term.width, 0, 2)), 'the needle is as broad as a column');
});

test('R-34: a lance bears what rides it, keeps it and quiets it', () => {
	const riding = at(lance(), 0, 0, 2);
	near(riding.lift, 1, 'the needle drops what rides it', 1e-6);
	near(riding.hold, LANCE_FLOW.holds, 'the hold', 1e-6);
	near(riding.keep, LANCE_FLOW.keeps, 'the keep', 1e-6);
	near(riding.calm, LANCE_FLOW.calms, 'the calm', 1e-6);
	assert.equal(riding.awayX + riding.awayY + riding.awayZ, 0, 'a lance catches like a grip');
});

test('R-34: inside a thrust the needle is wider and faster', () => {
	const term = lance();
	term.train.speed = 6;
	term.train.periodS = 0.7;
	term.train.clockS = 1;
	// Members stand at 6 and at 1.8 along it. Half way between is as far from both as it gets.
	const inThrust = at(term, 0, 0, 1.8);
	const between = at(term, 0, 0, 3.9);
	near(inThrust.uz, term.speed * (1 + LANCE_FLOW.surge), 'a thrust is no faster', 1e-6);
	near(between.uz, term.speed, 'the needle between thrusts', 1e-3);
	const off = 3 * term.width;
	assert.ok(at(term, off, 0, 1.8).hold > at(term, off, 0, 3.9).hold * 2, 'a thrust is no wider');
});

test('R-34: a thrust draws what is in it to its middle, and eases the needle round it', () => {
	const term = lance();
	term.train.speed = 6;
	term.train.periodS = 0.7;
	term.train.clockS = 1;
	// Members stand at 6 and at 1.8 along it, as above.
	assert.ok(at(term, 0, 0, 2).az < 0, 'a thrust lets what is ahead of its middle run on');
	assert.ok(at(term, 0, 0, 1.6).az > 0, 'a thrust leaves what is behind its middle');
	near(at(term, 0, 0, 1.8).az, 0, 'the middle of a thrust draws', 1e-9);
	near(at(term, 0, 0, 3.9).az, 0, 'the needle between thrusts draws along itself', 1e-6);
	// How hard the needle draws to its axis for what it holds there.
	const off = 0.6 * term.width;
	const drawn = (z: number) => -at(term, off, 0, z).ax / at(term, off, 0, z).hold;
	assert.ok(drawn(1.8) < drawn(3.9) * 0.5, 'a thrust is drawn as thin as the needle');
});

test('R-34: a leaning lance carries along its lean', () => {
	const term = lance();
	term.axisX = -0.6;
	term.axisZ = 0.8;
	const riding = at(term, -1.2, 0, 1.6);
	near(riding.ux / riding.uz, -0.75, 'the lance carries off its own axis', 1e-9);
	near(riding.lift, 1, 'the leaning needle drops what rides it', 1e-6);
});

// ---------------------------------------------------------------------------
// R-35: the whirlpool
// ---------------------------------------------------------------------------

function pool() {
	const term = createWhirlpoolTerm();
	term.strength = 1;
	return term;
}

/** Seal units inward and counter-clockwise a sample is driven, at its own bearing. */
function inAndRound(sample: ReturnType<typeof at>): { inward: number; round: number } {
	const rho = Math.hypot(sample.x, sample.y);
	return {
		inward: -(sample.ux * sample.x + sample.uy * sample.y) / rho,
		round: (sample.uy * sample.x - sample.ux * sample.y) / rho
	};
}

test('R-35: a whirlpool acts on the page’s matter and never on the spell’s own', () => {
	assert.equal(createWhirlpoolTerm().group, 'ambient');
	assert.ok(untouched(at(createWhirlpoolTerm(), 1, 0, 0.1)), 'a pool with no drive still draws');
});

test('R-35: a pool draws in and carries round, and both run faster the nearer the eye', () => {
	const term = pool();
	const rim = inAndRound(at(term, 1.5, 0, 0.3));
	const arm = inAndRound(at(term, 0, 0.5, 0.1));
	assert.ok(rim.inward > 0 && rim.round > 0, 'the rim neither draws nor turns');
	assert.ok(arm.inward > rim.inward * 1.2, 'the draw does not quicken');
	// Angular rate, which is what winds an arm up.
	assert.ok(arm.round / 0.5 > (rim.round / 1.5) * 4, 'the pool turns as one disc');
});

test('R-35: the sense flips the turn and leaves the draw alone', () => {
	const one = inAndRound(at(pool(), 1, 0, 0.2));
	const term = pool();
	term.sense = -1;
	const other = inAndRound(at(term, 1, 0, 0.2));
	near(other.round, -one.round, 'the turn');
	near(other.inward, one.inward, 'the draw');
});

test('R-35: a pool is a bowl. Its surface stands at the rim and dishes down to the paper at the eye', () => {
	const term = pool();
	assert.ok(at(term, 1.5, 0, 0.6).uz < 0, 'matter over the rim is not brought down');
	assert.ok(at(term, 1.5, 0, 0.05).uz > 0, 'matter under the rim’s surface is not raised');
	assert.ok(at(term, 0.3, 0, 0.2).uz < 0, 'the surface stands as high by the eye');
	near(at(term, 1.5, 0, 0.3).lift, 1, 'the pool lets a heavy row lie on the paper', 0.05);
	assert.ok(untouched(at(term, 1, 0, 1.6)), 'the pool reaches up off the page');
	assert.ok(untouched(at(term, term.rim + 1.1, 0, 0.3)), 'the pool reaches past its lip');
});

test('R-35: what reaches the eye is spent there, and the arms are spent only once the pool is let go', () => {
	const term = pool();
	assert.ok(at(term, 0.08, 0, 0).spend > 10, 'the eye swallows nothing');
	assert.equal(at(term, 1, 0, 0.2).spend, 0, 'a held pool spends its arms');
	assert.ok(at(term, 1, 0, 0.2).keep > 0.5, 'a held pool lets its arms age');
	term.spending = 3;
	near(at(term, 1, 0, 0.2).spend, (3 * at(term, 1, 0, 0.2).hold) / 0.85, 'the drain', 1e-9);
});

test('R-35: the turn is held on its circle, and inside the eye the pool turns as one body', () => {
	const term = pool();
	const arm = at(term, 1, 0, 0.2);
	const { round } = inAndRound(arm);
	near(arm.ax, -(round * round) / 1, 'the bend', 1e-9);
	const atEye = inAndRound(at(term, term.eye, 0, 0));
	const inside = inAndRound(at(term, term.eye / 2, 0, 0));
	near(inside.round, atEye.round / 2, 'the eye spins up to a point', 1e-9);
	near(inside.inward, atEye.inward / 2, 'the eye still draws to a point', 1e-9);
});

// ---------------------------------------------------------------------------
// R-37: the ring a fallen column leaves
// ---------------------------------------------------------------------------

function ring() {
	const term = createRingTerm();
	term.strength = 1;
	term.radius = 2;
	term.speed = 2;
	term.width = 0.2;
	term.crest = 0.2;
	return term;
}

test('R-37: everything inside the front is carried out, and faster than its share of the way', () => {
	const term = ring();
	const idle = ring();
	idle.strength = 0;
	assert.ok(untouched(at(idle, 1, 0, 0.1)), 'a ring with no drive still runs');
	const inside = at(term, 0.5, 0, 0.1);
	const front = at(term, 2, 0, 0.1);
	assert.ok(inside.ux > 0 && front.ux > 0, 'the ring carries nothing out');
	near(inside.uy, 0, 'the ring turns what it carries');
	// A quarter of the way out, and carried at well over a quarter of the front's own run.
	assert.ok(
		inside.ux / front.ux > 0.5,
		`what is inside never catches the front: ${inside.ux / front.ux}`
	);
	assert.ok(inside.ux < front.ux, 'what is inside outruns the front');
});

test('R-37: ahead of the front and over it nothing moves', () => {
	const term = ring();
	assert.ok(untouched(at(term, 2 + 2.6 * term.width, 0, 0.1)), 'the page ahead of the front moves');
	assert.ok(untouched(at(term, 2, 0, term.crest * 5)), 'the front reaches up off the page');
	assert.ok(at(term, 0.5, 0, 0.1).lift < 1e-9, 'the ring bears what is only on its way to it');
});

test('R-37: the front lifts what lies under its crest, bears it, and draws stragglers to its line', () => {
	const term = ring();
	assert.ok(at(term, 2, 0, 0.02).uz > 0, 'the front leaves a puddle lying');
	assert.equal(at(term, 2, 0, term.crest * 1.5).uz, 0, 'the front throws up what is over it');
	assert.ok(at(term, 2, 0, term.crest * 1.5).az < 0, 'nothing draws matter down onto the crest');
	assert.ok(at(term, 2, 0, term.crest).lift > 0.3, 'the front drops what it carries');
	assert.ok(at(term, 1.9, 0, term.crest).ax > 0, 'a straggler behind the line is left there');
	assert.ok(at(term, 2.1, 0, term.crest).ax < 0, 'what runs ahead of the line is let go');
});

test('R-37: a ring runs out from wherever its column stood', () => {
	const term = ring();
	term.x = 0.4;
	term.y = -0.2;
	const carried = at(term, 0.4, 0.8, 0.1);
	assert.ok(carried.uy > 0, 'the ring runs from the seal’s centre');
	near(carried.ux, 0, 'the ring is off its own centre', 1e-9);
});

// ---------------------------------------------------------------------------
// R-43: the orbit
// ---------------------------------------------------------------------------

function orbit() {
	const term = createOrbitTerm();
	term.strength = 1;
	term.radius = 1.4;
	term.height = 1;
	term.tube = 0.25;
	term.rate = 1.2;
	return term;
}

test('R-43: the ring carries matter round at its own rate and holds the turn on its circle', () => {
	const term = orbit();
	const idle = orbit();
	idle.strength = 0;
	assert.ok(untouched(at(idle, 1.4, 0, 1)), 'a ring with no drive still turns');
	const riding = at(term, 1.4, 0, 1);
	near(riding.uy, term.rate * term.radius, 'the ring’s pace');
	near(riding.ux, 0, 'a held ring flings');
	near(riding.ax, -term.rate * term.rate * term.radius, 'the pull to the centre');
	// A place the other way round the ring is carried the other way.
	near(at(term, -1.4, 0, 1).uy, -term.rate * term.radius, 'the far side');
});

test('R-43: the ring draws stragglers back to its line and its height, bears them and feeds them', () => {
	const term = orbit();
	const on = at(term, 1.4, 0, 1);
	assert.ok(at(term, 1.5, 0, 1).ax < on.ax, 'matter outside the line is left there');
	assert.ok(at(term, 1.3, 0, 1).ax > on.ax, 'matter inside the line is left there');
	assert.ok(at(term, 1.4, 0, 1.1).az < 0 && at(term, 1.4, 0, 0.9).az > 0, 'no height is kept');
	near(on.lift, 1, 'the ring drops what it carries');
	assert.ok(on.fed > 0.85, 'a body starves on the ring');
	// It keeps a body, and less than a grip would, so a flame on it still ages.
	assert.ok(on.keep > 0.3 && on.keep < 0.7, `the ring keeps ${on.keep} of a body's ageing`);
	assert.equal(on.awayX + on.awayY + on.awayZ, 0, 'the ring catches like a grip');
	assert.ok(at(term, 0, 0, 1).hold < 0.01, 'the ring reaches the seal’s axis');
	assert.ok(untouched(at(term, 1.4, 0, 3.2)), 'the ring reaches up off itself');
});

/** A fine round of bearings, for a claim about where a ring's bodies stand. */
const ROUND = Array.from({ length: 96 }, (_, index) => (index / 96) * Math.PI * 2);

/** One cast's bodies at one moment, and what each bearing of `ROUND` reads. */
function beaded(unit: number, tSec = 0) {
	const beads = createBeads();
	beads.start = beadStart(unit);
	drawBeads(beads, tSec);
	const scratch: Bead = { body: 0, draw: 0 };
	return { beads, round: ROUND.map((bearing) => ({ ...beadAt(beads, bearing, scratch) })) };
}

test('R-43: a ring beads into a few bodies with open gaps between them, and nothing counts them', () => {
	const counts = new Set<number>();
	for (let cast = 0; cast < 48; cast += 1) {
		const { round } = beaded((cast + 0.5) / 48);
		const bodies = round.filter(
			(bead, index) => bead.body > 0.5 && round[(index + 95) % 96].body <= 0.5
		).length;
		const open = round.filter((bead) => bead.body < 0.05).length / round.length;
		assert.ok(bodies >= 2 && bodies <= 6, `a ring of ${bodies} bodies`);
		assert.ok(open > 0.3, `only ${open} of the ring is gap`);
		counts.add(bodies);
	}
	// No fold reaches the table, so no one count comes out of every cast.
	assert.ok(counts.size >= 3, `every cast beaded alike: ${[...counts]}`);
});

test('R-43: a body draws from both sides, and the draw never runs down into a gap', () => {
	const { beads } = beaded(0.37);
	const scratch: Bead = { body: 0, draw: 0 };
	const cell = (Math.PI * 2) / 64;
	let drawn = 0;
	for (let index = 0; index < 64; index += 1) {
		const bearing = (index + 0.5) * cell;
		const { draw } = beadAt(beads, bearing, scratch);
		const ahead = beadAt(beads, bearing + 0.25 * cell, scratch).body;
		const behind = beadAt(beads, bearing - 0.25 * cell, scratch).body;
		assert.ok(draw * (ahead - behind) >= 0, `the draw at ${bearing} runs out of a body`);
		if (Math.abs(draw) > 0.2) drawn += 1;
	}
	assert.ok(drawn > 32, `only ${drawn} of 64 bearings draw toward a body`);
});

test('R-43: the bodies turn with the ring and change slowly', () => {
	const { beads, round } = beaded(0.37);
	const scratch: Bead = { body: 0, draw: 0 };
	beads.turned = 0.6;
	ROUND.forEach((bearing, index) => {
		const turned = beadAt(beads, bearing + 0.6, scratch).body;
		near(turned, round[index].body, `the body at ${bearing} stayed behind`, 1e-6);
	});
	// A tenth of a second on, every bearing reads nearly what it did.
	const later = beaded(0.37, 0.1).round;
	const jump = Math.max(...later.map((bead, index) => Math.abs(bead.body - round[index].body)));
	assert.ok(jump > 0 && jump < 0.2, `a body moved by ${jump} in a tenth of a second`);
	assert.deepEqual(beaded(0.37, 0.1).round, later, 'the same moment drew other bodies');
});

test('R-43: drawn into bodies, the ring runs matter along itself into a body and spends what is in a gap', () => {
	const term = orbit();
	term.bunched = 1;
	term.beads.start = beadStart(0.37);
	drawBeads(term.beads, 0);
	const scratch: Bead = { body: 0, draw: 0 };
	let bodies = 0;
	let gaps = 0;
	for (const bearing of ROUND) {
		const x = term.radius * Math.cos(bearing);
		const y = term.radius * Math.sin(bearing);
		// Read where the term reads, so the two agree on which side of a bearing they stand.
		const { body, draw } = beadAt(term.beads, Math.atan2(y, x), scratch);
		const sample = at(term, x, y, term.height);
		// How much faster than the ring's own pace matter is carried round here.
		const ahead = (sample.uy * x - sample.ux * y) / term.radius - term.rate * term.radius;
		assert.ok(ahead * draw >= 0, `matter at ${bearing} runs away from its body`);
		assert.equal(Math.abs(ahead) > 1e-9, draw !== 0, `the draw at ${bearing} moved nothing`);
		// A gap still carries and bears what crosses it.
		near(sample.lift, 1, `the ring drops what stands at ${bearing}`);
		assert.ok(sample.hold > 0.85, `the ring lets go at ${bearing}`);
		if (body === 1) {
			bodies += 1;
			assert.ok(sample.fed > 0.85 && sample.keep > 0.3, `the body at ${bearing} starves`);
			assert.equal(sample.spend, 0, `the ring spends the body at ${bearing}`);
		}
		if (body === 0) {
			gaps += 1;
			assert.ok(sample.fed < 0.01 && sample.keep < 0.01, `the gap at ${bearing} is fed`);
			assert.ok(sample.spend > 1, `the gap at ${bearing} keeps what strays into it`);
		}
	}
	assert.ok(bodies > 4 && gaps > 4, `${bodies} bearings of body and ${gaps} of gap`);
	// Before the bodies have formed the ring is one even band.
	term.bunched = 0;
	const even = at(term, term.radius, 0, term.height);
	assert.ok(even.fed > 0.85 && even.spend === 0, 'a ring that has not beaded has gaps');
});

test('R-43: let go, the ring flings what was on it, holds none of it and feeds it on its way out', () => {
	const term = orbit();
	term.strength = 0;
	term.fling = 11;
	term.parting = 1;
	const leaving = at(term, 1.4, 0, 1);
	// A push and not a drive: nothing here holds matter to a drive any more.
	near(leaving.ax, 11, 'the fling');
	near(leaving.ay, 0, 'the fling runs round the ring');
	assert.equal(
		Math.hypot(leaving.ux, leaving.uy, leaving.uz),
		0,
		'a ring that let go still drives'
	);
	assert.equal(leaving.hold + leaving.lift + leaving.keep, 0, 'a ring that let go still holds');
	// It throws from the far side as hard, and the other way.
	near(at(term, -1.4, 0, 1).ax, -11, 'the far side');
	assert.ok(leaving.fed > 0.85, 'a flame starves where the ring let go of it');
	// The feed reaches further than the hold did, so a body is fed while it leaves.
	const held = orbit();
	const out = 1.4 + 0.25 * 2.2;
	assert.ok(
		at(term, out, 0, 1).fed > at(held, out, 0, 1).fed * 1.5,
		'the feed stops where the hold did'
	);
	term.parting = 0;
	assert.equal(at(term, 1.4, 0, 1).fed, 0, 'a ring that feeds nothing still feeds');
});

// ---------------------------------------------------------------------------
// The grip channel
// ---------------------------------------------------------------------------

test('R-18: only a levitation pair grips. A term that bears weight writes no grip', () => {
	const sample = blankSample();
	const place = (field: FlowField, x: number, y: number, z: number) => {
		sample.x = x;
		sample.y = y;
		sample.z = z;
		field.sample('own', sample, 0);
		return sample;
	};
	const bearing = new FlowField();
	bearing.add(lance());
	bearing.add(orbit());
	assert.ok(place(bearing, 0, 0, 2).lift > 0.9, 'the lance bears nothing');
	assert.equal(sample.grip, 0, 'a lance grips');
	assert.ok(place(bearing, 1.4, 0, 1).lift > 0.9, 'the ring bears nothing');
	assert.equal(sample.grip, 0, 'an orbit grips');

	const pair = createHoldTerm();
	pair.strength = 1;
	pair.pull = 2;
	const held = new FlowField();
	held.add(pair);
	assert.ok(
		place(held, pair.atX, pair.atY, pair.atZ).grip > 0.5,
		'a levitation pair grips nothing'
	);
	assert.equal(sample.grip, sample.lift, 'the grip is not the pair’s own lift');
	// Cleared with every sample, like every other channel.
	assert.equal(place(held, 6, 6, 0.1).grip, 0, 'the last sample’s grip leaked into this one');
});
