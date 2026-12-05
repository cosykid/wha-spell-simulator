/**
 * @file What the body casts on the paper: the field's tracers dropped flat
 * onto the page and spread wider the higher they fly. Shade under water and
 * stone, light under flame.
 *
 * It draws the body's own dabs a second time, so the two images cannot
 * disagree on where the matter is.
 */

import * as THREE from 'three';
import { ADDED, REACH, sealScene, sumScale, sumTarget, type SealScene } from './sums.js';
import type { WashCover } from './cover.js';
import type { PageFrame } from './page.js';
import type { WashStyle } from './style.js';

/** How much wider a tracer's shade falls for each seal unit it flies above the paper. */
const SPREAD_PER_LIFT = 1.5;

const GROUND_VERTEX = /* glsl */ `
attribute vec3 iHead;
attribute vec2 iData;
uniform float uGroundSigma;
varying vec2 vLocal;
varying float vSigma;
varying vec2 vCast;
void main() {
	float lift = max(iHead.z, 0.0);
	float spread = 1.0 + ${SPREAD_PER_LIFT.toFixed(1)} * lift;
	vSigma = uGroundSigma * spread;
	vLocal = position.xy * vSigma * ${REACH.toFixed(1)};
	// The same matter casts the same shade from any height, only wider, and
	// what flies high casts less of it.
	float shade = iData.x / (spread * spread * (1.0 + 0.6 * lift));
	vCast = vec2(shade, shade * iData.y);
	gl_Position = projectionMatrix * modelViewMatrix * vec4(iHead.xy + vLocal, 0.0, 1.0);
}
`;

const GROUND_FRAGMENT = /* glsl */ `
varying vec2 vLocal;
varying float vSigma;
varying vec2 vCast;
void main() {
	float dab = exp(-0.5 * dot(vLocal, vLocal) / (vSigma * vSigma));
	gl_FragColor = vec4(vCast * dab, 0.0, 0.0);
}
`;

/** Pixels of the ground image to one standard deviation of a tracer's shade. */
const PER_SIGMA = 3;

export class WashGround {
	/** Two sums: r the shade, g the shade times heat. */
	readonly target = sumTarget();
	readonly #mesh: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>;
	readonly #scene: SealScene;
	/** The share of the page's size the image is drawn at. */
	#scale = 1;

	/** `dabs` is the body's geometry, one quad per visible tracer. */
	constructor(dabs: THREE.BufferGeometry) {
		this.#mesh = new THREE.Mesh(
			dabs,
			new THREE.ShaderMaterial({
				uniforms: { uGroundSigma: { value: 0.1 } },
				vertexShader: GROUND_VERTEX,
				fragmentShader: GROUND_FRAGMENT,
				...ADDED
			})
		);
		this.#mesh.frustumCulled = false;
		this.#scene = sealScene(this.#mesh);
	}

	/** Sizes the image for a page and a row. Shade has no detail to lose, so it is coarse. */
	fitTo(page: PageFrame, style: WashStyle): void {
		this.#scale = sumScale(style.ground.sigma * page.pxPerUnit, PER_SIGMA);
		const width = Math.max(4, Math.round(page.width * this.#scale));
		const height = Math.max(4, Math.round(page.height * this.#scale));
		if (this.target.width !== width || this.target.height !== height) {
			this.target.setSize(width, height);
		}
	}

	/**
	 * Marks where the first `count` dabs cast on the paper. `heads` is where
	 * their tracers are, three numbers a dab.
	 */
	mark(cover: WashCover, heads: Float32Array, count: number, style: WashStyle): void {
		// The image is coarser than the page, and read between its own pixels.
		const margin = 1 / this.#scale + 2;
		for (let dab = 0; dab < count; dab += 1) {
			const lift = Math.max(heads[dab * 3 + 2], 0);
			const half = style.ground.sigma * (1 + SPREAD_PER_LIFT * lift) * REACH;
			cover.onPaper(heads[dab * 3], heads[dab * 3 + 1], half, margin);
		}
	}

	render(
		renderer: THREE.WebGLRenderer,
		camera: THREE.Camera,
		sealWorld: THREE.Matrix4,
		style: WashStyle
	): void {
		this.#mesh.material.uniforms.uGroundSigma.value = style.ground.sigma;
		this.#scene.under(sealWorld);
		renderer.setRenderTarget(this.target);
		renderer.render(this.#scene.scene, camera);
	}

	/** Draws whatever the dabs hold once, which builds the program. */
	warm(renderer: THREE.WebGLRenderer, camera: THREE.Camera): void {
		renderer.setRenderTarget(this.target);
		renderer.render(this.#scene.scene, camera);
	}

	clear(renderer: THREE.WebGLRenderer): void {
		renderer.setRenderTarget(this.target);
		renderer.clear();
	}

	/** The geometry is the dabs' own, and they dispose it. */
	dispose(): void {
		this.target.dispose();
		this.#mesh.material.dispose();
	}
}
