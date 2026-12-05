/**
 * @file What the wash field draws of a cast's residue (R-39): the stain on the
 * paper and the veil in the air, into one coarse image the compositor reads.
 *
 * | channel | what it holds                                               |
 * | ------- | ----------------------------------------------------------- |
 * | r       | How marked the paper is under this pixel.                   |
 * | g       | How hot that mark still is.                                 |
 * | b       | How much veil is behind this pixel.                         |
 * | a       | That times its youth, so `a / b` is how young the veil is.  |
 *
 * The stain is the substrate's own grid, laid flat on the paper as one quad
 * and drawn through the cast's camera, so a mark sits exactly under the
 * matter that made it. The veil is one soft round dab a puff. Neither has any
 * fine detail. The compositor gives them their edges.
 */

import * as THREE from 'three';
import { STAIN } from '../stain.js';
import { VEIL } from '../veil.js';
import { QuadBatch } from './quads.js';
import { ADDED, REACH, sealScene, sumScale, sumTarget, type SealScene } from './sums.js';
import type { WashCover } from './cover.js';
import type { PageFrame } from './page.js';
import type { VolumeSubstrate } from '../substrate.js';

/** Seal units to one standard deviation of the finest thing in the image, and its pixels to that. */
const FINEST = 0.1;
const PER_SIGMA = 3;
/** A puff showing less than this is not drawn. */
const FAINTEST = 0.01;

