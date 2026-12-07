/**
 * Law tests for the tracks R-24 to R-31 added to the Score: the four verb
 * tracks, the echo, the layout a drawn column carries, and the two thrown
 * tracks. Each test names the ruling it pins in `docs/animation-spec.md`.
 *
 * What is pinned is which track a plan authors and what that track may be
 * sized from. How any of it looks belongs to the cells and the look tier.
 */

import assert from 'node:assert/strict';
import test from 'node:test';

import { compileScore, scoreTracks } from '../src/lib/cast/score/compileScore.js';
import { isLateralGate, JET_TUNING } from '../src/lib/cast/score/tracks/jet.js';
import { isFlatAim, volleyTrack, waveTrack } from '../src/lib/cast/score/tracks/throws.js';
import {
	cloudTrack,
	crumbleTrack,
	floatTrack,
	gatherTrack,
	VERB_TUNING
} from '../src/lib/cast/score/tracks/verbs.js';
import { classifyTwist } from '../src/lib/compiler/reading/facing.js';
import { inertPlan, resolvePlan } from '../src/lib/compiler/plan/resolvePlan.js';
import { NO_VERBS } from '../src/lib/compiler/plan/verbs.js';
import { readPresetSeal } from '../src/lib/ui/spellEffectLab.js';
import { LAB_PRESETS, presetById } from '../src/lib/ui/spellEffectLabPresets.js';
import { signedAngleDifferenceDeg, vectorFromAngleDeg } from '../src/lib/utils/geometry.js';
import type {
	ScoreTrack,
	SealReading,
	SignReading,
	SignVerbs,
	SpellPlan,
	SpellScore,
	Track
} from '../src/lib/types.js';

const SIGIL = 'water';
const SOURCE = { signature: 'test-kinds', duration: 4 };

function planFor(presetId: string): SpellPlan {
	return resolvePlan(readPresetSeal(presetById(presetId).signs, SIGIL));
}

function scoreFor(presetId: string): SpellScore {
	return compileScore(planFor(presetId), SOURCE);
}

function kindsOf(score: SpellScore): string[] {
	return scoreTracks(score).map((track) => track.kind);
}

/** The one track a score built under `id`, asserted to exist. */
function trackById<K extends ScoreTrack['kind']>(score: SpellScore, id: string): Track<K> {
	const track = scoreTracks(score).find((candidate) => candidate.id === id);
	assert.ok(track, `expected a ${id} track among ${scoreTracks(score).map((t) => t.id)}`);
	return track as Track<K>;
}

/** A gated column sign, built the way `readSeal` builds one. */
function column(atDeg: number, facingDeg: number): SignReading {
	return {
		id: 'column',
		manifestation: 'column',
		at: vectorFromAngleDeg(atDeg),
		length: 1,
		facing: vectorFromAngleDeg(facingDeg),
		facingClass: classifyTwist(signedAngleDifferenceDeg(atDeg + 180, facingDeg)),
		facingSource: 'ml-pose',
		facingTrust: 0.9,
		power: 0.7
	};
}

function reading(signs: SignReading[]): SealReading {
	return { signs, sigil: SIGIL, element: 'water', quality: 1, symmetry: null, notes: [] };
}

/** A plan that draws one verb and nothing else. */
function verbPlan(verb: keyof SignVerbs, ink: number): SpellPlan {
	return { ...inertPlan(), verbs: { ...NO_VERBS, [verb]: ink } };
}

/** Each verb preset, the kind it authors, the builder behind it and the param that is its size. */
const VERBS = [
	{ preset: 'billowing', kind: 'cloud', verb: 'billow', build: cloudTrack, size: 'radius' },
	{ preset: 'collection', kind: 'gather', verb: 'gather', build: gatherTrack, size: 'radius' },
	{ preset: 'float', kind: 'float', verb: 'float', build: floatTrack, size: 'radius' },
	{ preset: 'crush', kind: 'crumble', verb: 'crush', build: crumbleTrack, size: 'size' }
] as const;

test('[R-24 to R-27] each verb authors one track of its own kind, and a column authors none', () => {
	for (const { preset, kind } of VERBS) {
		const score = scoreFor(preset);
		const own = scoreTracks(score).filter((track) => track.kind === kind);
		assert.equal(own.length, 1, `${preset} scored ${own.length} ${kind} tracks`);
		assert.equal(own[0].id, `${kind}-sign`);
		// A verb is a manifestation, so the seal neither raises a column nor
		// falls back on R-11's designed default.
		assert.ok(!kindsOf(score).includes('jet'), `${preset} raised a column`);
		assert.ok(!score.notes.includes('manifests-nothing'), `${preset} scored as nothing`);
	}
	const columns = kindsOf(scoreFor('column-balanced'));
	for (const { kind } of VERBS) {
		assert.ok(!columns.includes(kind), `a plain column scored a ${kind}`);
	}
});

