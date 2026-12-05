/**
 * The two swirl cells, the vortex funnel and the intake stream, pinned at the
 * claims that are easy to break by accident: the charge beat, the sense of
 * rotation, that a whirl is one flaring body whatever fold drew it (R-21), the
 * signed pull kernel, and replay.
 *
 * The stream is read on the two pulls that still author one. A pull that
 * draws straight in is a whirlpool since R-35, and `cellsForms` holds that
 * cell. The straight kernel is read on the pull turned out, which pushes.
 *
 * The funnel's tracks are written out by hand so the overrides under test are
 * explicit. `column-pinwheel` and `spun-column` compile the real ones, and the
 * one-body laws read those.
 *
 * `detail.turn`, `crest` and `breadth` are measured on the tracers. `spin`,
 * `height`, `foot` and `crown` are what the cell asked for.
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
	girthIn,
	lobing,
	reportOf,
	reportsOf,
	scoreFor,
	steppedTo
} from './castHarness.js';
import type { HeadlessCast } from './castHarness.js';
import type { Beat, SpellScore, Track } from '../src/lib/types.js';

const SOURCE = { signature: 'test-swirl', duration: 4 };

/** Any score, for its beat windows. The tracks under test are supplied per case. */
function beatClock(presetId = 'pull-vortex', sigil = 'water'): SpellScore {
	return scoreFor(presetId, sigil, SOURCE);
}

/** A circulation track, written out because no preset draws tangential columns. */
function vortexTrack(overrides: Partial<Track<'vortex'>['params']> = {}): Track<'vortex'> {
	return {
		id: 'vortex-circulation',
		kind: 'vortex',
		population: 'own',
		params: {
			spin: 2.2,
			footRadius: 0.32,
			crownRadius: 0.7,
			height: 1.6,
			updraft: 1.98,
			feed: 1.54,
			spill: 1.1,
			...overrides
		},
		emission: { from: 'strike', to: 'body', curve: 'attack', gain: 120 },
		drive: { from: 'strike', to: 'body', curve: 'hold', gain: 1 },
		look: 'body'
	};
}

/** A cast of one hand-built funnel, on a real beat clock. */
function funnelCast(
	overrides: Partial<Track<'vortex'>['params']> = {},
	stops: readonly number[] = [2600],
	sigil = 'water'
): HeadlessCast {
	const built = beatClock('pull-vortex', sigil);
	return steppedTo(built, stops, { tracks: [vortexTrack(overrides)] });
}

/** The intake track a preset compiles, so the signed kernel is read as shipped. */
function intakeCast(presetId: string, stops: readonly number[] = [2600]): HeadlessCast {
	const built = beatClock(presetId);
	const track = scoreTracks(built).find((candidate) => candidate.kind === 'intake');
	assert.ok(track, `${presetId} should compile an intake track`);
	return steppedTo(built, stops, { tracks: [track] });
}

function beatStops(built: SpellScore, beats: readonly Beat[]): number[] {
	return beats.map((beat) => {
		const window = built.beats[beat];
		return Math.round((window.startMs + window.endMs) / 2 / STAGE.stepMs) * STAGE.stepMs;
	});
}

function funnelProbe(cast: HeadlessCast) {
	const report = reportOf(cast, 'vortex');
	return {
		ink: Number(report.ink.toFixed(5)),
		height: Number(report.detail.height.toFixed(5)),
		crown: Number(report.detail.crown.toFixed(5)),
		foot: Number(report.detail.foot.toFixed(5)),
		spin: Number(report.detail.spin.toFixed(5))
	};
}

function streamProbe(cast: HeadlessCast) {
	const report = reportOf(cast, 'intake');
	return {
		ink: Number(report.ink.toFixed(5)),
		phase: Number(report.detail.phase.toFixed(5)),
		flash: Number(report.detail.flash.toFixed(5)),
		lift: Number(report.detail.lift.toFixed(5))
	};
}

test('R-01: neither swirl cell turns during the charge', () => {
	assert.equal(funnelProbe(funnelCast({}, [600])).ink, 0);
	assert.equal(funnelProbe(funnelCast({}, [600])).spin, 0);
	assert.equal(streamProbe(intakeCast('pull-vortex', [600])).ink, 0);
	assert.equal(streamProbe(intakeCast('pull-vortex', [600])).phase, 0);
});

