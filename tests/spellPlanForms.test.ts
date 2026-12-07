/**
 * Law tests for the spray and the forms: R-33 to R-36 and R-40 to R-44 in
 * `docs/animation-spec.md`. A dispersion sign once ran as a column that
 * leaked, and two sign families on one seal once made two effects standing in
 * each other. Each test names the ruling it pins, the way `spellPlan.test.ts`
 * does.
 *
 * What is pinned here is what the plan says. Which tracks a form authors is
 * `spellScoreForms.test.ts`. What its matter does is `cellsForms.test.ts`, and
 * `cellsCompounds.test.ts` where two signs make it together.
 */

import assert from 'node:assert/strict';
import test from 'node:test';

import { classifyTwist } from '../src/lib/compiler/reading/facing.js';
import { FACING_TRUST_FLOOR } from '../src/lib/compiler/reading/trust.js';
import { planDigest } from '../src/lib/compiler/plan/planDigest.js';
import { planText } from '../src/lib/compiler/plan/planText.js';
import { resolvePlan } from '../src/lib/compiler/plan/resolvePlan.js';
import { resolveSpray } from '../src/lib/compiler/plan/spray.js';
import { signedAngleDifferenceDeg, vectorFromAngleDeg } from '../src/lib/utils/geometry.js';
import type { PlanForm, SealReading, SignReading, SpellPlan } from '../src/lib/types.js';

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

/** Signs of one manifestation spread over the ring, each turned `turnDeg` off inward. */
function ringOf(manifestation: string, bearings: number[], turnDeg = 0): SignReading[] {
	return bearings.map((atDeg) => sign(manifestation, { atDeg, facingDeg: atDeg + 180 + turnDeg }));
}

/** The same, turned to face out of the seal. */
function turnedOut(manifestation: string, bearings: number[]): SignReading[] {
	return ringOf(manifestation, bearings, 180);
}

function planOf(signs: SignReading[]): SpellPlan {
	const reading: SealReading = {
		signs,
		sigil: 'water',
		element: 'water',
		quality: 1,
		symmetry: null,
		notes: []
	};
	return resolvePlan(reading);
}

function near(actual: number, expected: number, message: string): void {
	assert.ok(Math.abs(actual - expected) < 1e-9, `${message}: ${actual} is not ${expected}`);
}

const THIRDS = [90, 210, 330];
const ACROSS = [0, 180];

// ---------------------------------------------------------------------------
// R-33: the spray
// ---------------------------------------------------------------------------

test('[R-33] only a dispersion sign sprays, and its ink sizes the spray', () => {
	assert.equal(planOf(ringOf('column', THIRDS)).spray, null, 'a column sprayed');
	assert.equal(planOf(turnedOut('column', THIRDS)).spray, null, 'a column turned out sprayed');
	assert.equal(planOf([]).spray, null, 'a blank seal sprayed');

	const poured = planOf([
		sign('dispersion', { atDeg: 90, facingDeg: 90, length: 0.6 }),
		sign('dispersion', { atDeg: 270, facingDeg: 270, length: 0.4 })
	]);
	assert.ok(poured.spray, 'dispersion ink threw nothing');
	near(poured.spray.ink, 1, 'spray ink');
	near(poured.spray.share, 1, 'a seal of dispersion alone');
});

test('[R-33] the share is how much of the column family is dispersion', () => {
	const mixed = planOf([...ringOf('column', THIRDS), ...turnedOut('dispersion', ACROSS)]);
	assert.ok(mixed.spray);
	near(mixed.spray.ink, 2, 'spray ink beside columns');
	near(mixed.spray.share, 2 / 5, 'two signs of five');
	// A family that is not the column's pays nothing into it.
	const besideVerb = planOf([...turnedOut('dispersion', ACROSS), ...ringOf('billowing', THIRDS)]);
	near(besideVerb.spray!.share, 1, 'a verb diluted the spray');
});

