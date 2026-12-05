/**
 * The hold and the ambient medium, and the one coupling between cells.
 *
 * Four rulings live here. **R-01**: the charge beat belongs to the medium and to
 * nothing else. **R-16**: a rotor turns without a grip, so it holds nothing and
 * constrains nothing. **R-20**: the held mass approaches its capacity and never
 * reaches it. **R-18**: the ceiling a holder publishes is the whole of a
 * coupling, and it travels through the stage rather than between the cells.
 *
 * The fill is measured on the shared volume and never kept in a ledger, so
 * these read what the grip actually held.
 */

import assert from 'node:assert/strict';
import test from 'node:test';

import { BEAT_ORDER } from '../src/lib/cast/score/beats.js';
import { advanceCast } from '../src/lib/cast/stage/cast.js';
import { STAGE, bindCouplings } from '../src/lib/cast/stage/frames.js';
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
import type { Cell, CellConstraint } from '../src/lib/cast/cells/cell.js';
import type { Beat, SpellScore, Track } from '../src/lib/types.js';

const SOURCE = { signature: 'test-hold', duration: 4 };

function score(presetId: string, sigil = 'water'): SpellScore {
	return scoreFor(presetId, sigil, SOURCE);
}

function beatStops(built: SpellScore, beats: readonly Beat[]): number[] {
	return beats.map((beat) => {
		const window = built.beats[beat];
		return Math.round((window.startMs + window.endMs) / 2 / STAGE.stepMs) * STAGE.stepMs;
	});
}

function holdProbe(cast: HeadlessCast) {
	const report = reportOf(cast, 'hold');
	return {
		ink: Number(report.ink.toFixed(5)),
		fill: Number(report.detail.fill.toFixed(5)),
		radius: Number(report.detail.radius.toFixed(5)),
		turned: Number(report.detail.turned.toFixed(5))
	};
}

test('R-01: the medium is alive in the charge and nothing else is', () => {
	const cast = steppedTo(score('column-levitation'), [850]);
	assert.ok(reportOf(cast, 'shimmer').ink > 0, 'the medium is absent from its own beat');
	for (const performer of cast.performers) {
		if (performer.track.kind !== 'shimmer') {
			assert.equal(performer.cell.report().ink, 0, performer.track.id);
		}
	}
});

test('R-01: the medium draws inward through the charge and is blown back at the strike', () => {
	const built = score('none');
	const early = reportOf(steppedTo(built, [300]), 'shimmer').detail;
	const late = reportOf(steppedTo(built, [900]), 'shimmer').detail;
	const strike = reportOf(steppedTo(built, [1150]), 'shimmer').detail;
	assert.ok(late.inhale > early.inhale, 'the medium should gather as the paper turns');
	assert.ok(strike.inhale < late.inhale, 'and be blown back once the seal answers');
});

test('R-10: the medium never dominates a frame, in any beat or any element', () => {
	for (const sigil of ['fire', 'earth', 'water', 'crystal']) {
		const built = score('column-balanced', sigil);
		const stops = beatStops(built, BEAT_ORDER);
		for (const [index] of stops.entries()) {
			const cast = steppedTo(built, stops.slice(0, index + 1));
			const medium = reportOf(cast, 'shimmer');
			assert.ok(medium.ink <= medium.detail.cap, `${sigil} medium past its own cap`);
		}
		// And against what it surrounds: at the strike the seal is far louder.
		const [, strike] = stops;
		const cast = steppedTo(built, [strike]);
		const loudest = Math.max(
			...cast.performers
				.filter(({ track }) => track.kind !== 'shimmer')
				.map(({ cell }) => cell.report().ink)
		);
		assert.ok(
			reportOf(cast, 'shimmer').ink < 0.5 * loudest,
			`${sigil} medium reads as loudly as the spell`
		);
	}
});

test('R-16: a rotor turns without a grip, and constrains nothing', () => {
	const built = score('levitation-pinwheel');
	const early = holdProbe(steppedTo(built, [1400]));
	const late = holdProbe(steppedTo(built, [2600]));
	assert.ok(Math.abs(late.turned) > Math.abs(early.turned), 'the rotor is not turning');
	assert.ok(late.turned > 1, 'and it should have turned a long way by the body');
	assert.equal(late.fill, 0, 'a rotor holds nothing');
	const cast = steppedTo(built, [2600]);
	assert.equal(performerOf(cast, 'hold').cell.constraint?.() ?? null, null);
	// It lifts nothing: its matter is a flat swirl at the rest height, going
	// round the way the ink turns.
	const hold = built.layers[0].tracks.find(
		(track): track is Track<'hold'> => track.kind === 'hold'
	)!;
	const { at, detail } = reportOf(cast, 'hold');
	assert.ok(Math.abs(at.z - hold.params.at.z) < 0.25, 'the rotor is not at its rest height');
	assert.ok(detail.breadth > 0.3, 'the rotor is a pea, not a disc');
	assert.ok(detail.turn * hold.params.spin > 0, 'the disc turns against its ink');
});

test('R-20: the held mass approaches its capacity and never reaches it', () => {
	const built = score('levitation');
	const cast = castFor(built);
	let fullest = 0;
	for (let atMs = built.beats.strike.startMs; atMs < built.beats.body.endMs; atMs += 80) {
		advanceTo(cast, Math.round(atMs / STAGE.stepMs) * STAGE.stepMs);
		const ceiling = performerOf(cast, 'hold').cell.constraint?.();
		assert.ok(ceiling, 'a gripping hold should publish a ceiling');
		// The fill is measured, so it breathes with the ball. It may not let go.
		assert.ok(ceiling.closed >= fullest - 0.08, 'the grip opened again while it was fed');
		assert.ok(ceiling.closed < 1, 'the grip reached fully closed');
		fullest = Math.max(fullest, ceiling.closed);
	}
	assert.ok(fullest > 0.5, 'the ball should have filled a long way by the end of the body');
	// Asymptotic, not a ramp into a clamp: the feed has all but shut by then.
	assert.ok(reportOf(cast, 'hold').ink < 0.1, 'a full ball is still being fed');
});

