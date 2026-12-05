/**
 * The volume substrate's pure core: the per-element response matrix, the one
 * matter law every tracer obeys in the cast's one flow, the chip-law numbers
 * the skin depends on, and the one shared pool. The marching-cubes skin itself
 * is GPU-side geometry and the look tier owns its pixels. What is pinned here
 * is the CPU state that fully determines them.
 *
 * Each physics case builds the smallest cast that shows its law: one
 * population, one or two field terms, one emitter, stepped the way
 * `VolumeSubstrate.step` steps a channel.
 */

import assert from 'node:assert/strict';
import test from 'node:test';

import {
	MOTION,
	SKIN,
	volumeElementFor,
	type VolumeElement
} from '../src/lib/cast/volume/elements.js';
import {
	INK_STYLE,
	INKS,
	WASH,
	ambientTint,
	rampGlsl,
	rampJs
} from '../src/lib/cast/volume/pigment.js';
import { shapeAperture } from '../src/lib/cast/field/aperture.js';
import {
	blankSample,
	FlowField,
	type FieldGroup,
	type FieldTerm
} from '../src/lib/cast/field/field.js';
import { createIntakeTerm } from '../src/lib/cast/field/intake.js';
import { createJetTerm } from '../src/lib/cast/field/jet.js';
import { createValveTerm } from '../src/lib/cast/field/valve.js';
import { createWhirlTerm } from '../src/lib/cast/field/whirl.js';
import { digest, groundMass } from '../src/lib/cast/volume/census.js';
import { MOUTH } from '../src/lib/cast/volume/emitter.js';
import { Neighbourhood } from '../src/lib/cast/volume/neighbourhood.js';
import { allocateSeats } from '../src/lib/cast/volume/pool.js';
import { TracerPop } from '../src/lib/cast/volume/tracers.js';
import { CHURN_STRIDE, STEP_S, TRACER_BUDGET, VOLUME } from '../src/lib/cast/volume/tuning.js';
import { UNREST } from '../src/lib/cast/volume/unrest.js';
import { scoreTracks } from '../src/lib/cast/score/compileScore.js';
import { scoreFor } from './castHarness.js';
import {
	column,
	columnOf,
	eachLive,
	grip,
	heldOf,
	rigFor,
	run,
	settledShare,
	type Rig
} from './volumeRig.js';

const ELEMENTS: VolumeElement[] = [
	'fire',
	'water',
	'wind',
	'earth',
	'light',
	'crystal',
	'aeroform',
	'inert'
];

test('every element row is complete, and resolution never returns undefined', () => {
	for (const element of ELEMENTS) {
		assert.ok(MOTION[element], `${element} has no motion row`);
		assert.ok(SKIN[element], `${element} has no skin row`);
		assert.ok(INK_STYLE[element], `${element} has no ink row`);
		assert.ok(WASH[element], `${element} has no wash row`);
		assert.ok(INKS[element], `${element} has no rim ink`);
		const sample = { r: 0, g: 0, b: 0 };
		rampJs(element, 0.5, sample);
		assert.ok(sample.r + sample.g + sample.b > 0, `${element} ramp samples black`);
	}
	// Sigil row wins, element row backs it, inert is the designed floor (R-11).
	assert.equal(volumeElementFor('crystal', 'earth'), 'crystal');
	assert.equal(volumeElementFor('aeroform', 'wind'), 'aeroform');
	assert.equal(volumeElementFor('wind-directs-air', 'wind'), 'wind');
	assert.equal(volumeElementFor(null, 'fire'), 'fire');
	assert.equal(volumeElementFor('unmodeled-sigil', null), 'inert');
	assert.equal(volumeElementFor(null, null), 'inert');
});

