/**
 * @file The probe rows for the kinds R-24 to R-31 added: the four sign verbs
 * that author a track, the rewind, the footprint's wall and helix, and the
 * wave. One row is one claim about one cast at one moment, written the way
 * [`castProbes.ts`](castProbes.ts) writes them.
 *
 * Most of these read what the matter measured out to (`mass`, `crest`,
 * `breadth`, `speed`), because each ruling is a claim about where matter ends
 * up. A few read what a cell asked for or counted (`squeeze`, `turned`,
 * `keeping`, `breaks`, `bolts`, `fronts`), where that is the claim.
 */

import { BODY_MS, EARLY_BODY_MS, LATE_RELEASE_MS, on, SILENT } from './castProbeRows.js';
import type { CastProbe } from './castProbeMetrics.js';

export const KIND_PROBES: CastProbe[] = [
	...on('billowing', [
		{
			atMs: BODY_MS,
			of: 'cloud',
			expect: { metric: 'detail', name: 'crest', below: 2 },
			rulingId: 'R-24',
			claim: 'billowing ink raises no column: the bank tops out near the height it hangs at'
		},
		{
			atMs: BODY_MS,
			of: 'cloud',
			expect: { metric: 'detail', name: 'breadth', above: 0.4 },
			rulingId: 'R-24',
			claim: 'and it lies broad over the seal, where a column stands on one axis'
		},
		{
			atMs: BODY_MS,
			of: 'jet',
			expect: { metric: 'ink', below: SILENT },
			rulingId: 'R-24',
			claim: 'and the sign is a verb of its own, so no column is thrown beside the bank'
		}
	]),

	...on('collection', [
		{
			atMs: EARLY_BODY_MS,
			of: 'gather',
			expect: { metric: 'mass', axis: 'z', above: 0.4 },
			rulingId: 'R-25',
			claim: 'collection is born aloft: early in the body its matter is still in the air'
		},
		{
			atMs: LATE_RELEASE_MS,
			of: 'gather',
			expect: { metric: 'mass', axis: 'z', below: 0.3 },
			rulingId: 'R-25',
			claim: 'and it comes down onto the seal instead of rising off it'
		},
		{
			atMs: LATE_RELEASE_MS,
			of: 'gather',
			expect: { metric: 'detail', name: 'breadth', below: 0.5 },
			rulingId: 'R-25',
			claim: 'and inward, so what arrived ends as one mound on the seal and not a ring round it'
		},
		{
			atMs: BODY_MS,
			of: 'gather',
			expect: { metric: 'detail', name: 'keeping', above: 0.5 },
			rulingId: 'R-25',
			claim: 'and what arrives is kept for as long as the sign is driven'
		}
	]),

	...on('float', [
		{
			atMs: BODY_MS,
			of: 'float',
			expect: { metric: 'mass', axis: 'z', above: 0.6 },
			rulingId: 'R-26',
			claim:
				'float hangs matter in the air: its mass stands well off the paper, with none of it left lying'
		},
		{
			atMs: BODY_MS,
			of: 'float',
			expect: { metric: 'detail', name: 'speed', below: 1.2 },
			rulingId: 'R-26',
			claim: 'and nothing is thrown, so it hangs slowly where a column rushes'
		},
		{
			atMs: BODY_MS,
			of: 'float',
			expect: { metric: 'ceiling', field: 'closed', below: 0.01 },
			rulingId: 'R-26',
			claim: 'and it is a suspension and never a levitation pair, so it publishes no grip'
		},
		{
			atMs: LATE_RELEASE_MS,
			of: 'float',
			expect: { metric: 'mass', axis: 'z', above: 0.6 },
			rulingId: 'R-26',
			claim: 'and it is still aloft at the end of the release, when a thrown body has come down'
		}
	]),

	...on('crush', [
		{
			atMs: EARLY_BODY_MS,
			of: 'crumble',
			expect: { metric: 'mass', axis: 'z', above: 0.5 },
			rulingId: 'R-27',
			claim: 'crush raises its matter off the seal before it breaks anything'
		},
		{
			atMs: EARLY_BODY_MS,
			of: 'crumble',
			expect: { metric: 'detail', name: 'breadth', below: 0.3 },
			rulingId: 'R-27',
			claim: 'and raises it whole, as one lump'
		},
		{
			atMs: BODY_MS,
			of: 'crumble',
			expect: { metric: 'detail', name: 'breaks', above: 0.5 },
			rulingId: 'R-27',
			claim: 'and then breaks it'
		},
		{
			atMs: BODY_MS,
			of: 'crumble',
			expect: { metric: 'detail', name: 'breadth', above: 0.2 },
			rulingId: 'R-27',
			claim: 'so the lump is measurably in pieces, spread well past the size it was raised at'
		},
		{
			atMs: LATE_RELEASE_MS,
			of: 'crumble',
			expect: { metric: 'mass', axis: 'z', below: 0.4 },
			rulingId: 'R-27',
			claim: 'and the grains fall, so the cast ends on the paper and not in the air'
		}
	]),

	...on('column-repetition', [
		{
			atMs: BODY_MS,
			of: 'jet',
			expect: { metric: 'tip', axis: 'z', above: 0.5 },
			rulingId: 'R-28',
			claim: 'repetition changes when and never what: the three columns still ask for their beam'
		},
		{
			atMs: BODY_MS,
			of: 'jet',
			expect: { metric: 'mass', axis: 'z', below: 1.2 },
			rulingId: 'R-28',
			claim:
				'and the beam is wound back down the path it climbed, so its mass never settles at the height a plain column holds'
		}
	]),

	...on('column-wall', [
		{
			atMs: BODY_MS,
			of: 'jet',
			expect: { metric: 'detail', name: 'squeeze', above: 0.9 },
			rulingId: 'R-29',
			claim: 'two columns driven at each other squeeze the body along the line they push on'
		},
		{
			atMs: BODY_MS,
			of: 'jet',
			expect: { metric: 'detail', name: 'breadth', above: 0.4 },
			rulingId: 'R-29',
			claim: 'and the matter measurably stands as a sheet, broader than any round column'
		},
		{
			atMs: BODY_MS,
			of: 'jet',
			expect: { metric: 'detail', name: 'turned', above: -0.01, below: 0.01 },
			rulingId: 'R-29',
			claim: 'and ink with no slant in it winds nothing, so the wall stands where it was drawn'
		}
	]),

	...on('column-helix', [
		{
			atMs: BODY_MS,
			of: 'jet',
			expect: { metric: 'detail', name: 'squeeze', above: 0.9 },
			rulingId: 'R-29',
			claim: 'the same two columns drawn slanted are still squeezed into a sheet'
		},
		{
			atMs: BODY_MS,
			of: 'jet',
			expect: { metric: 'detail', name: 'turned', below: -1 },
			rulingId: 'R-29',
			claim:
				'and the slant winds that sheet round its own axis, the way the ink turns: this seal twists clockwise'
		},
		{
			atMs: BODY_MS,
			of: 'vortex',
			expect: { metric: 'ink', below: SILENT },
			rulingId: 'R-29',
			claim: 'and the circulation is spent on the winding, so no whirl stands beside the helix'
		}
	]),

	...on('column-sweep', [
		{
			atMs: BODY_MS,
			of: 'jet',
			expect: { metric: 'ink', below: SILENT },
			rulingId: 'R-31',
			claim: 'an aim with no height in it raises no column at all'
		},
		{
			atMs: BODY_MS,
			of: 'wave',
			expect: { metric: 'detail', name: 'fronts', above: 1 },
			rulingId: 'R-31',
			claim: 'it runs as fronts, one after another'
		},
		{
			atMs: BODY_MS,
			of: 'wave',
			expect: { metric: 'detail', name: 'breadth', above: 1 },
			rulingId: 'R-31',
			claim: 'each a broad wall across its heading'
		},
		{
			atMs: BODY_MS,
			of: 'wave',
			expect: { metric: 'detail', name: 'crest', below: 1.5 },
			rulingId: 'R-31',
			claim: 'that rolls low over the paper and never rears into a column'
		},
		{
			atMs: LATE_RELEASE_MS,
			of: 'wave',
			expect: { metric: 'mass', axis: 'y', above: 0.4 },
			rulingId: 'R-31',
			claim: 'and it travels the way both signs point, so what it carried ends across the seal'
		}
	])
];
