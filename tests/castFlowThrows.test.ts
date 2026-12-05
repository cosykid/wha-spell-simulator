/**
 * The terms that send matter off the seal, and the squeeze that reshapes a
 * column: R-29's footprint, R-30's volley and R-31's wave, with the train both
 * of the last two run on. Each is pinned at the claim its own file makes, on
 * the smallest sample that shows it.
 *
 * The four sign verbs and the channels they write are in `castFlowKinds`.
 */

import assert from 'node:assert/strict';
import test from 'node:test';

import { createFanTerm } from '../src/lib/cast/field/fan.js';
import { createJetTerm } from '../src/lib/cast/field/jet.js';
import {
	bladeAbout,
	blankBlade,
	squeezedAcross,
	squeezedAlong
} from '../src/lib/cast/field/squeeze.js';
import { blankTrain, memberOffset, sinceLaunch } from '../src/lib/cast/field/train.js';
import { createVolleyTerm, landingOf } from '../src/lib/cast/field/volley.js';
import { createWaveTerm } from '../src/lib/cast/field/wave.js';
import { OPEN_DISC } from '../src/lib/cast/field/aperture.js';
import type { VolumeElement } from '../src/lib/cast/volume/elements.js';
import { birthAt, blankEmitter, MOUTH, type BirthSite } from '../src/lib/cast/volume/emitter.js';
import { STEP_S } from '../src/lib/cast/volume/tuning.js';
import { mulberry32 } from '../src/lib/cast/rng.js';
import { eachLive, rigFor, run } from './volumeRig.js';

import { at, near, untouched } from './flowSample.js';

// ---------------------------------------------------------------------------
// The train: bolts and fronts
// ---------------------------------------------------------------------------

test('a train keeps no list: where its members are follows from the clock alone', () => {
	const train = blankTrain();
	assert.equal(memberOffset(train, 1), Infinity, 'a member exists before any has left');
	assert.equal(sinceLaunch(train), Infinity);

	train.speed = 2;
	train.periodS = 0.5;
	train.clockS = 1.2;
	// Three have left. They stand at 2.4, 1.4 and 0.4.
	near(memberOffset(train, 2.4), 0, 'at the leader');
	near(memberOffset(train, 1.5), 0.1, 'just past the second');
	near(memberOffset(train, 0.3), -0.1, 'just behind the newest');
	near(memberOffset(train, 10), 7.6, 'far ahead belongs to the leader');
	near(memberOffset(train, -5), -5.4, 'far behind belongs to the newest');
	near(sinceLaunch(train), 0.2, 'since the newest left');

	// Stopped after the second: the third never leaves, and the two keep going.
	train.stopS = 0.7;
	near(memberOffset(train, 0.4), -1, 'where the third would have been');
	near(memberOffset(train, 2.4), 0, 'the leader runs on');
	near(sinceLaunch(train), 0.7, 'since the last one that left');
});

// ---------------------------------------------------------------------------
// R-30: the volley
// ---------------------------------------------------------------------------

function bolt(): ReturnType<typeof createVolleyTerm> {
	const term = createVolleyTerm();
	term.strength = 1;
	term.rise = 0.3;
	term.droop = 0;
	term.size = 0.3;
	term.train.speed = 3;
	term.train.periodS = 0.76;
	term.train.clockS = 0.5;
	return term;
}

