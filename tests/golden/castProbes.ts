/**
 * @file The cast probe table: one row is one claim about one cast at one moment,
 * tagged with the ruling or the ground-truth section it pins. Thresholds are
 * deliberately loose: a row pins the qualitative claim of its ruling, not today's
 * tuning constants.
 *
 * A row reads what a cell reported, because that is what performs a score. Part
 * of a report is what the cell asked for: the root and tip it declares, and the
 * scalars its kind publishes. Part is what its matter measurably did: `crest`,
 * `breadth`, `turn` and the mass centre come from the tracers. Where a ruling is
 * a claim about where matter ends up, its row reads the measurement. One flow
 * moves every track's matter, so a declared form no longer says where that is.
 *
 * Every subject is a lab preset. The hand-built `pinwheel` fixture retired when
 * `column-pinwheel` joined the presets: R-05's circulation is a column-family
 * aggregate, and that preset is now the seal that draws it.
 */

import { LAB_PRESETS, type LabPreset } from '../../src/lib/ui/spellEffectLabPresets.js';
import {
	BODY_MS,
	CHARGE_MS,
	EARLY_BODY_MS,
	LATE_RELEASE_MS,
	on,
	onEveryPreset,
	RELEASE_MS,
	SILENT
} from './castProbeRows.js';
import { FORM_PROBES } from './castProbesForms.js';
import { KIND_PROBES } from './castProbesKinds.js';
import type { CastProbe } from './castProbeMetrics.js';

/** Every subject a row may name, by the name it names it with. */
export function castSubjects(): Map<string, LabPreset> {
	return new Map(LAB_PRESETS.map((preset) => [preset.id, preset]));
}

