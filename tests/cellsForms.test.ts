/**
 * The four cells R-33 to R-43 added: the spray that throws a dispersion sign's
 * matter in arcs, the lance a lens makes of a column, the whirlpool a straight
 * pull winds in, and the orbit that carries moons round the seal.
 *
 * The first half is the contract every cell keeps, asked of each of the four.
 * The second is what each one's ruling claims, read off the matter under a
 * light row and two heavy ones. What two signs make of each other on one seal
 * is `cellsCompounds.test.ts`.
 */

import assert from 'node:assert/strict';
import test from 'node:test';

import { BEAT_ORDER } from '../src/lib/cast/score/beats.js';
import { STAGE } from '../src/lib/cast/stage/frames.js';
import { blankSample } from '../src/lib/cast/field/field.js';
import { BOUNDS } from '../src/lib/cast/volume/tuning.js';
import {
	advanceTo,
	aloftShare,
	angularRate,
	castFor,
	disposeCast,
	insideBeat,
	lobing,
	reportOf,
	reportsOf,
	scoreFor,
	shownByHeight,
	steppedTo
} from './castHarness.js';
import type { HeadlessCast } from './castHarness.js';
import type { ScoreTrack, SpellScore } from '../src/lib/types.js';

const SOURCE = { signature: 'test-forms', duration: 4 };

/** Each new kind, the preset that draws it and the ruling it performs. */
const FORMS = [
	{ preset: 'dispersion', kind: 'spray', ruling: 'R-33' },
	{ preset: 'convergence', kind: 'lance', ruling: 'R-34' },
	{ preset: 'pull-inward', kind: 'whirlpool', ruling: 'R-35' },
	{ preset: 'moons', kind: 'orbit', ruling: 'R-43' }
] as const;

type NewKind = (typeof FORMS)[number]['kind'];

/** A row the flow carries and two it has to throw. */
const ROWS = ['fire', 'water', 'earth'] as const;
const HEAVY = ['water', 'earth'] as const;

/** The body beat's share by which a fed form has had time to stand. */
const LATE = 0.93;
/** The body beat's share at which a form has only just been fed. */
const EARLY = 0.2;
/** The release's share by which what was let go has had time to leave. */
const LEFT = 0.9;
/** The release's share at which a body that was let go is on its way and not yet spent. */
const PARTING = 0.5;

/** Every bearing of the seal, for a measure that should not care which. */
const EVERYWHERE = { from: 0, to: BOUNDS.top };

function score(presetId: string, sigil = 'fire', duration = SOURCE.duration): SpellScore {
	return scoreFor(presetId, sigil, { ...SOURCE, duration });
}

/** A report with float dust rounded off, so two reads compare as text. */
function probe(cast: HeadlessCast, kind: NewKind): string {
	const report = reportOf(cast, kind);
	const round = (value: number) => Number(value.toFixed(4));
	return JSON.stringify({
		ink: round(report.ink),
		at: [round(report.at.x), round(report.at.y), round(report.at.z)],
		marks: report.marks,
		born: report.born,
		detail: Object.fromEntries(Object.entries(report.detail).map(([k, v]) => [k, round(v)]))
	});
}

/** How unevenly one kind's matter stands by bearing: its strongest gathering into two to six. */
function gathered(cast: HeadlessCast, kind: ScoreTrack['kind']): number {
	return Math.max(...[2, 3, 4, 5, 6].map((fold) => lobing(cast, kind, fold, EVERYWHERE)));
}

// ---------------------------------------------------------------------------
// The contract, asked of each of the four
// ---------------------------------------------------------------------------

test('R-01: none of the four manifests during the charge', () => {
	for (const { preset, kind } of FORMS) {
		const built = score(preset);
		for (const atMs of [600, built.beats.charge.endMs - STAGE.stepMs]) {
			const report = reportOf(steppedTo(built, [atMs]), kind);
			assert.equal(report.ink, 0, `${kind} is painting at ${atMs}ms`);
			assert.equal(report.born, 0, `${kind} laid a mark at ${atMs}ms`);
			assert.equal(report.marks, 0, `${kind} holds a mark at ${atMs}ms`);
		}
	}
});