test('[R-24 to R-27] more ink is a louder and larger verb, and it never passes its full size', () => {
	for (const { kind, verb, build, size } of VERBS) {
		const faint = build(verbPlan(verb, 0.3), 'own');
		const strong = build(verbPlan(verb, 1.5), 'own');
		const flooded = build(verbPlan(verb, 1e6), 'own');
		assert.ok(faint && strong && flooded, `${kind} went unscored`);
		const sizeOf = (track: ScoreTrack) => (track.params as unknown as Record<string, number>)[size];
		assert.ok(strong.emission.gain > faint.emission.gain, `${kind} is no louder for more ink`);
		assert.ok(sizeOf(strong) > sizeOf(faint), `${kind} is no larger for more ink`);
		assert.ok(flooded.emission.gain <= VERB_TUNING[kind].rate, `${kind} outran its full rate`);
		assert.ok(sizeOf(flooded) <= VERB_TUNING[kind][size as never], `${kind} outgrew its full size`);
		assert.equal(build(verbPlan(verb, 0), 'own'), null, `${kind} was scored from no ink`);
	}
});

test('[R-27] an inverted crush scores a reform, at the strength its ink paid for', () => {
	const broken = crumbleTrack(verbPlan('crush', 0.8), 'own')!;
	const reformed = crumbleTrack(verbPlan('crush', -0.8), 'own')!;
	assert.equal(broken.params.reform, false);
	assert.equal(reformed.params.reform, true);
	assert.deepEqual({ ...reformed.params, reform: false }, broken.params);
	assert.equal(reformed.emission.gain, broken.emission.gain);
});

test('[R-28] repetition reaches the score as its echo, and authors no track', () => {
	const rewound = scoreFor('column-repetition');
	const plain = scoreFor('column-balanced');
	assert.equal(rewound.echo, planFor('column-repetition').verbs.echo);
	assert.ok(rewound.echo > 0, 'the preset stopped drawing repetition');
	assert.equal(plain.echo, 0);
	assert.deepEqual(kindsOf(rewound), kindsOf(plain), 'repetition added or removed a track');
	assert.notEqual(rewound.signature, plain.signature, 'the echo never reached the signature');
});

test('[R-29] a drawn column carries its layout, and a valve and a default carry none', () => {
	const wall = trackById<'jet'>(scoreFor('column-wall'), 'jet-aim').params;
	const footprint = planFor('column-wall').footprint;
	assert.ok(footprint.squeeze > 0.99, 'the preset stopped drawing a wall');
	assert.equal(wall.squeeze, footprint.squeeze);
	assert.deepEqual(wall.squeezeAxis, footprint.axis);
	assert.equal(wall.spin, 0, 'a wall with no circulation turned');

	assert.equal(trackById<'jet'>(scoreFor('column-balanced'), 'jet-aim').params.squeeze, 0);
	assert.equal(trackById<'jet'>(scoreFor('region-sector'), 'jet-exhaust').params.squeeze, 0);
	assert.equal(trackById<'jet'>(scoreFor('none'), 'jet-default').params.squeeze, 0);

	// A sheet is drawn ink too, so it is shaped by the same moment. Two columns
	// turned out along one line pour as a fan (R-07) pressed across that line.
	const poured = resolvePlan(reading([column(90, 90), column(270, 270)]));
	assert.ok(poured.footprint.squeeze > 0.99, 'the fixture stopped drawing a line');
	const pour = trackById<'fan'>(compileScore(poured, SOURCE), 'fan-dispersion').params;
	assert.equal(pour.squeeze, poured.footprint.squeeze);
	assert.deepEqual(pour.squeezeAxis, poured.footprint.axis);
});

test('[R-29] a squeezed column winds the circulation into its own turn, and a whirl gets the rest', () => {
	const slanted = (slantDeg: number) =>
		compileScore(
			resolvePlan(reading([column(90, 270 + slantDeg), column(270, 90 + slantDeg)])),
			SOURCE
		);
	const helix = slanted(40);
	const plan = resolvePlan(reading([column(90, 310), column(270, 130)]));
	assert.ok(Math.abs(plan.circulation) > 0.5, 'the fixture stopped circulating');
	assert.ok(plan.footprint.squeeze > 0.99, 'the fixture stopped being a wall');

	const turn = trackById<'jet'>(helix, 'jet-aim').params.spin;
	assert.equal(Math.sign(turn), Math.sign(plan.circulation), 'the blade turns against its ink');
	assert.ok(Math.abs(turn) <= JET_TUNING.spin, 'the blade outran its full turn');
	// A wall cannot stand in a round whirl, so a full squeeze leaves none over.
	assert.ok(!kindsOf(helix).includes('vortex'), 'a wall was stood in a whirl');
	// Slanted the other way it turns the other way.
	assert.equal(trackById<'jet'>(slanted(-40), 'jet-aim').params.spin, -turn);

	// Round ink winds nothing up, so its whole circulation is the whirl's.
	const pinwheel = scoreFor('column-pinwheel');
	assert.ok(kindsOf(pinwheel).includes('vortex'));
});

