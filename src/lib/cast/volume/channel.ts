/**
 * @file A channel: one track's seat at the substrate. The emitter its cell
 * writes, the tracer population born from it, and the few facts about its
 * element a cell may read without naming a row.
 *
 * @example
 * channel.emitter.rate = 0.8;
 * channel.read(reading);
 */

import { measure, type TracerReading } from './census.js';
import { blankEmitter, type Emitter } from './emitter.js';
import { TracerPop } from './tracers.js';
import type { VolumeElement } from './elements.js';
import type { FieldGroup } from '../field/field.js';
import type { PlayedKind } from '../../types.js';

/**
 * Which matter a track's tracers are (ground truth section 7). The medium and
 * what a pull draws in are the world's. Everything else is the spell's own,
 * and the two never feel each other's flow.
 */
const GROUP: Record<PlayedKind, FieldGroup> = {
	shimmer: 'ambient',
	intake: 'ambient',
	burst: 'own',
	jet: 'own',
	fan: 'own',
	vortex: 'own',
	hold: 'own',
	weave: 'own',
	cloud: 'own',
	gather: 'own',
	float: 'own',
	crumble: 'own',
	volley: 'own',
	wave: 'own',
	spray: 'own',
	lance: 'own',
	// R-35: a pull's whirlpool is the world's matter, as the intake's is.
	whirlpool: 'ambient',
	orbit: 'own'
};

/**
 * One track's seat at the substrate: the emitter its cell writes and the
 * tracer population born from it. Nothing else in the cast may write either.
 */
export class VolumeChannel {
	readonly emitter: Emitter = blankEmitter();
	readonly tracers: TracerPop;
	/** Which track this seat belongs to, so the medium can be told from the spell's own matter. */
	readonly kind: PlayedKind;
	readonly group: FieldGroup;

	constructor(kind: PlayedKind, element: VolumeElement, capacity: number, seed: number, echo = 0) {
		this.kind = kind;
		this.group = GROUP[kind];
		// R-28 rewinds what the seal emits. The world's own matter keeps its time.
		this.tracers = new TracerPop(element, capacity, seed, echo > 0 && this.group === 'own');
	}

	/**
	 * What purchase a levitation pair gets on what this channel emits, 1 held
	 * to 0 streaming through (ground truth section 6). The one per-element
	 * fact a hold cell reads, and it reads it here rather than naming a row.
	 */
	get grip(): number {
		return this.tracers.spec.grip;
	}

	/**
	 * The share of a footprint this row's mouth takes. A cell whose mouth has to
	 * fill a set breadth, the way a cloud's does, divides by it instead of
	 * naming a row.
	 */
	get mouth(): number {
		return this.tracers.spec.mouth;
	}

	/**
	 * How hard this row leaves a mouth, as a share of the flow's speed there.
	 * A cell that has to throw every row equally far divides its throw by it
	 * instead of naming a row.
	 */
	get launch(): number {
		const { launchLo, launchHi, haste } = this.tracers.spec;
		return 0.5 * (launchLo + launchHi) * haste;
	}

	/** Tracer seats this channel owns. Fixed for the life of the cast. */
	get parcels(): number {
		return this.tracers.capacity;
	}

	get live(): number {
		return this.tracers.live;
	}

	get born(): number {
		return this.tracers.born;
	}

	/** Where this channel's mass stands, for the golden tier and the probes. */
	read(out: TracerReading): void {
		measure(this.tracers, out);
	}

	/** Drops everything in flight and closes the mouth. */
	reset(): void {
		this.tracers.reset();
		this.emitter.rate = 0;
		this.emitter.punch = 0;
	}
}