test('each of the four reads differently in every beat after the charge', () => {
	for (const { preset, kind } of FORMS) {
		const cast = castFor(score(preset));
		const reads = BEAT_ORDER.filter((beat) => beat !== 'charge').map((beat) => {
			advanceTo(cast, insideBeat(cast, beat));
			return probe(cast, kind);
		});
		assert.equal(new Set(reads).size, reads.length, `two beats of ${kind} read identically`);
	}
});

test('stepping any of the four fresh to a timestamp matches stepping there incrementally', () => {
	for (const { preset, kind } of FORMS) {
		// Water, so the floor, the pool and the reclaimed seats are all in play.
		const built = score(preset, 'water');
		assert.deepEqual(
			reportsOf(steppedTo(built, [2600])),
			reportsOf(steppedTo(built, [1100, 1600, 2200, 2600])),
			kind
		);
	}
});

test('the same score performs each of the four the same way twice', () => {
	for (const { preset, kind } of FORMS) {
		const built = score(preset);
		assert.equal(
			probe(steppedTo(built, [1600, 2600]), kind),
			probe(steppedTo(built, [1600, 2600]), kind),
			kind
		);
	}
});

test('dispose leaves each of the four an empty channel and a flow that pushes nothing', () => {
	const sample = blankSample();
	for (const { preset, kind } of FORMS) {
		const cast = castFor(score(preset));
		advanceTo(cast, 1600);
		assert.ok(reportOf(cast, kind).marks > 0, `${kind} laid nothing to release`);
		disposeCast(cast);
		const report = reportOf(cast, kind);
		assert.equal(report.marks, 0, kind);
		assert.equal(report.born, 0, kind);
		for (const group of ['own', 'ambient'] as const) {
			for (const [x, y, z] of [
				[0, 0, 0.3],
				[0.2, 0.1, 0.9],
				[1.5, 0, 0.5],
				[0, -1, 1.05]
			]) {
				sample.x = x;
				sample.y = y;
				sample.z = z;
				cast.substrate.field.sample(group, sample, 1.6);
				const pushed = Math.hypot(sample.ux, sample.uy, sample.uz, sample.ax, sample.ay, sample.az);
				assert.equal(pushed, 0, `${kind} still pushes ${group} matter at ${x},${y},${z}`);
				const said = sample.hold + sample.fed + sample.keep + sample.loose + sample.spend;
				assert.equal(said, 0, `${kind} still has a say over ${group} matter`);
				// The medium bears its own motes whatever the spell does (R-10).
				if (group === 'own') assert.equal(sample.lift, 0, kind);
			}
		}
	}
});

// ---------------------------------------------------------------------------
// R-33: the spray
// ---------------------------------------------------------------------------

test('R-33: a spray throws its matter in arcs, and what is thrown comes down round the seal', () => {
	for (const sigil of ROWS) {
		const cast = castFor(score('dispersion', sigil));
		advanceTo(cast, insideBeat(cast, 'body'));
		assert.ok(reportOf(cast, 'spray').detail.crest > 1.3, `no ${sigil} arc left the paper`);
	}
	for (const sigil of HEAVY) {
		const cast = castFor(score('dispersion', sigil));
		advanceTo(cast, insideBeat(cast, 'release', LEFT));
		const landed = reportOf(cast, 'spray');
		// Down on the page, and round the seal instead of heaped on it.
		assert.ok(aloftShare(cast, 'spray') < 0.7, `the ${sigil} spray is still in the air`);
		assert.ok(landed.at.z < 0.45, `the ${sigil} spray hangs at ${landed.at.z}`);
		assert.ok(landed.detail.breadth > 1.4, `the ${sigil} spray came down in a heap`);
	}
});

test('R-33: one nozzle is a sparkler under flame and a sprinkler under water', () => {
	const flame = castFor(score('dispersion', 'fire'));
	const water = castFor(score('dispersion', 'water'));
	advanceTo(flame, insideBeat(flame, 'body'));
	advanceTo(water, insideBeat(water, 'body'));
	const sparks = reportOf(flame, 'spray').detail;
	const drops = reportOf(water, 'spray').detail;
	// Both leave the nozzle as fast. Flame climbs on and water is carried out.
	assert.equal(sparks.thrown, drops.thrown);
	assert.ok(sparks.crest > drops.crest * 1.2, 'flame was thrown no higher than water');
	assert.ok(drops.breadth > sparks.breadth * 1.3, 'water was thrown no wider than flame');
});