test('[R-31] an aim with no height in it runs as fronts and stands no column', () => {
	const sweep = scoreFor('column-sweep');
	const plan = planFor('column-sweep');
	assert.ok(isFlatAim(plan.aim), 'the preset stopped aiming along the paper');
	assert.ok(
		!scoreTracks(sweep).some((track) => track.id === 'jet-aim'),
		'a flat aim stood a column'
	);
	const wave = trackById<'wave'>(sweep, 'wave-aim').params;
	const flat = Math.hypot(plan.aim.x, plan.aim.y);
	assert.ok(Math.abs(wave.heading.x - plan.aim.x / flat) < 1e-9);
	assert.ok(Math.abs(wave.heading.y - plan.aim.y / flat) < 1e-9);

	// A lean is not a sweep: one inward column still clashes upward.
	const lean = planFor('column-unbalanced');
	assert.ok(Math.hypot(lean.aim.x, lean.aim.y) > 0, 'the preset stopped leaning');
	assert.ok(!isFlatAim(lean.aim));
	assert.equal(waveTrack(lean, 'own'), null);

	// The two are one aim spent two ways, so no seal gets both.
	for (const preset of LAB_PRESETS) {
		const ids = scoreTracks(scoreFor(preset.id)).map((track) => track.id);
		assert.ok(
			!(ids.includes('jet-aim') && ids.includes('wave-aim')),
			`${preset.id} spent its aim twice`
		);
	}
});

test('[R-21, R-31] a whirl with a column left out throws no fronts and stands no beam', () => {
	// Three columns of four. Unspun, that ring leans its beam (spellPlan.test.ts).
	const plan = planFor('held-whirl');
	assert.ok(plan.notes.includes('spun-column'), 'the preset stopped spinning its column up');
	assert.ok(!isFlatAim(plan.aim), 'the fused whirl kept an aim along the paper');

	const kinds = kindsOf(scoreFor('held-whirl'));
	assert.ok(kinds.includes('vortex'), 'the seal drew a whirl');
	assert.ok(!kinds.includes('wave'), 'and its leftover lean ran as fronts across the page');
	assert.ok(!kinds.includes('jet'), 'or stood as a beam beside it');
});

test('[R-30] a gate that exhausts along the paper shoots, and only such a gate', () => {
	let shooting = 0;
	let standing = 0;
	for (const preset of LAB_PRESETS) {
		const plan = planFor(preset.id);
		const lateral = isLateralGate(plan);
		const scored = kindsOf(scoreFor(preset.id)).includes('volley');
		assert.equal(scored, lateral, `${preset.id} ${scored ? 'shot' : 'did not shoot'}`);
		if (lateral) shooting += 1;
		else if (Math.hypot(plan.exhaust.x, plan.exhaust.y, plan.exhaust.z) > 0) standing += 1;
	}
	assert.ok(shooting > 0, 'no preset draws a gate that shoots');
	assert.ok(standing > 0, 'no preset draws a gate that does not');
});

test('[R-30] a bolt leaves along the exhaust with loft, and the opening keeps a muzzle share', () => {
	const plan = planFor('region-sector');
	const score = scoreFor('region-sector');
	const bolt = trackById<'volley'>(score, 'volley-exhaust').params;
	const lateral = Math.hypot(plan.exhaust.x, plan.exhaust.y);
	const flat = Math.hypot(bolt.axis.x, bolt.axis.y);
	assert.ok(Math.abs(bolt.axis.x / flat - plan.exhaust.x / lateral) < 1e-9);
	assert.ok(Math.abs(bolt.axis.y / flat - plan.exhaust.y / lateral) < 1e-9);
	assert.ok(bolt.axis.z > 0, 'a bolt left with no loft');
	assert.ok(Math.abs(Math.hypot(bolt.axis.x, bolt.axis.y, bolt.axis.z) - 1) < 1e-9);

	// The bolts are what the gate spends its matter on.
	const muzzle = trackById<'jet'>(score, 'jet-exhaust');
	const whole = JET_TUNING.rate * JET_TUNING.exhaustRateScale * Math.min(1, plan.hardness);
	assert.ok(Math.abs(muzzle.emission.gain - whole * JET_TUNING.muzzleShare) < 1e-9);

	// R-09's staging: extra aligned ink throws further, so it throws faster.
	const staged = volleyTrack({ ...plan, reach: plan.reach * 2 }, 'own')!;
	assert.ok(staged.params.speed > bolt.speed);
});
