/**
 * Law tests for the sign verbs and the footprint: R-24 to R-29 in
 * `docs/animation-spec.md`. The five families here once paid power and nothing
 * else, and every layout once raised the same round column. Each test names
 * the ruling it pins, the way `spellPlan.test.ts` does.
 */

import assert from 'node:assert/strict';
import test from 'node:test';

import { classifyTwist } from '../src/lib/compiler/reading/facing.js';
import { FACING_TRUST_FLOOR } from '../src/lib/compiler/reading/trust.js';
import { resolveFootprint, ROUND_FOOTPRINT } from '../src/lib/compiler/plan/footprint.js';
import { resolvePlan } from '../src/lib/compiler/plan/resolvePlan.js';
import { NO_VERBS, resolveVerbs } from '../src/lib/compiler/plan/verbs.js';
import { signedAngleDifferenceDeg, vectorFromAngleDeg } from '../src/lib/utils/geometry.js';
import { readRealDictionary } from './dictionaryFixtures.js';
import type { SealReading, SignReading, SignVerbs } from '../src/lib/types.js';

interface SignOptions {
	/** Ring bearing of the sign: 0 east, 90 top. */
	atDeg: number;
	/** Bearing the sign points toward. Defaults to inward. */
	facingDeg?: number;
	length?: number;
	facingTrust?: number;
}

/** A gated sign of one manifestation, built the way the reading builds one. */
function sign(manifestation: string, options: SignOptions): SignReading {
	const facingDeg = options.facingDeg ?? options.atDeg + 180;
	return {
		id: manifestation,
		manifestation,
		at: vectorFromAngleDeg(options.atDeg),
		length: options.length ?? 1,
		facing: vectorFromAngleDeg(facingDeg),
		facingClass: classifyTwist(signedAngleDifferenceDeg(options.atDeg + 180, facingDeg)),
		facingSource: 'ml-pose',
		facingTrust: options.facingTrust ?? 0.9,
		power: 0.7
	};
}

function reading(signs: SignReading[]): SealReading {
	return { signs, sigil: 'water', element: 'water', quality: 1, symmetry: null, notes: [] };
}

function near(actual: number, expected: number, message: string): void {
	assert.ok(Math.abs(actual - expected) < 1e-9, `${message}: ${actual} is not ${expected}`);
}

/** The three families a facing means nothing to, with the verb each one pays. */
const UNFACED: Array<[manifestation: string, verb: keyof SignVerbs]> = [
	['billowing', 'billow'],
	['float', 'float'],
	['repetition', 'echo']
];

test('[R-24, R-26, R-28] a verb is sized by its drawn length alone, whichever way it faces', () => {
	for (const [manifestation, verb] of UNFACED) {
		const drawn = resolvePlan(
			reading([
				sign(manifestation, { atDeg: 0, length: 0.6 }),
				sign(manifestation, { atDeg: 100, length: 0.4 })
			])
		);
		near(drawn.verbs[verb], 1, `${manifestation} ink`);
		assert.deepEqual(
			{ ...drawn.verbs, [verb]: 0 },
			NO_VERBS,
			`${manifestation} paid a second verb`
		);

		const turned = resolvePlan(
			reading([
				sign(manifestation, { atDeg: 0, facingDeg: 70, length: 0.6 }),
				sign(manifestation, { atDeg: 100, facingDeg: 100, length: 0.4 })
			])
		);
		assert.deepEqual(turned.verbs, drawn.verbs, `${manifestation} read its facing`);
	}
});

test('[R-24, R-26, R-27, R-28] a verb is a ruling of its own: no power, no note, no column', () => {
	for (const manifestation of ['billowing', 'float', 'crush', 'repetition']) {
		const plan = resolvePlan(reading([sign(manifestation, { atDeg: 30 })]));
		assert.equal(plan.budget, 0, `${manifestation} paid the burst`);
		assert.deepEqual(plan.aim, { x: 0, y: 0, z: 0 }, `${manifestation} raised a column`);
		assert.ok(
			!plan.notes.some((note) => note.startsWith('unmodeled-')),
			`${manifestation} is still unmodeled`
		);
	}
});

test('[R-25] what collection gathers the spell spends, so its ink pays the burst too', () => {
	const plan = resolvePlan(
		reading([
			sign('collection', { atDeg: 90, length: 0.7 }),
			sign('collection', { atDeg: 270, length: 0.5 })
		])
	);
	near(plan.verbs.gather, 1.2, 'gathered ink');
	near(plan.budget, 1.2, 'the burst budget');
	// Beside a column it adds to the column's own budget and to nothing else of it.
	const beside = resolvePlan(
		reading([
			sign('column', { atDeg: 0 }),
			sign('column', { atDeg: 180 }),
			sign('collection', { atDeg: 90, length: 0.7 })
		])
	);
	near(beside.budget, 2.7, 'column ink plus gathered ink');
	near(beside.aim.z, 2, 'the clash');
});

test('[R-26] float is a suspension and never a levitation pair', () => {
	// Two opposed float signs are exactly the ink that closes a grip when it is levitation.
	const floated = resolvePlan(
		reading([sign('float', { atDeg: 0 }), sign('float', { atDeg: 180 })])
	);
	assert.equal(floated.hold, null, 'float ink closed a grip');
	assert.deepEqual(floated.couplings, [], 'float ink captured something');
	assert.ok(!floated.notes.some((note) => note.startsWith('levitation-')));
	near(floated.verbs.float, 2, 'float ink');

	const levitated = resolvePlan(
		reading([sign('levitation', { atDeg: 0 }), sign('levitation', { atDeg: 180 })])
	);
	assert.ok(levitated.hold, 'the levitation pair this is told apart from stopped gripping');
	assert.equal(levitated.verbs.float, 0);

	// The dictionary authors the two signs apart, or no drawing could reach the ruling.
	const authored = Object.fromEntries(
		readRealDictionary().signs.map((entry) => [entry.id, entry.semantic?.manifestation])
	);
	assert.equal(authored.float, 'float');
	assert.equal(authored.levitation, 'levitation');
});

