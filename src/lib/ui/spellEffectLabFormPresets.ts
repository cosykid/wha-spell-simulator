/**
 * @file The lab presets for the forms: what two sign families make together
 * that neither makes alone (R-36, R-40 to R-44). Each is the smallest seal
 * that draws its form, so a tile shows the form and nothing beside it.
 * `spellEffectLabPresets.ts` lists them last, so the golden corpus keeps one
 * order.
 */

import { inward, signsAt, verbSigns, type LabPreset } from './spellEffectLabSigns.js';
import type { Recognition } from '../types.js';

/** Column signs facing the seal, which stand one column however many are drawn (R-05). */
function columnsAt(angles: number[]): Recognition[] {
	return signsAt(angles, (angleDeg) => ({
		id: 'column',
		manifestation: 'column',
		facingDeg: inward(angleDeg)
	}));
}

/** Dispersion signs turned out of the seal, which pour low and wide (R-33). */
function dispersionAt(angles: number[]): Recognition[] {
	return signsAt(angles, (angleDeg) => ({
		id: 'dispersion',
		manifestation: 'dispersion',
		facingDeg: angleDeg
	}));
}

/** Signs drawn across the ring, all turning it the same way: a whirl's columns or a twisting pull. */
function acrossAt(angles: number[], manifestation: 'column' | 'pull'): Recognition[] {
	return signsAt(angles, (angleDeg) => ({
		id: manifestation,
		manifestation,
		facingDeg: (angleDeg + 90) % 360
	}));
}

export const FORM_PRESETS: LabPreset[] = [
	{
		id: 'thunderhead',
		label: 'Columns ×3 + billowing ×2 — thunderhead',
		description:
			'R-36: a bank drawn over a standing column stands on its crown, spreads out past it and rains.',
		signs: [...columnsAt([90, 210, 330]), ...verbSigns('billowing', 'billowing', [30, 150])]
	},
	{
		id: 'palm',
		label: 'Columns ×4 + dispersion ×2 — palm',
		description:
			'R-40: dispersion beside a standing column pours from its crown. The column rises and arcs fall from its top all round it.',
		// The dispersion signs fold with the columns (R-08), so they face each
		// other across the seal and leave the column standing straight.
		signs: [...columnsAt([45, 135, 225, 315]), ...dispersionAt([0, 180])]
	},
	{
		id: 'shrapnel',
		label: 'Crush ×3 + dispersion ×2 — shrapnel',
		description:
			'R-41: the crumbs of a crush are what dispersion pours. Each break throws its grains out over the page.',
		signs: [...verbSigns('crush', 'crush', [90, 210, 330]), ...dispersionAt([30, 150])]
	},
	{
		id: 'waterspout',
		label: 'Columns ×3 + pull ×2 — waterspout',
		description:
			'R-42: a column standing in a straight pull is turned with the drain it stands in. A spout climbs out of a whirlpool.',
		signs: [
			...columnsAt([90, 210, 330]),
			...signsAt([30, 150], (angleDeg) => ({
				id: 'pull',
				manifestation: 'pull',
				facingDeg: inward(angleDeg)
			}))
		]
	},
	{
		id: 'moons',
		label: 'Float ×2 + collection ×2 — moons',
		description:
			'R-43: what float bears and collection keeps goes round the seal as separate bodies, and leaves on a tangent when it is let go.',
		signs: [
			...verbSigns('float', 'float', [0, 180]),
			...verbSigns('collection', 'collection', [90, 270])
		]
	},
	{
		id: 'eye',
		label: 'Columns ×4 + pulls ×3 + billowing ×2 — clear eye',
		description:
			'R-44: a twisting pull keeps its eye clear. The bank the billowing signs would raise over the whirl is held back, so the whirl and its inflow stand alone.',
		// The whirl is here so the tile shows more than a pull. A twisting pull and
		// a bank alone render as `pull-vortex` does, which is the ruling.
		signs: [
			...acrossAt([0, 90, 180, 270], 'column'),
			...acrossAt([45, 165, 285], 'pull'),
			...verbSigns('billowing', 'billowing', [135, 315])
		]
	}
];