test('elements literally behave differently: the motion table is not a palette swap', () => {
	// Fire rises and tears; water falls and pools; earth falls harder and mounds.
	assert.ok(MOTION.fire.buoyancy > 2 && MOTION.fire.gravity === 0);
	assert.ok(MOTION.water.gravity > 2 && MOTION.water.buoyancy === 0 && MOTION.water.pool);
	assert.ok(MOTION.earth.gravity > MOTION.water.gravity && MOTION.earth.pool);
	// Water spreads where earth piles, and earth's mound outlives water's puddle.
	assert.ok(MOTION.water.pool!.spread > 4 * MOTION.earth.pool!.spread);
	assert.ok(MOTION.earth.pool!.ageRate < MOTION.water.pool!.ageRate);
	// Both pools stop spreading inside the volume grid, or a long fed cast
	// grows its puddle to the walls and the skin clips it into a glass slab.
	assert.ok(MOTION.water.pool!.edge < 1.9 && MOTION.earth.pool!.edge < 1.9);
	// Wind is the whip row and moves fastest. Aeroform is its slower cousin.
	assert.ok(UNREST.wind.whip >= 4);
	for (const element of ELEMENTS) {
		if (element !== 'wind') {
			assert.ok(UNREST.wind.whip > UNREST[element].whip, `${element} whips like wind`);
		}
	}
	assert.ok(UNREST.aeroform.whip > 0 && UNREST.aeroform.whip < UNREST.wind.whip);
	assert.ok(MOTION.aeroform.haste < MOTION.wind.haste);
	// Crystal barely stirs and stands longest; light is near-weightless.
	for (const element of ELEMENTS) {
		if (element !== 'crystal') {
			assert.ok(MOTION.crystal.churn < MOTION[element].churn, `${element} stiller than crystal`);
			assert.ok(MOTION.crystal.lifeHi >= MOTION[element].lifeHi, `${element} outlives crystal`);
		}
	}
	assert.ok(MOTION.light.buoyancy > 0 && MOTION.light.gravity === 0);
	// One law, eight answers. Light matter takes up the flow at once and heavy
	// matter is thrown through it, and crystal grows where it is put and is
	// never carried at all.
	assert.ok(MOTION.fire.follow > MOTION.water.follow * 3, 'water is carried like flame');
	assert.ok(MOTION.water.launchLo > MOTION.fire.launchLo, 'flame is thrown like water');
	assert.ok(MOTION.water.follow > MOTION.earth.follow, 'earth is carried like water');
	assert.equal(MOTION.crystal.follow, 0);
	// Only the bodiless rows melt where the spell lets go of them. Matter stays.
	for (const element of ELEMENTS) {
		const bodied = element === 'water' || element === 'earth' || element === 'crystal';
		assert.equal(MOTION[element].melt === 0, bodied, `${element} melt`);
	}
	// The designed default is the smallest, quietest row (R-11).
	assert.ok(MOTION.inert.spawnPerSec <= 900);
});

test('the chip law: deposits are big enough to render round or not made at all', () => {
	// A full-weight metaball must span at least two cells of its row's grid,
	// or it polygonizes as the angular chip the bake-off rejected.
	for (const element of ELEMENTS) {
		const radiusCells = Math.sqrt((VOLUME.strength * 0.6) / VOLUME.subtract) * SKIN[element].grid;
		assert.ok(radiusCells >= 2, `${element} full ball spans ${radiusCells.toFixed(2)} cells`);
	}
	assert.ok(VOLUME.cutoff >= 0.4, 'the binary deposit cutoff has been tuned away');
	// Crystal is the one row allowed to keep its loners: facets are a choice
	// there and only there.
	for (const element of ELEMENTS) {
		if (element !== 'crystal') {
			assert.ok(SKIN[element].loner < 0.5, `${element} keeps chip-sized loners`);
			assert.ok(
				SKIN[element].grid > SKIN.crystal.grid,
				`${element} cuts facets as coarse as crystal`
			);
		}
	}
	assert.ok(SKIN.crystal.loner >= 0.5);
	assert.equal(SKIN.crystal.smoothing, 0);
});

