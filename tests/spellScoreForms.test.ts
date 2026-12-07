/**
 * Law tests for the tracks R-33 to R-44 added to the Score: the spray, the
 * lance, the whirlpool and the orbit, and what each form writes in place of
 * the tracks its families would have written alone. R-44's eye writes none of
 * them. Each test names the ruling it pins in `docs/animation-spec.md`.
 *
 * What is pinned is which track a plan authors and what that track may be
 * sized from. How any of it looks belongs to the cells and the look tier.
 */

import assert from 'node:assert/strict';
import test from 'node:test';

import { compileScore, scoreTracks } from '../src/lib/cast/score/compileScore.js';
import { COLUMN_CROWN, columnCrown } from '../src/lib/cast/score/tracks/jet.js';
import { SPRAY_TUNING } from '../src/lib/cast/score/tracks/spray.js';
import { VERB_TUNING } from '../src/lib/cast/score/tracks/verbs.js';
import { classifyTwist } from '../src/lib/compiler/reading/facing.js';
import { resolvePlan } from '../src/lib/compiler/plan/resolvePlan.js';
import { readPresetSeal } from '../src/lib/ui/spellEffectLab.js';
import { LAB_PRESETS, presetById } from '../src/lib/ui/spellEffectLabPresets.js';
import { signedAngleDifferenceDeg, vectorFromAngleDeg } from '../src/lib/utils/geometry.js';
import type {
	PlanForm,
	ScoreTrack,
	SealReading,
	SignReading,
	SpellPlan,
	SpellScore,
	Track
} from '../src/lib/types.js';

const SIGIL = 'water';
const SOURCE = { signature: 'test-forms', duration: 4 };

function planFor(presetId: string, sigil = SIGIL): SpellPlan {
	return resolvePlan(readPresetSeal(presetById(presetId).signs, sigil));
}

function scoreFor(presetId: string, sigil = SIGIL): SpellScore {
	return compileScore(planFor(presetId, sigil), SOURCE);
}

function idsOf(score: SpellScore): string[] {
	return scoreTracks(score).map((track) => track.id);
}

/** The one track a score built under `id`, asserted to exist. */
function trackById<K extends ScoreTrack['kind']>(score: SpellScore, id: string): Track<K> {
	const track = scoreTracks(score).find((candidate) => candidate.id === id);
	assert.ok(track, `expected a ${id} track among ${idsOf(score)}`);
	return track as Track<K>;
}

function sign(manifestation: string, atDeg: number, facingDeg = atDeg + 180): SignReading {
	return {
		id: manifestation,
		manifestation,
		at: vectorFromAngleDeg(atDeg),
		length: 1,
		facing: vectorFromAngleDeg(facingDeg),
		facingClass: classifyTwist(signedAngleDifferenceDeg(atDeg + 180, facingDeg)),
		facingSource: 'ml-pose',
		facingTrust: 0.9,
		power: 0.7
	};
}

function scoreOf(signs: SignReading[]): SpellScore {
	const reading: SealReading = {
		signs,
		sigil: SIGIL,
		element: 'water',
		quality: 1,
		symmetry: null,
		notes: []
	};
	return compileScore(resolvePlan(reading), SOURCE);
}

/** Every track but the two every score carries. */
function manifested(score: SpellScore): string[] {
	return idsOf(score).filter((id) => id !== 'shimmer-ambient' && id !== 'burst');
}

