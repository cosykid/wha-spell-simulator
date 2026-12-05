/**
 * The six cells R-24 to R-31 added: the cloud, the gather, the float and the
 * crumble that perform a sign's verb, and the volley and the wave that send a
 * seal's matter off the ring it was drawn in.
 *
 * The first half is the contract every cell keeps, asked of each of the six.
 * The second is what each one's ruling claims, read off the matter and not off
 * what the cell asked for: where its mass stands, how it moves, how much of it
 * is still in the air. Heavy rows are asked as often as light ones, because a
 * form that only fire can ride is half a form.
 */

import assert from 'node:assert/strict';
import test from 'node:test';

import { BEAT_ORDER } from '../src/lib/cast/score/beats.js';
import { compileScore, scoreTracks } from '../src/lib/cast/score/compileScore.js';
import { VERB_TUNING } from '../src/lib/cast/score/tracks/verbs.js';
import { STAGE } from '../src/lib/cast/stage/frames.js';
import { blankSample } from '../src/lib/cast/field/field.js';
import { PAGE_ROOM } from '../src/lib/cast/volume/tuning.js';
import { classifyTwist } from '../src/lib/compiler/reading/facing.js';
import { resolvePlan } from '../src/lib/compiler/plan/resolvePlan.js';
import { signedAngleDifferenceDeg, vectorFromAngleDeg } from '../src/lib/utils/geometry.js';
import {
	advanceTo,
	castFor,
	disposeCast,
	performerOf,
	reportOf,
	reportsOf,
	scoreFor,
	steppedTo
} from './castHarness.js';
import type { HeadlessCast } from './castHarness.js';
import type { ScoreTrack, SignReading, SpellScore, Track } from '../src/lib/types.js';

const SOURCE = { signature: 'test-kinds', duration: 4 };

/** Each new kind, the preset that draws it and the ruling it performs. */
const KINDS = [
	{ preset: 'billowing', kind: 'cloud', ruling: 'R-24' },
	{ preset: 'collection', kind: 'gather', ruling: 'R-25' },
	{ preset: 'float', kind: 'float', ruling: 'R-26' },
	{ preset: 'crush', kind: 'crumble', ruling: 'R-27' },
	{ preset: 'region-sector', kind: 'volley', ruling: 'R-30' },
	{ preset: 'column-sweep', kind: 'wave', ruling: 'R-31' }
] as const;

type NewKind = (typeof KINDS)[number]['kind'];

const HEAVY = ['water', 'earth'] as const;

function score(presetId: string, sigil = 'fire', duration = SOURCE.duration): SpellScore {
	return scoreFor(presetId, sigil, { ...SOURCE, duration });
}

function onStep(ms: number): number {
	return Math.round(ms / STAGE.stepMs) * STAGE.stepMs;
}

/** A moment late in the body beat, when a fed form has had time to stand. */
function lateBody(built: SpellScore): number {
	return onStep(built.beats.body.endMs - 100);
}

/** A moment `share` of the way through the body beat. */
function bodyAt(built: SpellScore, share: number): number {
	const { startMs, endMs } = built.beats.body;
	return onStep(startMs + share * (endMs - startMs));
}

/** The body beat's share by which a bank has gathered and has not yet rained. */
const BANK_GATHERED = 0.2;

function midBeat(built: SpellScore, beat: keyof SpellScore['beats']): number {
	const window = built.beats[beat];
	return onStep((window.startMs + window.endMs) / 2);
}

