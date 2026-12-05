/**
 * @file The lab presets for the kinds past the first redesign: the sign verbs
 * (R-24 to R-28), the layouts that shape a column (R-29), what leaves the seal
 * (R-30, R-31), and the forms from R-33 on. `spellEffectLabPresets.ts` lists
 * them after its own, so the golden corpus keeps one order.
 */

import { inward, signsAt, verbSigns, type LabPreset } from './spellEffectLabSigns.js';

export const KIND_PRESETS: LabPreset[] = [
	{
		id: 'billowing',
		label: 'Billowing ×3 — cloud bank',
		description:
			'R-24: billowing ink raises no column. A bank hangs over the seal, turns over and drifts.',
		signs: verbSigns('billowing', 'billowing', [90, 210, 330])
	},
	{
		id: 'collection',
		label: 'Collection ×3 — rain in',
		description:
			'R-25: matter comes down onto the seal from above and around it, and what arrives is kept.',
		signs: verbSigns('collection', 'collection', [90, 210, 330])
	},
	{
		id: 'float',
		label: 'Float ×3 — weightless',
		description:
			'R-26: nothing is gripped and nothing is thrown. Matter hangs in the air in bodies of its own.',
		signs: verbSigns('float', 'float', [90, 210, 330])
	},
	{
		id: 'crush',
		label: 'Crush ×3 — break to grains',
		description: 'R-27: a lump is raised, squeezed, broken to grains and raised again.',
		signs: verbSigns('crush', 'crush', [90, 210, 330])
	},
	{
		id: 'column-repetition',
		label: 'Columns ×3 + repetition ×2 — rewound beam',
		description: 'R-28: the beam runs, is wound back along the path it took, and runs again.',
		signs: [
			...signsAt([90, 210, 330], (angleDeg) => ({
				id: 'column',
				manifestation: 'column',
				facingDeg: inward(angleDeg)
			})),
			...verbSigns('repetition', 'repetition', [30, 150])
		]
	},
	{
		id: 'column-wall',
		label: 'Columns ×2 — wall',
		description:
			'R-29: two columns driven at each other meet in a sheet across the line they push on.',
		signs: signsAt([90, 270], (angleDeg) => ({
			id: 'column',
			manifestation: 'column',
			facingDeg: inward(angleDeg)
		}))
	},
	{
		id: 'column-helix',
		label: 'Columns ×2 slanted — helix',
		description:
			'R-29: the same two columns drawn slanted. The wall turns and is wound along its height.',
		signs: signsAt([90, 270], (angleDeg) => ({
			id: 'column',
			manifestation: 'column',
			facingDeg: (inward(angleDeg) + 40) % 360
		}))
	},
	{
		id: 'column-sweep',
		label: 'Columns ×2 — one-way wave',
		description:
			'R-31: two columns that point the same way across the seal. The aim has no height in it, so it runs as fronts.',
		signs: signsAt([90, 270], () => ({
			id: 'column',
			manifestation: 'column',
			facingDeg: 270
		}))
	},
	{
		id: 'column-outward',
		label: 'Columns ×3 turned out — sheet',
		description:
			'R-07: columns turned out of the seal push along the paper. A sheet runs out past the ring and stays low.',
		signs: signsAt([90, 210, 330], (angleDeg) => ({
			id: 'column',
			manifestation: 'column',
			facingDeg: angleDeg
		}))
	},
	{
		id: 'dispersion-fountain',
		label: 'Dispersion ×3 — fountain of arcs',
		description:
			'R-33: dispersion signs turned into the seal throw up instead of out. Arcs leave the seal steeply and come down around it.',
		signs: signsAt([90, 210, 330], (angleDeg) => ({
			id: 'dispersion',
			manifestation: 'dispersion',
			facingDeg: inward(angleDeg)
		}))
	},
	{
		id: 'convergence',
		label: 'Convergence ×3 — lance',
		description:
			'R-34: the lens with nothing else on the seal focuses the seal itself. A needle runs straight up and off the page.',
		signs: verbSigns('convergence', 'convergence', [90, 210, 330])
	},
	{
		id: 'column-convergence',
		label: 'Column ×1 + convergence ×2 — leaning lance',
		description:
			'R-34: a column under the lens is a lance. It leans where the column points and does not stop at a reach.',
		signs: [
			...signsAt([0], (angleDeg) => ({
				id: 'column',
				manifestation: 'column',
				facingDeg: inward(angleDeg),
				sizeNorm: 0.2
			})),
			...verbSigns('convergence', 'convergence', [120, 240])
		]
	}
];
