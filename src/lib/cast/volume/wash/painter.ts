/**
 * @file The wash painter: the cast's matter painted as ink and wash. It splats
 * the live tracers into the wash field, then lays one pass of the compositor
 * over the part of the page the field touched.
 *
 * It is stateless per paint. The field is redrawn from the tracer arrays every
 * time, so pixels are a pure function of the CPU state, the camera and the
 * cast clock, which is what lets a fresh replay and an incremental one agree.
 *
 * @example
 * const painter = new WashPainter(renderer);
 * group.add(...painter.meshes);
 * painter.attach(substrate, strikeMs);
 * painter.paint(substrate, camera, tMs, group.matrixWorld);
 */

import * as THREE from 'three';
import { washCompositeMaterial, type WashCompositeHandles } from './composite.js';
import { WashCover } from './cover.js';
import { WashField } from './field.js';
import { framePage, strikeDrawn } from './page.js';
import { WASH_STYLE } from './table.js';
import type { VolumeElement } from '../elements.js';
import type { VolumeSubstrate } from '../substrate.js';

/** Pixels past the paper's edge the strike's mark reaches. It is drawn at its own pixel. */
const STRIKE_MARGIN = 2;
/** The share of the afterglow that has to pass before a cast's residue starts to go. */
const RESIDUE_STAYS = 0.4;
/** A lit page's shade under this is not worth painting the whole paper for. */
const FAINTEST_SHADE = 0.01;

export class WashPainter {
	/** What the painter hangs under the volume's group, in seal space. */
	readonly meshes: readonly THREE.Object3D[];
	/** The compositor, one quad per run of the cover's tiles. It hangs in the stage's own scene. */
	readonly #mesh: THREE.Mesh<THREE.InstancedBufferGeometry, THREE.Material>;
	readonly #renderer: THREE.WebGLRenderer;
	readonly #field = new WashField();
	readonly #cover = new WashCover();
	readonly #runs = new THREE.InstancedBufferAttribute(this.#cover.runs, 3);
	readonly #idle = new THREE.MeshBasicMaterial({ visible: false });
	readonly #size = new THREE.Vector2();
	#composite: WashCompositeHandles | null = null;
	#element: VolumeElement | null = null;
	#strikeMs = 0;

	constructor(renderer: THREE.WebGLRenderer) {
		this.#renderer = renderer;
		const geometry = new THREE.InstancedBufferGeometry();
		geometry.setAttribute(
			'position',
			new THREE.Float32BufferAttribute([0, 0, 0, 1, 0, 0, 1, 1, 0, 0, 1, 0], 3)
		);
		geometry.setIndex([0, 1, 2, 0, 2, 3]);
		this.#runs.setUsage(THREE.DynamicDrawUsage);
		geometry.setAttribute('iRun', this.#runs);
		geometry.instanceCount = 0;
		this.#mesh = new THREE.Mesh(geometry, this.#idle);
		this.#mesh.frustumCulled = false;
		this.#mesh.name = 'wash-painter';
		this.meshes = [this.#mesh];
	}

	/**
	 * Builds the field's programs, which are the same for every element, so the
	 * first cast does not pay for them inside its charge.
	 */
	warm(camera: THREE.Camera): void {
		this.#field.warm(this.#renderer, camera);
	}

	/**
	 * Points the painter at one cast: its element row, whose program is built
	 * once, and the moment its strike lands.
	 */
	attach(substrate: VolumeSubstrate, strikeMs: number): void {
		const element = substrate.element;
		this.#strikeMs = strikeMs;
		if (this.#element === element) {
			return;
		}
		this.#composite?.material.dispose();
		this.#composite = washCompositeMaterial(element, this.#field.images);
		this.#element = element;
		this.#mesh.material = this.#composite.material;
	}

	/** One paint at `tMs`. `sealWorld` is the matrix seal space is drawn under. */
	paint(
		substrate: VolumeSubstrate,
		camera: THREE.Camera,
		tMs: number,
		sealWorld: THREE.Matrix4
	): void {
		const composite = this.#composite;
		if (!composite || !this.#element) {
			return;
		}
		this.#renderer.getDrawingBufferSize(this.#size);
		const width = Math.max(4, Math.round(this.#size.x));
		const height = Math.max(4, Math.round(this.#size.y));
		const page = framePage(camera, sealWorld, width, height);
		const sinceStrike = (tMs - this.#strikeMs) / 1000;

		this.#cover.open(page, camera, sealWorld);
		this.#field.render(
			this.#renderer,
			camera,
			sealWorld,
			substrate,
			WASH_STYLE[this.#element],
			tMs,
			page,
			this.#cover
		);
		// A row that lights the page shades all of it that it does not reach.
		const style = WASH_STYLE[this.#element];
		const presence = style.lit.shade > 0 ? substrate.presence() : 0;
		if (strikeDrawn(sinceStrike) || style.lit.shade * presence > FAINTEST_SHADE) {
			this.#cover.paper(STRIKE_MARGIN);
		}
		this.#mesh.geometry.instanceCount = this.#cover.close();
		this.#runs.needsUpdate = true;

		composite.uResolution.value.set(page.width, page.height);
		composite.uCenter.value.set(page.centerX, page.centerY);
		composite.uPxPerUnit.value = page.pxPerUnit;
		composite.uSquash.value = page.squash;
		composite.uTime.value = tMs / 1000;
		composite.uStrike.value = sinceStrike;
		composite.uPresence.value = presence;
		// Residue outlives the matter that left it, and goes with the afterglow.
		const going = Math.min(1, Math.max(0, (substrate.spent - RESIDUE_STAYS) / (1 - RESIDUE_STAYS)));
		composite.uFadeOut.value = 1 - going * going * (3 - 2 * going);
	}

	/** Drops the cast in flight: nothing in the field, nothing on the page. */
	detach(): void {
		this.#field.clear(this.#renderer);
		this.#mesh.geometry.instanceCount = 0;
	}

	dispose(): void {
		this.#field.dispose();
		this.#composite?.material.dispose();
		this.#idle.dispose();
		this.#mesh.geometry.dispose();
	}
}
