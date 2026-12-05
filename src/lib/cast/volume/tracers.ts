/**
 * @file One channel's tracer population: born from its emitter's mouth, moved
 * each fixed step by the matter laws in the cast's one flow, aged, faded. The
 * marching-cubes skin only watches these arrays. Nothing here draws, imports
 * three.js, or reads a clock.
 *
 * Seal space: x/y in the paper plane, z up off it, one unit = the ring radius.
 * The step is the stage's own 120Hz product clock, so fresh-to-t and
 * incremental stepping reach bit-identical arrays.
 *
 * A population owns its seats and its seeded stream and nothing about where
 * its matter goes. The flow, the neighbourhood and the aperture arrive as the
 * {@link MatterEnv} it shares with every other channel of its group.
 */

import { MOTION, type MotionSpec, type VolumeElement } from './elements.js';
import { HABIT, habitOffset, strandOf, type HabitSpec } from './habit.js';
import { heapGain, heapTop, placeIn } from './heap.js';
import { birthAt, type BirthSite, type Emitter } from './emitter.js';
import {
	ageRate,
	bodyKept,
	breakOff,
	breaksAt,
	breaksNow,
	crowd,
	fly,
	launch,
	slide,
	spentBy,
	touchDown,
	type Flight,
	type Parcel
} from './matter.js';
import { FROZEN, LANDED, type Crowded, type Neighbourhood } from './neighbourhood.js';
import { curl } from './noise.js';
import { onPage, PAGE_DROP, shownAt, type Page } from './page.js';
import type { ResidueSink } from './residue.js';
import { PathMemory, REWIND } from './rewind.js';
import { BOUNDS, CHURN_STRIDE, HEAP, RIGIDITY_PER_FOCUS, STEP_S, VOLUME } from './tuning.js';
import { Trail } from './trail.js';
import { mulberry32 } from '../rng.js';
import { ribbonPoint, ribbonNormal, type RibbonFlow } from './ribbon.js';
import type { Unrest } from './unrest.js';
import { currentPulse } from './flowRibbon.js';
import { blankSample, type FieldGroup, type FlowField } from '../field/field.js';
import type { ApertureShape } from '../field/aperture.js';
import type { Vec3 } from '../../types.js';

/** What a population shares with every other channel of its group. */
export interface MatterEnv {
	field: FlowField;
	group: FieldGroup;
	/** The group's neighbourhood. Absent for the medium, which is too thin to crowd. */
	hood: Neighbourhood | null;
	/** The part of the seal the layer emits through (R-09). */
	aperture: ApertureShape;
	/** The plan's lens factor, 1 with no convergence ink (R-13, ground truth section 8). */
	focus: number;
	/** How this cast's matter breaks a steady form. Absent for the medium, which only drifts. */
	unrest: Unrest | null;
	/** R-28. Whether this step is wound back. The substrate says, by the step count alone. */
	rewinding: boolean;
	/** R-38. How far the spell has let go of its matter, 0 until the release and 1 from its end. */
	letGo: number;
	/** R-38. How far through its afterglow the cast is, for the matter that goes with it. */
	spent: number;
	/** The paper under the cast. Past its edge there is no floor. */
	page: Page;
	/** R-39. What hears of matter burning out, coming down and breaking. Absent for what leaves nothing. */
	residue: ResidueSink | null;
}

/** Matter this young may not set: it has to leave the mouth first. */
const SETTLE_AFTER_S = 0.2;
/** Seconds of its age a birth takes to show, and the share of its life that may take at most. */
const SHOWS = { seconds: 0.25, ofLife: 0.35 } as const;
/** How fast the churn's noise scrolls, so a still body still boils. */
const CHURN_SCROLL = 0.7;
/** Share of the way a wake closes on its tracer each step. */
const WAKE_GAIN = 1 - Math.exp(-STEP_S / VOLUME.wakeS);
/** Share of the way a channel closes on the unrest its cell asks for each step. A third of a second, about. */
const RESTLESS_GAIN = 1 - Math.exp(-3 * STEP_S);