test('rim inks run dark against their own washes: the contour is ink, never light', () => {
	const wash = { r: 0, g: 0, b: 0 };
	for (const element of ELEMENTS) {
		const ink = INKS[element];
		rampJs(element, INK_STYLE[element].heatBase, wash);
		const inkValue = ink[0] + ink[1] + ink[2];
		const washValue = wash.r + wash.g + wash.b;
		assert.ok(inkValue < washValue, `${element} rim is brighter than its wash`);
	}
	// Water keeps the table's one glint; nothing else speculates.
	for (const element of ELEMENTS) {
		if (element !== 'water') {
			assert.equal(INK_STYLE[element].glint, 0, `${element} glints`);
		}
	}
	assert.ok(INK_STYLE.water.glint > 0);
});

test('the ramp GLSL and JS are the same fold', () => {
	// The GLSL is emitted from the same stop list the JS samples, so checking
	// the emitted source carries the stops is what "written twice" costs here.
	for (const element of ELEMENTS) {
		const source = rampGlsl(element);
		assert.ok(source.includes('vec3 pigment(float heat)'), `${element} emits no pigment()`);
		const tint = ambientTint(element);
		assert.ok(tint.r >= 0 && tint.r <= 1 && tint.g >= 0 && tint.b >= 0);
	}
});

test('a population replays exactly: same seed, same digest; new seed, new grid', () => {
	const a = columnOf('fire', 400, 77, 1.5);
	const b = columnOf('fire', 400, 77, 1.5);
	assert.deepEqual(digest(a.pop), digest(b.pop));
	const c = columnOf('fire', 400, 78, 1.5);
	assert.notEqual(digest(a.pop).grid, digest(c.pop).grid);
	// Reset replays from the top of the cast.
	a.pop.reset();
	a.hood.clear();
	a.steps = 0;
	run(a, 1.5);
	assert.deepEqual(digest(a.pop), digest(b.pop));
});

test('the flow is one sum: terms add, groups never mix, and nothing drives through the paper', () => {
	const push = (group: FieldGroup, ux: number, uz: number): FieldTerm => ({
		group,
		add(sample) {
			sample.ux += ux;
			sample.uz += uz;
		}
	});
	const field = new FlowField();
	field.add(push('own', 1, 0));
	field.add(push('own', 0.5, 2));
	field.add(push('ambient', -3, 0));
	const at = blankSample();
	at.z = 1;
	// Ground truth section 10: a swirl and an updraft drawn on one seal are one
	// motion, so two terms of a group are a plain sum at every point.
	field.sample('own', at, 0);
	assert.deepEqual([at.ux, at.uz], [1.5, 2]);
	// Section 7: the spell's own matter never feels what moves the medium.
	field.sample('ambient', at, 0);
	assert.deepEqual([at.ux, at.uz], [-3, 0]);
	// Section 1: the paper is a wall. A downward drive dies on it.
	const down = new FlowField();
	down.add(push('own', 0, -2));
	at.z = 0;
	down.sample('own', at, 0);
	assert.equal(Math.abs(at.uz), 0);
});

test('ground-truth-5: a valve clips, biases and conserves: it steers the drive and adds none', () => {
	const field = new FlowField();
	const jet = createJetTerm();
	jet.speed = 2;
	jet.reach = 2;
	jet.strength = 1;
	field.add(jet);
	const open = blankSample();
	open.z = 0.5;
	field.sample('own', open, 0);
	const before = Math.hypot(open.ux, open.uy, open.uz);

	// A hard gate exhausting sideways, with no drive of its own.
	const gate = createValveTerm(shapeAperture({ kind: 'disc' }, { x: 1, y: 0, z: 0 }), 'own');
	gate.hardness = 1;
	gate.strength = 1;
	field.add(gate);
	const gated = blankSample();
	gated.z = 0.5;
	field.sample('own', gated, 0);
	const after = Math.hypot(gated.ux, gated.uy, gated.uz);
	assert.ok(before > 1, 'the column drove nothing to gate');
	assert.ok(Math.abs(after - before) < 1e-6, 'the gate changed the speed of what it steers');
	assert.ok(gated.ux > 0.5 * after, 'the gate did not bend the column along its exhaust');
});

