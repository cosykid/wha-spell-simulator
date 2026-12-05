/**
 * @file How a lab preset fakes a drawn sign: the `Recognition` a real drawing
 * would produce, built from a ring position and a facing. Every preset list
 * is written with these, so the pipeline below the reading can be exercised
 * without drawing anything.
 *
 * @example
 * signsAt([90, 210, 330], (angleDeg) => ({ id: 'column', manifestation: 'column', facingDeg: inward(angleDeg) }));
 */

import { normalizeAngleDeg } from '../utils/geometry.js';
import type { Recognition } from '../types.js';

interface PresetSignSpec {
	id: string;
	manifestation: string;
	/** Ring position bearing: 0 = east, 90 = top. */
	angleDeg: number;
	/** Bearing the sign points toward. */
	facingDeg: number;
	radialFacing?: Recognition['radialFacing'];
	sizeNorm?: number;
}

export interface LabPreset {
	id: string;
	label: string;
	description: string;
	/** A material-specific example can override the lab's water default. */
	sigil?: string;
	signs: Recognition[];
}

export function presetSign({
	id,
	manifestation,
	angleDeg,
	facingDeg,
	radialFacing = 'unclear',
	sizeNorm = 0.16
}: PresetSignSpec): Recognition {
	// Facing travels the way real recognitions carry it: as the ML pose head's
	// rotationOffsetDeg (see `readFacing` in compiler/reading/facing.ts).
	const twistDeg = facingDeg - (angleDeg + 180);
	return {
		candidateId: `preset-${id}-${angleDeg}`,
		strokeIds: [],
		id,
		displayName: id,
		kind: 'sign',
		recognized: true,
		recognitionStatus: 'valid',
		confidence: 0.92,
		neatness: 0.88,
		layer: 'outer',
		nearBoundary: false,
		angleDeg,
		radiusNorm: 0.8,
		sizeNorm,
		// The ink a hand-drawn sign measures, as a share of the ring's
		// circumference: half a ring radius, as the reference spells draw it.
		lengthNorm: 0.08,
		orientationDeg: facingDeg % 180,
		directedOrientationDeg: facingDeg,
		rotationOffsetDeg: normalizeAngleDeg(-(twistDeg + angleDeg + 90)),
		radialFacing,
		overdrawAmount: 0,
		element: null,
		semantic: { manifestation, directionMode: 'inward' },
		referenceSizeNorm: sizeNorm,
		shape: {},
		diagnostics: { ml: { accepted: true } }
	} as unknown as Recognition;
}

export function inward(angleDeg: number): number {
	return (angleDeg + 180) % 360;
}

export function signsAt(
	angles: number[],
	spec: (angleDeg: number) => Omit<PresetSignSpec, 'angleDeg'>
): Recognition[] {
	return angles.map((angleDeg) => presetSign({ angleDeg, ...spec(angleDeg) }));
}

/** Signs of a family that ignores facing: its ink is all that counts. */
export function verbSigns(id: string, manifestation: string, angles: number[]): Recognition[] {
	return signsAt(angles, (angleDeg) => ({ id, manifestation, facingDeg: inward(angleDeg) }));
}
