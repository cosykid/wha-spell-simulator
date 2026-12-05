/**
 * @file R-29's squeeze as geometry: what a squeezed foot's two half-widths are
 * beside a round one's, and the two directions it is measured along. The
 * jet's tube and the mouth that feeds it both read this, so matter is born in
 * the shape it is driven in.
 *
 * @example
 * const thick = radius * squeezedAlong(1); // a sheet's thickness
 */

/** Share of its width a full squeeze takes off along its line, and adds across it. */
const SQUEEZE = { thin: 0.68, wide: 1.25 } as const;

/** Share of a round foot's width a squeezed one keeps along the squeeze line. */
export function squeezedAlong(squeeze: number): number {
	return 1 - SQUEEZE.thin * squeeze;
}

/** Share of a round foot's width a squeezed one spreads to across the line. */
export function squeezedAcross(squeeze: number): number {
	return 1 + SQUEEZE.wide * squeeze;
}

/** The two unit directions across an axis that a squeezed tube is measured by. */
export interface BladeFrame {
	/** Along the squeeze line, where the tube is thin. */
	thinX: number;
	thinY: number;
	thinZ: number;
	/** Across it, where the tube is wide. */
	wideX: number;
	wideY: number;
	wideZ: number;
}

export function blankBlade(): BladeFrame {
	return { thinX: 1, thinY: 0, thinZ: 0, wideX: 0, wideY: 1, wideZ: 0 };
}

/**
 * Fills the frame of a blade whose squeeze line lies in the paper along
 * `(lineX, lineY)`, about a unit axis, turned by `angle` radians round it.
 */
export function bladeAbout(
	axisX: number,
	axisY: number,
	axisZ: number,
	lineX: number,
	lineY: number,
	angle: number,
	out: BladeFrame
): void {
	// The line made square to the axis. An axis lying along the line leaves
	// nothing of it, and then straight up is the only direction left to squeeze.
	const share = lineX * axisX + lineY * axisY;
	let ax = lineX - share * axisX;
	let ay = lineY - share * axisY;
	let az = -share * axisZ;
	let size = Math.hypot(ax, ay, az);
	if (size < 1e-4) {
		ax = -axisZ * axisX;
		ay = -axisZ * axisY;
		az = 1 - axisZ * axisZ;
		size = Math.hypot(ax, ay, az) || 1;
	}
	ax /= size;
	ay /= size;
	az /= size;
	const bx = axisY * az - axisZ * ay;
	const by = axisZ * ax - axisX * az;
	const bz = axisX * ay - axisY * ax;
	const cos = Math.cos(angle);
	const sin = Math.sin(angle);
	out.thinX = cos * ax + sin * bx;
	out.thinY = cos * ay + sin * by;
	out.thinZ = cos * az + sin * bz;
	out.wideX = cos * bx - sin * ax;
	out.wideY = cos * by - sin * ay;
	out.wideZ = cos * bz - sin * az;
}