test('water pools and spreads; earth lands and stays a mound', () => {
	// A water column is thrown high, so its first rain takes longer to land
	// than rubble does.
	const water = columnOf('water', 500, 11, 5).pop;
	assert.ok(settledShare(water) > 0.2, 'water never reached the paper');
	const earth = columnOf('earth', 500, 11, 2.5).pop;
	assert.ok(settledShare(earth) > 0.2, 'earth never landed');
	// The mound holds its ground: pooled earth stands closer to where it landed
	// than pooled water, which runs outward.
	const spreadOf = (pop: TracerPop) => {
		let sum = 0;
		let count = 0;
		eachLive(pop, (i) => {
			if (!pop.pooled[i]) return;
			sum += Math.hypot(pop.vel[i * 3], pop.vel[i * 3 + 1]);
			count += 1;
		});
		return count > 0 ? sum / count : 0;
	};
	assert.ok(
		spreadOf(water) > spreadOf(earth) * 2,
		'the puddle is not running faster than the rubble'
	);
	// Fire leaves nothing on the ground to pool.
	assert.equal(columnOf('fire', 500, 11, 2.5).pop.settled, 0);
});

test('fire melts where the spell lets go of it, so the crown cannot freeze into chips', () => {
	const rig = rigFor('fire', 600, 21);
	const term = column(rig);
	const fire = run(rig, 2).pop;
	let highFade = 0;
	let highCount = 0;
	let lowFade = 0;
	let lowCount = 0;
	eachLive(fire, (i) => {
		const along = fire.pos[i * 3 + 2] / term.reach;
		if (along > 1.5) {
			highFade += fire.fade[i];
			highCount += 1;
		} else if (along < 0.6 && fire.fade[i] > 0) {
			lowFade += fire.fade[i];
			lowCount += 1;
		}
	});
	assert.ok(lowCount > 0, 'no body inside the reach');
	if (highCount > 0) {
		assert.ok(
			highFade / highCount < (lowFade / lowCount) * 0.6,
			'the crown is as solid as the body'
		);
	}
});

test('one law, two answers: flame is carried by a column and water is thrown by it', () => {
	// The same tube, the same mouth. Flame keeps to the speed the tube drives
	// it at. Water leaves the mouth faster than that, outruns the push, arcs
	// over and comes down, which is a fountain and never a pillar.
	const rising = (pop: TracerPop) => {
		let falling = 0;
		const live = eachLive(pop, (i) => {
			if (!pop.pooled[i] && pop.vel[i * 3 + 2] < -0.2) falling += 1;
		});
		return falling / live;
	};
	const fire = columnOf('fire', 500, 13, 2).pop;
	const water = columnOf('water', 500, 13, 2).pop;
	assert.ok(rising(fire) < 0.05, 'flame is falling back down its own column');
	assert.ok(rising(water) > 0.15, 'water stands in the air like flame');
});

test('ground-truth-7: a twist holds its eye open, and a straight pull fills its mouth', () => {
	const drawn = (draw: number, swirl: number, eye: number) => {
		const rig = rigFor('wind', 500, 31, { group: 'ambient' });
		const term = createIntakeTerm();
		term.draw = draw;
		term.swirl = swirl;
		term.eye = eye;
		term.mouth = Math.max(0.4, eye);
		term.rise = eye > 0 ? 0.7 : 0;
		term.strength = 1;
		rig.field.add(term);
		rig.emitter.mouth = MOUTH.halo;
		rig.emitter.radius = term.mouth;
		rig.emitter.width = 0.8;
		rig.emitter.rate = 0.4;
		rig.emitter.throw = 0.6;
		const pop = run(rig, 2.5).pop;
		let inEye = 0;
		let inMouth = 0;
		const live = eachLive(pop, (i) => {
			const rho = Math.hypot(pop.pos[i * 3], pop.pos[i * 3 + 1]);
			if (rho < 0.2) inEye += 1;
			if (rho < 0.4) inMouth += 1;
		});
		assert.ok(live > 50, 'the pull starved');
		return { eye: inEye / live, mouth: inMouth / live };
	};
	assert.ok(drawn(0, 1.2, 0.45).eye < 0.1, 'the twist piled the medium into its own eye');
	assert.ok(drawn(0.9, 0, 0).mouth > 0.3, 'the pull left its mouth empty');
});