test('R-30: a bolt is a place that travels, and its drive, its hold and its lift ride with it', () => {
	const term = bolt();
	// Half a second out: the head is 1.5 along and 0.45 up its rise.
	const head = at(term, 1.5, 0, 0.65);
	near(head.ux, 3, 'carried at the head’s own speed', 1e-6);
	near(head.uz, 0.9, 'and up its rise', 1e-6);
	near(head.hold, 1, 'held', 1e-6);
	near(head.lift, 1, 'borne', 1e-6);
	assert.ok(head.keep > 0.8, 'a bolt has a page to cross and does not keep what rides it');

	// The well draws stragglers to the head from every side.
	assert.ok(at(term, 1.3, 0, 0.59).ax > 0, 'a straggler behind is not drawn forward');
	assert.ok(at(term, 1.6, 0, 0.68).ax < 0, 'matter that ran ahead is not drawn back');
	assert.ok(at(term, 1.5, 0.15, 0.65).ay < 0, 'matter beside it is not drawn in');
	assert.ok(at(term, 1.5, 0, 0.8).az < 0, 'matter above it is not drawn down');
	assert.ok(at(term, 1.5, 0, 0.5).az > 0, 'matter below it is not drawn up');

	assert.ok(untouched(at(term, 1.5, 2, 0.65)), 'the term pushes far across from the bolt');
	assert.ok(untouched(at(term, -2, 0, 0.2)), 'the term pushes far behind its own root');

	// A second later two bolts are out, and there is no beam between them.
	term.train.clockS = 1;
	const between = (3 + 0.72) / 2;
	assert.ok(untouched(at(term, between, 0, 0.2 + between * 0.3)), 'the bolts are one beam');
});

test('R-30: a path that droops comes back down to the page and the bolt lets go there', () => {
	const term = bolt();
	assert.equal(landingOf(term), term.range, 'a straight path lands before its range');
	term.droop = 0.2;
	const landing = landingOf(term);
	// Where rootZ + rise * s - droop * s * s crosses the paper.
	near(term.rootZ + term.rise * landing - term.droop * landing * landing, 0, 'height at landing');
	assert.ok(landing > 0 && landing < term.range);
	term.range = 1;
	assert.equal(landingOf(term), 1, 'a bolt outran its range');

	// Past its landing a bolt is spent.
	term.range = 6;
	term.train.clockS = (landing + 0.3) / term.train.speed;
	assert.ok(untouched(at(term, landing + 0.3, 0, 0.05)), 'a bolt runs on under the paper');
});

/** A population riding one bolt for `seconds`, fed only as the bolt leaves. */
function riddenBolt(element: VolumeElement, seconds: number) {
	const rig = rigFor(element, 400, 21);
	const term = bolt();
	term.train.clockS = -1;
	rig.field.add(term);
	rig.emitter.mouth = MOUTH.disc;
	rig.emitter.z = term.rootZ;
	rig.emitter.radius = 0.24 / rig.pop.spec.mouth;
	rig.emitter.depth = 0.08;
	rig.emitter.lifeMul = 2.6;
	const steps = Math.round(seconds / STEP_S);
	for (let s = 0; s < steps; s += 1) {
		term.train.clockS = s * STEP_S;
		// One bolt only: nothing is fed after it has left.
		term.train.stopS = 0;
		rig.emitter.rate = term.train.clockS < 0.17 ? 0.9 : 0;
		run(rig, STEP_S);
	}
	let sum = 0;
	const live = eachLive(rig.pop, (i) => {
		sum += rig.pop.pos[i * 3];
	});
	return { head: term.train.speed * term.train.clockS, centre: live ? sum / live : 0, live };
}

test('R-30: a bolt carries a heavy row off the seal as surely as a light one', () => {
	for (const element of ['fire', 'water', 'earth'] as const) {
		const { head, centre, live } = riddenBolt(element, 0.9);
		assert.ok(live > 50, `the ${element} bolt went out with ${live} left`);
		assert.ok(head > 2.5, 'the fixture stopped leaving the seal');
		assert.ok(centre > head - 0.6, `${element} fell behind its bolt: ${centre} of ${head}`);
		assert.ok(centre < head + 0.3, `${element} outran its bolt: ${centre} of ${head}`);
	}
});

// ---------------------------------------------------------------------------
// R-31: the wave
// ---------------------------------------------------------------------------

function front(clockS: number): ReturnType<typeof createWaveTerm> {
	const term = createWaveTerm();
	term.strength = 1;
	term.start = -1;
	term.breadth = 1.2;
	term.crest = 0.6;
	term.run = 3;
	term.train.speed = 2;
	term.train.periodS = 5;
	term.train.clockS = clockS;
	return term;
}