export const CAST_PROBES: CastProbe[] = [
	...on('weave', [
		{
			atMs: BODY_MS,
			of: 'weave',
			expect: { metric: 'detail', name: 'length', above: 2 },
			rulingId: 'R-22',
			claim: 'weave stretches one solid sample into a long flexible band'
		}
	]),
	...onEveryPreset({
		atMs: CHARGE_MS,
		of: 'medium',
		expect: { metric: 'ink', above: 0 },
		rulingId: 'R-10',
		claim: 'the world holds a thin ambient medium whatever the seal manifests'
	}),
	...onEveryPreset({
		atMs: CHARGE_MS,
		of: 'medium',
		expect: { metric: 'detail', name: 'inhale', above: 0.5 },
		rulingId: 'R-01',
		claim: 'and the charge beat is that medium drawing inward, not dead time'
	}),
	...onEveryPreset({
		atMs: CHARGE_MS,
		of: 'manifested',
		expect: { metric: 'ink', below: SILENT },
		rulingId: 'R-02',
		claim: 'while nothing the seal manifests may erupt before the portal has tilted'
	}),

	...on('column-balanced', [
		{
			atMs: BODY_MS,
			of: 'jet',
			expect: { metric: 'tip', axis: 'z', above: 0.5 },
			rulingId: 'R-05',
			claim: 'a balanced ring of columns clashes into a beam that stands off the paper'
		}
	]),

	...on('column-unbalanced', [
		{
			atMs: BODY_MS,
			of: 'jet',
			expect: { metric: 'tip', axis: 'x', below: -0.1 },
			rulingId: 'R-05',
			claim:
				'the east sign faces inward, so the beam leans west, where the sign points, never toward the side carrying it'
		}
	]),

	...on('column-levitation', [
		{
			atMs: EARLY_BODY_MS,
			of: 'jet',
			expect: { metric: 'detail', name: 'crest', above: 2 },
			rulingId: 'R-18',
			claim:
				'drive wins while driven: a live column stands well past the grip instead of being clipped at it'
		},
		{
			atMs: BODY_MS,
			of: 'hold',
			expect: { metric: 'ceiling', field: 'closed', below: 0.3 },
			rulingId: 'R-18',
			claim:
				'and a column passing through does not close the grip, because a parcel is held only once it has arrived'
		},
		{
			atMs: LATE_RELEASE_MS,
			of: 'jet',
			expect: { metric: 'mass', axis: 'z', above: 1 },
			rulingId: 'R-18',
			claim:
				'grip wins on coast: once the drive eases, what the column threw hangs at the grip instead of falling back to the paper'
		},
		{
			atMs: LATE_RELEASE_MS,
			of: 'hold',
			expect: { metric: 'ceiling', field: 'closed', above: 0.3 },
			rulingId: 'R-18',
			claim:
				'and the plan declared this capture, so the holder publishes the grip it closed on what it caught for the stage to carry'
		},
		{
			atMs: BODY_MS,
			of: 'hold',
			expect: { metric: 'ceiling', field: 'radius', above: 0.1, below: 0.6 },
			rulingId: 'R-13',
			claim:
				'and the ceiling is the ball it actually holds, so what was caught meets a shell rather than a stop at a point'
		}
	]),

	...on('column-half-ring', [
		{
			atMs: BODY_MS,
			of: 'jet',
			expect: { metric: 'tip', axis: 'z', above: 0.3 },
			rulingId: 'R-14',
			claim:
				'unopposed convergence still leaves the paper: a half-ring is a diagonal geyser, never a ground-hugging surge'
		},
		{
			atMs: BODY_MS,
			of: 'jet',
			expect: { metric: 'tip', axis: 'x', below: -0.1 },
			rulingId: 'R-14',
			claim: 'and it leans off the open side of the ring, where the uncancelled flux points'
		}
	]),

	...on('column-cancelled', [
		{
			atMs: BODY_MS,
			of: 'jet',
			expect: { metric: 'tip', axis: 'z', below: 1.6 },
			rulingId: 'R-15',
			claim:
				'cancelled ink leaves A = 0, so nothing steers the ring: what stands is the designed default, not the column four signs would have thrown'
		}
	]),

	...on('levitation-pinwheel', [
		{
			atMs: BODY_MS,
			of: 'hold',
			expect: { metric: 'ceiling', field: 'closed', below: 0.01 },
			rulingId: 'R-16',
			claim: 'a rotor spins without a grip, so it holds nothing and constrains nothing'
		},
		{
			atMs: BODY_MS,
			of: 'hold',
			expect: { metric: 'tip', axis: 'z', above: 0.5 },
			rulingId: 'R-16',
			claim: 'and it still climbs to the rest height, because a gripless hold rises before it turns'
		},
		{
			atMs: BODY_MS,
			of: 'hold',
			expect: { metric: 'detail', name: 'turned', above: 1 },
			rulingId: 'R-16',
			claim: 'and it turns while it hangs there, which is the whole of what a rotor is'
		}
	]),

	...on('levitation-inverted', [
		{
			atMs: BODY_MS,
			of: 'hold',
			expect: { metric: 'ink', below: SILENT },
			rulingId: 'R-17',
			claim:
				'outward levitation grips nothing, so a dud builds no hold at all rather than pressing or repelling'
		}
	]),

	...on('region-pair', [
		{
			atMs: BODY_MS,
			of: 'jet',
			expect: { metric: 'detail', name: 'breadth', above: 0.9 },
			rulingId: 'R-19',
			claim:
				'two outward chevrons complete the fence, so what the seal passes stands in the moat outside the ring and not over the interior it fenced off'
		},
		{
			atMs: BODY_MS,
			of: 'jet',
			expect: { metric: 'tip', axis: 'radius', above: 0.5 },
			rulingId: 'R-19',
			claim: 'and row 3 exhausts it outward across the paper, never up the axis'
		},
		{
			atMs: BODY_MS,
			of: 'jet',
			expect: { metric: 'detail', name: 'crest', below: 0.6 },
			rulingId: 'R-19',
			claim: 'with only a small rise, so the moat lies on the paper instead of standing as a wall'
		}
	]),

	...on('column-pinwheel', [
		{
			atMs: BODY_MS,
			of: 'vortex',
			expect: { metric: 'detail', name: 'foot', above: 0.15 },
			rulingId: 'R-05',
			claim: 'a pinwheel of columns turns into a vortex, and its eye stays hollow'
		},
		{
			atMs: BODY_MS,
			of: 'vortex',
			expect: { metric: 'detail', name: 'crown', above: 0.4, below: 1 },
			rulingId: 'R-05',
			claim:
				'the funnel wall stands inside the ring the columns were drawn on, where the mass rides'
		},
		{
			atMs: BODY_MS,
			of: 'vortex',
			expect: { metric: 'detail', name: 'height', above: 0.5 },
			rulingId: 'R-05',
			claim: 'and the wall carries an updraft, so the cell climbs instead of stirring flat'
		}
	]),

	...on('levitation', [
		{
			atMs: BODY_MS,
			of: 'hold',
			expect: { metric: 'tip', axis: 'z', above: 0.6, below: 1.1 },
			rulingId: 'ground-truth-6',
			claim: 'held magic settles into the hover band rather than climbing away'
		},
		{
			atMs: BODY_MS,
			of: 'hold',
			expect: { metric: 'tip', axis: 'radius', below: 0.5 },
			rulingId: 'ground-truth-6',
			claim: 'and gathers onto the hover axis, so the grip reads as a blob and not a spray'
		},
		{
			atMs: BODY_MS,
			of: 'hold',
			expect: { metric: 'detail', name: 'purchase', above: 0.99 },
			rulingId: 'ground-truth-6',
			claim:
				'the pair gets its whole purchase on water, so this hold fills; the same seal over wind is a fan, which cellsHold.test.ts pins'
		},
		{
			atMs: RELEASE_MS,
			of: 'hold',
			expect: { metric: 'detail', name: 'grip', above: 0.3 },
			rulingId: 'R-20',
			claim:
				'by the release the ball has filled and closed its own feed, so it reads as a suspended mass rather than a column still being fed from the disk'
		},
		{
			atMs: RELEASE_MS,
			of: 'hold',
			expect: { metric: 'ceiling', field: 'closed', above: 0.3, below: 1 },
			rulingId: 'R-20',
			claim:
				'and the held mass settles at a capacity set by the grip, approaching it instead of growing with the clock'
		}
	]),

	...on('pull-inverted', [
		{
			atMs: BODY_MS,
			of: 'intake',
			expect: { metric: 'detail', name: 'outward', above: 0.5 },
			rulingId: 'ground-truth-7',
			claim: 'the same signed kernel un-reversed is a push: no second code path for inversion'
		},
		{
			atMs: BODY_MS,
			of: 'intake',
			expect: { metric: 'detail', name: 'lift', below: 0.1 },
			rulingId: 'R-07',
			claim:
				'an outward-facing pull carries no twist, so its push hugs the plane rather than climbing'
		}
	]),

	...on('region-sector', [
		{
			atMs: BODY_MS,
			of: 'jet',
			expect: { metric: 'tip', axis: 'x', above: 0.3 },
			rulingId: 'R-09',
			claim: 'row 10: collinear agreeing chevrons exhaust laterally along their facing, here east'
		},
		{
			atMs: BODY_MS,
			of: 'volley',
			expect: { metric: 'detail', name: 'bolts', above: 1 },
			rulingId: 'R-30',
			claim: 'a lateral gate looses shots, one after another for as long as the body lasts'
		},
		{
			atMs: BODY_MS,
			of: 'volley',
			expect: { metric: 'mass', axis: 'x', above: 2 },
			rulingId: 'R-30',
			claim:
				'and they leave the seal: what it threw is in flight well past the ring it was drawn on'
		},
		{
			atMs: BODY_MS,
			of: 'volley',
			expect: { metric: 'detail', name: 'landing', above: 2 },
			rulingId: 'R-30',
			claim: 'bound for a landing out on the page and not for the ring line'
		}
	]),

	...on('region-ring', [
		{
			atMs: EARLY_BODY_MS,
			of: 'jet',
			expect: { metric: 'detail', name: 'breadth', above: 0.6 },
			rulingId: 'R-09',
			claim:
				'row 4: opposed pairs open a valve on the ring line, so what the seal passes stands over that line and not over the whole disc'
		},
		{
			atMs: EARLY_BODY_MS,
			of: 'jet',
			expect: { metric: 'detail', name: 'crest', above: 1 },
			rulingId: 'R-09',
			claim: 'and it rises off the opening as a standing wall'
		},
		{
			atMs: EARLY_BODY_MS,
			of: 'jet',
			expect: { metric: 'tip', axis: 'radius', below: 0.2 },
			rulingId: 'R-09',
			claim: 'and the flux runs up the one axis the pair left open, not across the interior'
		}
	]),

	...on('spun-column', [
		{
			atMs: BODY_MS,
			of: 'vortex',
			expect: { metric: 'detail', name: 'height', above: 0.5 },
			rulingId: 'R-21',
			claim:
				'a helical intake feeding the clash raises one whirl, never a beam standing in inflow branches'
		},
		{
			atMs: BODY_MS,
			of: 'vortex',
			expect: { metric: 'detail', name: 'spin', below: -1 },
			rulingId: 'R-21',
			claim:
				'and the fused column turns the way the pulls slant: this seal twists clockwise, so the spin phase runs negative'
		}
	]),

	...on('held-whirl', [
		{
			atMs: BODY_MS,
			of: 'vortex',
			expect: { metric: 'detail', name: 'crest', above: 2.6 },
			rulingId: 'R-18',
			claim:
				'the drive wins while driven: a grip does not wring a live whirl down onto its locus, so the funnel still stands to its crown'
		},
		{
			atMs: BODY_MS,
			of: 'vortex',
			expect: { metric: 'mass', axis: 'radius', below: 0.45 },
			rulingId: 'R-21',
			claim:
				'the fusion takes the column whole: a ring a hand left lopsided still stands its funnel over the seal, not off toward the gap'
		}
	]),

	...on('pull-vortex', [
		{
			atMs: BODY_MS,
			of: 'intake',
			expect: { metric: 'detail', name: 'lift', above: 0.1 },
			rulingId: 'ground-truth-7',
			claim: 'a slanted pull is helical inflow: only the twist lifts, and here it does'
		},
		{
			atMs: BODY_MS,
			of: 'intake',
			expect: { metric: 'detail', name: 'twist', below: -1 },
			rulingId: 'ground-truth-7',
			claim:
				'and canon calls the slanted case a vortex, so it asks for a turn the way the pulls slant'
		},
		{
			atMs: EARLY_BODY_MS,
			of: 'intake',
			expect: { metric: 'detail', name: 'turn', below: -0.05 },
			rulingId: 'ground-truth-7',
			claim:
				'and the medium measurably goes round that way, against the drift the world gives it at rest'
		},
		{
			atMs: BODY_MS,
			of: 'intake',
			expect: { metric: 'detail', name: 'crest', above: 0.25 },
			rulingId: 'ground-truth-7',
			claim: 'and climbs the wall of its eye, where a pull that draws straight in winds in flat'
		}
	]),
	...KIND_PROBES,
	...FORM_PROBES
];