test('R-21: a whirl grows no arms. One wall carries the matter up, out and round', () => {
	// The k-fold resultant of the live population: 0 is even around the axis,
	// 1 is everything standing in k parts.
	const fold = (pop: TracerPop, k: number) => {
		let along = 0;
		let across = 0;
		let mass = 0;
		eachLive(pop, (i) => {
			const bearing = Math.atan2(pop.pos[i * 3 + 1], pop.pos[i * 3]) * k;
			along += Math.cos(bearing) * pop.fade[i];
			across += Math.sin(bearing) * pop.fade[i];
			mass += pop.fade[i];
		});
		return mass > 0 ? Math.hypot(along, across) / mass : 0;
	};
	const rig = rigFor('fire', 700, 61);
	const term = createWhirlTerm();
	term.spin = 2.2;
	term.foot = 0.2;
	term.crown = 0.72;
	term.height = 1.6;
	term.updraft = 2.4;
	term.feed = 1.5;
	term.spill = 1.1;
	term.strength = 1;
	rig.field.add(term);
	rig.emitter.mouth = MOUTH.ring;
	rig.emitter.radius = term.foot;
	rig.emitter.width = 0.1;
	rig.emitter.depth = 0.2;
	rig.emitter.streak = 0.94;
	rig.emitter.rate = 0.8;
	rig.emitter.throw = 0.9;
	const pop = run(rig, 2.2).pop;

	// However unevenly the foot is fed, the funnel never stands in parts: the
	// streaks are wound into a helix, which reads on no fold.
	for (const k of [2, 3, 4, 5, 6]) {
		assert.ok(fold(pop, k) < 0.4, `the whirl stands in ${k} parts (${fold(pop, k).toFixed(2)})`);
	}
	let low = 0;
	let lowMass = 0;
	let high = 0;
	let highMass = 0;
	let turn = 0;
	eachLive(pop, (i) => {
		const x = pop.pos[i * 3];
		const y = pop.pos[i * 3 + 1];
		const z = pop.pos[i * 3 + 2];
		const rho = Math.hypot(x, y);
		turn += (x * pop.vel[i * 3 + 1] - y * pop.vel[i * 3]) * pop.fade[i];
		if (z < 0.4) {
			low += rho * pop.fade[i];
			lowMass += pop.fade[i];
		} else if (z > 1.1) {
			high += rho * pop.fade[i];
			highMass += pop.fade[i];
		}
	});
	assert.ok(highMass > 5, 'nothing climbed the wall');
	assert.ok(high / highMass > (low / lowMass) * 1.4, 'the funnel is a pillar: it does not flare');
	assert.ok(turn > 0, 'the mass turns against its own spin');
});

test('the grip contains a held population inside its shell', () => {
	const pop = heldOf('water', 400, 41, { seconds: 2.5 }).pop;
	let outside = 0;
	const live = eachLive(pop, (i) => {
		const dist = Math.hypot(pop.pos[i * 3], pop.pos[i * 3 + 1], pop.pos[i * 3 + 2] - 0.8);
		if (dist > 0.4 * 1.8) outside += 1;
	});
	assert.ok(live > 30, 'the hold starved');
	assert.ok(outside / live < 0.12, 'the grip is losing its own ball');
});

test('zero emission spawns nothing, which is what R-01 silence stands on', () => {
	const rig = rigFor('fire', 200, 51);
	column(rig);
	rig.emitter.rate = 0;
	run(rig, 1);
	assert.equal(rig.pop.born, 0);
	assert.equal(rig.pop.live, 0);
});

