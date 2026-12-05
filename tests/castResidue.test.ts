/**
 * What a cast leaves behind it (R-39): the stain on the paper under where its
 * matter stood or lay, and the veil in the air of what that matter turned
 * into. Char and smoke, damp and mist, dust, frost and glitter, a bleached
 * mark, or nothing at all.
 *
 * The grid and the puffs are pinned on their own first, then the table that
 * says what each element leaves, then what a real cast leaves on its page.
 * Two laws run through all of it. Residue is the spell's and never the
 * medium's (R-10), and nothing reads it back, so it cannot move a tracer.
 */

import assert from 'node:assert/strict';
import test from 'node:test';

import { residueDigest } from '../src/lib/cast/volume/census.js';
import type { VolumeElement } from '../src/lib/cast/volume/elements.js';
import { Residue, RESIDUE, type VeilSpec } from '../src/lib/cast/volume/residue.js';
import { Stain, STAIN } from '../src/lib/cast/volume/stain.js';
import { STEP_S } from '../src/lib/cast/volume/tuning.js';
import { Veil, VEIL } from '../src/lib/cast/volume/veil.js';
import { mulberry32 } from '../src/lib/cast/rng.js';
import { advanceTo, castFor, insideBeat, scoreFor, steppedTo } from './castHarness.js';
import type { HeadlessCast } from './castHarness.js';
import { columnOf, rigFor, column, run } from './volumeRig.js';

const SOURCE = { signature: 'test-forms', duration: 4 };

/** The body beat's share by which a fed form has had time to stand. */
const LATE = 0.93;

function sum(values: ArrayLike<number>): number {
	let total = 0;
	for (let i = 0; i < values.length; i += 1) total += values[i];
	return total;
}

function cast(presetId: string, sigil: string): HeadlessCast {
	return castFor(scoreFor(presetId, sigil, SOURCE));
}

function left(spell: HeadlessCast) {
	const digest = residueDigest(spell.substrate.residue);
	assert.ok(digest, 'this row leaves nothing to read');
	return digest;
}

/** Seal units above the paper the live puffs of a cast stand at, on average. */
function veilHeight(spell: HeadlessCast): number {
	const veil = spell.substrate.residue.veil!;
	let height = 0;
	for (let i = 0; i < VEIL.capacity; i += 1) {
		if (veil.life[i] > 0) height += veil.pos[i * 3 + 2];
	}
	return veil.live ? height / veil.live : 0;
}

// ---------------------------------------------------------------------------
// The stain
// ---------------------------------------------------------------------------

test('R-39: a mark is laid across the cells round it, and paper takes no more than all of it', () => {
	const stain = new Stain();
	stain.lay(0.31, -0.42, 0.4, 0.2);
	assert.ok(Math.abs(sum(stain.mark) - 0.4) < 1e-6, `laid ${sum(stain.mark)}`);
	assert.ok(Math.abs(sum(stain.heat) - 0.2) < 1e-6);
	assert.equal(stain.mark.filter((mark) => mark > 0).length, 4, 'a mark fell in one cell');
	for (let again = 0; again < 200; again += 1) stain.lay(0.31, -0.42, 1, 1);
	assert.ok(Math.max(...stain.mark) <= 1, 'paper took more than a whole mark');
	// Off the grid there is no paper to mark.
	const edge = new Stain();
	edge.lay(STAIN.half + 0.5, 0, 1, 1);
	assert.equal(sum(edge.mark), 0);
});