test('R-05: the sense of rotation follows the sign of the circulation', () => {
	const counter = reportOf(funnelCast({ spin: 2.2 }), 'vortex').detail;
	const clockwise = reportOf(funnelCast({ spin: -2.2 }), 'vortex').detail;
	assert.ok(counter.spin > 0);
	assert.ok(clockwise.spin < 0);
	assert.ok(Math.abs(counter.spin - -clockwise.spin) < 1e-9, 'the two senses are not mirrors');
	// And the matter goes round the way it was asked to.
	assert.ok(counter.turn > 0.05 && clockwise.turn < -0.05, 'the mass does not follow the spin');
});

test('R-21: a whirl is one flaring body, whatever fold its seal was drawn on', () => {
	// Both seals are drawn four-fold. A funnel standing in four parts would read
	// near one on that harmonic of its mass, and one body reads near zero.
	for (const presetId of ['column-pinwheel', 'spun-column']) {
		const cast = steppedTo(scoreFor(presetId, 'fire', SOURCE), [1600, 2100]);
		for (const fold of [3, 4]) {
			assert.ok(lobing(cast, 'vortex', fold) < 0.35, `${presetId} stands in ${fold} parts`);
		}
		const { at, detail } = reportOf(cast, 'vortex');
		assert.ok(Math.hypot(at.x, at.y) < 0.35, `${presetId} stands off its own axis`);
		// A cone and not a pillar: the crown is wider than the foot.
		const foot = girthIn(cast, 'vortex', { from: 0, to: 0.5 });
		const crown = girthIn(cast, 'vortex', { from: 1.2, to: 3 });
		assert.ok(crown > foot * 1.3, `${presetId} does not flare (${foot} to ${crown})`);
		assert.ok(detail.crest > 1.2, `${presetId} never stood up`);
	}
});

test('R-05: strength stands the funnel up and tightens its foot', () => {
	const strong = reportOf(funnelCast({ height: 1.6 }), 'vortex').detail;
	const weak = reportOf(funnelCast({ height: 0.56 }), 'vortex').detail;
	assert.ok(strong.height > weak.height * 2);
	assert.ok(weak.crown > strong.crown, 'a weak swirl should be the wider whirl');
	assert.ok(weak.foot > strong.foot, 'and the looser footed one');
	assert.ok(strong.crest > weak.crest, 'and the matter of the strong one climbs higher');
});

/** Radians per second the funnel's phase advances over the 100ms before `atMs`. */
function turnRateAt(atMs: number): number {
	const cast = funnelCast({}, [atMs - 100]);
	const before = reportOf(cast, 'vortex').detail.spin;
	advanceTo(cast, atMs);
	return (reportOf(cast, 'vortex').detail.spin - before) / 0.1;
}

test('a whirl holds its turn through the body, and a spun body winds down when it is let go', () => {
	const built = beatClock();
	const { body, release } = built.beats;
	// The body is the sustain (R-02), so the turn is the same early and late in it.
	const early = turnRateAt(body.startMs + 400);
	const late = turnRateAt(body.endMs - 100);
	assert.ok(Math.abs(late - early) < early * 0.02, `the turn drifted from ${early} to ${late}`);
	// The drive ends with the body. The turn does not end with it.
	assert.ok(turnRateAt(release.startMs + 100) > late * 0.8, 'the turn stopped dead at the release');
	const spent = turnRateAt(release.endMs);
	assert.ok(spent < late * 0.7, 'the whirl never wound down');
	assert.ok(spent > late * 0.3, 'the whirl stopped before it let go');
});

test('a leaning wall carries a heavy row: a water funnel climbs through the body and does not sag', () => {
	const { body } = beatClock().beats;
	const young = reportOf(funnelCast({}, [body.startMs + 600]), 'vortex');
	const grown = reportOf(funnelCast({}, [body.startMs + 600, body.endMs]), 'vortex');
	assert.ok(
		grown.at.z > young.at.z - 0.05,
		`the funnel sagged from ${young.at.z} to ${grown.at.z}`
	);
	assert.ok(grown.at.z > 0.8, 'the water lies at the foot of its own funnel');
	assert.ok(grown.detail.crest > 1.6, 'the water never reached the crown');
});