test('[R-33] the loft is which way the signs face: out throws flat, in throws up', () => {
	near(planOf(turnedOut('dispersion', THIRDS)).spray!.loft, 0, 'turned out');
	near(planOf(ringOf('dispersion', THIRDS)).spray!.loft, 1, 'turned in');
	// Tangential signs face neither way, and neither do signs nobody can read.
	near(planOf(ringOf('dispersion', THIRDS, 90)).spray!.loft, 0.5, 'tangential');
	const unread = planOf(
		THIRDS.map((atDeg) => sign('dispersion', { atDeg, facingTrust: FACING_TRUST_FLOOR - 0.01 }))
	);
	near(unread.spray!.loft, 0.5, 'untrusted facings');
	near(unread.spray!.ink, 3, 'untrusted ink still pays');
});

test('[R-08, R-33] a dispersion sign still folds exactly as a column does', () => {
	// What it throws differs. The fold cannot tell the two apart, and must not.
	for (const turn of [0, 40, 180]) {
		const asColumns = planOf(ringOf('column', THIRDS, turn));
		const asPour = planOf(ringOf('dispersion', THIRDS, turn));
		assert.deepEqual(asPour.aim, asColumns.aim, `aim at ${turn}`);
		assert.equal(asPour.dispersion, asColumns.dispersion, `dispersion at ${turn}`);
		assert.equal(asPour.circulation, asColumns.circulation, `circulation at ${turn}`);
		assert.equal(asPour.budget, asColumns.budget, `budget at ${turn}`);
		assert.deepEqual(asPour.footprint, asColumns.footprint, `footprint at ${turn}`);
	}
	assert.equal(resolveSpray([]), null);
});

// ---------------------------------------------------------------------------
// The forms
// ---------------------------------------------------------------------------

function formsOf(signs: SignReading[]): PlanForm[] {
	return planOf(signs).forms;
}

test('[R-34] the lens over a standing column is a lance, and alone it focuses the seal itself', () => {
	const lens = ringOf('convergence', [30, 150]);
	assert.deepEqual(formsOf([...ringOf('column', THIRDS), ...lens]), ['lance']);
	assert.deepEqual(formsOf(lens), ['lance'], 'the lens alone has the default spend to focus');
	// A leaning column still stands, so it is still a lance.
	assert.deepEqual(formsOf([sign('column', { atDeg: 0 }), ...lens]), ['lance']);

	assert.deepEqual(formsOf(ringOf('column', THIRDS)), [], 'a column with no lens');
	// With something else on the seal the lens has that to focus, and it is no column.
	assert.ok(!formsOf([...ringOf('billowing', THIRDS), ...lens]).includes('lance'));
	assert.ok(!formsOf([...ringOf('levitation', ACROSS), ...lens]).includes('lance'));
	// An aim with no height in it stands nothing to focus into a needle (R-31).
	const sweep = [
		sign('column', { atDeg: 90, facingDeg: 0 }),
		sign('column', { atDeg: 270, facingDeg: 0 })
	];
	assert.ok(!formsOf([...sweep, ...lens]).includes('lance'));
});

test('[R-35] a pull that draws straight in is a whirlpool, and a slanted or inverted one is not', () => {
	assert.deepEqual(formsOf(ringOf('pull', ACROSS)), ['whirlpool']);
	// A slight slant still drains, and says which way it turns.
	assert.deepEqual(formsOf(ringOf('pull', ACROSS, 10)), ['whirlpool']);
	// Past the threshold it is canon's twisting pull, which climbs (R-13).
	assert.deepEqual(formsOf(ringOf('pull', ACROSS, 40)), []);
	assert.deepEqual(formsOf(ringOf('pull', ACROSS, 90)), []);
	// Turned out of the seal it pushes.
	assert.deepEqual(formsOf(turnedOut('pull', ACROSS)), []);
	// Canon's default pull is inward, so pull ink nobody can read still drains.
	const unread = ACROSS.map((atDeg) =>
		sign('pull', { atDeg, facingTrust: FACING_TRUST_FLOOR - 0.01 })
	);
	assert.deepEqual(formsOf(unread), ['whirlpool']);
});

