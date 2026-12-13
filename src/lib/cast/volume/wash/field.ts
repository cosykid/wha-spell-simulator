/**
 * @file The wash field: every visible tracer splatted into offscreen images,
 * which the compositor then reads as paint.
 *
 * Five images come out of one paint:
 *
 * | image  | channel | what it holds                                         |
 * | ------ | ------- | ----------------------------------------------------- |
 * | body   | r       | How much matter is behind this pixel (`dabs.ts`).     |
 * |        | g       | That times heat, so `g / r` is the heat of the body.  |
 * | marks  | b       | Flecks. A tight dab on a tracer's head (`flecks.ts`). |
 * |        | a       | Strokes along the trails (`strokes.ts`). Not a sum:   |
 * |        |         | the strongest stroke over the pixel.                  |
 * | ground  | r, g    | What the body casts on the paper (`ground.ts`).       |
 * | residue |         | What the matter left: stain and veil (`residue.ts`).  |
 * | sites  |         | Which piece owns each pixel (`sites.ts`).             |
 *
 * The body and the ground are sums of wide soft dabs. A sum like that has no
 * fine detail, so both are drawn smaller than the page and read between their
 * pixels. A body's edge is wherever its sum crosses a level, and the
 * compositor finds that per pixel of the page, which is why the edge is as
 * sharp as the screen at any canvas size. The marks are fine lines and points,
 * and are drawn at the page's own size.
 *
 * Every shape drawn here also marks the cover, so the compositor knows which
 * part of the page has anything on it.
 */

import * as THREE from 'three';
import { WashDabs } from './dabs.js';
import { WashFlecks } from './flecks.js';
import { WashGround } from './ground.js';
import { WashResidue } from './residue.js';
import { WashSites } from './sites.js';
import { WashStrokes } from './strokes.js';
import { sealScene, sumScale, sumTarget } from './sums.js';
import type { WashCover } from './cover.js';
import type { PageFrame } from './page.js';
import type { WashStyle } from './style.js';
import type { VolumeSubstrate } from '../substrate.js';

/**
 * Pixels of the body image to one standard deviation of a dab. The edge drawn
 * on the body is read off its slope, which wants a finer image than shade does.
 */
const BODY_PER_SIGMA = 6;

/** The images a compositor reads, all drawn by the wash field. */
export interface WashImages {
	body: THREE.Texture;
	marks: THREE.Texture;
	ground: THREE.Texture;
	/** What the matter left behind it: the stain and the veil (`residue.ts`). */
	residue: THREE.Texture;
	sites: THREE.Texture;
	/** The gauge the sites were measured by, shared so the two cannot differ. */
	gauge: THREE.Vector4;
}

export class WashField {
	readonly #body = sumTarget();
	readonly #marks = sumTarget();
	readonly #dabs = new WashDabs();
	readonly #flecks = new WashFlecks();
	readonly #strokes = new WashStrokes();
	readonly #ground = new WashGround(this.#dabs.mesh.geometry);
	readonly #sites = new WashSites();
	readonly #residue = new WashResidue();
	readonly #bodyScene = sealScene(this.#dabs.mesh);
	readonly #marksScene = sealScene(this.#flecks.mesh, this.#strokes.mesh);

	/** Everything a compositor reads off this field. */
	get images(): WashImages {
		return {
			body: this.#body.texture,
			marks: this.#marks.texture,
			ground: this.#ground.target.texture,
			residue: this.#residue.target.texture,
			sites: this.#sites.target.texture,
			gauge: this.#sites.gauge
		};
	}