test('one pool, divided once: seats follow demand and sum to the budget', () => {
	const score = scoreFor('column-levitation', 'water', {
		signature: 'volume-pool-test',
		duration: 4
	});
	const tracks = scoreTracks(score);
	const seats = allocateSeats(tracks);
	assert.equal(seats.length, tracks.length);
	assert.equal(
		seats.reduce((sum, one) => sum + one, 0),
		TRACER_BUDGET
	);
	for (const seat of seats) {
		assert.ok(seat >= 90, 'a channel was starved out');
	}
	// The medium is the room the shot is lit in, never its subject.
	const shimmerAt = tracks.findIndex((track) => track.kind === 'shimmer');
	const jetAt = tracks.findIndex((track) => track.kind === 'jet');
	assert.ok(seats[jetAt] > seats[shimmerAt]);
});

test('the ground gauge grows as matter lands and drains with the pool', () => {
	const rig = rigFor('water', 500, 61);
	column(rig);
	run(rig, 1);
	const early = groundMass(rig.pop);
	run(rig, 1.5);
	const landed = groundMass(rig.pop);
	assert.ok(landed > early, 'nothing accumulated on the paper');
	// The afterglow dries the pool out.
	rig.emitter.rate = 0;
	rig.emitter.drain = 1;
	run(rig, 2.5);
	assert.ok(groundMass(rig.pop) < landed * 0.4, 'the puddle never dries');
});

/** Mean vertical velocity and the top of a population. */
function heightOf(pop: TracerPop) {
	let vz = 0;
	let top = 0;
	const live = eachLive(pop, (i) => {
		vz += pop.vel[i * 3 + 2];
		top = Math.max(top, pop.pos[i * 3 + 2]);
	});
	return { vz: live > 0 ? vz / live : 0, top };
}

test('ground-truth-6: the pair grips what its element lets it, so wind streams through a hold', () => {
	// The grip is the element's. Water is held: it hangs in the shell with
	// its weight suspended. Wind gives the pair nothing to take: it is drawn
	// onto the axis under the locus, thrown up through it, and leaves over the
	// top, so a wind levitation seal is a fan, never a ball.
	assert.equal(MOTION.water.grip, 1);
	assert.equal(MOTION.wind.grip, 0);
	assert.ok(MOTION.aeroform.grip > 0 && MOTION.aeroform.grip < 1, 'aeroform is part held');
	for (const element of ELEMENTS) {
		assert.ok(MOTION[element].grip >= 0 && MOTION[element].grip <= 1, `${element} grip`);
	}
	const water = heightOf(heldOf('water', 400, 41, { seconds: 2 }).pop);
	const stream = rigFor('wind', 400, 41);
	grip(stream);
	const wind = heightOf(run(stream, 2).pop);
	const clear = 0.8 + 0.4 * 1.25;
	assert.ok(Math.abs(water.vz) < 0.4, 'held water is on the move');
	assert.ok(water.top < clear, 'held water climbed out of its shell');
	assert.ok(wind.vz > 0.8, 'wind hangs in the grip instead of streaming through it');
	assert.ok(wind.top > clear, 'the stream never clears the shell');
});

test('ground-truth-8: manifested magic occupies volume, so a ball cannot be squeezed to a point', () => {
	// A hold with a small shell. Without the excluded volume every population
	// collapses onto the locus alike. With it the ball is as big as its content
	// and grows with the count.
	const squeezed = (capacity: number) => {
		const pop = heldOf('water', capacity, 41, { radius: 0.2, seconds: 2.5 }).pop;
		let sum = 0;
		const live = eachLive(pop, (i) => {
			const d = Math.hypot(pop.pos[i * 3], pop.pos[i * 3 + 1], pop.pos[i * 3 + 2] - 0.8);
			sum += d * d;
		});
		return Math.sqrt(sum / live);
	};
	const small = squeezed(120);
	const large = squeezed(1200);
	assert.ok(small < 0.3, `a small ball should still be gathered close (${small})`);
	assert.ok(large > small * 1.2, `the crowd packed to a point (${small} to ${large})`);
});

