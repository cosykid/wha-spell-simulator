/**
 * The two directional cells: the jet that performs an aimed column (R-05) and
 * the fan that performs columns turned out of the seal (R-07). A dispersion
 * sign no longer runs as a fan. R-33 throws it as spray, and `cellsForms`
 * holds that cell.
 *
 * What is pinned here is what a screenshot cannot catch: the charge is silent,
 * the five beats differ, a replay is exact, a column is one body however many
 * signs drew it (R-21), and a hold catches the column that rises through it
 * (R-18) while a declared coupling reels in its feed (R-20).
 *
 * Wherever a claim is about what the matter did, it is read off the matter:
 * `detail.crest`, `reach`, `breadth` and `at` are measured on the tracers, not
 * declared by the cell.
 */

import assert from 'node:assert/strict';
import test from 'node:test';

import { BEAT_ORDER } from '../src/lib/cast/score/beats.js';
import { scoreTracks } from '../src/lib/cast/score/compileScore.js';
import { STAGE } from '../src/lib/cast/stage/frames.js';
import {
	advanceTo,
	castFor,
	disposeCast,
	lobing,
	reportOf,
	reportsOf,
	scoreFor,
	steppedTo
} from './castHarness.js';
import type { HeadlessCast } from './castHarness.js';
import type { Beat, SpellScore, Track } from '../src/lib/types.js';

const SOURCE = { signature: 'test-directional', duration: 4 };

function score(presetId: string, sigil = 'fire'): SpellScore {
	return scoreFor(presetId, sigil, SOURCE);
}

/** The middle of each beat, on a whole step. */
function beatStops(built: SpellScore, beats: readonly Beat[]): number[] {
	return beats.map((beat) => {
		const window = built.beats[beat];
		return Math.round((window.startMs + window.endMs) / 2 / STAGE.stepMs) * STAGE.stepMs;
	});
}

function jetProbe(cast: HeadlessCast) {
	const report = reportOf(cast, 'jet');
	return {
		ink: Number(report.ink.toFixed(5)),
		standing: Number(report.detail.standing.toFixed(5)),
		girth: Number(report.detail.girth.toFixed(5)),
		tipZ: Number(report.tip.z.toFixed(5))
	};
}

function fanProbe(cast: HeadlessCast) {
	const report = reportOf(cast, 'fan');
	return {
		ink: Number(report.ink.toFixed(5)),
		outer: Number(report.detail.outer.toFixed(5)),
		lift: Number(report.detail.lift.toFixed(5)),
		stir: Number(report.detail.stir.toFixed(5))
	};
}

test('R-01: neither directional cell manifests during the charge', () => {
	const beam = steppedTo(score('column-balanced'), [600]);
	assert.equal(reportOf(beam, 'jet').ink, 0);
	assert.equal(reportOf(beam, 'jet').detail.standing, 0);

	const fan = steppedTo(score('column-outward'), [600]);
	assert.equal(reportOf(fan, 'fan').ink, 0);
	assert.equal(reportOf(fan, 'fan').marks, 0);
});

test('the strike is an impulse: the mouth flares and the front rears', () => {
	const built = score('column-balanced');
	const [strike, body] = beatStops(built, ['strike', 'body']);
	assert.ok(jetProbe(steppedTo(built, [strike])).girth > jetProbe(steppedTo(built, [body])).girth);

	const spread = score('column-outward');
	const [fanStrike, fanBody] = beatStops(spread, ['strike', 'body']);
	const wave = fanProbe(steppedTo(spread, [fanStrike]));
	assert.ok(wave.lift > 0, 'the lip never left the paper');
	assert.ok(wave.lift > fanProbe(steppedTo(spread, [fanBody])).lift);
});

test('all five beats of a column and a sheet read differently', () => {
	const built = score('column-balanced');
	const stops = beatStops(built, BEAT_ORDER);
	const shafts = stops.map((_, index) => jetProbe(steppedTo(built, stops.slice(0, index + 1))));
	assert.equal(new Set(shafts.map((one) => JSON.stringify(one))).size, shafts.length);
	// The charge is absent, the release commits and stretches, the afterglow fades.
	assert.equal(shafts[0].ink, 0);
	assert.ok(shafts[3].standing > shafts[2].standing, 'the release does not commit');
	assert.ok(shafts[4].ink < shafts[2].ink, 'the afterglow does not fade');

	const spread = score('column-outward');
	const fanStops = beatStops(spread, BEAT_ORDER);
	const sheets = fanStops.map((_, index) =>
		fanProbe(steppedTo(spread, fanStops.slice(0, index + 1)))
	);
	assert.equal(new Set(sheets.map((one) => JSON.stringify(one))).size, sheets.length);
	for (let i = 2; i < sheets.length; i += 1) {
		assert.ok(sheets[i].outer >= sheets[i - 1].outer, 'the front drew back');
	}
});

test('stepping fresh to a timestamp matches stepping there incrementally', () => {
	for (const presetId of ['column-balanced', 'column-outward']) {
		const built = score(presetId);
		const fresh = steppedTo(built, [2600]);
		const walked = steppedTo(built, [400, 1100, 1600, 2200, 2600]);
		assert.deepEqual(reportsOf(fresh), reportsOf(walked), presetId);
	}
});

test('the same score builds the same forms twice', () => {
	const built = score('column-balanced');
	assert.deepEqual(reportsOf(steppedTo(built, [1600])), reportsOf(steppedTo(built, [1600])));
});

