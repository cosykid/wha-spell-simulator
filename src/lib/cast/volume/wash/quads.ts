/**
 * @file A batch of quads drawn in one call, each corner carrying its quad's
 * own numbers.
 *
 * This is instancing done by hand. A renderer with no GPU behind it runs an
 * instanced draw as one draw per instance, and a thousand dabs then cost a
 * thousand draws of bookkeeping before a pixel is shaded. Copying a quad's
 * numbers to its four corners is a few thousand floats and one draw
 * everywhere.
 *
 * @example
 * const batch = new QuadBatch(TRACER_BUDGET, { iAt: 3, iGlow: 1 });
 * batch.of('iAt').set([x, y, z], count * 3);
 * batch.of('iGlow')[count] = glow;
 * batch.commit(count + 1);
 */

import * as THREE from 'three';

/** A quad's corners, -1..1 on both axes, and the two triangles drawn through them. */
const CORNERS = [-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0];
const TRIANGLES = [0, 1, 2, 0, 2, 3];

export class QuadBatch<Name extends string> {
	/** `position` is a corner. Every other attribute is its quad's, the same at all four. */
	readonly geometry = new THREE.BufferGeometry();
	readonly #quads = new Map<Name, Float32Array>();
	readonly #corners = new Map<Name, THREE.BufferAttribute>();

	/** Room for `capacity` quads, each with the named attributes of the given sizes. */
	constructor(capacity: number, sizes: Record<Name, number>) {
		const position = new Float32Array(capacity * CORNERS.length);
		const index = new (capacity * 4 > 65535 ? Uint32Array : Uint16Array)(capacity * 6);
		for (let quad = 0; quad < capacity; quad += 1) {
			position.set(CORNERS, quad * CORNERS.length);
			index.set(
				TRIANGLES.map((corner) => quad * 4 + corner),
				quad * 6
			);
		}
		this.geometry.setAttribute('position', new THREE.BufferAttribute(position, 3));
		this.geometry.setIndex(new THREE.BufferAttribute(index, 1));
		for (const name of Object.keys(sizes) as Name[]) {
			const size = sizes[name];
			const corners = new THREE.BufferAttribute(new Float32Array(capacity * 4 * size), size);
			corners.setUsage(THREE.DynamicDrawUsage);
			this.geometry.setAttribute(name, corners);
			this.#corners.set(name, corners);
			this.#quads.set(name, new Float32Array(capacity * size));
		}
		this.geometry.setDrawRange(0, 0);
	}

	/** How many quads were last committed. */
	get count(): number {
		return this.geometry.drawRange.count / 6;
	}

	/** One attribute's numbers, quad after quad. Write the quads here, then commit them. */
	of(name: Name): Float32Array {
		return this.#quads.get(name) as Float32Array;
	}

	/** Hands the first `count` quads over to be drawn. */
	commit(count: number): void {
		for (const [name, corners] of this.#corners) {
			if (count === 0) break;
			const size = corners.itemSize;
			const from = this.of(name);
			const to = corners.array as Float32Array;
			for (let quad = 0; quad < count; quad += 1) {
				for (let k = 0; k < size; k += 1) {
					const value = from[quad * size + k];
					const at = quad * 4 * size + k;
					to[at] = value;
					to[at + size] = value;
					to[at + 2 * size] = value;
					to[at + 3 * size] = value;
				}
			}
			corners.clearUpdateRanges();
			corners.addUpdateRange(0, count * 4 * size);
			corners.needsUpdate = true;
		}
		this.geometry.setDrawRange(0, count * 6);
	}

	dispose(): void {
		this.geometry.dispose();
	}
}
