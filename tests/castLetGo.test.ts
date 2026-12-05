/**
 * How a cast ends (R-37, R-38). A column that is let go falls down its own
 * axis and runs out over the page as a ring, and lattice the spell lets go of
 * breaks piece by piece and comes down as shards. Then everything the spell
 * made thins out through the afterglow, so nothing is left to vanish with it.
 *
 * All of it has the same two exceptions, and both are pinned here. What a
 * levitation pair still grips has not been let go of (R-18), and the ambient
 * medium is the world's and was never the spell's to let go (R-10).
 */

import assert from 'node:assert/strict';
import test from 'node:test';

import { blankSample } from '../src/lib/cast/field/field.js';
import { letGoAt, spentAt, STAGE } from '../src/lib/cast/stage/frames.js';
import { MOTION, type VolumeElement } from '../src/lib/cast/volume/elements.js';
import { FROZEN, LANDED } from '../src/lib/cast/volume/hoodGrid.js';
import {
	breakOff,
	breaksAt,
	breaksNow,
	fly,
	SHATTER,
	spentBy,
	type Flight,
	type Parcel
} from '../src/lib/cast/volume/matter.js';
import { mulberry32 } from '../src/lib/cast/rng.js';
import { advanceTo, castFor, insideBeat, performerOf, reportOf, scoreFor } from './castHarness.js';
import type { HeadlessCast } from './castHarness.js';
import type { ScoreTrack } from '../src/lib/types.js';

const SOURCE = { signature: 'test-forms', duration: 4 };

/** The body beat's share by which a fed form has had time to stand. */
const LATE = 0.93;
/** The release's share by which what was let go has had time to come down. */
const DOWN = 0.9;

function cast(presetId: string, sigil: string): HeadlessCast {
	return castFor(scoreFor(presetId, sigil, SOURCE));
}

/** How many of one kind's live tracers are in each settled state, and how many are alive. */
function states(spell: HeadlessCast, kind: ScoreTrack['kind']) {
	const index = spell.performers.indexOf(performerOf(spell, kind));
	const { alive, pooled, capacity } = spell.substrate.channels[index].tracers;
	const counts = { live: 0, set: 0, landed: 0 };
	for (let i = 0; i < capacity; i += 1) {
		if (!alive[i]) continue;
		counts.live += 1;
		if (pooled[i] === FROZEN) counts.set += 1;
		if (pooled[i] === LANDED) counts.landed += 1;
	}
	return counts;
}

function restingParcel(x = 0.6, y = 0, z = 1): Parcel {
	return { x, y, z, vx: 0, vy: 0, vz: 0 };
}

function stillFlight(shed: number): Flight {
	return { curlX: 0, curlY: 0, curlZ: 0, age: 0.5, weight: 1, churn: 1, shed, bendX: 0, bendY: 0 };
}

// ---------------------------------------------------------------------------
// The clock
// ---------------------------------------------------------------------------

test('R-38: the spell lets go through the release and not before, and a cast is spent through its afterglow', () => {
	const score = scoreFor('column-balanced', 'fire', SOURCE);
	const { strike, body, release, afterglow } = score.beats;
	for (const tMs of [0, strike.startMs, body.startMs, body.endMs - STAGE.stepMs]) {
		assert.equal(letGoAt(score, tMs), 0, `the spell let go at ${tMs}ms`);
		assert.equal(spentAt(score, tMs), 0, `the cast was spent at ${tMs}ms`);
	}
	const half = (window: typeof release) => (window.startMs + window.endMs) / 2;
	assert.equal(letGoAt(score, half(release)), 0.5);
	assert.equal(spentAt(score, half(release)), 0, 'a cast is spent before its afterglow');
	assert.equal(letGoAt(score, half(afterglow)), 1, 'the spell took hold again');
	assert.equal(spentAt(score, half(afterglow)), 0.5);
});

// ---------------------------------------------------------------------------
// R-37: a column gives way
// ---------------------------------------------------------------------------

test('R-37: a column erupts past its height when the body opens and settles back to it', () => {
	const spell = cast('column-balanced', 'fire');
	advanceTo(spell, insideBeat(spell, 'body', 0.01));
	const erupting = reportOf(spell, 'jet').detail.standing;
	advanceTo(spell, insideBeat(spell, 'body', 0.5));
	const settled = reportOf(spell, 'jet').detail.standing;
	advanceTo(spell, insideBeat(spell, 'body', LATE));
	const standing = reportOf(spell, 'jet').detail.standing;
	assert.ok(erupting > standing * 1.1, `the column opened at ${erupting} of ${standing}`);
	assert.ok(Math.abs(settled - standing) < standing * 0.01, 'the column never settled');
});