test('R-39: a mark dries and its heat cools, each at its row’s own rate, and a faint mark is clean paper', () => {
	const spec = RESIDUE.water.stain!;
	const stain = new Stain();
	stain.lay(0, 0, 0.8, 0.8);
	const laid = sum(stain.mark);
	const warm = sum(stain.heat);
	stain.settle(spec, 0.5, false);
	assert.ok(Math.abs(sum(stain.mark) - laid * Math.exp(-spec.dries * 0.5)) < 1e-5, 'the drying');
	assert.ok(Math.abs(sum(stain.heat) - warm * Math.exp(-spec.cools * 0.5)) < 1e-5, 'the cooling');
	assert.ok(sum(stain.blocks) > 0, 'a mark that shows flagged no block');
	// Long enough and the paper is clean again, heat and all.
	stain.settle(spec, 60, false);
	assert.equal(sum(stain.mark) + sum(stain.heat) + sum(stain.blocks), 0);
});

test('R-39: frost creeps and a bleached mark does not', () => {
	const marked = (element: VolumeElement, creeping: boolean) => {
		const stain = new Stain();
		stain.lay(0, 0, 1, 0);
		stain.settle(RESIDUE[element].stain!, 0.001, creeping);
		return stain.mark.filter((mark) => mark > 0).length;
	};
	assert.equal(marked('crystal', false), 4, 'frost crept on a step that does not creep');
	assert.ok(marked('crystal', true) > 4, 'frost stayed where it was laid');
	assert.equal(marked('light', true), 4, 'a bleached mark crept');
	assert.ok(RESIDUE.crystal.stain!.creeps > RESIDUE.fire.stain!.creeps, 'char creeps like frost');
});

// ---------------------------------------------------------------------------
// The veil
// ---------------------------------------------------------------------------

const SMOKE = RESIDUE.fire.veil!;
const DUST = RESIDUE.earth.veil!;

/** One puff thrown at rest, drifted for `seconds`. */
function drifted(spec: VeilSpec, seconds: number): Veil {
	const veil = new Veil();
	veil.puff(spec, 0, 0, 1, 0, 0, 0, mulberry32(3));
	const dt = VEIL.stride * STEP_S;
	for (let t = dt; t <= seconds; t += dt) veil.step(spec, dt, t);
	return veil;
}

test('R-39: smoke climbs and dust hangs, and a puff spreads and thins until it is gone', () => {
	const smoke = drifted(SMOKE, 1);
	const dust = drifted(DUST, 1);
	assert.ok(smoke.pos[2] - 1 > (dust.pos[2] - 1) * 3, 'dust rose like smoke');
	assert.ok(smoke.pos[2] > 1.1, `smoke hung at ${smoke.pos[2]}`);
	assert.ok(smoke.size[0] > SMOKE.size * 0.7 * (1 + SMOKE.grows * 0.9), 'a puff never spread');
	assert.ok(smoke.shown(0) < drifted(SMOKE, 0.3).shown(0), 'a puff never thinned');
	assert.ok(smoke.youth(0) > 0 && smoke.youth(0) < 1);
	assert.equal(drifted(SMOKE, SMOKE.lifeHi + 0.1).live, 0, 'a puff outlived its life');
});

test('R-39: a puff shows in quickly, and never sinks under the paper', () => {
	const veil = new Veil();
	veil.puff(DUST, 0, 0, 0, 0, 0, -3, mulberry32(4));
	assert.equal(veil.shown(0), 0, 'a puff was thrown fully formed');
	const dt = VEIL.stride * STEP_S;
	veil.step(DUST, dt, dt);
	assert.ok(veil.shown(0) > 0);
	assert.ok(veil.pos[2] >= Math.fround(VEIL.floor), `a puff sank to ${veil.pos[2]}`);
});

test('R-39: a full veil takes no more', () => {
	const veil = new Veil();
	const rng = mulberry32(5);
	for (let thrown = 0; thrown < VEIL.capacity + 50; thrown += 1) {
		veil.puff(SMOKE, thrown * 0.001, 0, 1, 0, 0, 0, rng);
	}
	// The first puff thrown still has its own seat.
	assert.equal(veil.pos[0], 0, 'a late puff took a live one’s seat');
	veil.step(SMOKE, VEIL.stride * STEP_S, 0);
	assert.equal(veil.live, VEIL.capacity);
});

// ---------------------------------------------------------------------------
// The table
// ---------------------------------------------------------------------------

