/**
 * @file The clock a cell runs a train on: when the first member left, and
 * when the last one did. The volley and the wave share it, so their bolts and
 * fronts keep the same time.
 *
 * It counts fixed steps from the strike, so a fresh replay and an incremental
 * one launch every member on the same step.
 */

import type { CellFrame } from './cell.js';
import type { Train } from '../field/train.js';

/**
 * Advances `train` by one step of the cast. Members leave from the strike
 * until the release opens, and what has left keeps going after that.
 */
export function runTrain(train: Train, frame: CellFrame): void {
	const dtS = frame.dtMs / 1000;
	train.clockS = train.clockS < 0 ? 0 : train.clockS + dtS;
	const fed = frame.beat === 'strike' || frame.beat === 'body';
	if (!fed && train.stopS === Infinity) {
		train.stopS = train.clockS - dtS;
	}
}

/** Puts a train back to before its first member. */
export function resetTrain(train: Train): void {
	train.clockS = -1;
	train.stopS = Infinity;
}