test('R-37: let go, a column comes down its own axis and a ring runs out from its foot', () => {
	for (const sigil of ['fire', 'water']) {
		const spell = cast('column-balanced', sigil);
		advanceTo(spell, insideBeat(spell, 'body', LATE));
		const stood = reportOf(spell, 'jet');
		assert.equal(
			stood.detail.fall + stood.detail.ring,
			0,
			`the ${sigil} column gave way in the body`
		);
		advanceTo(spell, insideBeat(spell, 'release', DOWN));
		const fallen = reportOf(spell, 'jet');
		assert.ok(fallen.detail.fall > 3, `nothing drives the ${sigil} column down`);
		assert.ok(
			fallen.at.z < stood.at.z * 0.35,
			`the ${sigil} column still stands at ${fallen.at.z}`
		);
		advanceTo(spell, insideBeat(spell, 'afterglow'));
		const run = reportOf(spell, 'jet');
		// The front is well past the ring by now, and the matter has gone out with it.
		assert.ok(run.detail.ring > 2, `the ${sigil} front stands at ${run.detail.ring}`);
		assert.ok(run.detail.breadth > stood.detail.breadth * 1.7, `no ${sigil} ran out over the page`);
		assert.ok(run.detail.crest < 0.6, `the ${sigil} ring stands ${run.detail.crest} high`);
	}
});

test('R-37: a column of stone comes down where it stood and raises its dust', () => {
	const spell = cast('column-balanced', 'earth');
	advanceTo(spell, insideBeat(spell, 'body', LATE));
	const stood = reportOf(spell, 'jet').detail.crest;
	advanceTo(spell, insideBeat(spell, 'release', DOWN));
	const fallen = states(spell, 'jet');
	assert.ok(reportOf(spell, 'jet').detail.crest < stood * 0.3, 'the stone column still stands');
	assert.ok(fallen.landed > fallen.live * 0.9, 'the stone has not come down');
	assert.ok((spell.substrate.residue.veil?.live ?? 0) > 100, 'a fall of stone raised no dust');
});

// ---------------------------------------------------------------------------
// R-38: lattice breaks
// ---------------------------------------------------------------------------

test('R-38: only lattice sheds and shatters', () => {
	for (const [element, row] of Object.entries(MOTION) as [
		VolumeElement,
		(typeof MOTION)['fire']
	][]) {
		const lattice = element === 'crystal';
		assert.equal(row.shed > 0, lattice, `${element} sheds`);
		assert.equal((row.pool?.shatter ?? 0) > 0, lattice, `${element} shatters`);
	}
});

test('R-38: a lattice breaks piece by piece over the first of the release, the first piece at once', () => {
	assert.equal(breaksAt(0), 0);
	assert.equal(breaksAt(1), SHATTER.spread);
	assert.ok(!breaksNow(0, 0, 0), 'a piece broke before the spell let go');
	assert.ok(breaksNow(0.01, 0, 0), 'the first piece waited');
	assert.ok(!breaksNow(SHATTER.spread * 0.5, 0.9, 0), 'a late piece broke early');
	assert.ok(breaksNow(SHATTER.spread * 1.01, 1, 0), 'the last piece outlasted the spread');
});

test('R-38, R-18: what a levitation pair grips does not break until the grip loosens', () => {
	assert.ok(!breaksNow(1, 0.1, SHATTER.held), 'held lattice broke');
	assert.ok(!breaksNow(1, 0.1, 1), 'firmly held lattice broke');
	// A loosening grip gives its lattice up late, and the last pieces last.
	const loose = SHATTER.held * 0.5;
	assert.ok(!breaksNow(0.2, 0.5, loose), 'a half-held piece broke as soon as a free one');
	assert.ok(breaksNow(0.2, 0.5, 0), 'a free piece did not break');
	assert.ok(breaksNow(1, 0.5, loose), 'a half-held piece never broke');
});

test('R-38: a piece that breaks off is thrown out from the seal, a little up, on a bearing of its own', () => {
	const rng = mulberry32(7);
	const speed = 2.8;
	const bearings = new Set<number>();
	for (let piece = 0; piece < 200; piece += 1) {
		const parcel = restingParcel(0.6, -0.3, 1);
		breakOff(parcel, speed, rng);
		const rho = Math.hypot(parcel.x, parcel.y);
		const out = (parcel.vx * parcel.x + parcel.vy * parcel.y) / rho;
		const flat = Math.hypot(parcel.vx, parcel.vy);
		assert.ok(out > 0, 'a piece was thrown in toward the seal');
		assert.ok(flat <= speed * (1 + SHATTER.scatter) + 1e-9, `a piece left at ${flat}`);
		assert.ok(
			flat >= speed * SHATTER.slowest * (1 - SHATTER.scatter) - 1e-9,
			`a piece left at ${flat}`
		);
		assert.ok(
			parcel.vz >= 0 && parcel.vz <= speed * SHATTER.up,
			`a piece left upward at ${parcel.vz}`
		);
		bearings.add(Math.round(Math.atan2(parcel.vy, parcel.vx) * 10));
	}
	assert.ok(bearings.size > 8, 'every piece left on one bearing');
	// On the seal's own axis there is no way out, so a piece takes its own.
	const centred = restingParcel(0, 0, 1);
	breakOff(centred, speed, rng);
	assert.ok(Math.hypot(centred.vx, centred.vy) > 0, 'a piece on the axis hung there');
});