/** Each form's preset, and the whole of what it authors beside the medium and the strike. */
const FORMS: Array<{ preset: string; forms: PlanForm[]; tracks: string[] }> = [
	{ preset: 'convergence', forms: ['lance'], tracks: ['lance-aim'] },
	{ preset: 'column-convergence', forms: ['lance'], tracks: ['lance-aim'] },
	{ preset: 'pull-inward', forms: ['whirlpool'], tracks: ['whirlpool-pull'] },
	{ preset: 'thunderhead', forms: ['thunderhead'], tracks: ['jet-aim', 'cloud-sign'] },
	{ preset: 'palm', forms: ['palm'], tracks: ['jet-aim', 'spray-dispersion'] },
	{ preset: 'shrapnel', forms: ['shrapnel'], tracks: ['crumble-sign'] },
	{
		preset: 'waterspout',
		forms: ['whirlpool', 'waterspout'],
		tracks: ['vortex-spout', 'whirlpool-pull']
	},
	{ preset: 'moons', forms: ['moons'], tracks: ['orbit-moons'] },
	{ preset: 'eye', forms: ['eye'], tracks: ['vortex-circulation', 'intake-pull'] }
];

test('[R-34 to R-44] each form authors its own tracks in place of its families', () => {
	for (const { preset, forms, tracks } of FORMS) {
		assert.deepEqual(planFor(preset).forms, forms, `${preset} resolved other forms`);
		assert.deepEqual(manifested(scoreFor(preset)), tracks, `${preset} authored other tracks`);
	}
	// And a preset that draws no form authors none of the four new kinds.
	const formed = new Set(FORMS.map((row) => row.preset));
	for (const preset of LAB_PRESETS) {
		if (formed.has(preset.id) || planFor(preset.id).spray) continue;
		assert.deepEqual(planFor(preset.id).forms, [], `${preset.id} resolved a form`);
		for (const track of scoreTracks(scoreFor(preset.id))) {
			assert.ok(
				!['spray', 'lance', 'whirlpool', 'orbit'].includes(track.kind),
				`${preset.id} authored a ${track.kind}`
			);
		}
	}
});

test('[R-10] a form keeps the population its families have', () => {
	for (const sigil of ['fire', 'water', 'crystal']) {
		for (const { preset } of FORMS) {
			for (const track of scoreTracks(scoreFor(preset, sigil))) {
				// The pull family moves the world's matter under any sigil.
				const ambient = ['shimmer', 'whirlpool', 'intake'].includes(track.kind);
				assert.equal(
					track.population,
					ambient ? 'ambient' : 'own',
					`${sigil} ${preset} ${track.id}`
				);
			}
		}
	}
});

test('[R-01, R-02] no new track emits in the charge or past the body', () => {
	for (const { preset } of [
		...FORMS,
		{ preset: 'dispersion' },
		{ preset: 'dispersion-fountain' }
	]) {
		for (const track of scoreTracks(scoreFor(preset))) {
			if (track.kind === 'shimmer') continue;
			assert.equal(track.emission.from, 'strike', `${preset} ${track.id} emits in the charge`);
			assert.notEqual(track.emission.to, 'release', `${preset} ${track.id} emits past the body`);
			assert.notEqual(track.emission.to, 'afterglow', `${preset} ${track.id} emits past the body`);
		}
	}
});

