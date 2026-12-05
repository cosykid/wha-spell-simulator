/**
 * @file The marching-cubes body: the skin, its ink material, the ground wash
 * and the ambient washes, behind the same seam as the wash painter. It is what
 * the stage painted before `wash/`, and `?skin=mesh` brings it back for a
 * side-by-side.
 *
 * The skin is stateless per paint. Its field is rebuilt from the live tracers
 * every repolygonize, so pixels are a pure function of the CPU tracer state
 * and the camera.
 */

import * as THREE from 'three';
import { AmbientWashes } from './ambient.js';
import { GroundWash } from './groundWash.js';
import { inkSkinMaterial, type InkSkinHandles } from './inkSkin.js';
import { VolumeSkin } from './skin.js';
import { WASH_GAUGE } from './tuning.js';
import type { BodyPainter } from './bodyPainter.js';
import type { VolumeElement } from './elements.js';
import type { VolumeSubstrate } from './substrate.js';

export class MeshBody implements BodyPainter {
	readonly meshes: readonly THREE.Object3D[];
	readonly #skin: VolumeSkin;
	readonly #wash = new GroundWash();
	readonly #ambient = new AmbientWashes();
	readonly #placeholder = new THREE.MeshBasicMaterial({ visible: false });
	readonly #right = new THREE.Vector3();
	readonly #up = new THREE.Vector3();
	readonly #heatBand = { lo: 0, hi: 1.5 };
	#ink: InkSkinHandles | null = null;
	#inkElement: VolumeElement | null = null;

	constructor() {
		this.#skin = new VolumeSkin(this.#placeholder);
		this.meshes = [this.#skin.mesh, this.#wash.mesh, this.#ambient.mesh];
	}

	attach(substrate: VolumeSubstrate): void {
		const element = substrate.element;
		// The ink skin is per element, so its program is built once per row.
		if (this.#inkElement !== element) {
			this.#ink?.material.dispose();
			this.#ink = inkSkinMaterial(element);
			this.#inkElement = element;
			this.#skin.mesh.material = this.#ink.material;
		}
		this.#skin.attach(substrate.skin);
		this.#wash.attach(element);
		this.#ambient.attach(element);
	}

	/** One repolygonize. The ambient washes billboard against the camera. */
	paint(substrate: VolumeSubstrate, camera: THREE.Camera, tMs: number): void {
		if (this.#ink) {
			this.#ink.uTime.value = tMs / 1000;
			substrate.heatBand(this.#heatBand);
			this.#ink.uHeatLo.value = this.#heatBand.lo;
			this.#ink.uHeatHi.value = this.#heatBand.hi;
		}
		this.#skin.update(substrate);
		this.#wash.update(Math.min(1, substrate.groundMass() / WASH_GAUGE.fullAt), substrate.drain());
		// The seal root's matrix is the axis swap, and the swap is its own
		// inverse, so a world basis vector becomes a seal one by reading it back
		// swapped.
		const m = camera.matrixWorld.elements;
		this.#right.set(m[0], m[2], m[1]);
		this.#up.set(m[4], m[6], m[5]);
		const medium = substrate.channels.find((channel) => channel.kind === 'shimmer');
		if (medium) {
			this.#ambient.update(medium, this.#right, this.#up);
		} else {
			this.#ambient.mesh.count = 0;
		}
	}

	/** Every program here is an element's own, and is built when a cast attaches. */
	warm(): void {}

	detach(): void {
		this.#skin.detach();
		this.#ambient.mesh.count = 0;
		this.#wash.update(0, 1);
	}

	dispose(): void {
		this.#skin.dispose();
		this.#wash.dispose();
		this.#ambient.dispose();
		this.#ink?.material.dispose();
		this.#placeholder.dispose();
	}
}