test('R-39: each element leaves its own residue, and three leave none', () => {
	for (const element of ['wind', 'aeroform', 'inert'] as const) {
		assert.equal(RESIDUE[element].stain, null, `${element} marks the page`);
		assert.equal(RESIDUE[element].veil, null, `${element} leaves a veil`);
		assert.equal(residueDigest(new Residue(element, 1)), null);
	}
	assert.equal(RESIDUE.fire.veil?.from, 'spent');
	assert.equal(RESIDUE.water.veil?.from, 'landed');
	assert.equal(RESIDUE.earth.veil?.from, 'landed');
	assert.equal(RESIDUE.crystal.veil?.from, 'broke');
	// Light bleaches and leaves nothing in the air. Stone's dust is cold.
	assert.ok(RESIDUE.light.stain && RESIDUE.light.veil === null);
	assert.equal(RESIDUE.earth.stain?.warms, 0);
	// What dries fast and what stays.
	assert.ok(RESIDUE.light.stain.dries > RESIDUE.water.stain!.dries * 3);
	assert.ok(RESIDUE.water.stain!.dries > RESIDUE.fire.stain!.dries * 3);
});

test('R-39: a puff is thrown only by its own row’s cause, at about its row’s share', () => {
	const puffsAfter = (element: VolumeElement, cause: 'spent' | 'landed' | 'broke') => {
		const residue = new Residue(element, 9);
		for (let event = 0; event < 300; event += 1) {
			if (cause === 'spent') residue.spent(0.1, 0, 1.5, 0, 0, 1);
			if (cause === 'landed') residue.landed(0.1, 0, 3, 0, 0);
			if (cause === 'broke') residue.broke(0.1, 0, 1);
		}
		residue.step([], VEIL.stride);
		return residue.veil?.live ?? 0;
	};
	const rows: [VolumeElement, 'spent' | 'landed' | 'broke'][] = [
		['fire', 'spent'],
		['water', 'landed'],
		['earth', 'landed'],
		['crystal', 'broke']
	];
	for (const [element, own] of rows) {
		const share = RESIDUE[element].veil!.share;
		const thrown = puffsAfter(element, own);
		assert.ok(Math.abs(thrown - 300 * share) < 300 * share * 0.5 + 6, `${element} threw ${thrown}`);
		for (const other of ['spent', 'landed', 'broke'] as const) {
			if (other !== own)
				assert.equal(puffsAfter(element, other), 0, `${element} puffs when ${other}`);
		}
	}
});

test('R-39: smoke comes off a crown and mist off a hard fall, and neither off less', () => {
	const fire = new Residue('fire', 2);
	for (let event = 0; event < 300; event += 1) fire.spent(0, 0, SMOKE.above * 0.5, 0, 0, 0);
	fire.step([], VEIL.stride);
	assert.equal(fire.veil!.live, 0, 'a flame that died at its foot smoked');

	const water = new Residue('water', 2);
	const soft = RESIDUE.water.veil!.hard * 0.8;
	for (let event = 0; event < 300; event += 1) water.landed(0, 0, soft, 0, 0);
	water.step([], VEIL.stride);
	assert.equal(water.veil!.live, 0, 'a soft landing threw mist');
});