test('R-21: three drawn columns raise one column, not three', () => {
	// Three beams a third of a turn apart would read near one on the three-fold
	// harmonic of the column's mass. One body on the axis reads near zero.
	const cast = steppedTo(score('column-balanced'), [1600, 2100]);
	assert.ok(lobing(cast, 'jet', 3) < 0.35, 'the column stands in three parts');
	const { at, detail } = reportOf(cast, 'jet');
	assert.ok(Math.hypot(at.x, at.y) < 0.3, 'a balanced column stands off its own axis');
	assert.ok(detail.breadth < 0.5, 'a balanced column is as wide as the seal');
});

test('R-05: an unbalanced column leans the way its ink aims it', () => {
	const cast = steppedTo(score('column-unbalanced'), [1600, 2100]);
	const { at, tip } = reportOf(cast, 'jet');
	assert.ok(Math.hypot(tip.x, tip.y) > 0.5, 'the plan aimed this column off the axis');
	// The mass is measured, the tip is asked for. They have to agree on a side.
	assert.ok(at.x * tip.x + at.y * tip.y > 0, 'the column leans away from its aim');
});

test('R-05: a column has the say its ink paid for, so a faint aim is never a second column', () => {
	// The aim an uneven whirl leaves over is a fraction of a column. It has to
	// feed, push and stand as a fraction of one, or it stands beside the whirl.
	const built = score('column-balanced');
	const jet = scoreTracks(built).find((track): track is Track<'jet'> => track.kind === 'jet')!;
	const faint = { ...jet, emission: { ...jet.emission, gain: jet.emission.gain * 0.3 } };
	const full = reportOf(steppedTo(built, [2600], { tracks: [jet] }), 'jet');
	const leaned = reportOf(steppedTo(built, [2600], { tracks: [faint] }), 'jet');
	assert.ok(leaned.marks > 0, 'a faint aim manifests nothing at all');
	assert.ok(leaned.ink < full.ink * 0.5, 'a faint aim feeds like a full column');
	assert.ok(leaned.detail.crest < full.detail.crest * 0.5, 'a faint aim stands like a full column');
});

test('R-09: a lateral valve throws its matter clear of the centre, along the paper', () => {
	// The valve exhausts through its aperture, not out of the chevrons that
	// opened it, so where it stands is a claim about its matter.
	const { at, tip } = reportOf(steppedTo(score('region-sector'), [1600, 2100]), 'jet');
	assert.ok(tip.z < 0.2 && Math.hypot(tip.x, tip.y) > 1, 'the plan did not ask for a sheet');
	assert.ok(at.x * tip.x + at.y * tip.y > 0.25, 'the sheet never left the centre');
	assert.ok(at.z < 0.4, 'the sheet left the paper');
});

test('R-07: the sheet leaves the ring and hugs the paper', () => {
	const { detail } = reportOf(steppedTo(score('column-outward'), [2600]), 'fan');
	assert.ok(detail.outer > 1, 'the sheet was asked to stay inside the ring');
	assert.ok(detail.reach > 1, 'the sheet stayed inside the ring');
	assert.ok(detail.crest < 0.8, 'the sheet climbed off the paper');
});

test('a balanced column stands well past the ring for the whole cast', () => {
	const built = score('column-balanced');
	for (const beat of ['strike', 'body', 'release'] as const) {
		const [stop] = beatStops(built, [beat]);
		assert.ok(jetProbe(steppedTo(built, [stop])).standing > 1.5, `${beat} stands short`);
	}
	// And the matter gets there: by the body it has climbed past the ring.
	const [body] = beatStops(built, ['body']);
	assert.ok(reportOf(steppedTo(built, [body]), 'jet').detail.crest > 1.5, 'the column never rose');
});

test('R-18, R-20: a hold catches the column, and a declared coupling reels in its feed', () => {
	const built = score('column-levitation');
	const hold = built.layers[0].tracks.find(
		(track): track is Track<'hold'> => track.kind === 'hold'
	)!;
	const driven = [1100, 1600, 2600];
	const free = steppedTo(built, driven, { couple: false });
	const caught = steppedTo(built, driven);

	// R-18 is no rule of its own: the spring is one term of the flow every
	// tracer obeys, so the column is caught whether or not its feed is throttled
	// and it never reaches the height it asks for.
	for (const cast of [free, caught]) {
		const { detail } = reportOf(cast, 'jet');
		assert.ok(detail.crest < detail.standing * 0.85, 'the column overran the grip');
		assert.ok(detail.crest > hold.params.at.z * 0.5, 'caught at the grip, not switched off');
	}

	// The coast is the grip's. A column nothing holds gives way when the spell
	// lets go (R-37), and one a grip has caught hangs where it was caught.
	const coasting = 3550;
	for (const cast of [free, caught]) {
		advanceTo(cast, coasting);
		const { at, detail } = reportOf(cast, 'jet');
		assert.equal(detail.fall, 0, 'a caught column gave way under its grip');
		assert.ok(at.z > hold.params.at.z * 0.8, `the caught column fell back to ${at.z}`);
	}
	// R-20: what the plan declared captured feeds less as the grip fills.
	assert.ok(reportOf(caught, 'jet').born < reportOf(free, 'jet').born * 0.8);

	// A preset the plan declared no coupling for performs identically either way.
	const balanced = score('column-balanced');
	const stops = [...driven, coasting];
	assert.deepEqual(
		reportsOf(steppedTo(balanced, stops)),
		reportsOf(steppedTo(balanced, stops, { couple: false }))
	);
	assert.ok(reportOf(steppedTo(balanced, stops), 'jet').detail.fall > 0, 'nothing gave way');
});

test('dispose stops every channel', () => {
	for (const presetId of ['column-balanced', 'column-outward', 'none']) {
		const cast = castFor(score(presetId));
		disposeCast(cast);
		for (const report of reportsOf(cast)) {
			assert.equal(report.marks, 0);
		}
	}
});
