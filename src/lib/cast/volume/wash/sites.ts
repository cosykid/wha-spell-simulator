/**
 * @file The wash field's cells: for a row painted as separate pieces (a
 * crystal's shards, a mound's stones), which piece owns each pixel.
 *
 * A share of the tracers are sites. Each claims the pixels nearer to it than
 * to any other site, by a gauge that gives a piece its shape: a diamond for a
 * shard, a rounded block for a stone. Nearness is settled by the depth test,
 * so one draw leaves, per pixel, the offset back to its site, a number of the
 * site's own and the site's strength. The pieces ride on the matter, so they
 * move with it where a pattern laid on the screen would slide under it.
 */

import * as THREE from 'three';
import { TRACER_BUDGET } from '../tuning.js';
import { ownShare } from './seat.js';
import { QuadBatch } from './quads.js';
import { sealScene, type SealScene } from './sums.js';
import type { WashCover } from './cover.js';
import type { PageFrame } from './page.js';
import type { WashStyle } from './style.js';
import type { VolumeSubstrate } from '../substrate.js';

/** A piece may grow this far past the row's reach. The quad is cut to fit. */
const MAX_STRENGTH = 1.3;
/** Pixels past a piece's quad its mark reaches. The compositor reads a piece at its own pixel. */
const MARGIN = 2;

/**
 * The gauge both the site pass and the compositor measure a piece by, so the
 * two cannot disagree on where a piece ends. `uGauge` is (reach, tallness,
 * roundness, how far a piece's axis strays from the radial).
 */
export const CELL_GAUGE = /* glsl */ `
uniform vec4 uGauge;

/** The way a piece points: out from the seal's centre and up, by its own stray. */
vec2 cellAxis(vec2 radial, float own) {
	vec2 stray = vec2(fract(own * 7.31), fract(own * 13.7)) - 0.5;
	return normalize(radial + vec2(0.0, 0.55) + stray * uGauge.w + vec2(0.0, 1e-4));
}

/** How far through a piece a place is: 0 at its site, 1 on its outline. */
float cellGauge(vec2 offset, vec2 axis, float strength) {
	vec2 q = abs(vec2(offset.x * axis.y - offset.y * axis.x, dot(offset, axis)));
	q /= uGauge.x * vec2(1.0, uGauge.y);
	return pow(pow(q.x, uGauge.z) + pow(q.y, uGauge.z), 1.0 / uGauge.z) / max(strength, 1e-3);
}
`;

const SITE_VERTEX = /* glsl */ `
attribute vec3 iSite;
attribute vec2 iOwn;
${CELL_GAUGE}
varying vec2 vOffset;
varying vec2 vAxis;
varying vec2 vOwn;
void main() {
	vec4 site = modelViewMatrix * vec4(iSite, 1.0);
	vec4 centre = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0);
	float span = uGauge.x * max(1.0, uGauge.y) * ${MAX_STRENGTH.toFixed(1)};
	vOffset = position.xy * span;
	vAxis = cellAxis(site.xy - centre.xy, iOwn.x);
	vOwn = iOwn;
	gl_Position = projectionMatrix * vec4(site.xy + vOffset, site.z, 1.0);
}
`;

const SITE_FRAGMENT = /* glsl */ `
${CELL_GAUGE}
varying vec2 vOffset;
varying vec2 vAxis;
varying vec2 vOwn;
void main() {
	float through = cellGauge(vOffset, vAxis, vOwn.y);
	if (through >= 1.0) discard;
	// The nearest site wins the pixel.
	gl_FragDepth = through;
	gl_FragColor = vec4(vOffset, vOwn);
}
`;

export class WashSites {
	/** Per pixel: the offset back to its site, the site's own number, its strength. */
	readonly target = new THREE.WebGLRenderTarget(4, 4, {
		type: THREE.HalfFloatType,
		format: THREE.RGBAFormat,
		minFilter: THREE.NearestFilter,
		magFilter: THREE.NearestFilter,
		depthBuffer: true,
		stencilBuffer: false,
		generateMipmaps: false
	});
	readonly #mesh: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>;
	readonly #scene: SealScene;
	/** Where a site is, then its own number and its strength. */
	readonly #batch = new QuadBatch(TRACER_BUDGET, { iSite: 3, iOwn: 2 });
	readonly #gauge = new THREE.Vector4(0.1, 1, 2, 1);
	// True while the image holds pieces, so a row with none clears it only once.
	#drawn = false;