test('R-39: matter marks the paper only from near it, by how much of it shows', () => {
	const lying = (z: number, fade: number, laid = 1) => ({
		pos: Float32Array.from([0, 0, z]),
		alive: Uint8Array.from([1]),
		fade: Float32Array.from([fade]),
		capacity: 1,
		laid
	});
	const markAfter = (z: number, fade: number, laid = 1) => {
		const residue = new Residue('water', 1);
		residue.step([lying(z, fade, laid)], 0);
		return sum(residue.stain!.mark);
	};
	const reach = RESIDUE.water.stain!.reach;
	assert.ok(markAfter(0, 1) > 0, 'water lying on the paper left it dry');
	assert.equal(markAfter(reach * 1.5, 1), 0, 'water in the air wet the page');
	assert.ok(markAfter(reach * 0.5, 1) < markAfter(0, 1), 'height does not matter');
	assert.ok(markAfter(0, 0.3) < markAfter(0, 1), 'faint matter marks like full');
	// What its channel lays thin is that much less there, whatever its tracers say.
	assert.ok(markAfter(0, 1, 0.3) < markAfter(0, 1), 'a band laid thin marks like a whole one');
	assert.equal(markAfter(0, 1, 0), 0, 'a band that is not laid at all wet the page');
	// The stain is laid on its own stride and not on every step.
	const residue = new Residue('water', 1);
	residue.step([lying(0, 1)], 1);
	assert.equal(sum(residue.stain!.mark), 0);
});

test('R-39: nothing reads residue back, so it never moves a tracer', () => {
	const bare = columnOf('water', 300, 21, 4);
	const watched = rigFor('water', 300, 21);
	const residue = new Residue('water', 4);
	watched.env.residue = residue;
	column(watched);
	run(watched, 4);
	assert.deepEqual(watched.pop.pos, bare.pop.pos);
	assert.deepEqual(watched.pop.alive, bare.pop.alive);
	residue.step([], VEIL.stride);
	assert.ok(residue.veil!.live > 0, 'the watched column threw no mist to compare');
});

test('the residue digest moves with a stain and with a puff, and a reset residue replays', () => {
	const residue = new Residue('fire', 6);
	const clean = residueDigest(residue)!;
	assert.deepEqual([clean.stained, clean.mark, clean.puffs], [0, 0, 0]);
	residue.stain!.lay(0.2, 0.2, 1, 0.5);
	const charred = residueDigest(residue)!;
	assert.equal(charred.stained, 4);
	assert.notEqual(charred.grid, clean.grid);
	for (let event = 0; event < 80; event += 1) residue.spent(0, 0, 1.5, 0, 0, 1);
	residue.step([], VEIL.stride);
	const smoking = residueDigest(residue)!;
	assert.ok(smoking.puffs > 0);
	assert.notEqual(smoking.grid, charred.grid);

	residue.reset();
	assert.deepEqual(residueDigest(residue), clean);
	for (let event = 0; event < 80; event += 1) residue.spent(0, 0, 1.5, 0, 0, 1);
	residue.step([], VEIL.stride);
	assert.equal(residueDigest(residue)!.puffs, smoking.puffs, 'a reset residue drew a new stream');
});

// ---------------------------------------------------------------------------
// On a cast
// ---------------------------------------------------------------------------

test('R-39, R-10: the charge leaves the page clean. The medium is the world’s and leaves nothing', () => {
	for (const sigil of ['fire', 'water', 'earth', 'crystal']) {
		const spell = cast('column-balanced', sigil);
		advanceTo(spell, insideBeat(spell, 'charge', 0.98));
		const digest = left(spell);
		assert.equal(digest.stained + digest.puffs, 0, `the ${sigil} medium marked the page`);
		assert.equal(spell.substrate.presence(), 0, `the ${sigil} medium lit the page`);
	}
});

test('R-39: flame chars the page it stands on, the char glows, and smoke leaves its crown', () => {
	const spell = cast('column-balanced', 'fire');
	advanceTo(spell, insideBeat(spell, 'body', LATE));
	const burning = left(spell);
	assert.ok(burning.stained > 200, `flame charred ${burning.stained} cells`);
	assert.ok(burning.heat > burning.mark * 0.5, 'char under a standing flame is cold');
	assert.ok(burning.puffs > 20, `a column of flame threw ${burning.puffs} puffs of smoke`);
	assert.ok(veilHeight(spell) > 1, `smoke hangs at ${veilHeight(spell)}`);
	// The char stays when the flame has gone, and stops glowing.
	advanceTo(spell, insideBeat(spell, 'afterglow', 0.5));
	const glowing = left(spell);
	advanceTo(spell, insideBeat(spell, 'afterglow', 0.97));
	const cold = left(spell);
	assert.ok(cold.mark >= glowing.mark * 0.95, 'the char went with the flame');
	assert.ok(cold.heat < glowing.heat, 'char with no flame over it kept its heat');
});