const STAIN_VERTEX = /* glsl */ `
varying vec2 vUv;
void main() {
	vUv = uv;
	gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

const STAIN_FRAGMENT = /* glsl */ `
uniform sampler2D uStain;
varying vec2 vUv;
void main() {
	gl_FragColor = vec4(texture2D(uStain, vUv).rg, 0.0, 0.0);
}
`;

const VEIL_VERTEX = /* glsl */ `
attribute vec3 iAt;
attribute vec3 iPuff;
varying vec2 vLocal;
varying vec2 vInk;
void main() {
	vec4 at = modelViewMatrix * vec4(iAt, 1.0);
	vLocal = position.xy * ${REACH.toFixed(1)};
	vInk = vec2(iPuff.y, iPuff.y * iPuff.z);
	gl_Position = projectionMatrix * vec4(at.xy + position.xy * iPuff.x * ${REACH.toFixed(1)}, at.z, 1.0);
}
`;

const VEIL_FRAGMENT = /* glsl */ `
varying vec2 vLocal;
varying vec2 vInk;
void main() {
	float cut = exp(-0.5 * ${(REACH * REACH).toFixed(2)});
	float puff = max(0.0, exp(-0.5 * dot(vLocal, vLocal)) - cut);
	gl_FragColor = vec4(0.0, 0.0, vInk * puff);
}
`;

/** The paper the stain's grid covers, as one quad in seal space. */
function stainQuad(): THREE.BufferGeometry {
	const half = STAIN.half;
	const geometry = new THREE.BufferGeometry();
	geometry.setAttribute(
		'position',
		new THREE.Float32BufferAttribute(
			[-half, -half, 0, half, -half, 0, half, half, 0, -half, half, 0],
			3
		)
	);
	geometry.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2));
	geometry.setIndex([0, 1, 2, 0, 2, 3]);
	return geometry;
}

export class WashResidue {
	readonly target = sumTarget();
	/** The stain's grid as bytes: r the mark, g the heat. */
	readonly #bytes = new Uint8Array(STAIN.cells * STAIN.cells * 4);
	readonly #grid = new THREE.DataTexture(this.#bytes, STAIN.cells, STAIN.cells);
	readonly #stain: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>;
	/** A puff's place, then how wide it is, how much of it shows and how young it is. */
	readonly #batch = new QuadBatch(VEIL.capacity, { iAt: 3, iPuff: 3 });
	readonly #veil: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>;
	readonly #scene: SealScene;
	/** The share of the page's size the image is drawn at. */
	#scale = 1;

	constructor() {
		this.#grid.magFilter = this.#grid.minFilter = THREE.LinearFilter;
		this.#stain = new THREE.Mesh(
			stainQuad(),
			new THREE.ShaderMaterial({
				uniforms: { uStain: { value: this.#grid } },
				vertexShader: STAIN_VERTEX,
				fragmentShader: STAIN_FRAGMENT,
				...ADDED
			})
		);
		this.#veil = new THREE.Mesh(
			this.#batch.geometry,
			new THREE.ShaderMaterial({
				vertexShader: VEIL_VERTEX,
				fragmentShader: VEIL_FRAGMENT,
				...ADDED
			})
		);
		this.#stain.frustumCulled = this.#veil.frustumCulled = false;
		this.#scene = sealScene(this.#stain, this.#veil);
	}

	/** Sizes the image for a page. Residue has no detail to lose, so it is coarse. */
	fitTo(page: PageFrame): void {
		this.#scale = sumScale(FINEST * page.pxPerUnit, PER_SIGMA);
		const width = Math.max(4, Math.round(page.width * this.#scale));
		const height = Math.max(4, Math.round(page.height * this.#scale));
		if (this.target.width !== width || this.target.height !== height) {
			this.target.setSize(width, height);
		}
	}

	/** Reads the cast's stain and veil off its substrate and marks where each lands. */
	fill(substrate: VolumeSubstrate, cover: WashCover): void {
		// The image is coarser than the page, and read between its own pixels.
		const margin = 1 / this.#scale + 2;
		this.#fillStain(substrate, cover, margin);
		this.#fillVeil(substrate, cover, margin);
	}

	#fillStain(substrate: VolumeSubstrate, cover: WashCover, margin: number): void {
		const stain = substrate.residue.stain;
		this.#stain.visible = stain !== null;
		if (!stain) return;
		const bytes = this.#bytes;
		for (let at = 0; at < stain.mark.length; at += 1) {
			bytes[at * 4] = Math.round(stain.mark[at] * 255);
			bytes[at * 4 + 1] = Math.round(Math.min(1, stain.heat[at]) * 255);
		}
		this.#grid.needsUpdate = true;
		const across = stain.blocksAcross;
		const half = (STAIN.half / across) * 1.05;
		for (let block = 0; block < stain.blocks.length; block += 1) {
			if (!stain.blocks[block]) continue;
			cover.onPaper(
				stain.blockCentre(block % across),
				stain.blockCentre(Math.floor(block / across)),
				half,
				margin
			);
		}
	}

	#fillVeil(substrate: VolumeSubstrate, cover: WashCover, margin: number): void {
		const veil = substrate.residue.veil;
		if (!veil || veil.live === 0) {
			this.#batch.commit(0);
			return;
		}
		const at = this.#batch.of('iAt');
		const puff = this.#batch.of('iPuff');
		let count = 0;
		for (let i = 0; i < VEIL.capacity; i += 1) {
			if (veil.life[i] <= 0) continue;
			const shown = veil.shown(i);
			if (shown < FAINTEST) continue;
			const x = veil.pos[i * 3];
			const y = veil.pos[i * 3 + 1];
			const z = veil.pos[i * 3 + 2];
			at[count * 3] = x;
			at[count * 3 + 1] = y;
			at[count * 3 + 2] = z;
			puff[count * 3] = veil.size[i];
			puff[count * 3 + 1] = shown;
			puff[count * 3 + 2] = veil.youth(i);
			cover.square(x, y, z, veil.size[i] * REACH, margin);
			count += 1;
		}
		this.#batch.commit(count);
	}

	render(renderer: THREE.WebGLRenderer, camera: THREE.Camera, sealWorld: THREE.Matrix4): void {
		this.#scene.under(sealWorld);
		renderer.setRenderTarget(this.target);
		renderer.render(this.#scene.scene, camera);
	}

	/** Draws one puff of nothing over clean paper, which builds both programs. */
	warm(renderer: THREE.WebGLRenderer, camera: THREE.Camera): void {
		this.#stain.visible = true;
		this.#batch.of('iPuff').fill(0, 0, 3);
		this.#batch.commit(1);
		renderer.setRenderTarget(this.target);
		renderer.render(this.#scene.scene, camera);
	}

	clear(renderer: THREE.WebGLRenderer): void {
		this.#batch.commit(0);
		this.#stain.visible = false;
		renderer.setRenderTarget(this.target);
		renderer.clear();
	}

	dispose(): void {
		this.target.dispose();
		this.#grid.dispose();
		this.#stain.geometry.dispose();
		this.#stain.material.dispose();
		this.#batch.dispose();
		this.#veil.material.dispose();
	}
}