test('R-33: the strike throws on every bearing, and after it a spray is arcs and never an umbrella', () => {
	for (const sigil of ROWS) {
		const cast = castFor(score('dispersion', sigil));
		advanceTo(cast, insideBeat(cast, 'strike'));
		const struck = lobing(cast, 'spray', 1, EVERYWHERE);
		advanceTo(cast, insideBeat(cast, 'body', LATE));
		const crowded = lobing(cast, 'spray', 1, EVERYWHERE);
		assert.ok(struck < 0.15, `the ${sigil} strike leaned ${struck}`);
		assert.ok(crowded > 0.2, `the ${sigil} spray stands as even as an umbrella at ${crowded}`);
	}
});

test('R-33: signs turned into the seal throw up instead of out', () => {
	for (const sigil of ROWS) {
		const out = castFor(score('dispersion', sigil));
		const up = castFor(score('dispersion-fountain', sigil));
		advanceTo(out, insideBeat(out, 'body'));
		advanceTo(up, insideBeat(up, 'body'));
		const spray = reportOf(out, 'spray');
		const fountain = reportOf(up, 'spray');
		assert.ok(fountain.detail.loftLo > spray.detail.loftLo, sigil);
		assert.ok(
			fountain.detail.crest > spray.detail.crest * 1.2,
			`the ${sigil} fountain is no taller`
		);
		assert.ok(fountain.at.z > spray.at.z * 1.3, `the ${sigil} fountain hangs no higher`);
	}
});

test('R-02: nothing more is thrown once the release opens', () => {
	for (const sigil of ROWS) {
		const cast = castFor(score('dispersion', sigil));
		advanceTo(cast, insideBeat(cast, 'release', 0.1));
		const thrown = reportOf(cast, 'spray').born;
		advanceTo(cast, insideBeat(cast, 'afterglow'));
		assert.equal(reportOf(cast, 'spray').born, thrown, sigil);
	}
});

// ---------------------------------------------------------------------------
// R-34: the lance
// ---------------------------------------------------------------------------

test('R-34: a lance is a needle that runs off the page, whatever rides it', () => {
	for (const sigil of ROWS) {
		const cast = castFor(score('convergence', sigil));
		const column = castFor(score('column-balanced', sigil));
		advanceTo(cast, insideBeat(cast, 'body', LATE));
		advanceTo(column, insideBeat(column, 'body', LATE));
		const needle = reportOf(cast, 'lance');
		const stood = reportOf(column, 'jet');
		assert.ok(
			needle.detail.breadth < 0.12,
			`the ${sigil} lance is ${needle.detail.breadth} across`
		);
		assert.ok(
			needle.detail.breadth < stood.detail.breadth * 0.5,
			`${sigil} is as broad as a column`
		);
		// It has no reach: what rides it is still going where the stage ends.
		assert.ok(
			needle.detail.crest > BOUNDS.top * 0.9,
			`the ${sigil} lance stops at ${needle.detail.crest}`
		);
		// A needle shows from its foot, so its matter stands half way up the stage.
		assert.ok(needle.at.z > BOUNDS.top * 0.4, `the ${sigil} lance stands at ${needle.at.z}`);
		assert.ok(needle.at.z > stood.at.z + 0.5, `the ${sigil} lance carries no higher than a column`);
		assert.equal(aloftShare(cast, 'lance'), 1, `the ${sigil} lance dropped what rode it`);
	}
});

/** A needle read at several moments of one thrust's period, so no one thrust decides a measure. */
const THRUST_READS = { count: 8, everyMs: 50 };