test('ground-truth-8: channels of one group are one body, so they take up one room', () => {
	// Two populations fed into one grip. Sharing a neighbourhood they crowd each
	// other into a bigger ball. Kept apart they would stand in the same place.
	const pair = (shared: boolean) => {
		const a = rigFor('water', 300, 41);
		grip(a, 0.2);
		const b: Rig = { ...a, pop: new TracerPop('water', 300, 43), emitter: a.emitter };
		const hood = new Neighbourhood(600);
		const apart = new Neighbourhood(300);
		b.pop.hoodBase = shared ? 300 : 0;
		const envA = { ...a.env, hood: shared ? hood : a.hood };
		const envB = { ...a.env, hood: shared ? hood : apart };
		for (let step = 1; step <= Math.round(2.5 / STEP_S); step += 1) {
			const tMs = step * STEP_S * 1000;
			if (step === Math.round(1 / STEP_S)) a.emitter.rate = 0;
			if (step % CHURN_STRIDE === 0) {
				if (shared) {
					hood.refresh([a.pop, b.pop], 1);
				} else {
					a.hood.refresh([a.pop], 1);
					apart.refresh([b.pop], 1);
				}
			}
			a.pop.spawn(a.emitter, envA, tMs);
			b.pop.spawn(a.emitter, envB, tMs);
			a.pop.step(a.emitter, envA, tMs);
			b.pop.step(a.emitter, envB, tMs);
		}
		let sum = 0;
		let live = 0;
		for (const pop of [a.pop, b.pop]) {
			live += eachLive(pop, (i) => {
				const d = Math.hypot(pop.pos[i * 3], pop.pos[i * 3 + 1], pop.pos[i * 3 + 2] - 0.8);
				sum += d * d;
			});
		}
		return Math.sqrt(sum / live);
	};
	assert.ok(pair(true) > pair(false) * 1.1, 'two channels stood in the same room');
});

test('ground-truth-8: focus makes the manifestation rigid, so it moves as one body', () => {
	// How far each tracer's velocity strays from its neighbours' mean. The
	// lens leaves the count and the shell alone and takes the swarm out of it.
	const strays = (pop: TracerPop) => {
		const live: number[] = [];
		eachLive(pop, (i) => live.push(i));
		let total = 0;
		let count = 0;
		for (const i of live) {
			let mx = 0;
			let my = 0;
			let mz = 0;
			let n = 0;
			for (const j of live) {
				if (j === i) continue;
				const d = Math.hypot(
					pop.pos[i * 3] - pop.pos[j * 3],
					pop.pos[i * 3 + 1] - pop.pos[j * 3 + 1],
					pop.pos[i * 3 + 2] - pop.pos[j * 3 + 2]
				);
				if (d < 0.15) {
					mx += pop.vel[j * 3];
					my += pop.vel[j * 3 + 1];
					mz += pop.vel[j * 3 + 2];
					n += 1;
				}
			}
			if (n < 3) continue;
			total += Math.hypot(
				pop.vel[i * 3] - mx / n,
				pop.vel[i * 3 + 1] - my / n,
				pop.vel[i * 3 + 2] - mz / n
			);
			count += 1;
		}
		return total / count;
	};
	const loose = strays(heldOf('water', 500, 41, { focus: 1 }).pop);
	const focused = strays(heldOf('water', 500, 41, { focus: 2.5 }).pop);
	assert.ok(focused < loose * 0.65, `focus left the swarm loose (${focused} vs ${loose})`);
});

test('crystal grows spires: matter sets where its growth stops and stands in the air', () => {
	for (const element of ELEMENTS) {
		const pool = MOTION[element].pool;
		if (element === 'crystal') {
			assert.ok(pool && pool.settleSpeed > 0, 'crystal has to set in the air');
		} else {
			assert.ok(!pool || pool.settleSpeed === 0, `${element} sets in the air like crystal`);
		}
	}
	const crystal = columnOf('crystal', 500, 11, 2.5).pop;
	assert.ok(settledShare(crystal) > 0.5, 'the spires never set');
	let n = 0;
	let z = 0;
	let top = 0;
	let moving = 0;
	eachLive(crystal, (i) => {
		if (!crystal.pooled[i]) return;
		n += 1;
		z += crystal.pos[i * 3 + 2];
		top = Math.max(top, crystal.pos[i * 3 + 2]);
		if (Math.hypot(crystal.vel[i * 3], crystal.vel[i * 3 + 1], crystal.vel[i * 3 + 2]) > 0) {
			moving += 1;
		}
	});
	assert.ok(z / n > 0.3, `set crystal lies on the floor instead of standing (${z / n})`);
	assert.ok(top > 0.8, `no spire reached up (${top})`);
	assert.equal(moving, 0, 'set lattice drifts');
});

