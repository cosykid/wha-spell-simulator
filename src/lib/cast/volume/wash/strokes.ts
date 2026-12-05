/**
 * @file The wash field's brush strokes: a tapered ribbon along the path a
 * tracer really took, for a share of the tracers, drawn into the field's
 * stroke channel.
 *
 * Strokes do not add up. Where two cross, the channel keeps the stronger, so
 * a crowd of strokes stays a crowd of lines and never swells into a slab.
 *
 * A stroke is drawn through seven places on the tracer's trail, joined by a
 * curve that passes through all of them, so matter going round a whirl leaves
 * an arc and not a tangent.
 */

import * as THREE from 'three';
import { clamp } from '../../../utils/geometry.js';
import { TRAIL_SPAN_S } from '../trail.js';
import { TRACER_BUDGET } from '../tuning.js';
import { ownShare } from './seat.js';
import type { WashCover } from './cover.js';
import type { WashStyle } from './style.js';
import type { VolumeSubstrate } from '../substrate.js';

/** Places on the trail one stroke is drawn through, its head first. */
const POINTS = 7;
/** Cross-sections one stroke's ribbon is built from. */
const STATIONS = 25;
/** Floats per stroke: its places, then its strength and its own width. */
const STRIDE = POINTS * 3 + 2;
/** Ribbon half width in standard deviations of the stroke. */
const REACH = 2.4;
/** Seal units of path below which a stroke has not been drawn yet. */
const DRAWN_OVER = 0.22;
/** The same for a mote of the medium, which drifts where matter flies. */
const MOTE_DRAWN_OVER = 0.07;
/** Pixels past a ribbon its mark reaches. The compositor reads a stroke at its own pixel. */
const MARGIN = 2;

const STROKE_VERTEX = /* glsl */ `
attribute vec3 iP0;
attribute vec3 iP1;
attribute vec3 iP2;
attribute vec3 iP3;
attribute vec3 iP4;
attribute vec3 iP5;
attribute vec3 iP6;
attribute vec2 iInk;
uniform float uWidth;
varying float vSide;
varying float vStrength;
void main() {
	vec3 places[${POINTS}];
	places[0] = (modelViewMatrix * vec4(iP0, 1.0)).xyz;
	places[1] = (modelViewMatrix * vec4(iP1, 1.0)).xyz;
	places[2] = (modelViewMatrix * vec4(iP2, 1.0)).xyz;
	places[3] = (modelViewMatrix * vec4(iP3, 1.0)).xyz;
	places[4] = (modelViewMatrix * vec4(iP4, 1.0)).xyz;
	places[5] = (modelViewMatrix * vec4(iP5, 1.0)).xyz;
	places[6] = (modelViewMatrix * vec4(iP6, 1.0)).xyz;
	float along = position.x * ${(POINTS - 1).toFixed(1)};
	int span = int(min(floor(along), ${(POINTS - 2).toFixed(1)}));
	float f = along - float(span);
	vec3 a = places[max(span - 1, 0)];
	vec3 b = places[span];
	vec3 c = places[span + 1];
	vec3 d = places[min(span + 2, ${POINTS - 1})];
	vec3 bend = 2.0 * a - 5.0 * b + 4.0 * c - d;
	vec3 twist = 3.0 * b - a - 3.0 * c + d;
	vec3 at = 0.5 * (2.0 * b + (c - a) * f + bend * f * f + twist * f * f * f);
	vec2 heading = 0.5 * ((c - a) + 2.0 * bend * f + 3.0 * twist * f * f).xy;
	vec2 dir = dot(heading, heading) > 1e-10 ? normalize(heading) : vec2(1.0, 0.0);
	// A brush stroke is fullest a little behind its head and lifts to a point
	// at both ends.
	float swell = sin(3.14159 * pow(position.x, 0.62));
	float halfWidth = uWidth * iInk.y * (0.18 + 0.82 * swell) * ${REACH.toFixed(1)};
	at.xy += vec2(-dir.y, dir.x) * position.y * halfWidth;
	vSide = position.y;
	vStrength = iInk.x * sqrt(swell);
	gl_Position = projectionMatrix * vec4(at, 1.0);
}
`;

const STROKE_FRAGMENT = /* glsl */ `
varying float vSide;
varying float vStrength;
void main() {
	float across = vSide * ${REACH.toFixed(1)};
	float cut = exp(-0.5 * ${(REACH * REACH).toFixed(2)});
	float ink = max(0.0, exp(-0.5 * across * across) - cut);
	gl_FragColor = vec4(0.0, 0.0, 0.0, vStrength * ink);
}
`;