const site: BirthSite = { x: 0, y: 0, z: 0 };
const sample = blankSample();
const parcel: Parcel = { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0 };
const flight: Flight = {
	curlX: 0,
	curlY: 0,
	curlZ: 0,
	age: 0,
	weight: 1,
	churn: 1,
	shed: 0,
	bendX: 0,
	bendY: 0
};
const bend = { x: 0, y: 0 };
const offPath = { x: 0, y: 0, z: 0 };
/**
 * Births, as a share of its seats, by which a faceted row's growth is full.
 * Set lattice is never given back, so a channel that has filled its seats has
 * grown all it will.
 */
const GROWN_AFTER = 0.85;
const swirl = { x: 0, y: 0, z: 0 };
const ribbonTarget = { x: 0, y: 0, z: 0 };

/** How much of its age a tracer of this life takes to show. */
function showsOver(life: number): number {
	return Math.min(SHOWS.seconds, life * SHOWS.ofLife);
}

export class TracerPop implements Crowded {
	readonly pos: Float32Array;
	readonly vel: Float32Array;
	/**
	 * Where each tracer was a moment ago, following it along its own path. The
	 * skin smears matter back toward it, so a strand bends with a whirl where
	 * a smear along the velocity would fly off it on a tangent.
	 */
	readonly wake: Float32Array;
	/** The path each tracer took, which the painter's strokes follow. */
	readonly trail: Trail;
	/** R-28. The longer path a cast with repetition ink is wound back along. */
	readonly #memory: PathMemory | null;
	readonly alive: Uint8Array;
	readonly fade: Float32Array;
	/** How much of its life each tracer has left, 1 newborn to 0 spent. The painter's heat. */
	readonly youth: Float32Array;
	readonly pooled: Uint8Array;
	readonly capacity: number;
	readonly spec: MotionSpec;
	/** Where this population sits in its group's neighbourhood. The substrate assigns it. */
	hoodBase = 0;
	readonly #age: Float32Array;
	readonly #life: Float32Array;
	readonly #curl: Float32Array;
	readonly #ribbonCoords: Float32Array;
	readonly #seed: number;
	/** The shape this row gives a path, and how far each tracer has come along its own. */
	readonly #habit: HabitSpec | null;
	readonly #travelled: Float32Array;
	/** How far each tracer stands off its path by that habit this step. */
	readonly #stoodOff: Float32Array;
	#rng: () => number;
	/** The bearing a faceted row's habit is turned to. Fixed per cast. */
	#facetPhase = 0;
	#carry = 0;
	/** How much of its element's unrest this channel has taken up, 0..1. */
	#restless = 0;
	#live = 0;
	#born = 0;
	#pooledCount = 0;
	/** Live tracers lying on the paper. Set lattice is not among them. */
	#landed = 0;

	constructor(element: VolumeElement, capacity: number, seed: number, remembers = false) {
		this.spec = MOTION[element];
		this.capacity = capacity;
		this.#memory = remembers ? new PathMemory(capacity) : null;
		this.#seed = seed;
		this.#rng = mulberry32(seed);
		this.#facetPhase = this.#rng() * Math.PI * 2;
		this.pos = new Float32Array(capacity * 3);
		this.vel = new Float32Array(capacity * 3);
		this.wake = new Float32Array(capacity * 3);
		this.trail = new Trail(capacity);
		this.alive = new Uint8Array(capacity);
		this.fade = new Float32Array(capacity);
		this.youth = new Float32Array(capacity);
		this.pooled = new Uint8Array(capacity);
		this.#age = new Float32Array(capacity);
		this.#life = new Float32Array(capacity);
		this.#curl = new Float32Array(capacity * 3);
		this.#ribbonCoords = new Float32Array(capacity * 3);
		this.#habit = HABIT[element];
		this.#travelled = new Float32Array(this.#habit ? capacity : 0);
		this.#stoodOff = new Float32Array(this.#habit ? capacity * 3 : 0);
	}