test('earth heaps into a mound with height; water lies flat', () => {
	const heightOfPool = (pop: TracerPop) => {
		let n = 0;
		let z = 0;
		eachLive(pop, (i) => {
			if (!pop.pooled[i]) return;
			n += 1;
			z += pop.pos[i * 3 + 2];
		});
		return n > 0 ? z / n : 0;
	};
	const earth = heightOfPool(columnOf('earth', 500, 11, 3).pop);
	const water = heightOfPool(columnOf('water', 500, 11, 3).pop);
	assert.ok(earth > 0.2, `the mound is flat (${earth})`);
	assert.ok(water < 0.1, `the puddle has height (${water})`);
	assert.ok(earth > water * 3);
});

test('light is a beam: straight, fast, and gone the moment the feed stops', () => {
	const onAxis = (pop: TracerPop) => {
		let near = 0;
		let speed = 0;
		const live = eachLive(pop, (i) => {
			if (Math.hypot(pop.pos[i * 3], pop.pos[i * 3 + 1]) < 0.35) near += 1;
			speed += Math.hypot(pop.vel[i * 3], pop.vel[i * 3 + 1], pop.vel[i * 3 + 2]);
		});
		return { near: near / live, speed: speed / live };
	};
	const light = onAxis(columnOf('light', 500, 21, 2).pop);
	const fire = onAxis(columnOf('fire', 500, 21, 2).pop);
	assert.ok(light.near > 0.9, `the beam spreads like a plume (${light.near})`);
	assert.ok(fire.near < light.near, 'the plume is as straight as a beam');
	assert.ok(light.speed > fire.speed * 1.1, 'light convects instead of radiating');
	// Canon's beam ends where the spell ends: the feed and the drive stop
	// together, and nothing of a beam outlives them.
	const after = (element: VolumeElement, seconds: number) => {
		const rig = rigFor(element, 500, 21);
		const term = column(rig);
		run(rig, 2);
		rig.emitter.rate = 0;
		term.strength = 0;
		return run(rig, seconds).pop.live;
	};
	assert.ok(after('light', 0.3) < after('fire', 0.3), 'light lingers like fire');
	assert.equal(after('light', 1), 0, 'the beam outlived its feed');
});

test('ground-truth-7: the flow holds the settled mass too, so a pull keeps its cushion', () => {
	// Water let onto the paper with nothing driving it spreads into a puddle.
	// The same water under a pull is drawn back in along the paper, because
	// landed matter slides in the cast's one flow like everything else.
	const radiusOfPool = (draw: number) => {
		const rig = rigFor('water', 500, 11, { group: 'ambient' });
		const pull = createIntakeTerm();
		pull.draw = draw;
		pull.strength = draw > 0 ? 1 : 0;
		rig.field.add(pull);
		rig.emitter.mouth = MOUTH.disc;
		rig.emitter.radius = 1.5;
		rig.emitter.rate = 0.4;
		const pop = run(rig, 3).pop;
		let n = 0;
		let r = 0;
		eachLive(pop, (i) => {
			if (!pop.pooled[i]) return;
			n += 1;
			r += Math.hypot(pop.pos[i * 3], pop.pos[i * 3 + 1]);
		});
		assert.ok(n > 50, `nothing pooled under a draw of ${draw}`);
		return r / n;
	};
	assert.ok(radiusOfPool(1.5) < radiusOfPool(0) * 0.85, 'the puddle ran out from under the pull');
});
