/**
 * @file `BodyPainter`, the seam between the volume's stage and whatever paints
 * a cast's matter. The stage holds one and never asks which.
 */

import type * as THREE from 'three';
import type { VolumeSubstrate } from './substrate.js';

export interface BodyPainter {
	/** What the painter hangs under the volume's group, in seal space. */
	readonly meshes: readonly THREE.Object3D[];
	/**
	 * Builds what can be built before any cast exists, so the first cast does
	 * not pay for it inside its charge.
	 */
	warm(camera: THREE.Camera): void;
	/** Points the painter at one cast and the moment its strike lands. */
	attach(substrate: VolumeSubstrate, strikeMs: number): void;
	/**
	 * One paint at `tMs` on the cast clock. The camera is already aimed, and
	 * `sealWorld` is the matrix seal space is drawn under.
	 */
	paint(
		substrate: VolumeSubstrate,
		camera: THREE.Camera,
		tMs: number,
		sealWorld: THREE.Matrix4
	): void;
	/** Drops the cast in flight and leaves nothing on the page. */
	detach(): void;
	dispose(): void;
}
