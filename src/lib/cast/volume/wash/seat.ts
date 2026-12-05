/**
 * @file A seat's own numbers: what makes one tracer's stroke or piece differ
 * from the next, fixed for the cast so nothing flickers between paints.
 */

/** A seat's own number in 0..1. Another salt gives another number. */
export function ownShare(seat: number, salt: number): number {
	return (seat * 0.6180339887 + salt) % 1;
}
