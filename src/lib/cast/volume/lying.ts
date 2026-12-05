/**
 * @file What the stain and a lit page read of one population: where its
 * tracers stand, and how much of each is really drawn.
 *
 * The painter draws a tracer at its fade times its channel's deposit. A cell
 * may lay its whole channel thinner without touching a tracer, which is how a
 * woven band ends (R-22, R-23). So anything that asks how much matter is
 * there reads the same product, or it keeps seeing what is no longer shown.
 *
 * @example
 * const lying = substrate.channels.map(lyingOf);
 * shownMass(lying); // fade-weighted tracers, each at the thickness it is laid
 */

import type { VolumeChannel } from './channel.js';

/** One population as residue reads it: its places and how much of each shows. */
export interface Lying {
	readonly pos: Float32Array;
	readonly alive: Uint8Array;
	readonly fade: Float32Array;
	readonly capacity: number;
	/**
	 * 0..1, how thick its channel lays every tracer of it. A band its cell is
	 * laying thin is that much less there, whatever its tracers say.
	 */
	readonly laid: number;
}

/** A channel's population, read at whatever its cell lays it at this step. */
export function lyingOf(channel: VolumeChannel): Lying {
	const { tracers, emitter } = channel;
	return {
		pos: tracers.pos,
		alive: tracers.alive,
		fade: tracers.fade,
		capacity: tracers.capacity,
		get laid() {
			return emitter.deposit;
		}
	};
}

/** Fade-weighted tracers of these populations, each at the thickness it is laid. */
export function shownMass(populations: readonly Lying[]): number {
	let shown = 0;
	for (const { alive, fade, capacity, laid } of populations) {
		if (laid <= 0) continue;
		for (let i = 0; i < capacity; i += 1) {
			if (alive[i]) shown += fade[i] * laid;
		}
	}
	return shown;
}
