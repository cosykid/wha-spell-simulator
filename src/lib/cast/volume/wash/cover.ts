/**
 * @file The part of the page a paint touches. The page is cut into square
 * tiles, every shape drawn into the wash field's images marks the tiles it
 * lands on, and the compositor is laid over the marked tiles alone.
 *
 * Most of a page is bare for most of a cast. A renderer with no GPU behind it
 * runs the compositor's whole program for every pixel it is handed, bare or
 * not, so handing it only the tiles with something on them is most of what
 * keeps a cast moving there.
 *
 * A mark only ever errs wide. A shape marks the box round it, pushed out by
 * however far the compositor reads from a pixel, so no pixel that could be
 * painted is left out and the picture is the same with the cover as without.
 *
 * @example
 * cover.open(page, camera, sealWorld);
 * cover.square(x, y, z, reach, 2);
 * mesh.geometry.instanceCount = cover.close();
 */

import * as THREE from 'three';
import { PAGE_EDGE, type PageFrame } from './page.js';

/** A tile's side in pixels. */
export const TILE_PX = 32;
/** How many runs the cover hands over at most. A busier row is handed over more coarsely. */
export const MAX_RUNS = 1024;

export class WashCover {
	/** The marked tiles as runs, three numbers each: first column, one past the last, row. */
	readonly runs = new Float32Array(MAX_RUNS * 3);
	#cols = 0;
	#rows = 0;
	#marks = new Uint8Array(0);
	#page: PageFrame = { width: 1, height: 1, centerX: 0, centerY: 0, pxPerUnit: 1, squash: 1 };
	readonly #view = new THREE.Matrix4();
	readonly #projection = new THREE.Matrix4();
	// The last point `#see` looked at, in view space.
	#vx = 0;
	#vy = 0;
	#vz = 0;
	// The box round the shape being marked, in pixels.
	#x0 = 0;
	#y0 = 0;
	#x1 = 0;
	#y1 = 0;
	// Set when part of the shape lies behind the camera, where it has no box.
	#behind = false;

	/** Starts a paint: a bare page, seen through this camera. */
	open(page: PageFrame, camera: THREE.Camera, sealWorld: THREE.Matrix4): void {
		const cols = Math.ceil(page.width / TILE_PX);
		const rows = Math.ceil(page.height / TILE_PX);
		if (cols === this.#cols && rows === this.#rows) {
			this.#marks.fill(0);
		} else {
			this.#cols = cols;
			this.#rows = rows;
			this.#marks = new Uint8Array(cols * rows);
		}
		this.#page = page;
		this.#view.multiplyMatrices(camera.matrixWorldInverse, sealWorld);
		this.#projection.copy(camera.projectionMatrix);
	}

