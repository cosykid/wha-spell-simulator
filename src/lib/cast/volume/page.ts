/**
 * @file The page: where the paper under a cast ends.
 *
 * The paper is the only floor there is. Matter that crosses its edge has
 * nothing under it, so it falls past the page and thins out as it goes. The
 * floor once ran on past the paper, and what a spell threw off its page
 * landed on nothing and lay there in the air.
 *
 * The headless tiers perform on an open page, which has no edge. The stage
 * reads the real one off the ring and the canvas the ring was drawn on.
 *
 * @example
 * const page = pageAround(ring.center, ring.radius, canvas.width, canvas.height);
 * if (onPage(page, x, y)) land();
 */

/** The paper's extent in seal units from the ring's centre: x right, y toward the viewer. */
export interface Page {
	minX: number;
	maxX: number;
	minY: number;
	maxY: number;
}

/** A page with no edge. */
export const OPEN_PAGE: Page = {
	minX: -Infinity,
	maxX: Infinity,
	minY: -Infinity,
	maxY: Infinity
};

/** Seal units below the paper over which matter that fell off it thins to nothing. */
export const PAGE_DROP = 0.45;

/**
 * The page a ring was drawn on. The ring's centre and radius and the page's
 * size are all in the page's own pixels, and a seal unit is the ring's radius.
 */
export function pageAround(
	center: { x: number; y: number },
	radius: number,
	width: number,
	height: number
): Page {
	const unit = Math.max(radius, 1e-6);
	return {
		minX: -center.x / unit,
		maxX: (width - center.x) / unit,
		minY: -center.y / unit,
		maxY: (height - center.y) / unit
	};
}

/** Whether there is paper under a place. */
export function onPage(page: Page, x: number, y: number): boolean {
	return x >= page.minX && x <= page.maxX && y >= page.minY && y <= page.maxY;
}

/** Share of itself matter at this height still shows: all of it on or over the paper, none a drop under it. */
export function shownAt(z: number): number {
	return z >= 0 ? 1 : Math.max(0, 1 + z / PAGE_DROP);
}
