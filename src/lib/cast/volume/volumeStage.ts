/**
 * @file The GPU half of the volume substrate: the wash painter that draws the
 * cast's matter, under one group the stage parents into seal space.
 *
 * The painter is stateless per paint. Everything it draws is rebuilt from the
 * live tracers, so pixels are a pure function of the CPU tracer state, the
 * camera and the cast clock. That is what lets stepping fresh to a timestamp
 * and stepping there incrementally agree with no accumulation contract.
 *
 * It belongs to the stage, not to a cast: the painter's buffers and images are
 * the same for every spell. A cast attaches its element row, which builds that
 * element's program once and compiles it during the charge. The 980ms of
 * ambient-only content is exactly the budget a compile fits in.
 *
 * @example
 * const volume = new VolumeStage(renderer);
 * sealRoot.add(volume.group);
 * volume.attach(substrate, scene, camera, strikeMs);
 * volume.paint(scene, camera, tMs);
 */

import * as THREE from 'three';
import { WashPainter } from './wash/painter.js';
import type { VolumeSubstrate } from './substrate.js';

export class VolumeStage {
	readonly group = new THREE.Group();
	readonly #renderer: THREE.WebGLRenderer;
	readonly #painter: WashPainter;
	#substrate: VolumeSubstrate | null = null;
	#warmed = false;

	constructor(renderer: THREE.WebGLRenderer) {
		this.#renderer = renderer;
		// The pigment is authored in display space: no tone map, no conversion.
		this.#renderer.toneMapping = THREE.NoToneMapping;
		this.#renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
		this.#painter = new WashPainter(renderer);
		this.group.name = 'volume-substrate';
		this.group.add(...this.#painter.meshes);
	}

	/**
	 * Builds what can be paid for before a seal is closed. The painter's
	 * program for an element is built on `attach`, inside the charge beat.
	 */
	warm(scene: THREE.Scene, camera: THREE.Camera): void {
		if (this.#warmed) {
			return;
		}
		this.#warmed = true;
		this.#renderer.compile(scene, camera);
		this.#painter.warm(camera);
	}

	/**
	 * Points the volume at one cast: its element row, its channels, and the
	 * moment its strike lands on the cast clock.
	 */
	attach(
		substrate: VolumeSubstrate,
		scene: THREE.Scene,
		camera: THREE.Camera,
		strikeMs: number
	): void {
		this.#substrate = substrate;
		this.#painter.attach(substrate, strikeMs);
		// Compile the element's program now, during the charge, rather than on
		// the first frame the body shows.
		this.#renderer.compile(scene, camera);
	}

	/** One paint and redraw at `tMs`. The camera must already be aimed. */
	paint(scene: THREE.Scene, camera: THREE.Camera, tMs: number): void {
		const substrate = this.#substrate;
		if (!substrate) {
			return;
		}
		this.group.updateWorldMatrix(true, false);
		this.#painter.paint(substrate, camera, tMs, this.group.matrixWorld);
		this.#renderer.render(scene, camera);
	}

	/** Redraw what already stands, for a frame that advanced no paintable step. */
	present(scene: THREE.Scene, camera: THREE.Camera): void {
		if (!this.#substrate) {
			return;
		}
		this.#renderer.render(scene, camera);
	}

	/** Drops the cast in flight: no channels and nothing on the page. */
	detach(): void {
		this.#substrate = null;
		this.#painter.detach();
	}

	dispose(): void {
		this.#painter.dispose();
	}
}
