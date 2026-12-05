/**
 * @file The wash compositor's material: one element row's paint style bound to
 * the program in `shader.ts`, as uniforms.
 */

import * as THREE from 'three';
import { INKS } from '../pigment.js';
import { WASH_VERTEX, washFragment } from './shader.js';
import { WASH_STYLE } from './table.js';
import type { VolumeElement } from '../elements.js';
import type { WashImages } from './field.js';
import type { WashStyle } from './style.js';

/** The uniforms a paint drives. Everything else is the element's own row. */
export interface WashCompositeHandles {
	material: THREE.ShaderMaterial;
	uTime: { value: number };
	/** Seconds since the strike, negative before it. */
	uStrike: { value: number };
	uResolution: { value: THREE.Vector2 };
	uCenter: { value: THREE.Vector2 };
	uPxPerUnit: { value: number };
	/** How much the tilted paper squashes a ground circle, 0..1. */
	uSquash: { value: number };
	/** How much of the cast's residue is left to show, 1 until the afterglow takes it. */
	uFadeOut: { value: number };
	/** How much of the spell's own matter is showing, 0..1. */
	uPresence: { value: number };
}

/** The compositor for one element row, reading the given images. */
export function washCompositeMaterial(
	element: VolumeElement,
	images: WashImages
): WashCompositeHandles {
	const style: WashStyle = WASH_STYLE[element];
	const ink = INKS[element];
	const uTime = { value: 0 };
	const uStrike = { value: -1 };
	const uResolution = { value: new THREE.Vector2(1, 1) };
	const uCenter = { value: new THREE.Vector2(0, 0) };
	const uPxPerUnit = { value: 100 };
	const uSquash = { value: 0.5 };
	const uFadeOut = { value: 1 };
	const uPresence = { value: 0 };
	const { stain, veil, lit } = style;
	const material = new THREE.ShaderMaterial({
		uniforms: {
			uBody: { value: images.body },
			uMarks: { value: images.marks },
			uGround: { value: images.ground },
			uSites: { value: images.sites },
			uGauge: { value: images.gauge },
			uResidue: { value: images.residue },
			uFadeOut,
			uPresence,
			uStain: { value: new THREE.Vector4(stain.amount, stain.level, stain.soft, stain.ragged) },
			uStainEdge: { value: new THREE.Vector4(stain.fringe, stain.rim, stain.speck, stain.ember) },
			uStainGrain: { value: new THREE.Vector3(...stain.grain) },
			uStainColor: { value: new THREE.Vector3(...stain.color) },
			uStainFringe: { value: new THREE.Vector3(...stain.fringeColor) },
			uStainAccent: { value: new THREE.Vector3(...stain.accent) },
			uVeil: { value: new THREE.Vector4(veil.gain, veil.grain, veil.ragged, veil.amount) },
			uVeilYoung: { value: new THREE.Vector3(...veil.young) },
			uVeilOld: { value: new THREE.Vector3(...veil.old) },
			uLit: { value: new THREE.Vector2(lit.shade, lit.reach) },
			uLitShade: { value: new THREE.Vector3(...lit.color) },
			uResolution,
			uCenter,
			uPxPerUnit,
			uSquash,
			uTime,
			uStrike,
			uLevel: { value: style.level },
			uEdgeSoft: { value: style.edgeSoft },
			uOpacity: { value: style.opacity },
			uAgeFade: { value: style.ageFade },
			uWarp: {
				value: new THREE.Vector4(
					style.warp.amount,
					style.warp.scale,
					style.warp.stretch,
					style.warp.aged
				)
			},
			uLick: {
				value: new THREE.Vector4(
					style.lick.cut,
					style.lick.across,
					style.lick.along,
					style.lick.rise
				)
			},
			uTone: {
				value: new THREE.Vector4(
					style.tone.base,
					style.tone.heat,
					style.tone.depth,
					style.tone.span
				)
			},
			uToneLit: { value: style.tone.lit },
			uBands: { value: new THREE.Vector2(style.bands, style.bandSoft) },
			uPool: { value: new THREE.Vector3(style.pool.amount, style.pool.width, style.pool.drop) },
			uLine: {
				value: new THREE.Vector4(
					style.line.width,
					style.line.alpha,
					style.line.wobble,
					style.line.turned
				)
			},
			uInk: { value: new THREE.Vector3(ink[0], ink[1], ink[2]) },
			uShine: {
				value: new THREE.Vector4(
					style.shine.amount,
					style.shine.from,
					style.shine.to,
					style.shine.swell
				)
			},
			uShineColor: { value: new THREE.Vector3(...style.shine.color) },
			uStroke: {
				value: new THREE.Vector4(
					style.stroke.from,
					style.stroke.to,
					style.stroke.inBody,
					style.stroke.loose
				)
			},
			uStrokeColor: { value: new THREE.Vector3(...style.stroke.color) },
			uStrokeDark: { value: new THREE.Vector2(style.stroke.edge, style.stroke.edgeLoose) },
			uFleck: {
				value: new THREE.Vector4(
					style.fleck.amount,
					style.fleck.level,
					style.fleck.tone,
					style.fleck.inBody
				)
			},
			uCells: {
				value: new THREE.Vector3(style.cells.contrast, style.cells.bulge, style.cells.seam)
			},
			uCellFace: { value: new THREE.Vector2(style.cells.grade, style.cells.split) },
			uPuff: {
				value: new THREE.Vector4(
					style.puff.amount,
					style.puff.size,
					style.puff.rise,
					style.puff.shade
				)
			},
			uHalo: {
				value: new THREE.Vector4(
					style.halo.amount,
					style.halo.tone,
					style.halo.falloff,
					style.halo.spent
				)
			},
			uCast: {
				value: new THREE.Vector3(style.ground.amount, style.ground.glow, style.ground.gain)
			},
			uGrain: { value: style.grain }
		},
		vertexShader: WASH_VERTEX,
		fragmentShader: washFragment(element, style),
		transparent: true,
		depthTest: false,
		depthWrite: false,
		// The seal root mirrors space, which would turn the tiles' backs to the
		// camera and cull them.
		side: THREE.DoubleSide,
		// Premultiplied over: pigment composites, it never adds to neon.
		blending: THREE.CustomBlending,
		blendSrc: THREE.OneFactor,
		blendDst: THREE.OneMinusSrcAlphaFactor,
		blendSrcAlpha: THREE.OneFactor,
		blendDstAlpha: THREE.OneMinusSrcAlphaFactor
	});
	return {
		material,
		uTime,
		uStrike,
		uResolution,
		uCenter,
		uPxPerUnit,
		uSquash,
		uFadeOut,
		uPresence
	};
}