	/**
	 * Splats the substrate's live tracers into every image and marks the cover
	 * wherever one of them lands. `sealWorld` is the matrix seal space is drawn
	 * under, the same one the stage's own meshes hang from.
	 */
	render(
		renderer: THREE.WebGLRenderer,
		camera: THREE.Camera,
		sealWorld: THREE.Matrix4,
		substrate: VolumeSubstrate,
		style: WashStyle,
		tMs: number,
		page: PageFrame,
		cover: WashCover
	): void {
		const bodyScale = this.#fitTo(page, style);
		// How far from a pixel the compositor reads the body: its lookup wanders,
		// its slope is read a pixel or two out, and the image is read between its
		// own pixels.
		const wander = 0.5 * style.warp.amount * Math.max(1, style.warp.aged) * page.pxPerUnit;
		this.#dabs.fill(substrate, style, cover, wander + 1 / bodyScale + 4);
		this.#flecks.fill(substrate, style, tMs / 1000, cover);
		this.#strokes.fill(substrate, style, cover);
		this.#ground.mark(cover, this.#dabs.heads, this.#dabs.count, style);
		this.#residue.fill(substrate, cover);

		const previous = renderer.getRenderTarget();
		this.#bodyScene.under(sealWorld);
		renderer.setRenderTarget(this.#body);
		renderer.render(this.#bodyScene.scene, camera);
		this.#marksScene.under(sealWorld);
		renderer.setRenderTarget(this.#marks);
		renderer.render(this.#marksScene.scene, camera);
		this.#ground.render(renderer, camera, sealWorld, style);
		this.#residue.render(renderer, camera, sealWorld);
		this.#sites.render(renderer, camera, sealWorld, substrate, style, cover);
		renderer.setRenderTarget(previous);
	}

	/**
	 * Draws every pass once with one shape of nothing, so each pass's program is
	 * built before a cast needs it. A program is only really built by drawing
	 * with it, and that is too slow on some devices to leave to the first cast.
	 */
	warm(renderer: THREE.WebGLRenderer, camera: THREE.Camera): void {
		this.#dabs.prime();
		this.#flecks.prime();
		this.#strokes.prime();
		const previous = renderer.getRenderTarget();
		renderer.setRenderTarget(this.#body);
		renderer.render(this.#bodyScene.scene, camera);
		renderer.setRenderTarget(this.#marks);
		renderer.render(this.#marksScene.scene, camera);
		this.#ground.warm(renderer, camera);
		this.#residue.warm(renderer, camera);
		this.#sites.warm(renderer, camera);
		renderer.setRenderTarget(previous);
		this.clear(renderer);
	}

	/** Empties every image, for a stage with no cast on it. */
	clear(renderer: THREE.WebGLRenderer): void {
		this.#dabs.empty();
		this.#flecks.empty();
		this.#strokes.empty();
		const previous = renderer.getRenderTarget();
		for (const target of [this.#body, this.#marks]) {
			renderer.setRenderTarget(target);
			renderer.clear();
		}
		this.#ground.clear(renderer);
		this.#residue.clear(renderer);
		this.#sites.clear(renderer);
		renderer.setRenderTarget(previous);
	}

	dispose(): void {
		this.#body.dispose();
		this.#marks.dispose();
		this.#ground.dispose();
		this.#residue.dispose();
		this.#sites.dispose();
		this.#dabs.dispose();
		this.#flecks.dispose();
		this.#strokes.dispose();
	}

	/**
	 * Keeps every image in step with the page and the row it is painted for,
	 * and returns the share of the page's size the body is drawn at.
	 */
	#fitTo(page: PageFrame, style: WashStyle): number {
		const scale = sumScale(style.sigma * page.pxPerUnit, BODY_PER_SIGMA);
		const width = Math.max(4, Math.round(page.width * scale));
		const height = Math.max(4, Math.round(page.height * scale));
		if (this.#body.width !== width || this.#body.height !== height) {
			this.#body.setSize(width, height);
		}
		if (this.#marks.width !== page.width || this.#marks.height !== page.height) {
			this.#marks.setSize(page.width, page.height);
		}
		this.#ground.fitTo(page, style);
		this.#residue.fitTo(page);
		this.#sites.fitTo(page);
		return scale;
	}
}