test('[R-36] a bank drawn over a standing column is a thunderhead', () => {
	const bank = ringOf('billowing', [30, 150]);
	assert.deepEqual(formsOf([...ringOf('column', THIRDS), ...bank]), ['thunderhead']);
	assert.deepEqual(formsOf(bank), [], 'a bank alone');
	// A lance is not a column a bank can stand on.
	const lens = ringOf('convergence', [270]);
	assert.deepEqual(formsOf([...ringOf('column', THIRDS), ...bank, ...lens]), ['lance']);
	// Nor is a seal of dispersion alone: its ink is all thrown (R-33).
	assert.ok(!formsOf([...ringOf('dispersion', THIRDS), ...bank]).includes('thunderhead'));
});

test('[R-40] dispersion beside a standing column is a palm, unless a bank or a crush takes the pour', () => {
	const stem = ringOf('column', [45, 135, 225, 315]);
	const pour = turnedOut('dispersion', ACROSS);
	assert.deepEqual(formsOf([...stem, ...pour]), ['palm']);
	assert.deepEqual(formsOf(pour), [], 'a pour with no column');
	// Dispersion signs turned in fold as columns do, and that alone stands nothing.
	assert.deepEqual(formsOf(ringOf('dispersion', THIRDS)), []);

	const withBank = formsOf([...stem, ...pour, ...ringOf('billowing', [90])]);
	assert.deepEqual(withBank, ['thunderhead']);
	const withCrush = formsOf([...stem, ...pour, ...ringOf('crush', [90])]);
	assert.deepEqual(withCrush, ['shrapnel']);
});

test('[R-41] a crush beside dispersion is shrapnel, and an inverted crush throws nothing', () => {
	const pour = turnedOut('dispersion', ACROSS);
	assert.deepEqual(formsOf([...ringOf('crush', THIRDS), ...pour]), ['shrapnel']);
	assert.deepEqual(formsOf(ringOf('crush', THIRDS)), [], 'a crush alone');
	// R-27: drawn inverted it reforms, and what is fused has no crumbs to pour.
	const reforming = planOf([...turnedOut('crush', THIRDS), ...pour]);
	assert.ok(reforming.verbs.crush < 0, 'the fixture stopped inverting its crush');
	assert.deepEqual(reforming.forms, []);
});

test('[R-42] a column standing in a straight pull is a waterspout', () => {
	const drain = ringOf('pull', ACROSS);
	assert.deepEqual(formsOf([...ringOf('column', THIRDS), ...drain]), ['whirlpool', 'waterspout']);
	// A twisting pull is no drain, so the column in it stays a column.
	assert.deepEqual(formsOf([...ringOf('column', THIRDS), ...ringOf('pull', ACROSS, 60)]), []);
	// Under the lens the column is a lance, and a lance is not wound up.
	const lens = ringOf('convergence', [270]);
	assert.deepEqual(formsOf([...ringOf('column', THIRDS), ...drain, ...lens]), [
		'lance',
		'whirlpool'
	]);
});

test('[R-43] float beside collection is moons, and either alone is not', () => {
	assert.deepEqual(formsOf([...ringOf('float', ACROSS), ...ringOf('collection', [90, 270])]), [
		'moons'
	]);
	assert.deepEqual(formsOf(ringOf('float', THIRDS)), []);
	assert.deepEqual(formsOf(ringOf('collection', THIRDS)), []);
});

/** Pulls drawn across the ring: the notes' twisting pull, as Grasping Wind draws it. */
const TWIST = ringOf('pull', THIRDS, 90);

test('[R-44] a twisting pull beside a spray or a verb body is an eye', () => {
	assert.deepEqual(formsOf([...TWIST, ...ringOf('billowing', ACROSS)]), ['eye']);
	assert.deepEqual(formsOf([...TWIST, ...ringOf('collection', ACROSS)]), ['eye']);
	assert.deepEqual(formsOf([...TWIST, ...ringOf('float', ACROSS)]), ['eye']);
	assert.deepEqual(formsOf([...TWIST, ...turnedOut('dispersion', ACROSS)]), ['eye']);
	// It may turn either way, and need not be drawn square across the ring.
	const bank = ringOf('billowing', ACROSS);
	assert.deepEqual(formsOf([...ringOf('pull', THIRDS, -90), ...bank]), ['eye']);
	assert.deepEqual(formsOf([...ringOf('pull', THIRDS, 40), ...bank]), ['eye']);
	// With no body to hold back a twisting pull is Grasping Wind, as it was.
	assert.deepEqual(formsOf(TWIST), []);
	// A crush raises a lump and repetition raises nothing. Neither is held back.
	assert.deepEqual(formsOf([...TWIST, ...ringOf('crush', THIRDS)]), []);
	assert.deepEqual(formsOf([...TWIST, ...ringOf('repetition', ACROSS)]), []);
});

