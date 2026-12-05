/**
 * @file The smallest cast a substrate law can be shown on: one tracer
 * population, the flow it moves in and the mouth it is born from, stepped the
 * way `VolumeSubstrate.step` steps a channel.
 *
 * A helper, not a suite: the runner glob only picks up `*.test.ts`.
 *
 * @example
 * const { pop } = columnOf('water', 500, 11, 5);
 * settledShare(pop);
 */

import type { VolumeElement } from '../src/lib/cast/volume/elements.js';
import { OPEN_DISC } from '../src/lib/cast/field/aperture.js';
import { FlowField, type FieldGroup } from '../src/lib/cast/field/field.js';
import { createHoldTerm, type HoldTerm } from '../src/lib/cast/field/hold.js';
import { createJetTerm, type JetTerm } from '../src/lib/cast/field/jet.js';
import { blankEmitter, MOUTH, type Emitter } from '../src/lib/cast/volume/emitter.js';
import { Neighbourhood } from '../src/lib/cast/volume/neighbourhood.js';
import { OPEN_PAGE, type Page } from '../src/lib/cast/volume/page.js';
import { TracerPop, type MatterEnv } from '../src/lib/cast/volume/tracers.js';
import { CHURN_STRIDE, STEP_S } from '../src/lib/cast/volume/tuning.js';
import type { Unrest } from '../src/lib/cast/volume/unrest.js';

/** The smallest cast: one population, the flow it moves in and the mouth it is born from. */
export interface Rig {
	pop: TracerPop;
	field: FlowField;
	emitter: Emitter;
	env: MatterEnv;
	hood: Neighbourhood;
	steps: number;
}

export function rigFor(
	element: VolumeElement,
	capacity: number,
	seed: number,
	options: { focus?: number; group?: FieldGroup; unrest?: Unrest; page?: Page } = {}
): Rig {
	const field = new FlowField();
	const hood = new Neighbourhood(capacity);
	return {
		pop: new TracerPop(element, capacity, seed),
		field,
		emitter: blankEmitter(),
		hood,
		steps: 0,
		env: {
			field,
			group: options.group ?? 'own',
			hood,
			aperture: OPEN_DISC,
			focus: options.focus ?? 1,
			unrest: options.unrest ?? null,
			rewinding: false,
			letGo: 0,
			spent: 0,
			residue: null,
			page: options.page ?? OPEN_PAGE
		}
	};
}

/** Advances a rig by `seconds`, the way the substrate steps a channel. */
export function run(rig: Rig, seconds: number): Rig {
	const steps = Math.round(seconds / STEP_S);
	for (let s = 0; s < steps; s += 1) {
		rig.steps += 1;
		const tMs = rig.steps * STEP_S * 1000;
		if (rig.steps % CHURN_STRIDE === 0) rig.hood.refresh([rig.pop], rig.env.focus);
		rig.env.unrest?.at(tMs / 1000);
		rig.pop.spawn(rig.emitter, rig.env, tMs);
		rig.pop.step(rig.emitter, rig.env, tMs);
	}
	return rig;
}

/** A column at full feed, the reference manifestation: a tube of drive over a disc mouth. */
export function column(rig: Rig): JetTerm {
	const term = createJetTerm();
	term.speed = 1.9;
	term.footprint = 0.45;
	term.reach = 1.6;
	term.strength = 1;
	rig.field.add(term);
	rig.emitter.mouth = MOUTH.disc;
	rig.emitter.radius = 0.45;
	rig.emitter.rate = 0.8;
	rig.emitter.throw = 1.35;
	return term;
}

/** A column of one element, fed for `seconds`. */
export function columnOf(
	element: VolumeElement,
	capacity: number,
	seed: number,
	seconds: number
): Rig {
	const rig = rigFor(element, capacity, seed);
	column(rig);
	return run(rig, seconds);
}

/** A levitation pair over the seal, fed from the seal's own disc (section 6). */
export function grip(rig: Rig, radius = 0.4): HoldTerm {
	const term = createHoldTerm();
	term.atZ = 0.8;
	term.radius = radius;
	term.pull = 1.7;
	term.wash = 1.7;
	term.purchase = rig.pop.spec.grip;
	term.strength = 1;
	rig.field.add(term);
	rig.emitter.mouth = MOUTH.disc;
	rig.emitter.radius = Math.max(0.1, radius * 0.55);
	rig.emitter.rate = 0.6;
	rig.emitter.throw = 0.5 + 0.5 * (1 - term.purchase);
	rig.emitter.lifeMul = 1.7;
	return term;
}

/** A held population: fed for a second, then left to gather for the rest. */
export function heldOf(
	element: VolumeElement,
	capacity: number,
	seed: number,
	options: { radius?: number; focus?: number; seconds?: number } = {}
): Rig {
	const rig = rigFor(element, capacity, seed, { focus: options.focus });
	grip(rig, options.radius);
	run(rig, 1);
	rig.emitter.rate = 0;
	return run(rig, (options.seconds ?? 2.5) - 1);
}

/** Visits every live tracer of a population. */
export function eachLive(pop: TracerPop, visit: (i: number) => void): number {
	let live = 0;
	for (let i = 0; i < pop.capacity; i += 1) {
		if (!pop.alive[i]) continue;
		live += 1;
		visit(i);
	}
	return live;
}

/** Share of a population's live tracers that have settled. */
export function settledShare(pop: TracerPop): number {
	return pop.live > 0 ? pop.settled / pop.live : 0;
}