test('R-34: a lance is seen from its foot, and its thrusts are bodies that run up it', () => {
	for (const sigil of ROWS) {
		const cast = castFor(score('convergence', sigil));
		const from = insideBeat(cast, 'body', 0.6);
		let foot = 0;
		let middle = 0;
		let faintest = Infinity;
		for (let read = 0; read < THRUST_READS.count; read += 1) {
			advanceTo(
				cast,
				from + Math.round((read * THRUST_READS.everyMs) / STAGE.stepMs) * STAGE.stepMs
			);
			const thirds = shownByHeight(cast, 'lance', { from: 0.2, to: 3.2, bins: 3 });
			foot += thirds[0];
			middle += thirds[2];
			const fine = shownByHeight(cast, 'lance', { from: 0.4, to: 4.4, bins: 40 });
			const mean = fine.reduce((sum, layer) => sum + layer, 0) / fine.length;
			faintest = Math.min(faintest, Math.max(...fine) / mean);
		}
		// Matter takes a moment to show, and the needle has carried it a third
		// of the way up by then, so a needle that waited would be faint at its foot.
		assert.ok(
			foot > 0.7 * middle,
			`the ${sigil} lance shows ${(foot / middle).toFixed(2)} as much at its foot as half way up`
		);
		assert.ok(faintest > 2, `the ${sigil} lance's thrusts stand ${faintest.toFixed(2)} over it`);
		// A thrust keeps a row that follows loosely, which a faster drive alone let fall behind.
		if (sigil === 'water') {
			assert.ok(faintest > 3.5, `water fell out of its thrusts: ${faintest.toFixed(2)}`);
		}
	}
});

test('R-34, R-02: thrusts leave one after another, a longer cast sends more, and none leaves after the release', () => {
	const short = castFor(score('convergence'));
	advanceTo(short, insideBeat(short, 'strike'));
	const first = reportOf(short, 'lance').detail.thrusts;
	advanceTo(short, insideBeat(short, 'body', LATE));
	const sent = reportOf(short, 'lance').detail.thrusts;
	assert.equal(first, 1);
	assert.ok(sent >= 3, `only ${sent} thrusts left in the body`);
	advanceTo(short, insideBeat(short, 'afterglow'));
	assert.ok(reportOf(short, 'lance').detail.thrusts <= sent + 1, 'a thrust left after the release');

	const long = castFor(score('convergence', 'fire', 8));
	advanceTo(long, insideBeat(long, 'body', LATE));
	assert.ok(reportOf(long, 'lance').detail.thrusts >= sent + 3, 'a longer cast sent no more');
});

test('R-34: a column under the lens leans where the column points and still runs off the page', () => {
	for (const sigil of ROWS) {
		const cast = castFor(score('column-convergence', sigil));
		advanceTo(cast, insideBeat(cast, 'body', LATE));
		const needle = reportOf(cast, 'lance');
		assert.ok(
			needle.tip.x < -1 && Math.abs(needle.tip.y) < 0.2,
			`${sigil} aims at ${needle.tip.x}`
		);
		assert.ok(needle.at.x < -1.5, `the ${sigil} lance stands over the seal at ${needle.at.x}`);
		assert.ok(Math.abs(needle.at.y) < 0.3, `the ${sigil} lance strays to ${needle.at.y}`);
		assert.ok(needle.detail.reach > 5, `the ${sigil} lance stops at ${needle.detail.reach}`);
	}
});

// ---------------------------------------------------------------------------
// R-35: the whirlpool
// ---------------------------------------------------------------------------

test('R-35: a straight pull winds the page in flat, faster the nearer it comes', () => {
	for (const sigil of ROWS) {
		const cast = castFor(score('pull-inward', sigil));
		advanceTo(cast, insideBeat(cast, 'body', LATE));
		const pool = reportOf(cast, 'whirlpool');
		const sense = pool.detail.sense;
		assert.equal(Math.abs(sense), 1);
		assert.ok(pool.detail.turn * sense > 0.8, `the ${sigil} pool turns ${pool.detail.turn}`);
		assert.ok(pool.at.z < 0.5, `the ${sigil} pool stands at ${pool.at.z}`);
		const inner = angularRate(cast, 'whirlpool', { from: 0.2, to: 0.8 }) * sense;
		const outer = angularRate(cast, 'whirlpool', { from: 1.2, to: 2.5 }) * sense;
		assert.ok(outer > 0.4, `the ${sigil} rim goes round at ${outer}`);
		assert.ok(inner > outer * 3, `the ${sigil} pool turns as one disc: ${inner} against ${outer}`);
	}
});