test('[R-44] the pull has to twist on purpose, and not out of the seal', () => {
	const bank = ringOf('billowing', ACROSS);
	// A straight pull drains (R-35), and so does one with a slight slant.
	assert.deepEqual(formsOf([...ringOf('pull', ACROSS), ...bank]), ['whirlpool']);
	assert.deepEqual(formsOf([...ringOf('pull', ACROSS, 10), ...bank]), ['whirlpool']);
	// One short sign across the ring is a hand's incidental twist.
	const faint = sign('pull', { atDeg: 0, facingDeg: 270, length: 0.4 });
	assert.deepEqual(formsOf([faint, ...bank]), []);
	// A hand rarely draws square, so a twist leaning a little out still twists.
	assert.deepEqual(formsOf([...ringOf('pull', THIRDS, 100), ...bank]), ['eye']);
	// Turned out of the seal the pull pushes, however it is slanted.
	assert.deepEqual(formsOf([...ringOf('pull', THIRDS, 140), ...bank]), []);
	assert.deepEqual(formsOf([...turnedOut('pull', THIRDS), ...bank]), []);
});

test('[R-44] an eye stands in place of every form made of a body it holds back', () => {
	// R-43: float beside collection would have gone round as moons.
	const ring = [...ringOf('float', ACROSS), ...ringOf('collection', [90, 270])];
	assert.deepEqual(formsOf(ring), ['moons'], 'the fixture stopped making moons');
	assert.deepEqual(formsOf([...TWIST, ...ring]), ['eye']);
	// R-41: the grains would have been the spray, and the spray is held back.
	const grit = [...ringOf('crush', THIRDS), ...turnedOut('dispersion', ACROSS)];
	assert.deepEqual(formsOf(grit), ['shrapnel'], 'the fixture stopped making shrapnel');
	assert.deepEqual(formsOf([...TWIST, ...grit]), ['eye']);
	// A twist leaning a little out of the seal feeds no column (R-21), so a
	// column can stand in it. Its bank and its pour are held back all the same.
	const leaning = ringOf('pull', THIRDS, 100);
	const crowned = [...ringOf('column', THIRDS), ...ringOf('billowing', [30, 150])];
	assert.deepEqual(formsOf(crowned), ['thunderhead'], 'the fixture stopped crowning');
	assert.deepEqual(formsOf([...leaning, ...crowned]), ['eye']);
	const palm = [...ringOf('column', [45, 135, 225, 315]), ...turnedOut('dispersion', ACROSS)];
	assert.deepEqual(formsOf(palm), ['palm'], 'the fixture stopped making a palm');
	assert.deepEqual(formsOf([...leaning, ...palm]), ['eye']);
	// The lens is no body, so a lance still stands in a seal that twists.
	const lens = ringOf('convergence', [270]);
	assert.deepEqual(formsOf([...leaning, ...crowned, ...lens]), ['lance', 'eye']);
});

test('[R-21, R-44] a pull spun into a whirl is no pull, so a fire whirl keeps what it throws', () => {
	const clash = ringOf('column', [0, 90, 180, 270]);
	const helix = ringOf('pull', [45, 135, 225, 315], 45);
	const pour = turnedOut('dispersion', [20, 200]);
	const whirl = planOf([...clash, ...helix, ...pour]);
	assert.ok(whirl.notes.includes('spun-column'), 'the fixture stopped fusing');
	assert.equal(whirl.intake, null);
	assert.ok(whirl.spray, 'the fused seal lost its spray');
	assert.ok(!whirl.forms.includes('eye'), `a fused seal made ${whirl.forms}`);
	// The same pour and the same helix with no clash to feed is an eye.
	assert.deepEqual(formsOf([...helix, ...pour]), ['eye']);
});