/** What one kind's tracers measure out to, beyond what its report carries. */
function matterOf(cast: HeadlessCast, kind: ScoreTrack['kind'], heading = { x: 1, y: 0 }) {
	const index = cast.performers.indexOf(performerOf(cast, kind));
	const { pos, vel, alive, pooled, capacity } = cast.substrate.channels[index].tracers;
	let live = 0;
	let airborne = 0;
	let landedPast = 0;
	let farthest = -Infinity;
	let inward = 0;
	let sumZ = 0;
	let sumZZ = 0;
	let sumAcross = 0;
	let sumAcross2 = 0;
	for (let i = 0; i < capacity; i += 1) {
		if (!alive[i]) continue;
		const x = pos[i * 3];
		const y = pos[i * 3 + 1];
		const z = pos[i * 3 + 2];
		const along = x * heading.x + y * heading.y;
		const across = y * heading.x - x * heading.y;
		live += 1;
		sumZ += z;
		sumZZ += z * z;
		sumAcross += across;
		sumAcross2 += across * across;
		farthest = Math.max(farthest, along);
		if (pooled[i]) {
			if (along > PAGE_ROOM) landedPast += 1;
			continue;
		}
		airborne += 1;
		const rho = Math.hypot(x, y);
		if (rho > 0.5) inward -= (x * vel[i * 3] + y * vel[i * 3 + 1]) / rho;
	}
	const spreadOf = (sum: number, squares: number) =>
		live ? Math.sqrt(Math.max(0, squares / live - (sum / live) ** 2)) : 0;
	return {
		live,
		/** Share of the live matter that is in the air. */
		aloft: live ? airborne / live : 0,
		/** Mean speed toward the seal axis of what is in the air away from it. */
		inward: airborne ? inward / airborne : 0,
		/** How far the furthest matter stands along the heading, and how much has landed off the page. */
		farthest,
		landedPast,
		/** One standard deviation of the matter's height, and of its place across the heading. */
		tall: spreadOf(sumZ, sumZZ),
		broad: spreadOf(sumAcross, sumAcross2)
	};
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

// ---------------------------------------------------------------------------
// The contract, asked of each of the six
// ---------------------------------------------------------------------------

test('R-01: none of the six manifests during the charge', () => {
	for (const { preset, kind } of KINDS) {
		const built = score(preset);
		for (const atMs of [600, built.beats.charge.endMs - STAGE.stepMs]) {
			const report = reportOf(steppedTo(built, [atMs]), kind);
			assert.equal(report.ink, 0, `${kind} is painting at ${atMs}ms`);
			assert.equal(report.born, 0, `${kind} laid a mark at ${atMs}ms`);
			assert.equal(report.marks, 0, `${kind} holds a mark at ${atMs}ms`);
		}
	}
});

test('each of the six reads differently in every beat after the charge', () => {
	for (const { preset, kind } of KINDS) {
		const built = score(preset);
		const cast = castFor(built);
		const reads = BEAT_ORDER.filter((beat) => beat !== 'charge').map((beat) => {
			advanceTo(cast, midBeat(built, beat));
			return probe(cast, kind);
		});
		assert.equal(new Set(reads).size, reads.length, `two beats of ${kind} read identically`);
	}
});

test('stepping any of the six fresh to a timestamp matches stepping there incrementally', () => {
	for (const { preset, kind } of KINDS) {
		// Water, so the floor, the pool and the reclaimed seats are all in play.
		const built = score(preset, 'water');
		assert.deepEqual(
			reportsOf(steppedTo(built, [2600])),
			reportsOf(steppedTo(built, [1100, 1600, 2200, 2600])),
			kind
		);
	}
});

test('the same score performs each of the six the same way twice', () => {
	for (const { preset, kind } of KINDS) {
		const built = score(preset);
		assert.equal(
			probe(steppedTo(built, [1600, 2600]), kind),
			probe(steppedTo(built, [1600, 2600]), kind),
			kind
		);
	}
});

test('dispose leaves each of the six an empty channel and a flow that pushes nothing', () => {
	const sample = blankSample();
	for (const { preset, kind } of KINDS) {
		const cast = castFor(score(preset));
		advanceTo(cast, 1600);
		assert.ok(reportOf(cast, kind).marks > 0, `${kind} laid nothing to release`);
		disposeCast(cast);
		const report = reportOf(cast, kind);
		assert.equal(report.marks, 0, kind);
		assert.equal(report.born, 0, kind);
		for (const [x, y, z] of [
			[0, 0, 0.3],
			[0.2, 0.1, 0.9],
			[1.5, 0, 0.5],
			[0, -1, 0.2]
		]) {
			sample.x = x;
			sample.y = y;
			sample.z = z;
			cast.substrate.field.sample('own', sample, 1.6);
			const pushed = Math.hypot(sample.ux, sample.uy, sample.uz, sample.ax, sample.ay, sample.az);
			assert.equal(pushed, 0, `${kind} still pushes at ${x},${y},${z}`);
			assert.equal(sample.lift + sample.hold + sample.keep + sample.loose, 0, kind);
		}
	}
});

// ---------------------------------------------------------------------------
// What each ruling claims, read off the matter
// ---------------------------------------------------------------------------

test('R-24: billowing raises a bank and not a column, and it bears a heavy row', () => {
	const built = score('billowing');
	const bank = reportOf(steppedTo(built, [lateBody(built)]), 'cloud');
	const columnScore = score('column-balanced');
	const column = reportOf(steppedTo(columnScore, [lateBody(columnScore)]), 'jet');
	// Lower than a column stands and far wider than one.
	assert.ok(bank.detail.crest < column.detail.crest * 0.7, `the bank stands ${bank.detail.crest}`);
	assert.ok(bank.detail.breadth > column.detail.breadth * 1.8, 'the bank is as narrow as a column');
	// Gathered, it hangs where it was asked to, off the paper.
	const hung = reportOf(steppedTo(built, [bodyAt(built, BANK_GATHERED)]), 'cloud');
	assert.equal(hung.detail.rain, 0, 'the bank rained before it gathered');
	assert.ok(Math.abs(hung.at.z - hung.detail.height) < 0.3, `the bank hangs at ${hung.at.z}`);

	for (const sigil of HEAVY) {
		const wet = score('billowing', sigil);
		const cast = steppedTo(wet, [bodyAt(wet, BANK_GATHERED)]);
		assert.ok(reportOf(cast, 'cloud').detail.crest > 0.85, `no ${sigil} reached the bank`);
		assert.ok(matterOf(cast, 'cloud').aloft > 0.4, `the bank dropped its ${sigil}`);
	}
});

test('R-24: a gathered bank rains, and it comes down whole when the spell lets go', () => {
	for (const sigil of ['fire', ...HEAVY]) {
		const built = score('billowing', sigil);
		const cast = castFor(built);
		advanceTo(cast, bodyAt(built, BANK_GATHERED));
		const gathered = reportOf(cast, 'cloud');
		advanceTo(cast, lateBody(built));
		const raining = reportOf(cast, 'cloud');
		assert.ok(raining.detail.rain > 0.9, `${sigil} never rained`);
		assert.equal(raining.detail.downpour, 0, `${sigil} came down whole while it was fed`);
		// The bank still stands where it hung, and its rain is under it.
		assert.ok(raining.detail.crest > gathered.detail.crest * 0.9, `the ${sigil} bank sank`);
		assert.ok(raining.at.z < gathered.at.z - 0.15, `no ${sigil} fell out of the bank`);

		advanceTo(cast, midBeat(built, 'release'));
		const fallen = reportOf(cast, 'cloud');
		assert.ok(fallen.detail.downpour > 0.9, `the ${sigil} floor held`);
		assert.ok(fallen.at.z < raining.at.z - 0.1, `the ${sigil} bank never came down`);
	}
});

test('R-24: the bank drifts on the seal instead of standing on its axis', () => {
	const built = score('billowing');
	const cast = castFor(built);
	const places = [1500, 2100, 2700].map((ms) => {
		advanceTo(cast, onStep(ms));
		const { from } = reportOf(cast, 'cloud');
		return Math.hypot(from.x, from.y);
	});
	assert.ok(Math.max(...places) > 0.05, 'the bank never left the axis');
	assert.ok(Math.max(...places) - Math.min(...places) > 0.01, 'the bank holds one distance off it');
});

test('R-25: collection brings matter down onto the seal from above and around, and keeps it', () => {
	for (const sigil of ['fire', ...HEAVY]) {
		const built = score('collection', sigil);
		const cast = castFor(built);
		advanceTo(cast, midBeat(built, 'strike'));
		assert.ok(reportOf(cast, 'gather').at.z > 1.1, `${sigil} was not born aloft`);
		assert.ok(reportOf(cast, 'gather').detail.breadth > 0.7, `${sigil} was born on the seal`);

		advanceTo(cast, midBeat(built, 'body'));
		assert.ok(matterOf(cast, 'gather').inward > 0.3, `${sigil} is not coming in`);

		advanceTo(cast, lateBody(built));
		const arrived = reportOf(cast, 'gather');
		assert.ok(arrived.at.z < 0.6, `${sigil} never came down (${arrived.at.z})`);
		assert.ok(arrived.detail.breadth < 0.5, `${sigil} never gathered (${arrived.detail.breadth})`);

		// The mound keeps what reached it through the release, even a row that
		// starves in a second unfed.
		advanceTo(cast, midBeat(built, 'release'));
		assert.ok(reportOf(cast, 'gather').marks > arrived.marks * 0.9, `${sigil} was not kept`);
	}
});

test('R-26: float hangs a heavy row in the air, slowly, through the whole height', () => {
	for (const sigil of HEAVY) {
		const built = score('float', sigil);
		const cast = steppedTo(built, [lateBody(built)]);
		const hung = reportOf(cast, 'float');
		const matter = matterOf(cast, 'float');
		// Weightless means nothing is left lying: the paper under it stays clear.
		assert.ok(matter.aloft > 0.9, `${sigil} fell out of the suspension (${matter.aloft})`);
		assert.ok(hung.at.z > 0.7, `${sigil} hangs at ${hung.at.z}`);
		assert.ok(hung.detail.crest > 1.4, `${sigil} fills only ${hung.detail.crest}`);
		// Bodies through the height and across the seal, never one ball on the axis.
		assert.ok(matter.tall > 0.35, `${sigil} hangs in one layer`);
		assert.ok(hung.detail.breadth > 0.5, `${sigil} hangs on the axis`);

		const columnScore = score('column-balanced', sigil);
		const column = reportOf(steppedTo(columnScore, [lateBody(columnScore)]), 'jet');
		assert.ok(hung.detail.speed < column.detail.speed * 0.6, `${sigil} is thrown, not hung`);
	}
});

test('R-26: a suspension turns, and it grips nothing', () => {
	const built = score('float');
	const cast = castFor(built);
	advanceTo(cast, midBeat(built, 'body'));
	const early = reportOf(cast, 'float').detail.turned;
	advanceTo(cast, lateBody(built));
	assert.ok(reportOf(cast, 'float').detail.turned > early, 'the suspension stands still');
	// No constraint to publish, so no coupling can ever capture into it.
	assert.equal(performerOf(cast, 'float').cell.constraint, undefined);
});

/** What the crush cycle asks of its term, as one word per moment. */
function stageOf(cast: HeadlessCast): string {
	const { raise, shatter, fall } = reportOf(cast, 'crumble').detail;
	if (shatter > 0) return 'break';
	if (fall > 0) return 'fall';
	return raise > 0 ? 'raise' : 'rest';
}

test('R-27: a lump is raised, broken and let fall, and then another is raised', () => {
	const built = score('crush');
	const cast = castFor(built);
	const stages: string[] = [];
	for (let ms = built.beats.strike.startMs + 50; ms < built.beats.body.endMs; ms += 50) {
		advanceTo(cast, onStep(ms));
		const stage = stageOf(cast);
		if (stages[stages.length - 1] !== stage) stages.push(stage);
	}
	assert.deepEqual(stages.slice(0, 4), ['raise', 'break', 'fall', 'raise']);
	assert.equal(reportOf(cast, 'crumble').detail.breaks, 1);
});

test('R-27: the lump lifts a heavy row off the seal whole, and the break scatters it', () => {
	const period = VERB_TUNING.crumble.periodMs;
	for (const sigil of HEAVY) {
		const built = score('crush', sigil);
		const start = built.beats.strike.startMs;
		const cast = castFor(built);
		advanceTo(cast, onStep(start + 0.1 * period));
		const formed = reportOf(cast, 'crumble');
		advanceTo(cast, onStep(start + 0.55 * period));
		const lifted = reportOf(cast, 'crumble');
		assert.ok(lifted.at.z > formed.at.z + 0.4, `the ${sigil} lump never left the seal`);
		assert.ok(lifted.detail.breadth < 0.15, `the ${sigil} lump came apart on the way up`);
		assert.ok(matterOf(cast, 'crumble').aloft > 0.95, `${sigil} was left on the paper`);

		advanceTo(cast, onStep(start + 0.95 * period));
		const broken = reportOf(cast, 'crumble');
		assert.ok(
			broken.detail.breadth > lifted.detail.breadth * 2.5,
			`the ${sigil} lump fell whole (${lifted.detail.breadth} to ${broken.detail.breadth})`
		);
		assert.equal(broken.marks, lifted.marks, 'grains are what there already was');
	}
});

test('R-02, R-27: a longer cast breaks more lumps instead of breaking one more slowly', () => {
	const breaksIn = (duration: number) => {
		const built = score('crush', 'earth', duration);
		return reportOf(steppedTo(built, [lateBody(built)]), 'crumble').detail.breaks;
	};
	assert.equal(breaksIn(4), 1);
	assert.ok(breaksIn(8) >= 3, `eight seconds broke ${breaksIn(8)} lumps`);
});

/** A crush sign drawn facing out of the seal, the way the dictionary's inverted crush is. */
function invertedCrush(atDeg: number): SignReading {
	return {
		id: 'crush',
		manifestation: 'crush',
		at: vectorFromAngleDeg(atDeg),
		length: 0.5,
		facing: vectorFromAngleDeg(atDeg),
		facingClass: classifyTwist(signedAngleDifferenceDeg(atDeg + 180, atDeg)),
		facingSource: 'ml-pose',
		facingTrust: 0.9,
		power: 0.7
	};
}

test('R-27: drawn inverted the lump is raised once, held whole and never broken', () => {
	const plan = resolvePlan({
		signs: [90, 210, 330].map(invertedCrush),
		sigil: 'earth',
		element: 'earth',
		quality: 1,
		symmetry: null,
		notes: []
	});
	assert.ok(plan.verbs.crush < 0, 'the fixture stopped reading as inverted');
	const built = compileScore(plan, SOURCE);
	const cast = castFor(built);
	let fed = 0;
	for (let ms = built.beats.strike.startMs + 50; ms < built.beats.release.startMs; ms += 50) {
		advanceTo(cast, onStep(ms));
		const report = reportOf(cast, 'crumble');
		assert.equal(report.detail.shatter, 0, `a reformed lump broke at ${ms}ms`);
		assert.equal(report.detail.fall, 0, `a reformed lump was let fall at ${ms}ms`);
		fed = Math.max(fed, report.born);
	}
	const held = reportOf(cast, 'crumble');
	assert.ok(held.at.z > 0.7, `the reformed lump lies at ${held.at.z}`);
	assert.ok(held.detail.breadth < 0.15, 'the reformed lump is not whole');
	assert.equal(held.detail.breaks, 0);
	assert.equal(held.born, fed, 'a second lump was fed');
	// It is let go with everything else.
	advanceTo(cast, midBeat(built, 'afterglow'));
	assert.ok(reportOf(cast, 'crumble').at.z < held.at.z - 0.3, 'the lump outlasted its spell');
});

test('R-30: bolts leave the seal one after another and cross the page, whatever they carry', () => {
	for (const sigil of ['fire', ...HEAVY]) {
		const built = score('region-sector', sigil);
		const bolt = scoreTracks(built).find((track) => track.kind === 'volley') as Track<'volley'>;
		const flat = Math.hypot(bolt.params.axis.x, bolt.params.axis.y);
		const heading = { x: bolt.params.axis.x / flat, y: bolt.params.axis.y / flat };
		const cast = steppedTo(built, [lateBody(built)]);
		const shot = reportOf(cast, 'volley');
		const matter = matterOf(cast, 'volley', heading);
		assert.ok(shot.detail.bolts >= 3, `${sigil} loosed ${shot.detail.bolts} bolts`);
		assert.ok(matter.farthest > PAGE_ROOM * 2, `${sigil} stayed on its page (${matter.farthest})`);
		assert.ok(
			shot.at.x * heading.x + shot.at.y * heading.y > PAGE_ROOM,
			`most of the ${sigil} is still at the seal`
		);
		// A shot and not a spray: it keeps to the line it left along.
		assert.ok(matter.broad < 0.3, `${sigil} fanned out (${matter.broad})`);
	}
});

test('R-30: a heavy bolt arcs over and comes down on the page, and a light one flies off it', () => {
	const landingOf = (sigil: string) => {
		const built = score('region-sector', sigil);
		const cast = steppedTo(built, [midBeat(built, 'release')]);
		return {
			landing: reportOf(cast, 'volley').detail.landing,
			landed: matterOf(cast, 'volley').landedPast
		};
	};
	const light = landingOf('fire');
	const heavy = landingOf('earth');
	assert.ok(heavy.landing < light.landing - 1, 'earth flies as far as flame');
	assert.equal(light.landed, 0, 'flame came down on the page');
	assert.ok(heavy.landed > 100, `only ${heavy.landed} of the earth landed out there`);
});

test('R-31: fronts leave one edge of the seal, cross it and run on, as a wall and not a beam', () => {
	for (const sigil of ['fire', ...HEAVY]) {
		const built = score('column-sweep', sigil);
		const wave = scoreTracks(built).find((track) => track.kind === 'wave') as Track<'wave'>;
		const heading = wave.params.heading;
		const along = (cast: HeadlessCast) => {
			const { at } = reportOf(cast, 'wave');
			return at.x * heading.x + at.y * heading.y;
		};
		const cast = castFor(built);
		advanceTo(cast, midBeat(built, 'strike'));
		assert.ok(along(cast) < -0.4, `${sigil} did not leave from the upstream edge`);

		advanceTo(cast, lateBody(built));
		const matter = matterOf(cast, 'wave', heading);
		assert.ok(along(cast) > 0.3, `the ${sigil} never crossed the seal`);
		assert.ok(matter.farthest > 1.6, `the ${sigil} stopped at the ring (${matter.farthest})`);
		assert.ok(matter.broad > 0.45, `the ${sigil} front is a beam (${matter.broad})`);
		assert.ok(reportOf(cast, 'wave').detail.fronts >= 2, 'only one front left');
		// Low and long: nothing of it stands as a column.
		assert.ok(reportOf(cast, 'wave').detail.crest < 1, `the ${sigil} front reared into a column`);
	}
});

test('R-31: a wave of a heavy row breaks down into the track it leaves', () => {
	const built = score('column-sweep', 'water');
	const cast = steppedTo(built, [midBeat(built, 'release')]);
	const matter = matterOf(cast, 'wave');
	assert.ok(matter.aloft < 0.3, `the water is still in the air (${matter.aloft})`);
	assert.ok(matter.live > 200, 'the track dried before the spell let go');
});