test('[R-27] crush breaks, and drawn facing out of the seal it reforms', () => {
	const inward = resolveVerbs({
		...emptyInk(),
		crush: [sign('crush', { atDeg: 0, length: 0.5 }), sign('crush', { atDeg: 180, length: 0.3 })]
	});
	near(inward.crush, 0.8, 'crush ink');

	const inverted = resolveVerbs({
		...emptyInk(),
		crush: [
			sign('crush', { atDeg: 0, facingDeg: 0, length: 0.5 }),
			sign('crush', { atDeg: 180, facingDeg: 180, length: 0.3 })
		]
	});
	near(inverted.crush, -0.8, 'inverted crush ink');

	// Square to the seal it faces neither way, and the plain reading stands.
	const tangential = resolveVerbs({
		...emptyInk(),
		crush: [sign('crush', { atDeg: 0, facingDeg: 90 })]
	});
	assert.ok(tangential.crush > 0, 'a tangential crush read as inverted');
});

function emptyInk() {
	return { billow: [], gather: [], float: [], crush: [], echo: [] };
}

test('[R-24 to R-28] a seal that draws no verb carries none', () => {
	assert.deepEqual(resolveVerbs(emptyInk()), NO_VERBS);
	const columns = resolvePlan(
		reading([sign('column', { atDeg: 0 }), sign('column', { atDeg: 180 })])
	);
	assert.deepEqual(columns.verbs, NO_VERBS);
});

test('[R-29] two columns driven at each other squeeze the body along the line they push on', () => {
	const acrossX = resolveFootprint([sign('column', { atDeg: 0 }), sign('column', { atDeg: 180 })]);
	near(acrossX.squeeze, 1, 'squeeze');
	near(acrossX.axis.x, 1, 'axis x');
	near(acrossX.axis.y, 0, 'axis y');

	// The axis is a line and not an arrow, so it is written one way round.
	const acrossY = resolveFootprint([sign('column', { atDeg: 90 }), sign('column', { atDeg: 270 })]);
	near(acrossY.squeeze, 1, 'squeeze');
	near(Math.abs(acrossY.axis.x), 0, 'axis x');
	near(acrossY.axis.y, 1, 'axis y');
	const swapped = resolveFootprint([sign('column', { atDeg: 270 }), sign('column', { atDeg: 90 })]);
	assert.deepEqual(swapped, acrossY, 'the order the signs were read in turned the line round');
});

test('[R-29] ink that presses from every side leaves the body round', () => {
	for (const fold of [3, 4, 5, 6]) {
		const ring = Array.from({ length: fold }, (_, k) =>
			sign('column', { atDeg: (k * 360) / fold })
		);
		assert.deepEqual(resolveFootprint(ring), ROUND_FOOTPRINT, `${fold} signs squeezed the body`);
	}
	assert.deepEqual(resolveFootprint([]), ROUND_FOOTPRINT);
});

test('[R-29] the squeeze is a moment of the ink and never a count of its signs', () => {
	const pair = [sign('column', { atDeg: 0 }), sign('column', { atDeg: 180 })];
	const doubled = [...pair, ...pair];
	assert.deepEqual(resolveFootprint(doubled), resolveFootprint(pair));

	// A long pair against a short one across it: the long ink wins by its share.
	const uneven = resolveFootprint([
		sign('column', { atDeg: 0, length: 1.5 }),
		sign('column', { atDeg: 180, length: 1.5 }),
		sign('column', { atDeg: 90, length: 0.5 }),
		sign('column', { atDeg: 270, length: 0.5 })
	]);
	near(uneven.squeeze, 0.5, 'squeeze');
	near(uneven.axis.x, 1, 'axis x');
});

test('[R-29] one sign presses as hard as a pair, because this moment cannot tell them apart', () => {
	const lone = resolveFootprint([sign('column', { atDeg: 0, length: 1 })]);
	const pair = resolveFootprint([
		sign('column', { atDeg: 0, length: 0.5 }),
		sign('column', { atDeg: 180, length: 0.5 })
	]);
	near(lone.squeeze, 1, 'squeeze');
	near(lone.squeeze, pair.squeeze, 'squeeze against the pair');
	near(lone.axis.x, pair.axis.x, 'axis x');
	near(lone.axis.y, pair.axis.y, 'axis y');
});

test('[R-06, R-29] a facing that is not evidence presses on nothing', () => {
	const doubted = FACING_TRUST_FLOOR / 2;
	const sloppy = [
		sign('column', { atDeg: 0, facingTrust: doubted }),
		sign('column', { atDeg: 180, facingTrust: doubted })
	];
	assert.deepEqual(resolveFootprint(sloppy), ROUND_FOOTPRINT);
});

test('[R-29] only the column family presses, and the plan carries what it pressed', () => {
	const columns = [sign('column', { atDeg: 0 }), sign('column', { atDeg: 180 })];
	const plan = resolvePlan(
		reading([...columns, sign('levitation', { atDeg: 90 }), sign('levitation', { atDeg: 270 })])
	);
	assert.deepEqual(plan.footprint, resolveFootprint(columns));

	const levitation = resolvePlan(
		reading([sign('levitation', { atDeg: 90 }), sign('levitation', { atDeg: 270 })])
	);
	assert.deepEqual(levitation.footprint, ROUND_FOOTPRINT, 'a grip squeezed a column it never drew');
});