	get live(): number {
		return this.#live;
	}

	get born(): number {
		return this.#born;
	}

	/** Live tracers settled, on the paper or set in the air. */
	get settled(): number {
		return this.#pooledCount;
	}

	/** The weave's material normal, read by its deposit in the shared skin. */
	surfaceNormal(index: number, ribbon: RibbonFlow, out: Vec3): void {
		if (ribbon.current && ribbon.current.attachment < 0.5) {
			out.x = out.y = out.z = 0;
			return;
		}
		ribbonNormal(ribbon, this.#ribbonCoords[index * 3], out);
	}

	reset(): void {
		this.alive.fill(0);
		this.pooled.fill(0);
		this.fade.fill(0);
		this.#curl.fill(0);
		this.trail.reset();
		this.#memory?.reset();
		this.#carry = 0;
		this.#restless = 0;
		this.#live = 0;
		this.#born = 0;
		this.#pooledCount = 0;
		this.#landed = 0;
		this.#rng = mulberry32(this.#seed);
		this.#facetPhase = this.#rng() * Math.PI * 2;
	}

	/** This step's births, launched with the flow they land in. */
	spawn(emitter: Emitter, env: MatterEnv, tMs: number): void {
		// Nothing is born into a moment that is being taken back.
		if (env.rewinding && this.#memory) return;
		const spec = this.spec;
		const rng = this.#rng;
		const tSec = tMs / 1000;
		this.#restless += (emitter.unrest - this.#restless) * RESTLESS_GAIN;
		// The mouth swells and slackens on its element's own beat.
		const unrest = env.unrest;
		const surge = unrest ? unrest.spec.surge * unrest.swell * this.#restless : 0;
		this.#carry +=
			spec.spawnPerSec * emitter.rate * (1 + 2.4 * emitter.punch) * (1 + surge) * STEP_S;
		let births = Math.floor(this.#carry);
		this.#carry -= births;
		const ribbon = emitter.ribbon;
		if (ribbon) {
			// A finite sample, supplied once on contact. Long casts never refill it.
			births =
				emitter.rate > 0 && this.#born === 0 ? Math.min(this.capacity, ribbon.materialCount) : 0;
		}
		const sampleCount = births;
		let cursor = 0;
		while (births-- > 0) {
			while (cursor < this.capacity && this.alive[cursor]) cursor += 1;
			// With every seat taken the feed draws on what has settled, down to
			// the share its row keeps. Matter in the air is never taken, so a
			// body thins before it pops.
			const i = cursor < this.capacity ? cursor : this.#reclaim();
			if (i < 0) break;
			birthAt(emitter, spec.mouth, env.aperture, rng, tSec, site);
			if (ribbon) {
				if (ribbon.current) {
					// Even material coverage prevents random clusters from turning a
					// continuous current into a string of beads.
					site.u = (i + 0.5) / sampleCount;
					ribbonPoint(ribbon, site.u, site.v!, site.w!, site);
				}
				this.#ribbonCoords[i * 3] = site.u!;
				this.#ribbonCoords[i * 3 + 1] = site.v!;
				this.#ribbonCoords[i * 3 + 2] = site.w!;
				this.vel[i * 3] = this.vel[i * 3 + 1] = this.vel[i * 3 + 2] = 0;
			} else {
				this.#launch(i, emitter, env, tSec);
			}
			this.alive[i] = 1;
			this.pooled[i] = 0;
			this.#life[i] = (spec.lifeLo + rng() * (spec.lifeHi - spec.lifeLo)) * emitter.lifeMul;
			this.#age[i] = emitter.shown * showsOver(this.#life[i]);
			this.pos[i * 3] = this.wake[i * 3] = site.x;
			this.pos[i * 3 + 1] = this.wake[i * 3 + 1] = site.y;
			this.pos[i * 3 + 2] = this.wake[i * 3 + 2] = site.z;
			this.trail.seed(i, site.x, site.y, site.z);
			this.#memory?.seed(i, site.x, site.y, site.z);
			this.fade[i] = 0;
			this.youth[i] = 1;
			this.#curl[i * 3] = this.#curl[i * 3 + 1] = this.#curl[i * 3 + 2] = 0;
			if (this.#habit) {
				this.#travelled[i] = 0;
				this.#stoodOff[i * 3] = this.#stoodOff[i * 3 + 1] = this.#stoodOff[i * 3 + 2] = 0;
			}
			env.hood?.forget(this.hoodBase + i);
			this.#born += 1;
		}
	}

	/**
	 * The seat of the landed tracer furthest through its life, or -1 when the
	 * settled mass is down to the share its row keeps. A standing form is a
	 * steady flow, so the puddle or the mound it leaves gives its oldest matter
	 * back to the mouth instead of choking it. Set lattice is never given
	 * back: growth that has stopped holds.
	 */
	#reclaim(): number {
		const pool = this.spec.pool;
		if (!pool || this.#landed <= pool.keeps * this.capacity) return -1;
		let oldest = -1;
		let spent = -1;
		for (let i = 0; i < this.capacity; i += 1) {
			if (this.pooled[i] !== LANDED || !this.alive[i]) continue;
			const t01 = this.#age[i] / this.#life[i];
			if (t01 > spent) {
				spent = t01;
				oldest = i;
			}
		}
		if (oldest >= 0) this.#landed -= 1;
		return oldest;
	}

	/** A birth's first velocity, thrown by the flow where it is born. */
	#launch(i: number, emitter: Emitter, env: MatterEnv, tSec: number): void {
		sample.x = site.x;
		sample.y = site.y;
		sample.z = site.z;
		env.field.sample(env.group, sample, tSec);
		launch(
			parcel,
			sample,
			this.spec,
			emitter,
			env.unrest,
			this.#restless,
			this.#facetPhase,
			Math.min(1, this.#born / (GROWN_AFTER * this.capacity)),
			this.#rng
		);
		this.vel[i * 3] = parcel.vx;
		this.vel[i * 3 + 1] = parcel.vy;
		this.vel[i * 3 + 2] = parcel.vz;
	}

	/** One fixed step of the matter laws, ageing and fading. */
	step(emitter: Emitter, env: MatterEnv, tMs: number): void {
		if (env.rewinding && this.#memory) {
			this.#unwind(this.#memory);
			return;
		}
		const spec = this.spec;
		const pool = spec.pool;
		const dt = STEP_S;
		const tSec = tMs / 1000;
		const strided = Math.round(tMs / (STEP_S * 1000)) % CHURN_STRIDE === 0;
		const impulse = CHURN_STRIDE * dt;
		const rigidity = RIGIDITY_PER_FOCUS * (Math.max(1, env.focus) - 1);
		const ribbon = emitter.ribbon;
		const hood = env.hood;
		flight.weight = emitter.weight;
		flight.churn = emitter.churn;
		flight.shed = env.letGo > 0 ? 1 : 0;
		flight.bendX = flight.bendY = 0;
		const unrest = env.unrest;
		const whipped = unrest !== null && unrest.spec.whip > 0 && this.#restless > 0;
		// R-38: nothing the spell made outlasts its afterglow.
		const staying = 1 - spentBy(env.spent);
		let live = 0;
		let pooledCount = 0;
		let landed = 0;
		for (let i = 0; i < this.capacity; i += 1) {
			if (!this.alive[i]) continue;
			parcel.x = this.pos[i * 3];
			parcel.y = this.pos[i * 3 + 1];
			parcel.z = this.pos[i * 3 + 2];
			parcel.vx = this.vel[i * 3];
			parcel.vy = this.vel[i * 3 + 1];
			parcel.vz = this.vel[i * 3 + 2];
			const life = this.#life[i];
			const t01 = Math.min(1, this.#age[i] / life);

			if (this.pooled[i] === FROZEN && pool!.shatter > 0 && env.letGo > breaksAt(placeIn(i))) {
				// R-38: lattice the spell has let go of breaks, piece by piece.
				// The flow is read here only to ask whether a grip still bears it.
				sample.x = parcel.x;
				sample.y = parcel.y;
				sample.z = parcel.z;
				env.field.sample(env.group, sample, tSec);
				if (breaksNow(env.letGo, placeIn(i), sample.grip)) {
					breakOff(parcel, pool!.shatter, this.#rng);
					this.pooled[i] = 0;
					env.residue?.broke(parcel.x, parcel.y, parcel.z);
				}
			}
			if (this.pooled[i] === FROZEN) {
				// Lattice. Nothing moves it and no grip keeps it: it stands until
				// the spell lets go of it.
				parcel.vx = parcel.vy = parcel.vz = 0;
				sample.keep = 0;
				sample.spend = 0;
			} else {
				sample.x = parcel.x;
				sample.y = parcel.y;
				// Landed matter lies on the paper however high its heap draws it,
				// so the flow it answers is the paper's. Read at its own top, a
				// push would fade as the heap rose and level every tooth.
				sample.z = this.pooled[i] ? pool!.floorZ : parcel.z;
				env.field.sample(env.group, sample, tSec);
				if (this.pooled[i]) {
					if (slide(parcel, sample, spec, pool!, dt)) this.pooled[i] = 0;
				} else {
					if (strided) this.#churnAt(i, sample.grain, tSec);
					flight.curlX = this.#curl[i * 3];
					flight.curlY = this.#curl[i * 3 + 1];
					flight.curlZ = this.#curl[i * 3 + 2];
					// An imagined current stays hot for as long as it flows.
					flight.age = ribbon?.current ? 0 : t01;
					if (whipped) {
						unrest.bend(parcel.z, bend);
						flight.bendX = bend.x * this.#restless;
						flight.bendY = bend.y * this.#restless;
					}
					fly(parcel, sample, spec, flight, dt);
					if (strided && hood) {
						crowd(parcel, hood, this.hoodBase + i, spec, rigidity, impulse, 1 - sample.loose);
					}
				}
			}

			if (ribbon) this.#followRibbon(i, ribbon, dt);

			let nx = parcel.x + parcel.vx * dt;
			let ny = parcel.y + parcel.vy * dt;
			let nz = parcel.z + parcel.vz * dt;
			if (this.#habit && !this.pooled[i] && !ribbon) {
				this.#standOff(i, this.#habit, tSec);
				nx += offPath.x;
				ny += offPath.y;
				nz += offPath.z;
			}

			// The paper is the only floor. Past its edge, and once under it, there is none.
			if (parcel.z < 0 || !onPage(env.page, nx, ny)) {
				if (this.pooled[i] === LANDED) this.pooled[i] = 0;
			} else if (!this.pooled[i]) {
				if (pool && nz <= pool.floorZ && parcel.vz < 0) {
					// The floor, for the rows whose matter stays: bounce or splash,
					// then settle into the pool or the mound.
					nz = pool.floorZ;
					env.residue?.landed(nx, ny, -parcel.vz, sample.ux, sample.uy);
					if (touchDown(parcel, pool, this.#rng)) this.pooled[i] = LANDED;
				} else if (nz < BOUNDS.floor) {
					nz = BOUNDS.floor;
					if (parcel.vz < 0) parcel.vz = 0;
				}
			}
			// Where growth stops it sets: matter slower than its row's settle
			// speed, once clear of the mouth, is lattice from here on.
			if (
				pool &&
				!this.pooled[i] &&
				pool.settleSpeed > 0 &&
				env.letGo <= 0 &&
				!ribbon &&
				this.#age[i] > SETTLE_AFTER_S &&
				parcel.vx * parcel.vx + parcel.vy * parcel.vy + parcel.vz * parcel.vz <
					pool.settleSpeed * pool.settleSpeed
			) {
				this.pooled[i] = FROZEN;
				parcel.vx = parcel.vy = parcel.vz = 0;
			}
			// The heap: a landed tracer stands its row's thickness above the
			// floor where the settled crowd is dense, and taller where the spell
			// pushes up through it. It closes on that height on the churn stride,
			// like everything else the neighbourhood has a say in.
			if (strided && this.pooled[i] === LANDED && pool!.heap > 0 && hood) {
				const dense = Math.min(1, hood.crowd[this.hoodBase + i] / HEAP.crowd);
				const push = sample.uz * sample.hold;
				nz += (heapTop(pool!, dense, push, i, nx, ny, this.#facetPhase) - nz) * heapGain(impulse);
			}

			const ageing = this.pooled[i]
				? (pool!.ageRate + pool!.drainAgeRate * emitter.drain) * (1 - sample.keep) + sample.spend
				: ageRate(spec, sample);
			this.#age[i] += dt * (ribbon ? 1 : emitter.burn * ageing);

			const dead =
				(!ribbon && (this.#age[i] >= life || staying <= 0)) ||
				Math.hypot(nx, ny) > BOUNDS.radius ||
				nz > BOUNDS.top ||
				nz < -PAGE_DROP;
			if (dead) {
				if (!this.pooled[i] && this.#age[i] >= life) {
					env.residue?.spent(nx, ny, nz, parcel.vx, parcel.vy, parcel.vz);
				}
				this.alive[i] = 0;
				this.pooled[i] = 0;
				this.fade[i] = 0;
				continue;
			}
			this.pos[i * 3] = nx;
			this.pos[i * 3 + 1] = ny;
			this.pos[i * 3 + 2] = nz;
			this.wake[i * 3] += (nx - this.wake[i * 3]) * WAKE_GAIN;
			this.wake[i * 3 + 1] += (ny - this.wake[i * 3 + 1]) * WAKE_GAIN;
			this.wake[i * 3 + 2] += (nz - this.wake[i * 3 + 2]) * WAKE_GAIN;
			this.vel[i * 3] = parcel.vx;
			this.vel[i * 3 + 1] = parcel.vy;
			this.vel[i * 3 + 2] = parcel.vz;
			this.fade[i] = this.#fadeOf(i, t01, life, ribbon) * shownAt(nz) * (ribbon ? 1 : staying);
			// An imagined current neither ages nor burns out. Each of its tracers
			// keeps a heat of its own, so the painter has something to shade.
			this.youth[i] = ribbon ? 0.3 + 0.6 * placeIn(i) : 1 - t01;
			live += 1;
			if (this.pooled[i]) pooledCount += 1;
			if (this.pooled[i] === LANDED) landed += 1;
		}
		this.trail.advance(this.pos, this.alive);
		this.#memory?.record(this.pos, this.alive);
		this.#live = live;
		this.#pooledCount = pooledCount;
		this.#landed = landed;
	}

	/**
	 * One step of R-28's rewind. Every tracer goes back along the path it
	 * took and grows younger as it goes, and what had come to rest is in
	 * flight again.
	 */
	#unwind(memory: PathMemory): void {
		if (!memory.unwind(this.pos, this.vel, this.alive)) return;
		for (let i = 0; i < this.capacity; i += 1) {
			if (!this.alive[i]) continue;
			this.pooled[i] = 0;
			this.#age[i] = Math.max(0, this.#age[i] - REWIND.youth * STEP_S);
			this.youth[i] = 1 - Math.min(1, this.#age[i] / this.#life[i]);
			for (let axis = 0; axis < 3; axis += 1) {
				const at = i * 3 + axis;
				this.wake[at] += (this.pos[at] - this.wake[at]) * WAKE_GAIN;
			}
		}
		this.trail.advance(this.pos, this.alive);
		this.#pooledCount = 0;
		this.#landed = 0;
	}

	/**
	 * How much further off its path seat `i` stands this step than last, by its
	 * row's habit, into `offPath`. Only the part across its motion counts: a
	 * habit bends a path and never hurries matter along it. A channel shows as
	 * much of it as it shows of its unrest, so a strike stays one clean event.
	 * A coherent form quiets it the way it quiets the churn, or a snaking rope
	 * would step off the wall of the whirl that carries it and fall.
	 */
	#standOff(i: number, habit: HabitSpec, tSec: number): void {
		const speed = Math.hypot(parcel.vx, parcel.vy, parcel.vz);
		this.#travelled[i] += speed * STEP_S;
		habitOffset(habit, strandOf(i, habit), this.#travelled[i], tSec, this.#seed, offPath);
		if (speed > 1e-3) {
			const along =
				(offPath.x * parcel.vx + offPath.y * parcel.vy + offPath.z * parcel.vz) / (speed * speed);
			offPath.x -= along * parcel.vx;
			offPath.y -= along * parcel.vy;
			offPath.z -= along * parcel.vz;
		}
		const stood = this.#stoodOff;
		const shown = this.#restless * (1 - sample.calm);
		const x = offPath.x * shown;
		const y = offPath.y * shown;
		const z = offPath.z * shown;
		offPath.x = x - stood[i * 3];
		offPath.y = y - stood[i * 3 + 1];
		offPath.z = z - stood[i * 3 + 2];
		stood[i * 3] = x;
		stood[i * 3 + 1] = y;
		stood[i * 3 + 2] = z;
	}

	/** Refreshes one tracer's churn from the curl noise where it stands. */
	#churnAt(i: number, grain: number, tSec: number): void {
		const scale = this.spec.turbScale * grain;
		curl(parcel.x * scale, parcel.y * scale, parcel.z * scale - tSec * CHURN_SCROLL, swirl);
		this.#curl[i * 3] = swirl.x;
		this.#curl[i * 3 + 1] = swirl.y;
		this.#curl[i * 3 + 2] = swirl.z;
	}

	/**
	 * The demonstration pulls material coordinates of a single solid. Solids
	 * stay attached, and imagined currents give way to their medium on release.
	 */
	#followRibbon(i: number, ribbon: RibbonFlow, dt: number): void {
		const coords = this.#ribbonCoords;
		ribbonPoint(ribbon, coords[i * 3], coords[i * 3 + 1], coords[i * 3 + 2], ribbonTarget);
		const attachment = ribbon.current?.attachment ?? 1;
		if (attachment <= 0) return;
		const tx = (ribbonTarget.x - parcel.x) / dt;
		const ty = (ribbonTarget.y - parcel.y) / dt;
		const tz = (ribbonTarget.z - parcel.z) / dt;
		parcel.vx += (tx - parcel.vx) * attachment;
		parcel.vy += (ty - parcel.vy) * attachment;
		parcel.vz += (tz - parcel.vz) * attachment;
		this.pooled[i] = 0;
	}

	/** How much of a tracer's body shows this step. */
	#fadeOf(i: number, t01: number, life: number, ribbon: RibbonFlow | undefined): number {
		if (ribbon) {
			const shown = Math.min(this.#age[i] / 0.12, 1);
			const current = ribbon.current;
			return current
				? shown * (1 - current.pulse * 0.5 * (1 - currentPulse(current, this.#ribbonCoords[i * 3])))
				: shown;
		}
		// The ramp-in is capped by the tracer's own life, or a short-fused strike
		// parcel would spend its whole life under the chip cutoff and the strike
		// would render as a pile of separate grid-sized chips.
		const shown = Math.min(this.#age[i] / showsOver(life), 1) * (1 - t01);
		// Where the spell lets go a melting row thins to nothing, steeply, so a
		// crown never freezes into stray grid-sized chips.
		return this.pooled[i] ? shown : shown * bodyKept(this.spec, sample.fed);
	}
}