export class WashStrokes {
	readonly mesh: THREE.Mesh<THREE.InstancedBufferGeometry, THREE.ShaderMaterial>;
	readonly #strokes = new THREE.InstancedInterleavedBuffer(
		new Float32Array(TRACER_BUDGET * STRIDE),
		STRIDE
	);

	constructor() {
		const geometry = new THREE.InstancedBufferGeometry();
		const corners: number[] = [];
		const index: number[] = [];
		for (let station = 0; station < STATIONS; station += 1) {
			const along = station / (STATIONS - 1);
			corners.push(along, -1, 0, along, 1, 0);
			if (station > 0) {
				const at = station * 2;
				index.push(at - 2, at - 1, at, at - 1, at + 1, at);
			}
		}
		geometry.setAttribute('position', new THREE.Float32BufferAttribute(corners, 3));
		geometry.setIndex(index);
		this.#strokes.setUsage(THREE.DynamicDrawUsage);
		for (let point = 0; point < POINTS; point += 1) {
			geometry.setAttribute(
				`iP${point}`,
				new THREE.InterleavedBufferAttribute(this.#strokes, 3, point * 3)
			);
		}
		geometry.setAttribute(
			'iInk',
			new THREE.InterleavedBufferAttribute(this.#strokes, 2, POINTS * 3)
		);
		geometry.instanceCount = 0;
		this.mesh = new THREE.Mesh(
			geometry,
			new THREE.ShaderMaterial({
				uniforms: { uWidth: { value: 0.02 } },
				vertexShader: STROKE_VERTEX,
				fragmentShader: STROKE_FRAGMENT,
				transparent: true,
				depthTest: false,
				depthWrite: false,
				side: THREE.DoubleSide,
				// The stronger of what is there and what is drawn, on every channel.
				// A stroke writes nothing to the sums, so they pass through untouched.
				blending: THREE.CustomBlending,
				blendEquation: THREE.MaxEquation,
				blendSrc: THREE.OneFactor,
				blendDst: THREE.OneFactor
			})
		);
		this.mesh.frustumCulled = false;
	}

	/** Writes one ribbon per stroke-carrying tracer of the substrate and marks it. */
	fill(substrate: VolumeSubstrate, style: WashStyle, cover: WashCover): void {
		const strokes = this.#strokes.array as Float32Array;
		const span = Math.min(style.strokeSpan, TRAIL_SPAN_S);
		let count = 0;
		for (const channel of substrate.channels) {
			// The medium's motes leave strokes too, as loud as the medium is thick.
			const medium = channel.kind === 'shimmer';
			const deposit = medium ? 1 : channel.emitter.deposit;
			const strength = medium ? Math.min(1, channel.emitter.rate * 3) * style.medium.stroke : 1;
			if (deposit <= 0 || strength <= 0) continue;
			const { pos, trail, alive, fade, capacity } = channel.tracers;
			for (let i = 0; i < capacity && count < TRACER_BUDGET; i += style.strokeEvery) {
				if (!alive[i] || fade[i] < 0.02) continue;
				const at = count * STRIDE;
				let drawn = 0;
				for (let point = 0; point < POINTS; point += 1) {
					const here = at + point * 3;
					trail.at(i, pos, (span * point) / (POINTS - 1), strokes, here);
					if (point > 0) {
						drawn += Math.hypot(
							strokes[here] - strokes[here - 3],
							strokes[here + 1] - strokes[here - 2],
							strokes[here + 2] - strokes[here - 1]
						);
					}
				}
				// Matter standing still leaves no stroke, only a dot of one.
				const moving = clamp(drawn / (medium ? MOTE_DRAWN_OVER : DRAWN_OVER));
				// A stroke round the far side of a form is drawn fainter.
				const near = style.stroke.far + (1 - style.stroke.far) * clamp(0.5 + strokes[at + 1] / 0.3);
				// A stroke is drawn at full strength for as long as its tracer is
				// mostly there, so a thin body is still lined.
				const ink = clamp(fade[i] * deposit * 3) * moving * near * strength;
				if (ink <= 0) continue;
				const width = 0.6 + 0.8 * ownShare(i, 0.37);
				strokes[at + POINTS * 3] = ink;
				strokes[at + POINTS * 3 + 1] = width;
				cover.ribbon(strokes, at, POINTS, style.strokeSigma * width * REACH, MARGIN);
				count += 1;
			}
		}
		this.mesh.geometry.instanceCount = count;
		this.#strokes.needsUpdate = true;
		this.mesh.material.uniforms.uWidth.value = style.strokeSigma;
	}

	/** Leaves nothing to draw. */
	empty(): void {
		this.mesh.geometry.instanceCount = 0;
	}

	/** Leaves one stroke of no ink, which builds the program and paints nothing. */
	prime(): void {
		(this.#strokes.array as Float32Array)[POINTS * 3] = 0;
		this.#strokes.needsUpdate = true;
		this.mesh.geometry.instanceCount = 1;
	}

	dispose(): void {
		this.mesh.geometry.dispose();
		this.mesh.material.dispose();
	}
}
