/**
 * @file What one term of the flow says at one place, for the suites that pin
 * a term on its own.
 *
 * A helper, not a suite: the runner glob only picks up `*.test.ts`.
 *
 * @example
 * assert.ok(at(term, 0, 0, 0.5).uz > 0);
 */

import assert from 'node:assert/strict';

import { blankSample, type FieldSample, type FieldTerm } from '../src/lib/cast/field/field.js';

/** What one term says at one place. */
export function at(term: FieldTerm, x: number, y: number, z: number): FieldSample {
	const sample = blankSample();
	sample.x = x;
	sample.y = y;
	sample.z = z;
	term.add(sample, 0);
	return sample;
}

export function near(actual: number, expected: number, message: string, within = 1e-9): void {
	assert.ok(Math.abs(actual - expected) <= within, `${message}: ${actual} is not ${expected}`);
}

/** Whether a term left a sample exactly as it found it. */
export function untouched(sample: FieldSample): boolean {
	const drive = Math.hypot(sample.ux, sample.uy, sample.uz, sample.ax, sample.ay, sample.az);
	return drive + sample.hold + sample.fed + sample.lift + sample.keep + sample.calm === 0;
}