test('R-38, R-18: matter the spell lets go of sheds its hold, less by whatever a grip still bears', () => {
	const crystal = MOTION.crystal;
	const dt = 1 / 120;
	const fallAfter = (shed: number, grip: number) => {
		const parcel = restingParcel();
		const sample = blankSample();
		sample.grip = grip;
		fly(parcel, sample, crystal, stillFlight(shed), dt);
		return parcel.vz;
	};
	const held = fallAfter(0, 0);
	assert.ok(
		Math.abs(fallAfter(1, 0) - (held - crystal.shed * dt)) < 1e-9,
		'lattice let go does not fall'
	);
	assert.ok(Math.abs(fallAfter(1, 1) - held) < 1e-9, 'a grip let its lattice fall');
	assert.ok(Math.abs(fallAfter(1, 0.5) - (held - 0.5 * crystal.shed * dt)) < 1e-9, 'half a grip');
	// A row that sheds nothing falls no faster for being let go.
	const water = (shed: number) => {
		const parcel = restingParcel();
		fly(parcel, blankSample(), MOTION.water, stillFlight(shed), dt);
		return parcel.vz;
	};
	assert.equal(water(1), water(0));
});

test('R-38: on a cast, lattice stands through the body, breaks through the first of the release and never sets again', () => {
	const spell = cast('column-balanced', 'crystal');
	advanceTo(spell, insideBeat(spell, 'body', 0.5));
	const growing = states(spell, 'jet').set;
	advanceTo(spell, insideBeat(spell, 'body', LATE));
	const grown = states(spell, 'jet').set;
	assert.ok(grown > growing && growing > 0, `the lattice stopped growing: ${growing} to ${grown}`);

	advanceTo(spell, insideBeat(spell, 'release', SHATTER.spread * 0.5));
	const breaking = states(spell, 'jet').set;
	assert.ok(
		breaking < grown * 0.85,
		`no piece has broken half way through: ${breaking} of ${grown}`
	);
	assert.ok(breaking > grown * 0.2, `the lattice went all at once: ${breaking} of ${grown}`);

	for (const [beat, share] of [
		['release', SHATTER.spread + 0.05],
		['release', DOWN],
		['afterglow', 0.5]
	] as const) {
		advanceTo(spell, insideBeat(spell, beat, share));
		assert.equal(states(spell, 'jet').set, 0, `lattice stands ${share} through the ${beat}`);
	}
	const shards = states(spell, 'jet');
	assert.ok(shards.landed > shards.live * 0.9, 'the shards never came down');
});

test('R-38: a lattice that breaks leaves a glitter in the air', () => {
	const spell = cast('column-balanced', 'crystal');
	advanceTo(spell, insideBeat(spell, 'body', LATE));
	assert.equal(spell.substrate.residue.veil?.live, 0, 'standing lattice glitters');
	advanceTo(spell, insideBeat(spell, 'release', SHATTER.spread + 0.05));
	assert.ok((spell.substrate.residue.veil?.live ?? 0) > 40, 'breaking lattice threw nothing');
});

test('R-38, R-18: lattice held in a grip stands through the whole release', () => {
	const spell = cast('column-levitation', 'crystal');
	advanceTo(spell, insideBeat(spell, 'body', LATE));
	const held = states(spell, 'hold').set;
	const hung = reportOf(spell, 'hold').at.z;
	assert.ok(held > 100, `the grip holds ${held} set pieces`);
	advanceTo(spell, insideBeat(spell, 'release', DOWN));
	assert.ok(states(spell, 'hold').set >= held, 'held lattice broke at the release');
	assert.ok(
		Math.abs(reportOf(spell, 'hold').at.z - hung) < 0.05,
		'held lattice fell at the release'
	);
	// It goes when the grip does, at the end of the afterglow.
	advanceTo(spell, insideBeat(spell, 'afterglow', 0.95));
	assert.equal(states(spell, 'hold').set, 0, 'the lattice outlasted its grip');
});

