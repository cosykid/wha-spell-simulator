/**
 * @file A train: things that leave a line one after another and keep going. A
 * volley's bolts and a wave's fronts are both one, so the arithmetic of which
 * of them a place belongs to lives here once.
 *
 * It keeps no list. A member's place follows from the clock alone, so a train
 * replays exactly and costs the same however many are in the air.
 *
 * @example
 * const off = memberOffset(train, distanceAlong); // Infinity where none exists
 */

export interface Train {
	/** Seal units per second each member travels at. */
	speed: number;
	/** Seconds from one member leaving to the next. */
	periodS: number;
	/** Seconds since the first member left. Negative before any has. */
	clockS: number;
	/** The clock at which the last member left. Infinity while they still leave. */
	stopS: number;
}

export function blankTrain(): Train {
	return { speed: 1, periodS: 1, clockS: -1, stopS: Infinity };
}

/**
 * How far past its nearest member a place `along` the train stands, in seal
 * units and negative behind it. Infinity before the first member has left.
 */
export function memberOffset(train: Train, along: number): number {
	if (train.clockS < 0) return Infinity;
	const gap = train.speed * train.periodS;
	const newest = Math.floor(Math.min(train.clockS, train.stopS) / train.periodS);
	// Member zero left first and leads. Member `newest` is the last to leave.
	const lead = train.speed * train.clockS;
	const index = Math.min(newest, Math.max(0, Math.round((lead - along) / gap)));
	return along - (lead - index * gap);
}

/** How many members have left so far. None leave once the train has stopped. */
export function membersOut(train: Train): number {
	if (train.clockS < 0) return 0;
	return Math.floor(Math.min(train.clockS, train.stopS) / train.periodS) + 1;
}

/** Seconds since the newest member left. A mouth feeds it while this is short. */
export function sinceLaunch(train: Train): number {
	if (train.clockS < 0) return Infinity;
	const fed = Math.min(train.clockS, train.stopS);
	return train.clockS - Math.floor(fed / train.periodS) * train.periodS;
}
