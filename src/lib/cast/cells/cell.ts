/**
 * @file The cell contract. A cell is one track, and what it performs is an
 * intent rather than a shape or a motion.
 *
 * A cell owns no geometry, no tracer loop and no forces. It authors two
 * things. One is a term in the cast's one flow (`cast/field/`): where its
 * sign family pushes. The other is its channel's emitter: where its matter is
 * born and how much of it. The substrate (`cast/volume/`) then moves every
 * tracer of every track in the sum of those terms, so two primitives drawn on
 * one seal are one body. See `docs/animation-flow.md`.
 *
 * Four rules:
 *
 * - **A cell reads only its own track.** No cell reads another cell, the
 *   score, or the wall clock. What its matter meets in the air is the flow's
 *   business, not the cell's. A declared coupling arrives as a value.
 * - **Deterministic replay.** `update` is a function of (track, ctx, frames so
 *   far) and of the volume it is handed a gauge on. Seeded RNG only, from
 *   `ctx.seed`. `Math.random` and `Date.now` are banned below `stage/`.
 * - **Nothing is patterned by hand.** A cell may make its emission uneven and
 *   let the flow wind that into a form. It may never sort matter into a
 *   counted number of arms, lobes or streams: symmetry in a seal is syntax,
 *   not anatomy.
 * - **Beats are visible.** Every cell states what it does in charge (nothing
 *   non-ambient manifests, R-01), strike (impulse), body (sustain, the one beat
 *   that stretches, R-02), release (commit) and afterglow (dissipate). A cell
 *   whose five beats look identical is a bug.
 *
 * @example
 * const cell = cellFor(track, { seed, look, quality, channel, field, aperture, hardness, focus, gauge });
 */

import type { Beat, ScoreTrack, Vec3 } from '../../types.js';
import type { ApertureShape } from '../field/aperture.js';
import type { FlowField } from '../field/field.js';
import type { LookRow } from '../looks/look.js';
import type { VolumeChannel } from '../volume/channel.js';

/** What the spell's own matter measures out to, whichever track emitted it. */
export interface VolumeGauge {
	/**
	 * Fade-weighted tracers inside a sphere, seal space, that are no longer
	 * crossing it faster than `catchSpeed` (R-18).
	 */
	massCaught(x: number, y: number, z: number, radius: number, catchSpeed: number): number;
}

/** What a cell is built with. Fixed for the life of the cell. */
export interface CellContext {
	/** Derived from the score signature and the track's index. Seeds the cell's rng. */
	seed: number;
	/** The resolved material profile, indexed by the track's own `look` role. */
	look: LookRow;
	/** The seal's drawing quality, 0..1. Form roughness, never magnitude. */
	quality: number;
	/** This cell's own seat at the shared substrate. Its matter is born here. */
	channel: VolumeChannel;
	/** The cast's one flow. A cell adds its term once and rewrites it every step. */
	field: FlowField;
	/** R-09's valve: the part of the seal the layer emits through. */
	aperture: ApertureShape;
	/** 0..1, how strictly that valve masks. */
	hardness: number;
	/** R-13's lens, one and up. Widths divide by it and speeds multiply. */
	focus: number;
	/** The shared volume's own measurements, for a ruling about a population (R-20). */
	gauge: VolumeGauge;
}

/** One fixed step of the cast, as the cell sees it. */
export interface CellFrame {
	/** Cast time, milliseconds from activation. Always a whole number of steps. */
	tMs: number;
	beat: Beat;
	/** How far through `beat`, 0 at its start and 1 at its end. */
	beatT: number;
	/** The track's emission envelope at `tMs`, in the score's own units. */
	emission: number;
	/** The track's drive envelope at `tMs`: a velocity scale. */
	drive: number;
	/** Step length. Fixed, so fresh-to-t and incremental stepping agree. */
	dtMs: number;
}

/**
 * What a holder publishes to the cells the plan declared it captures. This is
 * the whole of a coupling: the stage reads it off the holder after every step
 * and hands it to each captured cell, which decides for itself what a closing
 * grip means for its own feed. Neither cell ever sees the other.
 */
export interface CellConstraint {
	/** Seal space. Where the holder keeps what it holds. */
	at: Vec3;
	/** Seal units of shell around `at`. */
	radius: number;
	/** 0..1, how closed the grip is. Zero holds nothing, so nothing is throttled. */
	closed: number;
}

/**
 * What a cell reached, as plain numbers, and the whole of what the probe table
 * may read. `detail` carries both what the cell asked for and what its matter
 * measured out to (`volume/census.ts`), so a probe can pin the outcome and not
 * only the intent.
 */
export interface CellReport {
	/** How loudly this cell is painting, 0..1. Zero is silence, which R-01 requires. */
	ink: number;
	/** Where the mass stands: the seal-space centroid of the cell's live tracers. */
	at: Vec3;
	/** Where the form the cell asks for is rooted, in seal space. */
	from: Vec3;
	/** The point that form is asked to reach, along its own axis. */
	tip: Vec3;
	/** Live tracers, and every tracer this cell has ever spawned. */
	marks: number;
	born: number;
	/** Named scalars this kind publishes. One entry is one claim a probe can pin. */
	detail: Record<string, number>;
}

/** One track's performer. */
export interface Cell {
	update(frame: CellFrame): void;
	/** What this cell reached at the last {@link Cell.update}. */
	report(): CellReport;
	/** Give back whatever the cell holds. Its channel stops painting. */
	dispose(): void;
	/**
	 * Holder side of a coupling, optional. What this cell imposes on what it holds,
	 * as of the last {@link Cell.update}. `null` while it grips nothing (R-16's
	 * rotor never does). The stage only reads it, and the object stays the cell's
	 * own: it is valid until the next step, so a reader may not keep it.
	 */
	constraint?(): CellConstraint | null;
	/**
	 * Captured side of a coupling, optional. The stage hands over what the holder
	 * published after every step. A cell that does not implement this is never
	 * throttled, which is exactly what an uncaptured cell is, so adding a cell to
	 * the stage never requires thinking about couplings at all.
	 */
	bind?(constraint: CellConstraint | null): void;
}

export type CellFactory = (track: ScoreTrack, ctx: CellContext) => Cell;
