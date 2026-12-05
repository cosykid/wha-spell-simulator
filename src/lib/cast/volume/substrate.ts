/**
 * @file The substrate every cell performs on.
 *
 * A cell owns no geometry and no tracer loop. It authors two things: a term
 * in the cast's one {@link FlowField}, and the emitter of the channel it is
 * handed a seat at (`channel.ts`). The substrate then moves every tracer of
 * every channel in that one flow, once per step, under the cast's one element
 * row. The painter (the GPU half, under `volumeStage.ts`) only watches the
 * arrays.
 *
 * This half is pure CPU and pure arithmetic: no three.js, no context, no
 * clock. The golden tier performs a whole cast through it in plain Node.
 *
 * @example
 * const substrate = new VolumeSubstrate(tracks, key, signature);
 * substrate.field.add(term);
 * substrate.channels[0].emitter.rate = 0.8;
 * substrate.step(tMs);
 */

import { groundMass, massCaught } from './census.js';
import { VolumeChannel } from './channel.js';
import { volumeElementFor, MOTION, SKIN, type VolumeElement } from './elements.js';
import { lyingOf, shownMass, type Lying } from './lying.js';
import { Neighbourhood } from './neighbourhood.js';
import { allocateSeats } from './pool.js';
import type { MatterEnv, TracerPop } from './tracers.js';
import { CHURN_STRIDE, STEP_S } from './tuning.js';
import { Unrest } from './unrest.js';
import { OPEN_DISC, shapeAperture, type ApertureShape } from '../field/aperture.js';
import { FlowField, type FieldGroup } from '../field/field.js';
import { OPEN_PAGE, type Page } from './page.js';
import { Residue } from './residue.js';
import { isRewinding } from './rewind.js';
import { hashSeed } from '../rng.js';
import type { Aperture, ElementId, ScoreTrack, Vec3 } from '../../types.js';

/**
 * What a cast paints from: the sigil that was drawn, the element behind it,
 * and what the seal as a whole does to everything it emits. `focus` is R-13's
 * lens as the plan resolved it (1 with no convergence ink), and the aperture
 * and exhaust are R-09's valve.
 */
export interface VolumeKey {
	sigil: string | null;
	element: ElementId | null;
	focus?: number;
	/** R-28's repetition ink as the plan resolved it. Zero or absent rewinds nothing. */
	echo?: number;
	/** The paper the seal was drawn on. Absent, the page has no edge. */
	page?: Page;
	aperture?: Aperture;
	exhaust?: Vec3;
}

/** Fade-weighted tracers at which a cast's own matter counts as fully present. */
const PRESENCE_FULL = 220;

/** A group's shared neighbourhood and the populations that crowd in it. */
interface Crowd {
	hood: Neighbourhood;
	members: TracerPop[];
}

/**
 * The populations that crowd each other, one neighbourhood per group. The
 * spell's own matter is one body whichever track emitted it, what a pull
 * gathers is another, and the medium is too thin to crowd at all.
 */
function crowdsOf(channels: readonly VolumeChannel[]): Crowd[] {
	const byGroup = new Map<FieldGroup, TracerPop[]>();
	for (const channel of channels) {
		if (channel.kind === 'shimmer') continue;
		const members = byGroup.get(channel.group) ?? [];
		channel.tracers.hoodBase = members.reduce((sum, member) => sum + member.capacity, 0);
		members.push(channel.tracers);
		byGroup.set(channel.group, members);
	}
	return [...byGroup.values()].map((members) => ({
		hood: new Neighbourhood(members.reduce((sum, member) => sum + member.capacity, 0)),
		members
	}));
}

/** The shared tracer machine, one per cast, resolved to one element row. */
export class VolumeSubstrate {
	readonly channels: VolumeChannel[];
	/** The one row this cast moves and paints with (sigil, else element, else inert). */
	readonly element: VolumeElement;
	/** The cast's one flow. Every cell adds its term here. */
	readonly field = new FlowField();
	/** The part of the seal the layer emits through, and the way it exhausts (R-09). */
	readonly aperture: ApertureShape;
	readonly focus: number;
	/** R-28's repetition ink. Above zero the cast's own matter is wound back, again and again. */
	readonly echo: number;
	/** How this cast's own matter breaks a steady form, shared by every channel of it. */
	readonly unrest: Unrest;
	/** R-39. What this cast's matter leaves on the paper and in the air. */
	readonly residue: Residue;
	readonly #envs: MatterEnv[];
	/** The populations whose matter leaves residue: the spell's own, and never the medium. */
	readonly #leaving: TracerPop[];
	/** The same populations as the stain and the lit page read them. */
	readonly #lying: Lying[];
	#spent = 0;
	readonly #crowds: Crowd[];