test('R-31: a front runs along its heading, as broad as it was drawn and no taller than its crest', () => {
	// Half a second out the front has run one unit and stands on the seal axis.
	const term = front(0.5);
	const inFront = at(term, 0, 0, 0.2);
	assert.ok(inFront.ux > 1.2, `the front carries at ${inFront.ux}`);
	near(inFront.uy, 0, 'along its heading only');
	assert.ok(inFront.lift > 0.6, 'a front does not bear what is in it');
	assert.ok(inFront.keep > 0.5);

	near(at(term, 0, 0.9, 0.2).lift, inFront.lift, 'the front is narrower than its breadth');
	assert.ok(untouched(at(term, 0, 2.2, 0.2)), 'the front runs wider than its breadth');
	assert.ok(untouched(at(term, 0, 0, 1.5)), 'the front stands taller than its crest');
	assert.ok(untouched(at(term, 1.2, 0, 0.2)), 'the term pushes ahead of the front');
	assert.ok(untouched(at(term, -1.5, 0, 0.2)), 'the term pushes behind where the fronts leave');
});

test('R-31: the crest runs ahead of the foot, and a front loses height as it runs', () => {
	const term = front(0.5);
	assert.ok(at(term, 0, 0, 0.5).ux > at(term, 0, 0, 0.05).ux, 'the crest does not roll forward');

	// The same front three units on is lower, so what stood at its crest is let go.
	const worn = front(2);
	const young = at(term, 0, 0, 0.5).lift;
	const old = at(worn, 3, 0, 0.5).lift;
	assert.ok(young > 0.5, 'the young front does not reach its own crest');
	assert.ok(old < young * 0.3, `a worn front still bears at its old crest (${old})`);
	assert.ok(at(worn, 3, 0, 0.1).lift > 0.2, 'a worn front bears nothing at all');
});

// ---------------------------------------------------------------------------
// R-29: the squeeze
// ---------------------------------------------------------------------------

test('R-29: a squeezed foot is thin along its line and wide across it', () => {
	assert.equal(squeezedAlong(0), 1);
	assert.equal(squeezedAcross(0), 1);
	assert.ok(squeezedAlong(1) < 0.5, 'a full squeeze leaves a round foot');
	assert.ok(squeezedAcross(1) > 2, 'a full squeeze spreads nothing');
	assert.ok(squeezedAlong(0.5) < 1 && squeezedAlong(0.5) > squeezedAlong(1));
	assert.ok(squeezedAcross(0.5) > 1 && squeezedAcross(0.5) < squeezedAcross(1));
});

test('R-29: a blade’s two directions are unit, square to each other and to its axis', () => {
	const frame = blankBlade();
	const square = (axis: [number, number, number]) => {
		const thin = [frame.thinX, frame.thinY, frame.thinZ];
		const wide = [frame.wideX, frame.wideY, frame.wideZ];
		const dot = (a: number[], b: number[]) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
		near(dot(thin, thin), 1, 'thin is unit', 1e-9);
		near(dot(wide, wide), 1, 'wide is unit', 1e-9);
		near(dot(thin, wide), 0, 'thin and wide are square', 1e-9);
		near(dot(thin, axis), 0, 'thin is square to the axis', 1e-9);
		near(dot(wide, axis), 0, 'wide is square to the axis', 1e-9);
	};
	bladeAbout(0, 0, 1, 1, 0, 0, frame);
	near(Math.abs(frame.thinX), 1, 'an upright blade is thin along its line');
	near(Math.abs(frame.wideY), 1, 'and wide across it');
	square([0, 0, 1]);
	// A quarter turn about its axis swaps the two.
	bladeAbout(0, 0, 1, 1, 0, Math.PI / 2, frame);
	near(Math.abs(frame.thinY), 1, 'a turned blade is thin where it was wide', 1e-9);
	square([0, 0, 1]);
	// Leaning, and lying along its own squeeze line, it is still a frame.
	const lean = Math.SQRT1_2;
	bladeAbout(lean, 0, lean, 0, 1, 0.3, frame);
	square([lean, 0, lean]);
	bladeAbout(1, 0, 0, 1, 0, 0, frame);
	square([1, 0, 0]);
});

function squeezedJet(squeeze: number): ReturnType<typeof createJetTerm> {
	const term = createJetTerm();
	term.speed = 2;
	term.footprint = 0.45;
	term.reach = 1.6;
	term.strength = 1;
	term.squeeze = squeeze;
	return term;
}