test('[R-33] a spray is sized by its ink and thrown by its loft', () => {
	const rim = [90, 210, 330];
	const flat = trackById<'spray'>(
		scoreOf(rim.map((atDeg) => sign('dispersion', atDeg, atDeg))),
		'spray-dispersion'
	);
	const up = trackById<'spray'>(
		scoreOf(rim.map((atDeg) => sign('dispersion', atDeg))),
		'spray-dispersion'
	);
	// On the rim and turned out it throws at the flat elevations, and turned in
	// at the steep ones, harder.
	assert.equal(flat.params.loftLo, SPRAY_TUNING.flat.lo);
	assert.equal(flat.params.loftHi, SPRAY_TUNING.flat.hi);
	assert.equal(up.params.loftLo, SPRAY_TUNING.up.lo);
	assert.equal(up.params.loftHi, SPRAY_TUNING.up.hi);
	assert.ok(flat.params.loftLo < flat.params.loftHi && up.params.loftLo < up.params.loftHi);
	assert.ok(up.params.loftHi < 1, 'an arc thrown straight up comes down on its own nozzle');
	assert.ok(up.params.speed > flat.params.speed, 'a spray thrown up left no harder');
	// It leaves the seal itself, just off the paper.
	assert.deepEqual(flat.params.root, { x: 0, y: 0, z: SPRAY_TUNING.rootZ });
	// The two presets are the same two throws, drawn a little inside the rim.
	const poured = trackById<'spray'>(scoreFor('dispersion'), 'spray-dispersion').params;
	const fountain = trackById<'spray'>(scoreFor('dispersion-fountain'), 'spray-dispersion').params;
	assert.ok(poured.loftLo < 0.5 && fountain.loftLo > 0.7, 'the presets stopped facing out and in');

	// More ink is a harder spray, and it saturates like every other track.
	const one = trackById<'spray'>(scoreOf([sign('dispersion', 90, 90)]), 'spray-dispersion');
	const four = trackById<'spray'>(
		scoreOf([0, 90, 180, 270].map((atDeg) => sign('dispersion', atDeg, atDeg))),
		'spray-dispersion'
	);
	assert.ok(four.emission.gain > one.emission.gain, 'more ink fed no harder');
	assert.ok(four.params.speed > one.params.speed, 'more ink threw no harder');
	assert.ok(four.emission.gain <= SPRAY_TUNING.rate, 'the feed outran its full rate');
});

test('[R-34] a lance points where the column would have, and the lens alone points up', () => {
	const alone = trackById<'lance'>(scoreFor('convergence'), 'lance-aim');
	assert.deepEqual(alone.params.axis, { x: 0, y: 0, z: 1 });

	const leaning = trackById<'lance'>(scoreFor('column-convergence'), 'lance-aim');
	const plan = planFor('column-convergence');
	const size = Math.hypot(plan.aim.x, plan.aim.y, plan.aim.z);
	assert.ok(Math.abs(leaning.params.axis.x - plan.aim.x / size) < 1e-9);
	assert.ok(Math.abs(leaning.params.axis.z - plan.aim.z / size) < 1e-9);
	assert.ok(leaning.params.axis.x < -0.3, 'the fixture stopped leaning');
	// It is thin and fast beside the column it takes the place of.
	const column = trackById<'jet'>(scoreFor('column-unbalanced'), 'jet-aim');
	assert.ok(leaning.params.width < column.params.footprint / 2, 'a lance as broad as a column');
	assert.ok(leaning.params.speed > column.params.speed, 'a lance no faster than a column');
	// The lens is the cast's own number and reaches every cell, so the track carries none of it.
	assert.ok(!('focus' in leaning.params));
});

test('[R-35] a whirlpool takes its way round from the slant, and none from a straight pull', () => {
	const straight = trackById<'whirlpool'>(scoreFor('pull-inward'), 'whirlpool-pull');
	assert.equal(straight.params.sense, 0, 'arrows with no slant picked a way round');
	assert.ok(straight.params.eye < straight.params.rim);

	const slanted = (turnDeg: number) =>
		trackById<'whirlpool'>(
			scoreOf([sign('pull', 0, 180 + turnDeg), sign('pull', 180, turnDeg)]),
			'whirlpool-pull'
		).params.sense;
	assert.equal(slanted(10), -slanted(-10), 'the two slants turn the same way');
	assert.notEqual(slanted(10), 0);
	// Stronger ink drains faster, in and round together.
	const pool = (signs: SignReading[]) => trackById<'whirlpool'>(scoreOf(signs), 'whirlpool-pull');
	const faint = pool([{ ...sign('pull', 0), length: 0.3 }]);
	const full = pool([sign('pull', 0), sign('pull', 180)]);
	assert.ok(full.params.draw > faint.params.draw && full.params.turn > faint.params.turn);
	assert.ok(full.emission.gain > faint.emission.gain, 'more ink fed no harder');
	const pitch = (track: Track<'whirlpool'>) => track.params.turn / track.params.draw;
	assert.ok(Math.abs(pitch(full) - pitch(faint)) < 1e-9, 'a stronger pool winds at another pitch');
});

