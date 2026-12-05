/**
 * @file The wash field's dabs: every tracer of the body splatted as a soft
 * capsule from where it was a moment ago to where it is, so fast matter is a
 * stroke and still matter is a round dab. The capsules add up into the body
 * image's two sums.
 */

import * as THREE from 'three';
import { clamp } from '../../../utils/geometry.js';
import { TRACER_BUDGET } from '../tuning.js';
import { QuadBatch } from './quads.js';
import { ADDED, REACH } from './sums.js';
import type { WashCover } from './cover.js';
import type { WashStyle } from './style.js';
import type { VolumeSubstrate } from '../substrate.js';

const DAB_VERTEX = /* glsl */ `
attribute vec3 iHead;
attribute vec3 iTail;
attribute vec2 iData;
uniform float uSigma;
varying vec2 vLocal;
varying float vLen;
varying vec2 vData;
void main() {
	vec4 head = modelViewMatrix * vec4(iHead, 1.0);
	vec4 tail = modelViewMatrix * vec4(iTail, 1.0);
	vec2 axis = head.xy - tail.xy;
	float len = length(axis);
	vec2 dir = len > 1e-5 ? axis / len : vec2(1.0, 0.0);
	vec2 across = vec2(-dir.y, dir.x);
	float reach = uSigma * ${REACH.toFixed(1)};
	float along = position.x > 0.0 ? len + reach : -reach;
	vec2 at = tail.xy + dir * along + across * position.y * reach;
	vLocal = vec2(along, position.y * reach);
	vLen = len;
	vData = iData;
	gl_Position = projectionMatrix * vec4(at, head.z, 1.0);
}
`;

const DAB_FRAGMENT = /* glsl */ `
uniform float uSigma;
varying vec2 vLocal;
varying float vLen;
varying vec2 vData;
void main() {
	float cut = exp(-0.5 * ${(REACH * REACH).toFixed(2)});
	float ax = vLocal.x - clamp(vLocal.x, 0.0, vLen);
	float d2 = ax * ax + vLocal.y * vLocal.y;
	float body = max(0.0, exp(-0.5 * d2 / (uSigma * uSigma)) - cut);
	// A smeared dab holds the matter of a round one, spread thinner.
	body *= vData.x / (1.0 + vLen / (2.5 * uSigma));
	gl_FragColor = vec4(body, body * vData.y, 0.0, 0.0);
}
`;

export class WashDabs {
	readonly mesh: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>;
	/** A dab's two ends, then its weight and its heat. */
	readonly #batch = new QuadBatch(TRACER_BUDGET, { iHead: 3, iTail: 3, iData: 2 });

	constructor() {
		this.mesh = new THREE.Mesh(
			this.#batch.geometry,
			new THREE.ShaderMaterial({
				uniforms: { uSigma: { value: 0.07 } },
				vertexShader: DAB_VERTEX,
				fragmentShader: DAB_FRAGMENT,
				...ADDED
			})
		);
		this.mesh.frustumCulled = false;
	}

	/** Where each dab's tracer is, three numbers a dab, for what else is drawn from them. */
	get heads(): Float32Array {
		return this.#batch.of('iHead');
	}

	get count(): number {
		return this.#batch.count;
	}

	/**
	 * Writes one dab per visible tracer of the body and marks where each lands.
	 * `margin` is how far the compositor reads the body from a pixel.
	 */
	fill(substrate: VolumeSubstrate, style: WashStyle, cover: WashCover, margin: number): void {
		const head = this.heads;
		const tail = this.#batch.of('iTail');
		const data = this.#batch.of('iData');
		const reach = style.sigma * REACH;
		let count = 0;
		for (const channel of substrate.channels) {
			// The medium is never part of the body (R-10).
			const deposit = channel.kind === 'shimmer' ? 0 : channel.emitter.deposit;
			if (deposit <= 0) continue;
			const { pos, vel, wake, alive, fade, youth, capacity } = channel.tracers;
			for (let i = 0; i < capacity && count < TRACER_BUDGET; i += 1) {
				if (!alive[i] || fade[i] < 0.02) continue;
				const at = count * 3;
				const x = pos[i * 3];
				const y = pos[i * 3 + 1];
				const z = pos[i * 3 + 2];
				head[at] = x;
				head[at + 1] = y;
				head[at + 2] = z;
				tail[at] = x + (wake[i * 3] - x) * style.smear;
				tail[at + 1] = y + (wake[i * 3 + 1] - y) * style.smear;
				tail[at + 2] = z + (wake[i * 3 + 2] - z) * style.smear;
				const speed = Math.hypot(vel[i * 3], vel[i * 3 + 1], vel[i * 3 + 2]);
				const heat =
					style.heat.youth * youth[i] +
					style.heat.speed * clamp(speed / 3) +
					style.heat.height * clamp(z / 2.2);
				data[count * 2] = fade[i] * deposit;
				data[count * 2 + 1] = clamp(heat);
				cover.segment(head, tail, at, reach, margin);
				count += 1;
			}
		}
		this.#batch.commit(count);
		this.mesh.material.uniforms.uSigma.value = style.sigma;
	}

	/** Leaves nothing to draw. */
	empty(): void {
		this.#batch.commit(0);
	}

	/** Leaves one dab of no weight, which builds the program and paints nothing. */
	prime(): void {
		this.#batch.of('iData').fill(0, 0, 2);
		this.#batch.commit(1);
	}

	dispose(): void {
		this.#batch.dispose();
		this.mesh.material.dispose();
	}
}