	/**
	 * A box facing the camera round the way from a tail to a head, `reach` seal
	 * units past it on every side: the quad a dab is drawn on. The two places
	 * are read from `at` in their arrays.
	 */
	segment(
		head: ArrayLike<number>,
		tail: ArrayLike<number>,
		at: number,
		reach: number,
		margin: number
	): void {
		this.#see(tail[at], tail[at + 1], tail[at + 2]);
		const tx = this.#vx;
		const ty = this.#vy;
		this.#see(head[at], head[at + 1], head[at + 2]);
		const len = Math.hypot(this.#vx - tx, this.#vy - ty);
		const dx = len > 1e-5 ? (this.#vx - tx) / len : 1;
		const dy = len > 1e-5 ? (this.#vy - ty) / len : 0;
		const along = len / 2 + reach;
		this.#facing(
			(this.#vx + tx) / 2,
			(this.#vy + ty) / 2,
			along * Math.abs(dx) + reach * Math.abs(dy),
			along * Math.abs(dy) + reach * Math.abs(dx),
			margin
		);
	}

	/** A square facing the camera, `half` seal units to each side of a place. */
	square(x: number, y: number, z: number, half: number, margin: number): void {
		this.#see(x, y, z);
		this.#facing(this.#vx, this.#vy, half, half, margin);
	}

	/**
	 * A square lying on the paper, `half` seal units to each side of a place.
	 * Only what falls on the page is marked, since nothing else of it is painted.
	 */
	onPaper(x: number, y: number, half: number, margin: number): void {
		this.#begin();
		for (let corner = 0; corner < 4; corner += 1) {
			this.#see(x + (corner & 1 ? half : -half), y + (corner & 2 ? half : -half), 0);
			this.#hold(this.#vx, this.#vy, this.#vz);
		}
		if (this.#behind) {
			this.paper(margin);
			return;
		}
		const { centerX, centerY, pxPerUnit, squash } = this.#page;
		const rx = PAGE_EDGE * pxPerUnit + margin;
		const ry = PAGE_EDGE * pxPerUnit * squash + margin;
		this.#mark(
			Math.max(this.#x0 - margin, centerX - rx),
			Math.max(this.#y0 - margin, centerY - ry),
			Math.min(this.#x1 + margin, centerX + rx),
			Math.min(this.#y1 + margin, centerY + ry)
		);
	}

	/**
	 * A ribbon `half` seal units to either side of the curve through `count`
	 * places, read from `at` in their array: the shape a stroke is drawn as.
	 */
	ribbon(places: ArrayLike<number>, at: number, count: number, half: number, margin: number): void {
		let x0 = Infinity;
		let y0 = Infinity;
		let z0 = Infinity;
		let x1 = -Infinity;
		let y1 = -Infinity;
		let z1 = -Infinity;
		for (let place = 0; place < count; place += 1) {
			const here = at + place * 3;
			this.#see(places[here], places[here + 1], places[here + 2]);
			x0 = Math.min(x0, this.#vx);
			y0 = Math.min(y0, this.#vy);
			z0 = Math.min(z0, this.#vz);
			x1 = Math.max(x1, this.#vx);
			y1 = Math.max(y1, this.#vy);
			z1 = Math.max(z1, this.#vz);
		}
		// A curve through the places swings past them, by no more than a sixth
		// of the way between two of them.
		const sx = (x1 - x0) / 6 + half;
		const sy = (y1 - y0) / 6 + half;
		const sz = (z1 - z0) / 6;
		this.#begin();
		this.#holdRect(x0 - sx, y0 - sy, x1 + sx, y1 + sy, z0 - sz);
		this.#holdRect(x0 - sx, y0 - sy, x1 + sx, y1 + sy, z1 + sz);
		this.#stamp(margin);
	}

	/** The whole paper, out to where it ends. The strike is drawn across all of it. */
	paper(margin: number): void {
		const { centerX, centerY, pxPerUnit, squash } = this.#page;
		const rx = PAGE_EDGE * pxPerUnit;
		const ry = rx * squash;
		const first = Math.max(0, Math.floor((centerY - ry - margin) / TILE_PX));
		const last = Math.min(this.#rows - 1, Math.floor((centerY + ry + margin) / TILE_PX));
		for (let row = first; row <= last; row += 1) {
			// The paper is widest, within this row, at the height nearest its centre.
			const off = Math.max(
				0,
				row * TILE_PX - margin - centerY,
				centerY - (row + 1) * TILE_PX - margin
			);
			const halfWidth = rx * Math.sqrt(Math.max(0, 1 - (off / ry) ** 2)) + margin;
			this.#mark(centerX - halfWidth, row * TILE_PX, centerX + halfWidth, row * TILE_PX);
		}
	}

	/** Packs the marks into `runs` and returns how many there are. */
	close(): number {
		const cols = this.#cols;
		const marks = this.#marks;
		// A row with more runs than its share has the rest folded into its last.
		const share = Math.max(1, Math.floor(MAX_RUNS / Math.max(1, this.#rows)));
		let count = 0;
		for (let row = 0; row < this.#rows; row += 1) {
			const first = count;
			let col = 0;
			while (col < cols) {
				if (!marks[row * cols + col]) {
					col += 1;
					continue;
				}
				const start = col;
				while (col < cols && marks[row * cols + col]) {
					col += 1;
				}
				if (count - first < share) {
					this.runs[count * 3] = start;
					this.runs[count * 3 + 2] = row;
					count += 1;
				}
				this.runs[count * 3 - 2] = col;
			}
		}
		return count;
	}

	/** Looks at a place in seal space, leaving it in view space. */
	#see(x: number, y: number, z: number): void {
		const v = this.#view.elements;
		this.#vx = v[0] * x + v[4] * y + v[8] * z + v[12];
		this.#vy = v[1] * x + v[5] * y + v[9] * z + v[13];
		this.#vz = v[2] * x + v[6] * y + v[10] * z + v[14];
	}

	#begin(): void {
		this.#x0 = Infinity;
		this.#y0 = Infinity;
		this.#x1 = -Infinity;
		this.#y1 = -Infinity;
		this.#behind = false;
	}

	/** Grows the box round the shape being marked to hold one view-space point. */
	#hold(x: number, y: number, z: number): void {
		const p = this.#projection.elements;
		const w = p[3] * x + p[7] * y + p[11] * z + p[15];
		if (!(w > 0)) {
			this.#behind = true;
			return;
		}
		const px = (((p[0] * x + p[4] * y + p[8] * z + p[12]) / w) * 0.5 + 0.5) * this.#page.width;
		const py = (((p[1] * x + p[5] * y + p[9] * z + p[13]) / w) * 0.5 + 0.5) * this.#page.height;
		this.#x0 = Math.min(this.#x0, px);
		this.#y0 = Math.min(this.#y0, py);
		this.#x1 = Math.max(this.#x1, px);
		this.#y1 = Math.max(this.#y1, py);
	}

	#holdRect(x0: number, y0: number, x1: number, y1: number, z: number): void {
		this.#hold(x0, y0, z);
		this.#hold(x1, y0, z);
		this.#hold(x0, y1, z);
		this.#hold(x1, y1, z);
	}

	/** Marks a rectangle facing the camera, at the depth `#see` last looked at. */
	#facing(x: number, y: number, halfX: number, halfY: number, margin: number): void {
		this.#begin();
		this.#holdRect(x - halfX, y - halfY, x + halfX, y + halfY, this.#vz);
		this.#stamp(margin);
	}

	/** Marks the box round the shape, pushed out by `margin` pixels. */
	#stamp(margin: number): void {
		if (this.#behind) {
			this.#marks.fill(1);
			return;
		}
		this.#mark(this.#x0 - margin, this.#y0 - margin, this.#x1 + margin, this.#y1 + margin);
	}

	/** Marks every tile a box of the page touches. */
	#mark(x0: number, y0: number, x1: number, y1: number): void {
		if (!(x0 <= x1 && y0 <= y1)) {
			return;
		}
		const cols = this.#cols;
		const c0 = Math.max(0, Math.floor(x0 / TILE_PX));
		const c1 = Math.min(cols - 1, Math.floor(x1 / TILE_PX));
		const r0 = Math.max(0, Math.floor(y0 / TILE_PX));
		const r1 = Math.min(this.#rows - 1, Math.floor(y1 / TILE_PX));
		if (c0 > c1) {
			return;
		}
		for (let row = r0; row <= r1; row += 1) {
			this.#marks.fill(1, row * cols + c0, row * cols + c1 + 1);
		}
	}
}