	constructor(tracks: readonly ScoreTrack[], key: VolumeKey, signature: string) {
		this.element = volumeElementFor(key.sigil, key.element);
		this.focus = Math.max(1, key.focus ?? 1);
		this.echo = Math.max(0, key.echo ?? 0);
		this.aperture = key.aperture
			? shapeAperture(key.aperture, key.exhaust ?? { x: 0, y: 0, z: 0 })
			: OPEN_DISC;
		this.unrest = new Unrest(this.element, hashSeed(`${signature}:unrest`));
		this.residue = new Residue(this.element, hashSeed(`${signature}:residue`));
		const seats = allocateSeats(tracks);
		this.channels = tracks.map(
			(track, index) =>
				new VolumeChannel(
					track.kind,
					this.element,
					seats[index],
					// One stream per channel, seeded beside its cell's, so a population
					// and the cell feeding it can never disagree about which cast this is.
					hashSeed(`${signature}:tracers:${index}`),
					this.echo
				)
		);
		this.#crowds = crowdsOf(this.channels);
		const own = this.channels.filter(
			(channel) => channel.group === 'own' && channel.kind !== 'shimmer'
		);
		this.#leaving = own.map((channel) => channel.tracers);
		this.#lying = own.map(lyingOf);
		this.#envs = this.channels.map((channel) => ({
			field: this.field,
			group: channel.group,
			hood: this.#crowds.find((crowd) => crowd.members.includes(channel.tracers))?.hood ?? null,
			// Foreign matter is never masked (section 5), so only the spell's own
			// births land inside the aperture.
			aperture: channel.group === 'own' ? this.aperture : OPEN_DISC,
			focus: this.focus,
			unrest: channel.group === 'own' ? this.unrest : null,
			rewinding: false,
			letGo: 0,
			spent: 0,
			page: key.page ?? OPEN_PAGE,
			residue: this.#leaving.includes(channel.tracers) ? this.residue : null
		}));
	}

	/** The element's own physics row, for the GPU half's per-cast setup. */
	get motion() {
		return MOTION[this.element];
	}

	/** The element's field-shaping row, read by the skin every repolygonize. */
	get skin() {
		return SKIN[this.element];
	}

	/**
	 * One fixed step of the whole cast: every channel's births, then every
	 * tracer moved in the one flow its cells have just written. `letGo` is how
	 * far the spell has let go of its matter, 0..1 (R-38), and `spent` how far
	 * through its afterglow the cast is.
	 */
	step(tMs: number, letGo = 0, spent = 0): void {
		this.#spent = spent;
		this.unrest.at(tMs / 1000);
		const step = Math.round(tMs / (STEP_S * 1000));
		const rewinding = isRewinding(this.echo, step);
		this.channels.forEach((channel, index) => {
			const env = this.#envs[index];
			env.rewinding = rewinding;
			// The spell lets go of its own matter, and that matter goes with it.
			// The medium is the world's (R-10).
			const own = this.#leaving.includes(channel.tracers);
			env.letGo = own ? letGo : 0;
			env.spent = own ? spent : 0;
		});
		if (step % CHURN_STRIDE === 0) {
			for (const crowd of this.#crowds) {
				crowd.hood.refresh(crowd.members, this.focus);
			}
		}
		this.channels.forEach((channel, index) => {
			channel.tracers.spawn(channel.emitter, this.#envs[index], tMs);
			channel.tracers.step(channel.emitter, this.#envs[index], tMs);
		});
		this.residue.step(this.#lying, step);
	}

	/**
	 * How much of the spell's own matter is showing, 0..1, for a row that
	 * lights the page it stands on.
	 */
	presence(): number {
		return Math.min(1, shownMass(this.#lying) / PRESENCE_FULL);
	}

	/**
	 * Fade-weighted tracers of one group that a grip of this shell has caught.
	 * R-20's fill is a claim about a population, so the cell that holds reads
	 * it here.
	 */
	massCaught(
		group: FieldGroup,
		x: number,
		y: number,
		z: number,
		radius: number,
		catchSpeed: number
	): number {
		let mass = 0;
		for (const channel of this.channels) {
			if (channel.group === group && channel.kind !== 'shimmer') {
				mass += massCaught(channel.tracers, x, y, z, radius, catchSpeed);
			}
		}
		return mass;
	}

	/**
	 * Live mass on or near the paper across every channel, fade-weighted. The
	 * ground wash's gauge: it grows as matter lands and dies with the cast.
	 */
	groundMass(): number {
		let mass = 0;
		for (const channel of this.channels) {
			mass += groundMass(channel.tracers);
		}
		return mass;
	}

	/**
	 * The vertical band the visible mass actually occupies, for the skin's heat
	 * axis. Measured on the tracers rather than declared, so a held ball is hot
	 * at its own base and spent at its own crown wherever it hovers, and a
	 * column keeps the paper-to-reach axis it had.
	 */
	heatBand(out: { lo: number; hi: number }): void {
		let lo = Infinity;
		let hi = -Infinity;
		for (const channel of this.channels) {
			if (channel.kind === 'shimmer' || channel.emitter.deposit <= 0) continue;
			const { pos, alive, fade, capacity } = channel.tracers;
			for (let i = 0; i < capacity; i += 1) {
				if (!alive[i] || fade[i] < 0.15) continue;
				const z = pos[i * 3 + 2];
				if (z < lo) lo = z;
				if (z > hi) hi = z;
			}
		}
		if (!Number.isFinite(lo)) {
			out.lo = 0;
			out.hi = 1;
			return;
		}
		out.lo = lo;
		// A floor on the span, or a thin plate of mass would posterize violently.
		out.hi = Math.max(hi, out.lo + 0.5);
	}

	/**
	 * How far through its afterglow the cast is, 0..1. What it left on the
	 * paper and in the air goes with it. A channel's own `drain` cannot say:
	 * the strike's burst drains from the body on.
	 */
	get spent(): number {
		return this.#spent;
	}

	/** The strongest drain any channel declares, for drying the wash out. */
	drain(): number {
		let drain = 0;
		for (const channel of this.channels) {
			if (channel.emitter.drain > drain) drain = channel.emitter.drain;
		}
		return drain;
	}

	reset(): void {
		for (const channel of this.channels) {
			channel.reset();
		}
		for (const crowd of this.#crowds) {
			crowd.hood.clear();
		}
		this.residue.reset();
		this.#spent = 0;
	}
}
