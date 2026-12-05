/**
 * @file The things every cell does the same way: falling silent, meeting a
 * holder, and saying what it reached.
 *
 * Silence is a law rather than a convenience. R-01 gives the charge beat to the
 * ambient medium alone, so a cell that manifests anything is _absent_ there, not
 * merely dark: its mouth is shut and its term has no drive, which also keeps
 * every accumulator at zero until the strike.
 */

import { blankReading } from '../volume/census.js';
import { clamp } from '../../utils/geometry.js';
import type { VolumeChannel } from '../volume/channel.js';
import type { CellConstraint, CellFrame, CellReport } from './cell.js';
import type { Vec3 } from '../../types.js';

/**
 * Whether this frame is the charge, and if so, shuts the channel's mouth. Every
 * cell but the medium's opens with `if (hushed(frame, channel)) return;`.
 */
export function hushed(frame: CellFrame, channel: VolumeChannel): boolean {
	if (frame.beat !== 'charge') {
		return false;
	}
	channel.emitter.rate = 0;
	channel.emitter.punch = 0;
	return true;
}

/**
 * How closed a grip has to be before what it captures stops feeding. The
 * four-sign levitation ring the coupling exists for settles at about a third
 * closed, so that is where the throttle is already complete.
 */
const FULLY_HELD = 0.3;

/** Share of its feed a captured cell keeps however closed its holder is. */
const HELD_TRICKLE = 0.15;

/**
 * R-20 for a captured track: the seal stops manifesting as its hold fills, so
 * what a holder captures feeds less as the grip closes. A grip that is only
 * part closed only partly throttles, so capture reads as the feed being
 * reeled in rather than switched off.
 */
export function feedLeft(held: CellConstraint | null): number {
	if (!held || held.closed <= 0) {
		return 1;
	}
	return 1 - (1 - HELD_TRICKLE) * clamp(held.closed / FULLY_HELD);
}

const reading = blankReading();

/**
 * What a cell reached: how loudly it is painting, the form it asked for, its
 * channel's own measurements, and whatever named scalars its kind publishes.
 *
 * `ink` is declared rather than derived because emission and presence are not
 * the same question. A burst has stopped emitting well before its front has
 * stopped spreading, and R-01's silence is a claim about presence.
 */
export function reportOf(
	channel: VolumeChannel,
	ink: number,
	from: Vec3,
	tip: Vec3,
	detail: Record<string, number>
): CellReport {
	channel.read(reading);
	return {
		ink,
		at: { x: reading.x, y: reading.y, z: reading.z },
		from,
		tip,
		marks: channel.live,
		born: channel.born,
		detail: {
			...detail,
			reach: reading.reach,
			speed: reading.speed,
			crest: reading.crest,
			breadth: reading.girth,
			turn: reading.turn
		}
	};
}
