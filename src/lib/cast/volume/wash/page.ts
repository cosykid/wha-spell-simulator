/**
 * @file Where the seal sits on the page: the few numbers that turn a seal unit
 * into pixels of the drawing buffer, and the limits on what is drawn on the
 * paper. The painter reads the frame off the camera once a paint, and
 * everything that works in pixels shares it.
 */

import * as THREE from 'three';

/**
 * Seal units from the seal's centre, measured across the paper, at which the
 * paper ends. Nothing lying on the paper is painted past it.
 */
export const PAGE_EDGE = 1.7;

/**
 * Seal units from the seal's centre at which a lit page's shade starts to
 * thin. It is gone by `PAGE_EDGE`, so the shade never meets the paper's end.
 */
export const SHADE_FROM = 0.3;

/**
 * The strike is drawn on the paper from this long before it lands to this long
 * after, in seconds.
 */
export const STRIKE_DRAWN = { before: 0.5, after: 0.6 } as const;

/** True while the strike is being drawn, `sinceStrike` seconds after it landed. */
export function strikeDrawn(sinceStrike: number): boolean {
	return sinceStrike > -STRIKE_DRAWN.before && sinceStrike < STRIKE_DRAWN.after;
}

export interface PageFrame {
	/** The drawing buffer's size. */
	width: number;
	height: number;
	/** The seal's centre, in pixels from the page's bottom left. */
	centerX: number;
	centerY: number;
	/** How many pixels one seal unit measures across the page. */
	pxPerUnit: number;
	/** How much the tilted paper squashes a ground circle, 0..1. */
	squash: number;
}

const origin = new THREE.Vector3();
const across = new THREE.Vector3();
const toward = new THREE.Vector3();

/**
 * Reads where the seal sits on a page of the given size. `sealWorld` is the
 * matrix seal space is drawn under.
 */
export function framePage(
	camera: THREE.Camera,
	sealWorld: THREE.Matrix4,
	width: number,
	height: number
): PageFrame {
	origin.set(0, 0, 0).applyMatrix4(sealWorld).project(camera);
	across.set(1, 0, 0).applyMatrix4(sealWorld).project(camera);
	// A unit toward the viewer on the paper, against a unit across it.
	toward.set(0, 1, 0).applyMatrix4(sealWorld).project(camera);
	const pxPerUnit = Math.max(1, Math.abs(across.x - origin.x) * 0.5 * width);
	return {
		width,
		height,
		centerX: (origin.x * 0.5 + 0.5) * width,
		centerY: (origin.y * 0.5 + 0.5) * height,
		pxPerUnit,
		squash: Math.max(0.05, (Math.abs(toward.y - origin.y) * 0.5 * height) / pxPerUnit)
	};
}