test('[R-36] a thunderhead stands its bank on the crown of the column under it', () => {
	const alone = trackById<'cloud'>(scoreFor('billowing'), 'cloud-sign').params;
	const crowned = trackById<'cloud'>(scoreFor('thunderhead'), 'cloud-sign').params;
	assert.equal(crowned.height, COLUMN_CROWN);
	assert.ok(crowned.height > alone.height, 'the bank hangs no higher than one alone');
	assert.deepEqual(alone.over, { x: 0, y: 0 });
	assert.ok(
		Math.hypot(crowned.over.x, crowned.over.y) < 1e-9,
		'a straight column, a bank off its axis'
	);
	// It spreads past the column, rains harder and needs less feed of its own.
	const { spread, rain, feed } = VERB_TUNING.thunderhead;
	assert.ok(spread > 1 && rain > 1 && feed < 1);
	assert.equal(crowned.rain, alone.rain * rain);
	assert.equal(crowned.feed, feed);
	assert.equal(alone.feed, 1);

	// A column that leans carries its bank with it.
	const leaning = scoreOf([sign('column', 0), sign('billowing', 90), sign('billowing', 270)]);
	const bank = trackById<'cloud'>(leaning, 'cloud-sign').params;
	const jet = trackById<'jet'>(leaning, 'jet-aim').params;
	assert.ok(jet.axis.x < -0.3, 'the fixture stopped leaning');
	assert.ok(Math.abs(bank.over.x - jet.axis.x * COLUMN_CROWN) < 1e-9);
	assert.ok(Math.abs(bank.height - jet.axis.z * COLUMN_CROWN) < 1e-9);
});

test("[R-40] a palm's spray leaves the column's crown, and keeps a share of its loft", () => {
	const plan = planFor('palm');
	const spray = trackById<'spray'>(scoreFor('palm'), 'spray-dispersion').params;
	assert.deepEqual(spray.root, columnCrown(plan, SPRAY_TUNING.crown));
	assert.ok(spray.root.z > 1, 'the spray left the paper and not the crown');
	assert.ok(Math.hypot(spray.root.x, spray.root.y) < 1e-9, 'the preset stopped standing straight');

	// The same dispersion ink with no column under it leaves the seal.
	const alone = trackById<'spray'>(
		scoreOf([sign('dispersion', 0, 0), sign('dispersion', 180, 180)]),
		'spray-dispersion'
	).params;
	assert.equal(alone.root.z, SPRAY_TUNING.rootZ);

	// A column that leans carries the nozzle with it.
	const leaning = scoreOf([sign('column', 0), sign('column', 0), sign('dispersion', 90, 270)]);
	const jet = trackById<'jet'>(leaning, 'jet-aim').params;
	const nozzle = trackById<'spray'>(leaning, 'spray-dispersion').params.root;
	assert.ok(Math.hypot(jet.axis.x, jet.axis.y) > 0.3, 'the fixture stopped leaning');
	const reach = COLUMN_CROWN * SPRAY_TUNING.crown;
	assert.ok(Math.abs(nozzle.x - jet.axis.x * reach) < 1e-9);
	assert.ok(Math.abs(nozzle.y - jet.axis.y * reach) < 1e-9);
	assert.ok(Math.abs(nozzle.z - jet.axis.z * reach) < 1e-9);
});