test('all five beats of a hold read differently', () => {
	const built = score('levitation');
	const stops = beatStops(built, BEAT_ORDER);
	const probes = stops.map((_, index) => holdProbe(steppedTo(built, stops.slice(0, index + 1))));
	assert.equal(new Set(probes.map((one) => JSON.stringify(one))).size, probes.length);
	assert.equal(probes[0].ink, 0, 'the charge belongs to the medium');
	assert.ok(probes[2].fill > probes[1].fill, 'the ball did not fill through the strike');
	assert.ok(probes[3].fill > probes[2].fill * 0.8, 'the grip let go at the release');
	assert.ok(probes[4].fill < probes[3].fill, 'the afterglow does not loosen the grip');
	assert.ok(probes[1].ink > probes[3].ink, 'the feed is still open at the release');
});

test('R-18: the stage carries the ceiling, and neither cell sees the other', () => {
	const built = score('column-levitation');
	const cast = castFor(built, { couple: false });
	// A stand-in for whatever the plan captured, so what a captured cell is handed
	// is asserted rather than inferred from a form.
	const seen: { constraint: CellConstraint | null; binds: number } = { constraint: null, binds: 0 };
	const probe: Cell = {
		update() {},
		report: () => ({
			ink: 0,
			at: { x: 0, y: 0, z: 0 },
			from: { x: 0, y: 0, z: 0 },
			tip: { x: 0, y: 0, z: 0 },
			marks: 0,
			born: 0,
			detail: {}
		}),
		bind(constraint) {
			seen.constraint = constraint;
			seen.binds += 1;
		},
		dispose() {}
	};
	const jet = cast.performers.find(({ track }) => track.kind === 'jet')!;
	assert.equal(jet.track.capturedBy, 'hold-levitation');
	cast.performers = cast.performers.map((performer) =>
		performer === jet ? { ...performer, cell: probe } : performer
	);
	bindCouplings(cast.performers);
	advanceCast(cast, 2600);

	assert.ok(seen.binds > 0, 'the captured cell was never handed a ceiling');
	const ceiling = seen.constraint;
	assert.ok(ceiling, 'a gripping hold should publish one');
	assert.ok(ceiling.radius > 0);
	assert.ok(ceiling.closed > 0);
	const hold = cast.performers.find(({ track }) => track.kind === 'hold')!.track as Track<'hold'>;
	// The locus never bobs: the shell stands still and the ball breathes inside it.
	assert.equal(ceiling.at.z, hold.params.at.z);
	assert.ok(
		Math.hypot(ceiling.at.x, ceiling.at.y, ceiling.at.z) + ceiling.radius <
			(jet.track as Track<'jet'>).params.reach,
		'the shell should sit inside the beam it caught'
	);
});

test('an uncaptured cell is never bound, and a rotor publishes nothing to bind', () => {
	const cast = steppedTo(score('levitation-pinwheel'), [2600]);
	for (const performer of cast.performers) {
		assert.equal(performer.holder, undefined, performer.track.id);
		assert.equal(performer.cell.constraint?.() ?? null, null, performer.track.id);
	}
});

test('stepping fresh to a timestamp matches stepping there incrementally', () => {
	for (const presetId of ['levitation', 'levitation-pinwheel', 'column-levitation', 'none']) {
		const built = score(presetId);
		assert.deepEqual(
			reportsOf(steppedTo(built, [2600])),
			reportsOf(steppedTo(built, [850, 1100, 1600, 2200, 2600])),
			presetId
		);
	}
});

test('the same score builds the same forms twice, and dispose empties them', () => {
	const built = score('levitation');
	assert.deepEqual(reportsOf(steppedTo(built, [1600])), reportsOf(steppedTo(built, [1600])));
	const cast = steppedTo(built, [1600]);
	disposeCast(cast);
	for (const report of reportsOf(cast)) {
		assert.equal(report.marks, 0);
	}
});

test('ground-truth-6: a wind hold is a fan: it pumps, and its grip never closes', () => {
	// The grip is the element's, not the kind's: the same seal that fills with
	// water (R-20 above) fills with nothing when the seal makes wind, and the
	// cell learns that from its channel rather than from an element name.
	const cast = castFor(score('levitation', 'wind-directs-air'));
	advanceTo(cast, 2600);
	const hold = reportOf(cast, 'hold');
	assert.ok(hold.ink > 0.2, 'the fan stopped pumping');
	assert.equal(hold.detail.purchase, 0);
	assert.equal(hold.detail.fill, 0, 'wind filled the grip');
	const ceiling = performerOf(cast, 'hold').cell.constraint?.();
	assert.ok(ceiling, 'a gripping seal still publishes its ceiling');
	assert.equal(ceiling.closed, 0, 'the grip closed on wind');
	const water = reportOf(steppedTo(score('levitation', 'water'), [2600]), 'hold');
	assert.equal(water.detail.purchase, 1);
	assert.ok(water.detail.fill > 0.3);
	// So a wind column under a levitation ring is never caught: its matter
	// stands taller at the release than the fire column the grip closes on.
	const crest = (sigil: string) =>
		reportOf(steppedTo(score('column-levitation', sigil), [3000]), 'jet').detail.crest;
	assert.ok(crest('wind-directs-air') > crest('fire') + 0.2, 'the fan caught its own column');
});