test('R-35: let go, the pool runs faster and goes down its eye', () => {
	for (const sigil of ROWS) {
		const cast = castFor(score('pull-inward', sigil));
		advanceTo(cast, insideBeat(cast, 'body', LATE));
		const full = reportOf(cast, 'whirlpool');
		advanceTo(cast, insideBeat(cast, 'release', LEFT));
		const draining = reportOf(cast, 'whirlpool');
		advanceTo(cast, insideBeat(cast, 'afterglow'));
		const last = reportOf(cast, 'whirlpool');
		assert.equal(full.detail.pace, 1);
		assert.ok(draining.detail.pace > 1.5, `the ${sigil} pool drains at ${draining.detail.pace}`);
		assert.ok(draining.marks < full.marks * 0.7, `the ${sigil} pool is as full as it was`);
		assert.ok(last.marks < draining.marks * 0.7, `the ${sigil} pool stopped draining`);
		// It drains where it stood. Nothing is thrown out of it.
		assert.ok(draining.detail.breadth < full.detail.breadth + 0.1, `the ${sigil} pool spread`);
	}
});

test('R-35: a pool with no slant in its arrows turns the way its cast picked, every time', () => {
	const senses = new Set<number>();
	for (const signature of ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h']) {
		const built = scoreFor('pull-inward', 'water', { signature, duration: 4 });
		const sense = reportOf(castFor(built), 'whirlpool').detail.sense;
		assert.equal(reportOf(castFor(built), 'whirlpool').detail.sense, sense, signature);
		senses.add(sense);
	}
	assert.deepEqual([...senses].sort(), [-1, 1], 'every cast turns the same way');
});

// ---------------------------------------------------------------------------
// R-43: the orbit
// ---------------------------------------------------------------------------

test('R-43: moons go round the seal in the air and are drawn into bodies, under every row', () => {
	for (const sigil of ROWS) {
		const cast = castFor(score('moons', sigil));
		advanceTo(cast, insideBeat(cast, 'body', EARLY));
		const even = gathered(cast, 'orbit');
		advanceTo(cast, insideBeat(cast, 'body', LATE));
		const ring = reportOf(cast, 'orbit');
		assert.ok(aloftShare(cast, 'orbit') > 0.9, `the ring dropped its ${sigil}`);
		assert.ok(Math.abs(ring.at.z - ring.from.z) < 0.2, `the ${sigil} ring hangs at ${ring.at.z}`);
		assert.ok(ring.detail.turn > 0.9, `the ${sigil} ring turns ${ring.detail.turn}`);
		const bodied = gathered(cast, 'orbit');
		assert.ok(bodied > 0.25, `the ${sigil} ring is still one even band at ${bodied}`);
		assert.ok(bodied > even + 0.1, `the ${sigil} ring gathered nothing: ${even} to ${bodied}`);
	}
});

test('R-43: let go, the bodies leave the way they were going', () => {
	for (const sigil of ROWS) {
		const cast = castFor(score('moons', sigil));
		advanceTo(cast, insideBeat(cast, 'body', LATE));
		const held = reportOf(cast, 'orbit');
		advanceTo(cast, insideBeat(cast, 'release', PARTING));
		const parting = reportOf(cast, 'orbit');
		assert.equal(parting.detail.held, 0);
		assert.ok(
			parting.detail.breadth > held.detail.breadth + 0.05,
			`no ${sigil} body left the ring`
		);
		// A flame the ring stopped feeding where it stopped holding would be gone by now.
		assert.ok(parting.marks > held.marks * 0.3, `the ${sigil} bodies vanished where they hung`);
	}
	for (const sigil of HEAVY) {
		const cast = castFor(score('moons', sigil));
		advanceTo(cast, insideBeat(cast, 'body', LATE));
		const hung = reportOf(cast, 'orbit');
		advanceTo(cast, insideBeat(cast, 'release', LEFT));
		const left = reportOf(cast, 'orbit');
		assert.ok(left.at.z < hung.at.z - 0.3, `the ${sigil} bodies still hang`);
		assert.ok(left.detail.breadth > hung.detail.breadth + 0.2, `the ${sigil} bodies fell in place`);
	}
});
