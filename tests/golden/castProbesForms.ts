/**
 * @file The probe rows for R-33 to R-44: what the plain signs throw (the
 * spray, the lance, the whirlpool), what two sign families make together (the
 * thunderhead, the palm, the shrapnel, the waterspout, the moons), what a
 * twisting pull holds back (the eye), and how a cast ends when the spell lets
 * go of it. One row is one claim about one cast at one moment, written the way
 * [`castProbes.ts`](castProbes.ts) writes them.
 *
 * A form takes the place of the tracks its families would have written alone,
 * so most groups also hold a row saying which cell stays silent. An absent
 * cell reads as zero, which is exactly that claim.
 *
 * R-38 and R-39 have no rows here. Every subject is cast under the golden
 * sigil, which sets nothing, and what a cast leaves behind is no cell's to
 * report. The unit suites pin both (`castLetGo.test.ts` and
 * `castResidue.test.ts`), and every cast baseline ends each frame with its
 * residue.
 */

import { BODY_MS, EARLY_BODY_MS, LATE_RELEASE_MS, on, SILENT } from './castProbeRows.js';
import type { CastProbe } from './castProbeMetrics.js';

export const FORM_PROBES: CastProbe[] = [
	...on('dispersion', [
		{
			atMs: BODY_MS,
			of: 'spray',
			expect: { metric: 'detail', name: 'crest', above: 1 },
			rulingId: 'R-33',
			claim: 'a dispersion sign throws its matter up off the paper, where a fan hugs it'
		},
		{
			atMs: BODY_MS,
			of: 'spray',
			expect: { metric: 'detail', name: 'reach', above: 2 },
			rulingId: 'R-33',
			claim: 'in arcs that come down over the page, well past the ring it was drawn on'
		},
		{
			atMs: BODY_MS,
			of: 'spray',
			expect: { metric: 'detail', name: 'loftLo', below: 0.6 },
			rulingId: 'R-33',
			claim: 'and signs turned out of the seal throw low and wide'
		},
		{
			atMs: BODY_MS,
			of: 'fan',
			expect: { metric: 'ink', below: SILENT },
			rulingId: 'R-33',
			claim: 'and the pour is thrown, so no sheet hugs the paper for it'
		},
		{
			atMs: BODY_MS,
			of: 'jet',
			expect: { metric: 'ink', below: SILENT },
			rulingId: 'R-33',
			claim: 'and what the sign drew is all thrown, so it stands no column either'
		},
		{
			atMs: LATE_RELEASE_MS,
			of: 'spray',
			expect: { metric: 'mass', axis: 'z', below: 0.5 },
			rulingId: 'R-33',
			claim: 'and nothing carries an arc, so what was thrown is down by the end of the release'
		}
	]),

	...on('dispersion-fountain', [
		{
			atMs: BODY_MS,
			of: 'spray',
			expect: { metric: 'detail', name: 'loftLo', above: 0.7 },
			rulingId: 'R-33',
			claim: 'the same signs turned into the seal throw up instead of out'
		},
		{
			atMs: BODY_MS,
			of: 'spray',
			expect: { metric: 'detail', name: 'crest', above: 2.5 },
			rulingId: 'R-33',
			claim: 'so the spray measurably stands far higher than one thrown flat'
		}
	]),

	...on('column-outward', [
		{
			atMs: BODY_MS,
			of: 'fan',
			expect: { metric: 'detail', name: 'outer', above: 1 },
			rulingId: 'R-07',
			claim:
				'columns turned out give C < 0: the sheet runs away from the seal, past the ring it was drawn on'
		},
		{
			atMs: BODY_MS,
			of: 'fan',
			expect: { metric: 'detail', name: 'lift', below: 0.35 },
			rulingId: 'R-07',
			claim:
				'and the fan hugs the plane (canon Snugstone dispersal): only its lip ever leaves the paper'
		},
		{
			atMs: BODY_MS,
			of: 'fan',
			expect: { metric: 'detail', name: 'crest', below: 0.5 },
			rulingId: 'R-07',
			claim: 'and what it carries measurably stays down on the paper'
		},
		{
			atMs: BODY_MS,
			of: 'spray',
			expect: { metric: 'ink', below: SILENT },
			rulingId: 'R-33',
			claim: 'and only a dispersion sign sprays, so a column turned out throws nothing'
		}
	]),

	...on('convergence', [
		{
			atMs: BODY_MS,
			of: 'lance',
			expect: { metric: 'tip', axis: 'z', above: 3 },
			rulingId: 'R-34',
			claim: 'the lens with nothing else to focus focuses the seal itself: a needle straight up'
		},
		{
			atMs: BODY_MS,
			of: 'lance',
			expect: { metric: 'detail', name: 'breadth', below: 0.2 },
			rulingId: 'R-34',
			claim: 'as thin as a needle, where a column is as broad as its footprint'
		},
		{
			atMs: BODY_MS,
			of: 'lance',
			expect: { metric: 'mass', axis: 'z', above: 2 },
			rulingId: 'R-34',
			claim: 'and it has no reach to stop at, so its matter stands high along it'
		},
		{
			atMs: BODY_MS,
			of: 'lance',
			expect: { metric: 'detail', name: 'thrusts', above: 1.5 },
			rulingId: 'R-34',
			claim: 'and what moves on it is thrusts, one after another'
		},
		{
			atMs: BODY_MS,
			of: 'jet',
			expect: { metric: 'ink', below: SILENT },
			rulingId: 'R-34',
			claim: 'and the lance is the default spend focused, so no plume stands beside it'
		}
	]),

	...on('column-convergence', [
		{
			atMs: BODY_MS,
			of: 'lance',
			expect: { metric: 'tip', axis: 'x', below: -3 },
			rulingId: 'R-34',
			claim: 'a column under the lens is a lance, and it leans where the column points: west'
		},
		{
			atMs: BODY_MS,
			of: 'lance',
			expect: { metric: 'mass', axis: 'x', below: -1.5 },
			rulingId: 'R-34',
			claim: 'and its matter measurably runs out along that lean and off the seal'
		},
		{
			atMs: BODY_MS,
			of: 'jet',
			expect: { metric: 'ink', below: SILENT },
			rulingId: 'R-34',
			claim: 'and the column is the lance, so no second body stands beside it'
		}
	]),

	...on('pull-inward', [
		{
			atMs: BODY_MS,
			of: 'whirlpool',
			expect: { metric: 'marks', above: 100 },
			rulingId: 'R-11',
			claim:
				"a pull-only seal manifests nothing of its own, and what it shows is the world's matter"
		},
		{
			atMs: BODY_MS,
			of: 'whirlpool',
			expect: { metric: 'detail', name: 'turn', unsigned: true, above: 0.5 },
			rulingId: 'R-35',
			claim: 'what drains to a point turns as it goes: the matter measurably goes round the seal'
		},
		{
			atMs: BODY_MS,
			of: 'whirlpool',
			expect: { metric: 'mass', axis: 'z', below: 0.6 },
			rulingId: 'R-35',
			claim: 'and it winds in flat, low over the paper'
		},
		{
			atMs: BODY_MS,
			of: 'whirlpool',
			expect: { metric: 'mass', axis: 'radius', below: 0.5 },
			rulingId: 'R-35',
			claim: 'round the seal it drains to'
		},
		{
			atMs: BODY_MS,
			of: 'intake',
			expect: { metric: 'ink', below: SILENT },
			rulingId: 'R-35',
			claim: 'and a straight pull is the whirlpool, so no straight inflow runs beside it'
		},
		{
			atMs: LATE_RELEASE_MS,
			of: 'whirlpool',
			expect: { metric: 'detail', name: 'pace', above: 1.5 },
			rulingId: 'R-35',
			claim: 'and let go, the pool runs faster and drains'
		}
	]),

	...on('thunderhead', [
		{
			atMs: BODY_MS,
			of: 'cloud',
			expect: { metric: 'detail', name: 'height', above: 1.5 },
			rulingId: 'R-36',
			claim: "a bank drawn over a standing column stands on that column's crown"
		},
		{
			atMs: BODY_MS,
			of: 'jet',
			expect: { metric: 'tip', axis: 'z', above: 0.5 },
			rulingId: 'R-36',
			claim: 'and the column still stands under it and feeds it'
		},
		{
			atMs: BODY_MS,
			of: 'cloud',
			expect: { metric: 'detail', name: 'rain', above: 1.2 },
			rulingId: 'R-36',
			claim: 'and fed from below it rains harder than a bank alone'
		},
		{
			atMs: LATE_RELEASE_MS,
			of: 'cloud',
			expect: { metric: 'mass', axis: 'z', below: 0.5 },
			rulingId: 'R-36',
			claim: 'and when the spell lets go it comes down whole'
		}
	]),

	...on('palm', [
		{
			atMs: BODY_MS,
			of: 'spray',
			expect: { metric: 'root', axis: 'z', above: 1 },
			rulingId: 'R-40',
			claim: "dispersion beside a standing column leaves that column's crown"
		},
		{
			atMs: BODY_MS,
			of: 'spray',
			expect: { metric: 'mass', axis: 'z', above: 1.2 },
			rulingId: 'R-40',
			claim: 'so its arcs measurably start high'
		},
		{
			atMs: BODY_MS,
			of: 'spray',
			expect: { metric: 'detail', name: 'breadth', above: 1 },
			rulingId: 'R-40',
			claim: 'and fall from there all round the column'
		},
		{
			atMs: BODY_MS,
			of: 'jet',
			expect: { metric: 'tip', axis: 'z', above: 0.5 },
			rulingId: 'R-40',
			claim: 'which still stands as the stem'
		}
	]),

	...on('shrapnel', [
		{
			atMs: BODY_MS,
			of: 'crumble',
			expect: { metric: 'detail', name: 'breaks', above: 0.5 },
			rulingId: 'R-41',
			claim: 'a crush beside dispersion still raises its lump and breaks it'
		},
		{
			atMs: BODY_MS,
			of: 'crumble',
			expect: { metric: 'detail', name: 'reach', above: 3 },
			rulingId: 'R-41',
			claim:
				'and the crumbs are what dispersion pours: each break throws its grains far over the page'
		},
		{
			atMs: BODY_MS,
			of: 'spray',
			expect: { metric: 'ink', below: SILENT },
			rulingId: 'R-41',
			claim: 'and the grains are the spray, so no nozzle throws beside the lump'
		}
	]),

	...on('waterspout', [
		{
			atMs: BODY_MS,
			of: 'vortex',
			expect: { metric: 'detail', name: 'crest', above: 1.2 },
			rulingId: 'R-42',
			claim:
				'a column standing in a straight pull is turned with the drain: a spout climbs out of it'
		},
		{
			atMs: BODY_MS,
			of: 'vortex',
			expect: { metric: 'detail', name: 'breadth', below: 0.6 },
			rulingId: 'R-42',
			claim: 'thin, where a whirl of circulating ink flares'
		},
		{
			atMs: BODY_MS,
			of: 'whirlpool',
			expect: { metric: 'detail', name: 'sense', above: 0.5 },
			rulingId: 'R-42',
			claim:
				'and the pool under it turns the way its spout does, where a pool alone lets the cast pick'
		},
		{
			atMs: BODY_MS,
			of: 'whirlpool',
			expect: { metric: 'detail', name: 'turn', above: 0.5 },
			rulingId: 'R-42',
			claim: "and the world's matter measurably goes round that way"
		},
		{
			atMs: BODY_MS,
			of: 'jet',
			expect: { metric: 'ink', below: SILENT },
			rulingId: 'R-42',
			claim: 'and the column is the spout, so no plain column stands in the pool'
		}
	]),

	...on('moons', [
		{
			atMs: BODY_MS,
			of: 'orbit',
			expect: { metric: 'mass', axis: 'z', above: 0.6 },
			rulingId: 'R-43',
			claim: 'what float bears hangs well off the paper'
		},
		{
			atMs: BODY_MS,
			of: 'orbit',
			expect: { metric: 'detail', name: 'turn', above: 0.5 },
			rulingId: 'R-43',
			claim: 'and what is gathered and cannot fall goes round the seal'
		},
		{
			atMs: BODY_MS,
			of: 'orbit',
			expect: { metric: 'detail', name: 'bunched', above: 0.9 },
			rulingId: 'R-43',
			claim: 'drawn into bodies and not spread into a ring'
		},
		{
			atMs: BODY_MS,
			of: 'float',
			expect: { metric: 'ink', below: SILENT },
			rulingId: 'R-43',
			claim: 'and the two verbs make one form, so no suspension performs beside it'
		},
		{
			atMs: BODY_MS,
			of: 'gather',
			expect: { metric: 'ink', below: SILENT },
			rulingId: 'R-43',
			claim: 'and no rain comes in beside it'
		},
		{
			atMs: LATE_RELEASE_MS,
			of: 'orbit',
			expect: { metric: 'detail', name: 'breadth', above: 1.5 },
			rulingId: 'R-43',
			claim: 'and let go, the bodies are thrown out well past the ring they turned on'
		}
	]),

	...on('eye', [
		{
			atMs: BODY_MS,
			of: 'cloud',
			expect: { metric: 'ink', below: SILENT },
			rulingId: 'R-44',
			claim: 'a twisting pull keeps its eye clear: the bank drawn beside it is held back'
		},
		{
			atMs: BODY_MS,
			of: 'vortex',
			expect: { metric: 'detail', name: 'height', above: 0.5 },
			rulingId: 'R-44',
			claim: 'and the whirl the seal drew still stands, with nothing over it'
		},
		{
			atMs: BODY_MS,
			of: 'intake',
			expect: { metric: 'detail', name: 'twist', above: 1 },
			rulingId: 'R-44',
			claim: "and the pull still winds the world's matter in round it"
		}
	]),

	...on('column-balanced', [
		{
			atMs: BODY_MS,
			of: 'jet',
			expect: { metric: 'detail', name: 'fall', below: 0.01 },
			rulingId: 'R-37',
			claim: 'a column stands for as long as it is driven'
		},
		{
			atMs: LATE_RELEASE_MS,
			of: 'jet',
			expect: { metric: 'detail', name: 'ring', above: 1 },
			rulingId: 'R-37',
			claim: 'and gives way when the spell lets go: a ring runs out from its foot, past the seal'
		},
		{
			atMs: LATE_RELEASE_MS,
			of: 'jet',
			expect: { metric: 'mass', axis: 'z', below: 0.6 },
			rulingId: 'R-37',
			claim: 'and what stood in it has measurably come down'
		}
	]),

	...on('column-levitation', [
		{
			atMs: LATE_RELEASE_MS,
			of: 'jet',
			expect: { metric: 'detail', name: 'fall', below: 0.01 },
			rulingId: 'R-37',
			claim: 'a column a grip has caught does not give way: R-18 gives the coast to the grip'
		}
	]),

	...on('none', [
		{
			atMs: LATE_RELEASE_MS,
			of: 'jet',
			expect: { metric: 'detail', name: 'fall', below: 0.01 },
			rulingId: 'R-37',
			claim: "and R-11's plume is too faint to fall, so it burns out where it rose"
		}
	]),

	...on('billowing', [
		{
			atMs: EARLY_BODY_MS,
			of: 'cloud',
			expect: { metric: 'detail', name: 'rain', below: 0.01 },
			rulingId: 'R-24',
			claim: 'a bank does not rain before it has gathered'
		},
		{
			atMs: BODY_MS,
			of: 'cloud',
			expect: { metric: 'detail', name: 'rain', above: 0.5 },
			rulingId: 'R-24',
			claim: 'and once gathered it rains'
		},
		{
			atMs: BODY_MS,
			of: 'cloud',
			expect: { metric: 'detail', name: 'downpour', below: 0.01 },
			rulingId: 'R-24',
			claim: 'from a floor that holds for as long as the bank is fed'
		},
		{
			atMs: LATE_RELEASE_MS,
			of: 'cloud',
			expect: { metric: 'mass', axis: 'z', below: 0.5 },
			rulingId: 'R-24',
			claim: 'and when the spell lets go the floor gives way and the bank comes down whole'
		}
	])
];