test('stepping fresh to a timestamp matches stepping there incrementally', () => {
	for (const spin of [2.2, -1.1]) {
		assert.deepEqual(
			reportsOf(funnelCast({ spin }, [2600])),
			reportsOf(funnelCast({ spin }, [1100, 1600, 2200, 2600])),
			`spin ${spin}`
		);
	}
	for (const presetId of ['pull-inverted', 'pull-vortex']) {
		assert.deepEqual(
			reportsOf(intakeCast(presetId, [2600])),
			reportsOf(intakeCast(presetId, [1100, 1600, 2200, 2600])),
			presetId
		);
	}
});

test('ground truth 7: a negative draw reverses the same kernel rather than forking it', () => {
	// One track read both ways. A pull that draws straight in ships as a
	// whirlpool (R-35), so the inward reading is the push with its draw turned.
	const built = beatClock('pull-inverted');
	const push = scoreTracks(built).find(
		(track): track is Track<'intake'> => track.kind === 'intake'
	);
	assert.ok(push, 'pull-inverted should compile an intake track');
	const pull = { ...push, params: { ...push.params, draw: -push.params.draw } };
	const pushed = reportOf(steppedTo(built, [2600], { tracks: [push] }), 'intake').detail;
	const inward = reportOf(steppedTo(built, [2600], { tracks: [pull] }), 'intake').detail;
	assert.equal(inward.outward, 0);
	assert.ok(inward.from > inward.to, 'an inward pull should run from far to near');
	assert.equal(pushed.outward, 1);
	assert.ok(pushed.from < pushed.to, 'a push should run from near to far');
	assert.equal(inward.from, pushed.to, 'one signed kernel, not two forms');
	assert.equal(inward.to, pushed.from);
});

test('ground truth 7: only the twist turns and only the twist lifts', () => {
	// The straight kernel still ships on the pull turned out of the seal.
	const straight = reportOf(intakeCast('pull-inverted'), 'intake').detail;
	const slanted = reportOf(intakeCast('pull-vortex'), 'intake').detail;
	assert.ok(Math.abs(straight.twist) < 1e-6);
	assert.ok(Math.abs(slanted.twist) > 1);
	assert.ok(straight.lift < 1e-6);
	assert.ok(slanted.lift > 0);
	// What the medium did: the twisted one goes round and stands higher.
	assert.ok(Math.abs(slanted.turn) > Math.abs(straight.turn) * 2, 'the twist turned nothing');
	assert.ok(slanted.crest > straight.crest, 'the twist lifted nothing');
});

test('all five beats of a funnel and a stream read differently', () => {
	const built = beatClock();
	const stops = beatStops(built, BEAT_ORDER);
	const funnels = stops.map((_, index) => funnelProbe(funnelCast({}, stops.slice(0, index + 1))));
	assert.equal(new Set(funnels.map((one) => JSON.stringify(one))).size, funnels.length);
	assert.ok(funnels[1].height > funnels[2].height, 'the strike should overshoot the body');
	assert.ok(funnels[3].height > funnels[2].height, 'the release should stretch it taller');
	assert.ok(funnels[4].crown > funnels[3].crown, 'the afterglow should let it unwind');
	assert.ok(funnels[4].ink < funnels[2].ink, 'and dim');

	const streams = stops.map((_, index) =>
		streamProbe(intakeCast('pull-vortex', stops.slice(0, index + 1)))
	);
	assert.equal(new Set(streams.map((one) => JSON.stringify(one))).size, streams.length);
	// The mouth blooms as the first matter lands and is shut by the release.
	assert.ok(streams[1].flash > 0);
	assert.ok(streams[2].flash > 0);
	assert.equal(streams[3].flash, 0);
	assert.equal(streams[4].flash, 0);
	assert.ok(streams[4].ink < streams[2].ink);
});

test('dispose stops every channel', () => {
	const cast = castFor(beatClock(), { tracks: [vortexTrack()] });
	disposeCast(cast);
	assert.equal(reportsOf(cast)[0].marks, 0);
});
