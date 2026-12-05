/**
 * @file What a tracer population measures out to: where its mass stands, how
 * it moves, and the digest a cast baseline quantizes it into. What a cast
 * has left behind it (R-39) is quantized here too.
 *
 * These read the arrays and write nothing, so a probe or a gauge asks about
 * what the matter did rather than about what a cell meant it to do.
 */

import { smooth01 } from './noise.js';
import { WASH_GAUGE } from './tuning.js';
import { VEIL } from './veil.js';
import type { Crowded } from './neighbourhood.js';
import type { Residue } from './residue.js';

/** Fade below which a tracer is too faint to count as part of a form. */
const VISIBLE = 0.15;

/** What a channel's mass measures out to. */
export interface TracerReading {
	/** The fade-weighted centre of the live tracers. */
	x: number;
	y: number;
	z: number;
	/** Farthest a live tracer stands from the seal origin. */
	reach: number;
	/** Mean speed of the live tracers, seal units per second. */
	speed: number;
	/** How high the visible mass stands above the paper. */
	crest: number;
	/** The fade-weighted mean distance of the mass from the seal axis. */
	girth: number;
	/**
	 * The fade-weighted mean turn about the seal axis, seal units squared per
	 * second. Its sign is the way the mass is going round.
	 */
	turn: number;
}

export function blankReading(): TracerReading {
	return { x: 0, y: 0, z: 0, reach: 0, speed: 0, crest: 0, girth: 0, turn: 0 };
}

/** Where this population's mass stands and how it moves, fade-weighted. */
export function measure(pop: Crowded, out: TracerReading): void {
	const { pos, vel, alive, fade } = pop;
	let mass = 0;
	let cx = 0;
	let cy = 0;
	let cz = 0;
	let girth = 0;
	let turn = 0;
	let reach = 0;
	let crest = 0;
	let speed = 0;
	let count = 0;
	for (let i = 0; i < pop.capacity; i += 1) {
		if (!alive[i]) continue;
		const w = fade[i];
		const x = pos[i * 3];
		const y = pos[i * 3 + 1];
		const z = pos[i * 3 + 2];
		mass += w;
		cx += x * w;
		cy += y * w;
		cz += z * w;
		girth += Math.hypot(x, y) * w;
		turn += (x * vel[i * 3 + 1] - y * vel[i * 3]) * w;
		reach = Math.max(reach, Math.hypot(x, y, z));
		if (w >= VISIBLE && z > crest) crest = z;
		speed += Math.hypot(vel[i * 3], vel[i * 3 + 1], vel[i * 3 + 2]);
		count += 1;
	}
	const share = mass > 1e-6 ? 1 / mass : 0;
	out.x = cx * share;
	out.y = cy * share;
	out.z = cz * share;
	out.girth = girth * share;
	out.turn = turn * share;
	out.reach = reach;
	out.crest = crest;
	out.speed = count > 0 ? speed / count : 0;
}

/** Live tracers on or near the paper, fade-weighted. The ground wash's gauge. */
export function groundMass(pop: Crowded): number {
	let mass = 0;
	for (let i = 0; i < pop.capacity; i += 1) {
		if (!pop.alive[i]) continue;
		if (pop.pooled[i]) {
			mass += 1;
		} else if (pop.pos[i * 3 + 2] >= 0 && pop.pos[i * 3 + 2] < WASH_GAUGE.nearZ) {
			mass += pop.fade[i];
		}
	}
	return mass;
}

/**
 * Fade-weighted tracers a grip has caught: inside a sphere and no longer
 * crossing it (R-20). R-18 counts a parcel as held only once it has arrived,
 * so one still moving toward or away from the centre faster than `catchSpeed`
 * is passing through and counts for less, down to nothing at twice that.
 * Turning about the centre is not crossing, so a spinning ball is all held.
 */
export function massCaught(
	pop: Crowded,
	x: number,
	y: number,
	z: number,
	radius: number,
	catchSpeed: number
): number {
	const { pos, vel, alive, fade } = pop;
	const r2 = radius * radius;
	let mass = 0;
	for (let i = 0; i < pop.capacity; i += 1) {
		if (!alive[i]) continue;
		const dx = pos[i * 3] - x;
		const dy = pos[i * 3 + 1] - y;
		const dz = pos[i * 3 + 2] - z;
		const d2 = dx * dx + dy * dy + dz * dz;
		if (d2 >= r2) continue;
		const vx = vel[i * 3];
		const vy = vel[i * 3 + 1];
		const vz = vel[i * 3 + 2];
		const reach = Math.sqrt(d2);
		const crossing =
			reach > 1e-4 ? Math.abs(vx * dx + vy * dy + vz * dz) / reach : Math.hypot(vx, vy, vz);
		mass += fade[i] * (1 - smooth01(crossing / catchSpeed - 1));
	}
	return mass;
}