test('[R-41] shrapnel throws its grains harder and breaks sooner than a crush alone', () => {
	const plain = trackById<'crumble'>(scoreFor('crush'), 'crumble-sign').params;
	const thrown = trackById<'crumble'>(scoreFor('shrapnel'), 'crumble-sign').params;
	const { throw: harder, sooner } = VERB_TUNING.shrapnel;
	assert.ok(harder > 1 && sooner < 1);
	assert.equal(thrown.shatter, plain.shatter * harder);
	assert.equal(thrown.periodMs, plain.periodMs * sooner);
	// The lump itself is the crush's, whatever the dispersion beside it.
	assert.equal(thrown.height, plain.height);
	assert.equal(thrown.size, plain.size);
	assert.equal(thrown.reform, false);
});

test('[R-42] a waterspout is one spout the way its pool turns, and no column', () => {
	const score = scoreFor('waterspout');
	const spout = trackById<'vortex'>(score, 'vortex-spout').params;
	const pool = trackById<'whirlpool'>(score, 'whirlpool-pull').params;
	// Arrows with no slant say nothing, so a spout picks, and its pool follows it.
	assert.equal(Math.sign(spout.spin), 1);
	assert.equal(pool.sense, 1);
	assert.ok(spout.height > COLUMN_CROWN, 'a spout no taller than the column it winds up');
	assert.ok(
		spout.crownRadius < 0.5 && spout.footRadius < spout.crownRadius,
		'a spout as broad as a whirl'
	);

	// A slant in the pull turns both, the same way.
	for (const turnDeg of [10, -10]) {
		const slanted = scoreOf([
			...[90, 210, 330].map((atDeg) => sign('column', atDeg)),
			sign('pull', 0, 180 + turnDeg),
			sign('pull', 180, turnDeg)
		]);
		const turned = trackById<'vortex'>(slanted, 'vortex-spout').params.spin;
		const round = trackById<'whirlpool'>(slanted, 'whirlpool-pull').params.sense;
		assert.equal(Math.sign(turned), round, `slant ${turnDeg}`);
	}
});

test('[R-43] moons are one ring sized by both verbs together', () => {
	const ring = trackById<'orbit'>(scoreFor('moons'), 'orbit-moons');
	assert.ok(ring.params.height > 0.5, 'the ring lies on the paper');
	assert.ok(ring.params.tube < ring.params.radius / 2, 'a body as broad as its ring');
	assert.ok(ring.params.rate !== 0, 'a ring that does not turn');
	// It is held through the release, which is where it lets go.
	assert.equal(ring.drive.to, 'release');

	const faint = trackById<'orbit'>(
		scoreOf([sign('float', 0), sign('collection', 180)]),
		'orbit-moons'
	);
	const full = trackById<'orbit'>(
		scoreOf([
			sign('float', 0),
			sign('float', 180),
			sign('collection', 90),
			sign('collection', 270)
		]),
		'orbit-moons'
	);
	assert.ok(full.emission.gain > faint.emission.gain, 'more ink fed no harder');
	assert.ok(full.params.radius >= faint.params.radius);
});

/** Pulls drawn across the ring: the twisting pull Grasping Wind draws. */
const TWIST = [0, 120, 240].map((atDeg) => sign('pull', atDeg, atDeg + 270));

test('[R-44] an eye authors none of the bodies it holds back, and its pull as it was', () => {
	const bodies: Array<{ signs: SignReading[]; track: string }> = [
		{ signs: [sign('billowing', 90), sign('billowing', 270)], track: 'cloud-sign' },
		{ signs: [sign('collection', 90), sign('collection', 270)], track: 'gather-sign' },
		{ signs: [sign('float', 90), sign('float', 270)], track: 'float-sign' },
		{ signs: [sign('float', 90), sign('collection', 270)], track: 'orbit-moons' },
		{ signs: [sign('dispersion', 90, 90), sign('dispersion', 270, 270)], track: 'spray-dispersion' }
	];
	const alone = trackById<'intake'>(scoreOf(TWIST), 'intake-pull');
	for (const { signs, track } of bodies) {
		assert.deepEqual(manifested(scoreOf(signs)), [track], `${track} stopped standing alone`);
		const eyed = scoreOf([...signs, ...TWIST]);
		assert.deepEqual(manifested(eyed), ['intake-pull'], `${track} in a twisting pull`);
		assert.deepEqual(trackById<'intake'>(eyed, 'intake-pull'), alone, `${track} moved the pull`);
	}
	// The preset's whirl is the pinwheel's own, with nothing standing over it.
	assert.deepEqual(
		trackById<'vortex'>(scoreFor('eye'), 'vortex-circulation'),
		trackById<'vortex'>(scoreFor('column-pinwheel'), 'vortex-circulation')
	);
});

