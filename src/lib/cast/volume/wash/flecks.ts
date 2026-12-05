/**
 * @file The wash field's flecks: a tight dab on the head of one tracer in a
 * few, and on every mote of the medium. Embers, spray, grit and glints. They
 * add up into the marks image's fleck channel, where the compositor shows
 * them at a level of their own.
 */

import * as THREE from 'three';
import { clamp } from '../../../utils/geometry.js';
import { TRACER_BUDGET } from '../tuning.js';
import { QuadBatch } from './quads.js';
import { ADDED } from './sums.js';
import type { WashCover } from './cover.js';
import type { WashStyle } from './style.js';
import type { VolumeSubstrate } from '../substrate.js';

/** A round fleck's half width in standard deviations. Past it there is nothing left of it. */
const DAB_REACH = 5;
/** The same for a star, whose arms run far further than a round fleck does. */
const STAR_REACH = 13;
/** Pixels past a fleck's square its mark reaches. The compositor reads a fleck at its own pixel. */
const MARGIN = 2;

const FLECK_VERTEX = /* glsl */ `
attribute vec3 iAt;
attribute float iGlow;
uniform float uReach;
varying vec2 vFromHead;
varying float vGlow;
void main() {
	vec4 head = modelViewMatrix * vec4(iAt, 1.0);
	vFromHead = position.xy * uReach;
	vGlow = iGlow;
	gl_Position = projectionMatrix * vec4(head.xy + vFromHead, head.z, 1.0);
}
`;

const FLECK_FRAGMENT = /* glsl */ `
uniform float uFleckSigma;
uniform float uFleckStar;
varying vec2 vFromHead;
varying float vGlow;
void main() {
	float dab = exp(-0.5 * dot(vFromHead, vFromHead) / (uFleckSigma * uFleckSigma));
	// A star falls off slowest along the page's own axes, which gives it arms.
	float arms = sqrt(abs(vFromHead.x)) + sqrt(abs(vFromHead.y));
	float star = exp(-arms * arms / (5.0 * uFleckSigma));
	gl_FragColor = vec4(0.0, 0.0, mix(dab, star, uFleckStar) * vGlow, 0.0);
}
`;

export class WashFlecks {
	readonly mesh: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>;
	readonly #batch = new QuadBatch(TRACER_BUDGET, { iAt: 3, iGlow: 1 });

	constructor() {
		this.mesh = new THREE.Mesh(
			this.#batch.geometry,
			new THREE.ShaderMaterial({
				uniforms: {
					uReach: { value: 0.1 },
					uFleckSigma: { value: 0.02 },
					uFleckStar: { value: 0 }
				},
				vertexShader: FLECK_VERTEX,
				fragmentShader: FLECK_FRAGMENT,
				...ADDED
			})
		);
		this.mesh.frustumCulled = false;
	}

	/** Writes one fleck per tracer that throws one, at cast time `tSec`, and marks it. */
	fill(substrate: VolumeSubstrate, style: WashStyle, tSec: number, cover: WashCover): void {
		const at = this.#batch.of('iAt');
		const glow = this.#batch.of('iGlow');
		const { fleck } = style;
		const reach = style.fleckSigma * (DAB_REACH + (STAR_REACH - DAB_REACH) * fleck.star);
		// A row that shows no flecks draws none.
		if (fleck.amount <= 0 && fleck.inBody <= 0) {
			this.empty();
			return;
		}
		let count = 0;
		for (const channel of substrate.channels) {
			// The medium shows as motes, as loud as the medium is thick.
			const medium = channel.kind === 'shimmer';
			const deposit = medium ? 0 : channel.emitter.deposit;
			const motes = medium ? Math.min(1, channel.emitter.rate * 3) * style.medium.fleck : 0;
			if (deposit <= 0 && motes <= 0) continue;
			const { pos, vel, alive, fade, capacity } = channel.tracers;
			// A fleck is one tracer in a few. Every mote is one.
			const every = medium ? 1 : style.fleckEvery;
			for (let i = 0; i < capacity && count < TRACER_BUDGET; i += every) {
				if (!alive[i] || fade[i] < 0.02) continue;
				let thrown = fade[i] * motes;
				if (!medium) {
					const speed = Math.hypot(vel[i * 3], vel[i * 3 + 1], vel[i * 3 + 2]);
					// A fleck outlasts the body it left: an ember still glows where
					// the flame around it has gone.
					const lasting = fleck.lasts + (1 - fleck.lasts) * fade[i];
					thrown = lasting * deposit * clamp(speed / style.fleckSpeed);
				}
				thrown *= 1 - fleck.twinkle * (0.5 + 0.5 * Math.sin(tSec * 9 + i * 2.4));
				if (thrown <= 0) continue;
				at[count * 3] = pos[i * 3];
				at[count * 3 + 1] = pos[i * 3 + 1];
				at[count * 3 + 2] = pos[i * 3 + 2];
				glow[count] = thrown;
				cover.square(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2], reach, MARGIN);
				count += 1;
			}
		}
		this.#batch.commit(count);
		const uniforms = this.mesh.material.uniforms;
		uniforms.uReach.value = reach;
		uniforms.uFleckSigma.value = style.fleckSigma;
		uniforms.uFleckStar.value = fleck.star;
	}

	/** Leaves nothing to draw. */
	empty(): void {
		this.#batch.commit(0);
	}

	/** Leaves one fleck of no glow, which builds the program and paints nothing. */
	prime(): void {
		this.#batch.of('iGlow')[0] = 0;
		this.#batch.commit(1);
	}

	dispose(): void {
		this.#batch.dispose();
		this.mesh.material.dispose();
	}
}