	constructor() {
		this.#mesh = new THREE.Mesh(
			this.#batch.geometry,
			new THREE.ShaderMaterial({
				uniforms: { uGauge: { value: this.#gauge } },
				vertexShader: SITE_VERTEX,
				fragmentShader: SITE_FRAGMENT,
				side: THREE.DoubleSide,
				blending: THREE.NoBlending,
				depthTest: true,
				depthWrite: true
			})
		);
		this.#mesh.frustumCulled = false;
		this.#scene = sealScene(this.#mesh);
	}

	/** The gauge uniform's value, for the compositor to share. */
	get gauge(): THREE.Vector4 {
		return this.#gauge;
	}

	/** Sizes the image for a page. */
	fitTo(page: PageFrame): void {
		if (this.target.width !== page.width || this.target.height !== page.height) {
			this.target.setSize(page.width, page.height);
		}
	}

	/**
	 * Draws the row's sites and marks where each lands. A row in one piece has
	 * none: its image is left empty and its program never reads it.
	 */
	render(
		renderer: THREE.WebGLRenderer,
		camera: THREE.Camera,
		sealWorld: THREE.Matrix4,
		substrate: VolumeSubstrate,
		style: WashStyle,
		cover: WashCover
	): void {
		const cells = style.cells;
		if (cells.every <= 0) {
			if (this.#drawn) this.clear(renderer);
			return;
		}
		this.#gauge.set(cells.reach, cells.tall, cells.round, cells.stray);
		this.#fill(substrate, cells, cover);
		this.#scene.under(sealWorld);
		renderer.setRenderTarget(this.target);
		renderer.render(this.#scene.scene, camera);
		this.#drawn = true;
	}

	/** Draws one site of no strength, which builds the program and claims no pixel. */
	warm(renderer: THREE.WebGLRenderer, camera: THREE.Camera): void {
		this.#batch.of('iOwn').fill(0, 0, 2);
		this.#batch.commit(1);
		renderer.setRenderTarget(this.target);
		renderer.render(this.#scene.scene, camera);
		this.clear(renderer);
	}

	clear(renderer: THREE.WebGLRenderer): void {
		this.#batch.commit(0);
		renderer.setRenderTarget(this.target);
		renderer.clear();
		this.#drawn = false;
	}

	dispose(): void {
		this.target.dispose();
		this.#batch.dispose();
		this.#mesh.material.dispose();
	}

	/** Writes one site per `cells.every` live tracers and marks where each lands. */
	#fill(substrate: VolumeSubstrate, cells: WashStyle['cells'], cover: WashCover): void {
		const site = this.#batch.of('iSite');
		const own = this.#batch.of('iOwn');
		// The quad a piece is drawn on, as the vertex program sizes it.
		const span = cells.reach * Math.max(1, cells.tall) * MAX_STRENGTH;
		let count = 0;
		for (const channel of substrate.channels) {
			// The medium is motes in the air and never part of the body (R-10).
			if (channel.kind === 'shimmer') continue;
			const deposit = channel.emitter.deposit;
			if (deposit <= 0) continue;
			const { pos, alive, fade, capacity } = channel.tracers;
			for (let i = 0; i < capacity && count < TRACER_BUDGET; i += cells.every) {
				if (!alive[i] || fade[i] < 0.02) continue;
				site[count * 3] = pos[i * 3];
				site[count * 3 + 1] = pos[i * 3 + 1];
				site[count * 3 + 2] = pos[i * 3 + 2];
				cover.square(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2], span, MARGIN);
				own[count * 2] = ownShare(i, 0.11);
				// A piece is as big as its tracer is present, by a size of its own.
				const size = 0.6 + 0.7 * ownShare(i, 0.53);
				own[count * 2 + 1] = Math.min(MAX_STRENGTH, Math.min(1, fade[i] * deposit * 1.6) * size);
				count += 1;
			}
		}
		this.#batch.commit(count);
	}
}