/** The digest a cast baseline quantizes a population into. */
export interface TracerDigest {
	/** Fade-weighted mass in four height bands over the seal. */
	bands: [number, number, number, number];
	/** Fade-weighted mass in three radial bands from the seal axis. */
	rings: [number, number, number];
	/** FNV-1a hash of the quantized fine occupancy grid, as 8 hex digits. */
	grid: string;
}

/**
 * The population quantized for a text baseline: band masses a reviewer can
 * read, and a hash of the fine occupancy grid a tuning drift cannot dodge.
 * Everything is quantized before it is printed or hashed, so float dust in
 * the last bits cannot rewrite a golden.
 */
export function digest(pop: Crowded): TracerDigest {
	const bands: [number, number, number, number] = [0, 0, 0, 0];
	const rings: [number, number, number] = [0, 0, 0];
	// 6 x 6 x 4 cells over x,y in [-1.65, 1.65] and z in [0, 2.2].
	const grid = new Float32Array(6 * 6 * 4);
	for (let i = 0; i < pop.capacity; i += 1) {
		if (!pop.alive[i]) continue;
		const w = pop.fade[i];
		const x = pop.pos[i * 3];
		const y = pop.pos[i * 3 + 1];
		const z = pop.pos[i * 3 + 2];
		bands[Math.min(3, Math.max(0, Math.floor(z / 0.55)))] += w;
		const r = Math.hypot(x, y);
		rings[r < 0.5 ? 0 : r < 1 ? 1 : 2] += w;
		const gx = Math.min(5, Math.max(0, Math.floor(((x + 1.65) / 3.3) * 6)));
		const gy = Math.min(5, Math.max(0, Math.floor(((y + 1.65) / 3.3) * 6)));
		const gz = Math.min(3, Math.max(0, Math.floor((z / 2.2) * 4)));
		grid[(gz * 6 + gy) * 6 + gx] += w;
	}
	let hash = 0x811c9dc5;
	for (let c = 0; c < grid.length; c += 1) {
		// Half-unit mass buckets: coarse enough to survive float dust, fine
		// enough that a moved population cannot keep its hash.
		hash ^= Math.round(grid[c] * 2) & 0xff;
		hash = Math.imul(hash, 0x01000193);
	}
	const quantize = (v: number) => Math.round(v * 10) / 10;
	return {
		bands: [quantize(bands[0]), quantize(bands[1]), quantize(bands[2]), quantize(bands[3])],
		rings: [quantize(rings[0]), quantize(rings[1]), quantize(rings[2])],
		grid: (hash >>> 0).toString(16).padStart(8, '0')
	};
}

export interface ResidueDigest {
	/** Cells of paper holding a mark, and the mark and the heat summed over them. */
	stained: number;
	mark: number;
	heat: number;
	/** Puffs in the air. */
	puffs: number;
	/** FNV-1a hash of the quantized stain and of where the puffs stand, as 8 hex digits. */
	grid: string;
}

/**
 * What a cast has left behind it, quantized the way `digest` quantizes a
 * population. Null for a row that leaves nothing.
 */
export function residueDigest(residue: Residue): ResidueDigest | null {
	const { stain, veil } = residue;
	if (!stain && !veil) return null;
	let hash = 0x811c9dc5;
	const fold = (bucket: number) => {
		hash ^= bucket & 0xff;
		hash = Math.imul(hash, 0x01000193);
	};
	let stained = 0;
	let mark = 0;
	let heat = 0;
	if (stain) {
		for (let at = 0; at < stain.mark.length; at += 1) {
			// Quarter marks: a stain that moved a cell cannot keep its hash.
			fold(Math.round(stain.mark[at] * 4));
			if (stain.mark[at] <= 0) continue;
			stained += 1;
			mark += stain.mark[at];
			heat += stain.heat[at];
		}
	}
	if (veil) {
		// The same 6 x 6 x 4 cells the tracers are counted in.
		const cells = new Uint8Array(6 * 6 * 4);
		for (let i = 0; i < VEIL.capacity; i += 1) {
			if (veil.life[i] <= 0) continue;
			const gx = Math.min(5, Math.max(0, Math.floor(((veil.pos[i * 3] + 1.65) / 3.3) * 6)));
			const gy = Math.min(5, Math.max(0, Math.floor(((veil.pos[i * 3 + 1] + 1.65) / 3.3) * 6)));
			const gz = Math.min(3, Math.max(0, Math.floor((veil.pos[i * 3 + 2] / 2.2) * 4)));
			cells[(gz * 6 + gy) * 6 + gx] += 1;
		}
		cells.forEach(fold);
	}
	const quantize = (v: number) => Math.round(v * 10) / 10;
	return {
		stained,
		mark: quantize(mark),
		heat: quantize(heat),
		puffs: veil?.live ?? 0,
		grid: (hash >>> 0).toString(16).padStart(8, '0')
	};
}