test('[R-44] what an eye holds back still pays what it paid', () => {
	// R-25: collection ink pays the strike, held back or not.
	const rain = [sign('collection', 90), sign('collection', 270)];
	assert.equal(
		trackById<'burst'>(scoreOf([...rain, ...TWIST]), 'burst').emission.gain,
		trackById<'burst'>(scoreOf(rain), 'burst').emission.gain
	);
	// R-33: dispersion ink keeps its share of the column family, so what stands
	// beside it is fed no harder for the spray being gone, and no fan takes its place.
	const sweep = [sign('column', 90, 0), sign('column', 270, 0)];
	const pour = [sign('dispersion', 0, 0), sign('dispersion', 180, 180)];
	const thrown = scoreOf([...sweep, ...pour]);
	const eyed = scoreOf([...sweep, ...pour, ...TWIST]);
	assert.ok(idsOf(thrown).includes('spray-dispersion'), 'the fixture stopped spraying');
	assert.deepEqual(manifested(eyed), [
		...manifested(thrown).filter((id) => id !== 'spray-dispersion'),
		'intake-pull'
	]);
	assert.deepEqual(trackById<'wave'>(eyed, 'wave-aim'), trackById<'wave'>(thrown, 'wave-aim'));
	assert.equal(
		trackById<'burst'>(eyed, 'burst').emission.gain,
		trackById<'burst'>(thrown, 'burst').emission.gain
	);
});

test('[R-27, R-44] a crush is not held back, and with the pour gone it is a plain crush', () => {
	const lump = [90, 210, 330].map((atDeg) => sign('crush', atDeg));
	const pour = [sign('dispersion', 0, 0), sign('dispersion', 180, 180)];
	const plain = trackById<'crumble'>(scoreOf(lump), 'crumble-sign').params;
	const eyed = scoreOf([...lump, ...pour, ...TWIST]);
	assert.deepEqual(manifested(eyed), ['crumble-sign', 'intake-pull']);
	// R-41's grains were the spray, and the spray is held back.
	assert.deepEqual(trackById<'crumble'>(eyed, 'crumble-sign').params, plain);
});

test('[R-21, R-44] a fused whirl has no pull left, so it throws what its signs drew', () => {
	const clash = [0, 90, 180, 270].map((atDeg) => sign('column', atDeg));
	const helix = [45, 135, 225, 315].map((atDeg) => sign('pull', atDeg, atDeg + 225));
	const pour = [sign('dispersion', 20, 20), sign('dispersion', 200, 200)];
	const ids = manifested(scoreOf([...clash, ...helix, ...pour]));
	assert.ok(ids.includes('vortex-circulation') && ids.includes('spray-dispersion'), `${ids}`);
	assert.ok(!ids.includes('intake-pull'), 'the fixture stopped fusing');
});

test('[R-13] no form is a stand-in, so no form preset carries a routed note', () => {
	for (const { preset } of FORMS) {
		for (const note of scoreFor(preset).notes) {
			assert.ok(!note.startsWith('routed-'), `${preset} is routing: ${note}`);
		}
	}
	// R-08's leak is still what a dispersion sign says about itself.
	assert.ok(scoreFor('palm').notes.includes('dispersion-leak'));
	assert.ok(scoreFor('dispersion-fountain').notes.includes('dispersion-leak'));
});