test('R-29: a squeezed column drives a sheet across the line its signs push on', () => {
	const round = squeezedJet(0);
	near(at(round, 0.4, 0, 0.6).uz, at(round, 0, 0.4, 0.6).uz, 'a round column');
	const wall = squeezedJet(1);
	const alongLine = at(wall, 0.4, 0, 0.6).uz;
	const acrossLine = at(wall, 0, 0.4, 0.6).uz;
	assert.ok(acrossLine > alongLine * 10, `the wall is ${acrossLine} across and ${alongLine} along`);
	assert.ok(acrossLine > at(round, 0, 0.4, 0.6).uz, 'a wall is no broader than a column');
});

test('R-29: a wound wall is a helix, and what rides it goes round with it', () => {
	// Where the blade's breadth lies at one height: the bearing it drives up hardest.
	const breadthAt = (term: ReturnType<typeof createJetTerm>, z: number) => {
		let best = { bearing: 0, uz: -1 };
		for (let k = 0; k < 180; k += 1) {
			const bearing = (k / 180) * Math.PI;
			const uz = at(term, 0.4 * Math.cos(bearing), 0.4 * Math.sin(bearing), z).uz;
			if (uz > best.uz) best = { bearing, uz };
		}
		return best.bearing;
	};
	const straight = squeezedJet(1);
	near(
		breadthAt(straight, 0.3),
		breadthAt(straight, 0.9),
		'a wall with no twist turns with height'
	);
	const wound = squeezedJet(1);
	wound.twist = 1.2;
	const turnedBy = Math.abs(breadthAt(wound, 0.9) - breadthAt(wound, 0.3));
	assert.ok(turnedBy > 0.4, `a wound wall turned ${turnedBy} over its height`);

	const spun = squeezedJet(1);
	const still = at(spun, 0, 0.3, 0.6).ux;
	spun.spin = 2;
	// Counter-clockwise seen from above: at +y it is carried toward -x.
	assert.ok(at(spun, 0, 0.3, 0.6).ux < still - 0.3, 'a spun blade carries nothing round');
});

test('R-29: a squeezed mouth births matter in the shape it will be driven in', () => {
	const spreadOf = (squeeze: number) => {
		const emitter = blankEmitter();
		emitter.radius = 0.45;
		emitter.squeeze = squeeze;
		const rng = mulberry32(9);
		const site: BirthSite = { x: 0, y: 0, z: 0 };
		let xx = 0;
		let yy = 0;
		for (let k = 0; k < 2000; k += 1) {
			birthAt(emitter, 1, OPEN_DISC, rng, 0, site);
			xx += site.x * site.x;
			yy += site.y * site.y;
		}
		return { along: Math.sqrt(xx / 2000), across: Math.sqrt(yy / 2000) };
	};
	const round = spreadOf(0);
	assert.ok(Math.abs(round.along - round.across) < 0.02, 'a round mouth is not round');
	const wall = spreadOf(1);
	assert.ok(wall.across > wall.along * 5, `a squeezed mouth is ${wall.across} by ${wall.along}`);
	assert.ok(wall.across > round.across * 1.8);
});

test('R-29: a squeezed pour runs out along one line and falls short across it', () => {
	const pour = (squeeze: number) => {
		const term = createFanTerm();
		term.speed = 1.5;
		term.outer = 1.5;
		term.strength = 1;
		term.squeeze = squeeze;
		return term;
	};
	const even = pour(0);
	near(at(even, 0.8, 0, 0.1).ux, at(even, 0, 0.8, 0.1).uy, 'an even pour', 1e-9);
	const lined = pour(1);
	const alongLine = at(lined, 0.8, 0, 0.1).ux;
	const acrossLine = at(lined, 0, 0.8, 0.1).uy;
	assert.ok(
		alongLine > acrossLine * 3,
		`the pour runs ${alongLine} along and ${acrossLine} across`
	);
	// Both ways along the line: a line has no arrow.
	near(at(lined, -0.8, 0, 0.1).ux, -alongLine, 'the pour favors one end of its line', 1e-9);
});