test('[R-34 to R-44] a form is a ruling about families and never a count of signs', () => {
	const seals: SignReading[][] = [
		[...ringOf('column', THIRDS), ...ringOf('billowing', [30, 150])],
		[...ringOf('column', [45, 135, 225, 315]), ...turnedOut('dispersion', ACROSS)],
		[...ringOf('crush', THIRDS), ...turnedOut('dispersion', ACROSS)],
		[...ringOf('column', THIRDS), ...ringOf('pull', ACROSS)],
		[...ringOf('float', ACROSS), ...ringOf('collection', [90, 270])],
		ringOf('convergence', THIRDS),
		ringOf('pull', ACROSS),
		[...ringOf('billowing', ACROSS), ...TWIST]
	];
	for (const seal of seals) {
		const once = formsOf(seal);
		assert.ok(once.length > 0, 'the fixture stopped making a form');
		// Every sign drawn twice as long is the same seal with more ink.
		const doubled = seal.map((one) => ({ ...one, length: one.length * 2 }));
		assert.deepEqual(formsOf(doubled), once);
		// And one more sign of a family already there adds no form.
		const extra = [...seal, { ...seal[0], at: vectorFromAngleDeg(17) }];
		assert.deepEqual(
			formsOf(extra).filter((form) => !once.includes(form)),
			[]
		);
	}
});

test('[R-34 to R-44] a seal that makes a form says so where a reviewer reads it', () => {
	const plain = planOf(ringOf('column', THIRDS));
	const crowned = planOf([...ringOf('column', THIRDS), ...ringOf('billowing', [30, 150])]);
	assert.ok(!planText(plain).includes('forms'), 'a plain plan grew a forms line');
	assert.ok(/^forms\s+thunderhead$/m.test(planText(crowned)), planText(crowned));
	// The digest folds a form in only when there is one, so no older cast moved.
	assert.notEqual(
		planDigest(crowned),
		planDigest({ ...crowned, forms: [] }),
		'the form never reached the signature'
	);
	const sprayed = planOf(turnedOut('dispersion', ACROSS));
	assert.ok(/^spray\s+ink=/m.test(planText(sprayed)), planText(sprayed));
	assert.ok(!planText(plain).includes('spray'), 'a plain plan grew a spray line');
	// An eye is named for what it holds back, and the plan still says what was drawn.
	const eyed = planText(planOf([...TWIST, ...turnedOut('dispersion', ACROSS)]));
	assert.ok(/^forms\s+eye$/m.test(eyed) && /^spray\s+ink=/m.test(eyed), eyed);
});

test('[R-13, R-33, R-42, R-44] the plan declares what a grip catches by the form that stands', () => {
	const grip = ringOf('levitation', ACROSS);
	const capturedBy = (signs: SignReading[]) =>
		planOf([...signs, ...grip]).couplings.flatMap((coupling) => coupling.captures);

	assert.ok(capturedBy(ringOf('column', THIRDS)).includes('jet'));
	// A dispersion sign's pour is thrown, so the grip catches spray and no fan.
	const pour = capturedBy(turnedOut('dispersion', THIRDS));
	assert.ok(pour.includes('spray') && !pour.includes('fan'), `caught ${pour}`);
	// Columns turned out still pour as a fan (R-07).
	const sheet = capturedBy(turnedOut('column', THIRDS));
	assert.ok(sheet.includes('fan') && !sheet.includes('spray'), `caught ${sheet}`);
	// A lance stands where the column would have.
	const needle = capturedBy([...ringOf('column', THIRDS), ...ringOf('convergence', [30])]);
	assert.ok(needle.includes('lance') && !needle.includes('jet'), `caught ${needle}`);
	// R-44: an eye holds the pour back, so the grip catches neither a spray nor a fan.
	const held = capturedBy([...turnedOut('dispersion', THIRDS), ...TWIST]);
	assert.ok(!held.includes('spray') && !held.includes('fan'), `caught ${held}`);
});