test('R-39: water throws mist where it comes down hard, low over the page it wets', () => {
	const spell = cast('column-balanced', 'water');
	advanceTo(spell, insideBeat(spell, 'body', LATE));
	assert.equal(left(spell).puffs, 0, 'a standing fountain threw mist');
	advanceTo(spell, insideBeat(spell, 'release', 0.9));
	const fallen = left(spell);
	assert.ok(fallen.puffs > 100, `a fallen column threw ${fallen.puffs} puffs of mist`);
	assert.ok(veilHeight(spell) < 0.3, `mist hangs at ${veilHeight(spell)}`);
	assert.ok(fallen.stained > 300, `the fall wet ${fallen.stained} cells`);
});

test('R-39: stone leaves cold dust on the page and low in the air', () => {
	const spell = cast('column-balanced', 'earth');
	advanceTo(spell, insideBeat(spell, 'body', LATE));
	const dusty = left(spell);
	assert.ok(dusty.stained > 80 && dusty.puffs > 100, 'falling stone raised nothing');
	assert.equal(dusty.heat, 0, 'dust glows');
	assert.ok(veilHeight(spell) < 0.3, `dust hangs at ${veilHeight(spell)}`);
});

test('R-39: frost creeps on from where lattice stood, and a bleached mark is gone in a moment', () => {
	const frost = cast('column-balanced', 'crystal');
	advanceTo(frost, insideBeat(frost, 'body', LATE));
	const stood = left(frost).stained;
	advanceTo(frost, insideBeat(frost, 'afterglow', 0.97));
	assert.ok(left(frost).stained > stood * 2, 'the frost stopped where the lattice did');

	const light = cast('column-balanced', 'light');
	advanceTo(light, insideBeat(light, 'release', 0.9));
	const bleached = left(light).mark;
	advanceTo(light, insideBeat(light, 'afterglow', 0.97));
	assert.ok(bleached > 20, `light bleached ${bleached}`);
	assert.ok(left(light).mark < bleached * 0.6, 'the bleached mark stayed');
	assert.equal(left(light).puffs, 0);
});

test('R-39: light is lit by how much of the spell’s own matter shows', () => {
	const spell = cast('column-balanced', 'light');
	advanceTo(spell, insideBeat(spell, 'body'));
	assert.ok(spell.substrate.presence() > 0.9, 'a standing beam lights nothing');
	advanceTo(spell, insideBeat(spell, 'afterglow', 0.97));
	assert.equal(spell.substrate.presence(), 0, 'the page stays lit by a beam that has gone');
});

test('R-39, R-23: a band of light lights the page only as much as it is laid', () => {
	// A woven band's tracers do not thin. Its cell lays the band thinner, and
	// the page is lit by what is laid.
	const spell = cast('weave', 'light');
	advanceTo(spell, insideBeat(spell, 'body'));
	assert.ok(spell.substrate.presence() > 0.9, 'a standing band lights nothing');
	advanceTo(spell, insideBeat(spell, 'release', 0.95));
	const faded = spell.substrate.presence();
	assert.ok(faded < 0.2, `a band that has faded still lights the page by ${faded}`);
});

test('a cast leaves the same residue twice, and the same stepped fresh', () => {
	const built = scoreFor('column-balanced', 'water', SOURCE);
	const at = 3200;
	const once = left(steppedTo(built, [at]));
	assert.deepEqual(left(steppedTo(built, [at])), once);
	assert.deepEqual(left(steppedTo(built, [1100, 2000, 2900, at])), once);
	assert.ok(once.puffs > 0 && once.stained > 0, 'the cast left nothing to compare');
});