test('R-38, R-10: the ambient medium is the world’s, and the spell never lets go of it', () => {
	const spell = cast('column-balanced', 'crystal');
	advanceTo(spell, insideBeat(spell, 'body', LATE));
	const motes = states(spell, 'shimmer').set;
	assert.ok(motes > 100, `only ${motes} motes have set`);
	advanceTo(spell, insideBeat(spell, 'release', DOWN));
	assert.ok(states(spell, 'shimmer').set >= motes, 'the medium’s lattice broke with the spell’s');
	assert.equal(states(spell, 'jet').set, 0);
});

// ---------------------------------------------------------------------------
// The afterglow
// ---------------------------------------------------------------------------

/** How much of the spell's own matter is alive, and how much of it shows. */
function ownMatter(spell: HeadlessCast) {
	let live = 0;
	let shown = 0;
	for (const channel of spell.substrate.channels) {
		if (channel.group !== 'own') continue;
		const { alive, fade, capacity } = channel.tracers;
		for (let i = 0; i < capacity; i += 1) {
			if (!alive[i]) continue;
			live += 1;
			shown += fade[i];
		}
	}
	return { live, shown };
}

test('R-38: a tracer has spent none of its life when the afterglow opens and all of it before it ends', () => {
	assert.equal(spentBy(0), 0);
	assert.equal(spentBy(0.9), 1);
	assert.equal(spentBy(1), 1);
	let before = 0;
	for (let share = 0.05; share < 0.9; share += 0.05) {
		assert.ok(spentBy(share) > before, `the floor fell at ${share}`);
		before = spentBy(share);
	}
});

/** Casts whose matter would otherwise lie or hang to the last step: a heap, a pool, shards, a fire rained down, landed bodies. */
const LEFT_LYING = [
	['column-balanced', 'earth'],
	['column-balanced', 'water'],
	['column-balanced', 'crystal'],
	['thunderhead', 'fire'],
	['moons', 'earth']
] as const;

test('R-38: nothing the spell made outlasts its afterglow, and it thins all the way through it', () => {
	for (const [preset, sigil] of LEFT_LYING) {
		const spell = cast(preset, sigil);
		advanceTo(spell, insideBeat(spell, 'afterglow', 0));
		const opening = ownMatter(spell);
		assert.ok(opening.live > 100, `${sigil} ${preset} left only ${opening.live} to go`);
		advanceTo(spell, insideBeat(spell, 'afterglow', 0.5));
		const half = ownMatter(spell).shown;
		assert.ok(half < 0.6 * opening.shown, `${sigil} ${preset} still shows ${half} halfway`);
		assert.ok(half > 0.02 * opening.shown, `${sigil} ${preset} was gone at once`);
		advanceTo(spell, insideBeat(spell, 'afterglow', 0.95));
		assert.equal(ownMatter(spell).live, 0, `${sigil} ${preset} lay there to the end`);
	}
});

test('R-38, R-10: the medium does not go with the spell', () => {
	// The medium has an ending of its own. Under a row that sets, its motes are
	// still on the page when the last of the spell's own matter has gone.
	const spell = cast('column-balanced', 'earth');
	advanceTo(spell, insideBeat(spell, 'afterglow', 0.95));
	assert.equal(ownMatter(spell).live, 0);
	const motes = states(spell, 'shimmer').live;
	assert.ok(motes > 30, `only ${motes} of the world’s motes are left`);
});

test('R-38, R-22: a woven band keeps its own ending', () => {
	// A band's tracers neither age nor thin. Its cell lays the band thinner
	// instead, so there is as good as nothing of it left to vanish.
	for (const sigil of ['earth', 'water'] as const) {
		const spell = cast('weave', sigil);
		advanceTo(spell, insideBeat(spell, 'afterglow', 0));
		const woven = states(spell, 'weave').live;
		const opening = reportOf(spell, 'weave').ink;
		assert.ok(woven > 100, `${sigil} wove only ${woven}`);
		assert.ok(opening > 0.2, `${sigil} was laid at ${opening} before its afterglow`);
		advanceTo(spell, insideBeat(spell, 'afterglow', 0.5));
		const half = reportOf(spell, 'weave').ink;
		assert.ok(half < 0.6 * opening, `${sigil} is still laid at ${half} halfway`);
		advanceTo(spell, insideBeat(spell, 'afterglow', 0.95));
		assert.equal(states(spell, 'weave').live, woven, `${sigil} lost tracers to the afterglow`);
		const last = reportOf(spell, 'weave').ink;
		assert.ok(last < 0.1 * opening, `${sigil} is still laid at ${last} at the end`);
	}
});
