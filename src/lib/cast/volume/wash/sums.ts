/**
 * @file What the wash field's image passes share: the half-float image a sum
 * is drawn into and how fine it has to be, the blend that adds into it, how
 * far a dab's kernel reaches before it is cut to zero, and the scene a pass
 * draws under seal space.
 */

import * as THREE from 'three';
import { clamp } from '../../../utils/geometry.js';

/** A dab's half width in standard deviations. The kernel is cut to zero there. */
export const REACH = 2.6;

/** The blend every sum is drawn with: plain addition on all four channels. */
export const ADDED = {
	transparent: true,
	depthTest: false,
	depthWrite: false,
	side: THREE.DoubleSide,
	blending: THREE.CustomBlending,
	blendEquation: THREE.AddEquation,
	blendSrc: THREE.OneFactor,
	blendDst: THREE.OneFactor,
	blendSrcAlpha: THREE.OneFactor,
	blendDstAlpha: THREE.OneFactor
} as const;

/** The coarsest a sum's image is ever drawn, as a share of the page. */
const COARSEST = 1 / 8;

/**
 * The share of the page's size a sum of soft dabs is drawn at. Such a sum
 * holds nothing finer than its dabs, so its image needs `perSigma` pixels to
 * one standard deviation of a dab and no more, however big the page is.
 * `sigmaPx` is that deviation in pixels of the page.
 */
export function sumScale(sigmaPx: number, perSigma: number): number {
	// In sixteenths, so a ring drawn a hair bigger does not resize the image.
	return clamp(Math.ceil((perSigma / Math.max(sigmaPx, 1e-3)) * 16) / 16, COARSEST, 1);
}

/** A half-float image to add into. */
export function sumTarget(): THREE.WebGLRenderTarget {
	return new THREE.WebGLRenderTarget(4, 4, {
		type: THREE.HalfFloatType,
		format: THREE.RGBAFormat,
		minFilter: THREE.LinearFilter,
		magFilter: THREE.LinearFilter,
		depthBuffer: false,
		stencilBuffer: false,
		generateMipmaps: false
	});
}

/** A scene of meshes built in seal units, drawn under whatever matrix seal space has. */
export interface SealScene {
	scene: THREE.Scene;
	/** Puts the scene under `sealWorld` for the next render. */
	under(sealWorld: THREE.Matrix4): void;
}

export function sealScene(...meshes: THREE.Object3D[]): SealScene {
	const scene = new THREE.Scene();
	const root = new THREE.Group();
	root.matrixAutoUpdate = false;
	root.add(...meshes);
	scene.add(root);
	return {
		scene,
		under(sealWorld) {
			root.matrix.copy(sealWorld);
			root.matrixWorldNeedsUpdate = true;
		}
	};
}
