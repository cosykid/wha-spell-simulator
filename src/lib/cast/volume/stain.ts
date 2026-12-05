/**
 * @file The stain: what a cast's matter leaves on the paper under it (R-39),
 * as a coarse grid laid over the page.
 *
 * Each cell holds two numbers. The mark is how much the paper there has taken,
 * and the heat is how lately. Matter near the paper lays both, time dries the
 * one and cools the other, and a row whose mark creeps passes a share of it to
 * the cells beside it. Char, damp, dust and frost are all this grid with a
 * different row.
 *
 * The painter reads the grid as an image. Nothing in the step reads it back,
 * so a stain can never move a tracer.
 *
 * @example
 * stain.lay(x, y, 0.2, 0.6);
 * stain.settle(spec, dt, true);
 */

import type { StainSpec } from './residue.js';

export const STAIN = {
	/** Cells along one side of the grid. */
	cells: 72,
	/** Seal units from the seal's centre the grid reaches to each side. */
	half: 2.4,
	/** Cells along one side of a block. The painter asks which blocks hold anything. */
	block: 9,
	/** A mark under this is clean paper again. */
	clean: 0.004,
	/** A block holds something once any cell of it is marked this much. */
	shows: 0.02
} as const;

const CELLS = STAIN.cells;
const PER_UNIT = CELLS / (2 * STAIN.half);
const BLOCKS = CELLS / STAIN.block;

export class Stain {
	/** How much the paper has taken at each cell, 0..1, row after row along y. */
	readonly mark = new Float32Array(CELLS * CELLS);
	/** How lately it was laid, 0..1. */
	readonly heat = new Float32Array(CELLS * CELLS);
	/** One flag a block, set where any cell of the block shows. */
	readonly blocks = new Uint8Array(BLOCKS * BLOCKS);
	readonly #spread = new Float32Array(CELLS * CELLS);

	/** Blocks along one side. */
	get blocksAcross(): number {
		return BLOCKS;
	}

	/**
	 * Lays `mark` and `heat`, both 0..1, at a place on the paper. The share is
	 * split over the four cells round it, so a mark has no cell-sized steps in it.
	 */
	lay(x: number, y: number, mark: number, heat: number): void {
		const gx = (x + STAIN.half) * PER_UNIT - 0.5;
		const gy = (y + STAIN.half) * PER_UNIT - 0.5;
		const i0 = Math.floor(gx);
		const j0 = Math.floor(gy);
		if (i0 < 0 || j0 < 0 || i0 >= CELLS - 1 || j0 >= CELLS - 1) return;
		const fx = gx - i0;
		const fy = gy - j0;
		for (let corner = 0; corner < 4; corner += 1) {
			const share = (corner & 1 ? fx : 1 - fx) * (corner & 2 ? fy : 1 - fy);
			const at = (j0 + (corner >> 1)) * CELLS + i0 + (corner & 1);
			this.mark[at] += (1 - this.mark[at]) * mark * share;
			this.heat[at] += (1 - this.heat[at]) * heat * share;
		}
	}

	/**
	 * `dt` seconds of drying and cooling. On a creeping step a mark also passes
	 * its row's share of itself to the cells beside it.
	 */
	settle(spec: StainSpec, dt: number, creeping: boolean): void {
		const dry = Math.exp(-spec.dries * dt);
		const cool = Math.exp(-spec.cools * dt);
		const { mark, heat } = this;
		if (creeping && spec.creeps > 0) this.#creep(spec.creeps);
		this.blocks.fill(0);
		for (let j = 0; j < CELLS; j += 1) {
			const block = Math.floor(j / STAIN.block) * BLOCKS;
			for (let i = 0; i < CELLS; i += 1) {
				const at = j * CELLS + i;
				if (mark[at] === 0) continue;
				mark[at] *= dry;
				heat[at] *= cool;
				if (mark[at] < STAIN.clean) {
					mark[at] = heat[at] = 0;
				} else if (mark[at] > STAIN.shows) {
					this.blocks[block + Math.floor(i / STAIN.block)] = 1;
				}
			}
		}
	}

	/** Every cell takes up `share` of its most marked neighbour, if that is more than it has. */
	#creep(share: number): void {
		const mark = this.mark;
		const spread = this.#spread;
		for (let j = 1; j < CELLS - 1; j += 1) {
			for (let i = 1; i < CELLS - 1; i += 1) {
				const at = j * CELLS + i;
				spread[at] =
					share * Math.max(mark[at - 1], mark[at + 1], mark[at - CELLS], mark[at + CELLS]);
			}
		}
		for (let at = 0; at < mark.length; at += 1) {
			if (spread[at] > mark[at]) mark[at] = spread[at];
		}
	}

	/** Seal units from the seal's centre to the middle of block `index`, along one axis. */
	blockCentre(index: number): number {
		return ((index + 0.5) * STAIN.block) / PER_UNIT - STAIN.half;
	}

	reset(): void {
		this.mark.fill(0);
		this.heat.fill(0);
		this.blocks.fill(0);
	}
}
