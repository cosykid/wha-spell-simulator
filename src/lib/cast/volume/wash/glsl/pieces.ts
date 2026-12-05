/**
 * @file The compositor's reading of `sites.ts`'s image: for a row painted as
 * pieces, which piece owns a pixel and how the pixel sits in it.
 *
 * The image only says whose a pixel is. How far the pixel stands from the
 * piece's outline, and from the seam with the piece beside it, is worked out
 * here from the two pieces' own gauges, so a line can be drawn at a width the
 * image's pixels could never resolve.
 *
 * Only a row painted in pieces defines `IN_PIECES`. Every other row's program
 * leaves the reading out and holds no piece anywhere.
 */

export const PIECES = /* glsl */ `
struct Piece {
	// False where no piece reaches. Nothing else here means anything then.
	bool held;
	// The piece's own number in 0..1, and its strength.
	float own;
	float strength;
	// From the piece's site to the pixel in seal units, and where the site is.
	vec2 offset;
	vec2 sitePos;
	vec2 axis;
	// 0 at the site, 1 on the piece's outline.
	float through;
	// The piece's reach in pixels.
	float reachPx;
	// Pixels to the seam with the nearest other piece, and to the piece's own
	// outline.
	float seamPx;
	float rimPx;
	// One where open air lies within a line's width of the pixel.
	float open;
};

Piece pieceAt(vec2 uv, vec2 p, vec4 site) {
	Piece piece;
	piece.held = site.a > 0.0;
	piece.own = 0.5;
	piece.strength = 1.0;
	piece.offset = vec2(0.0);
	piece.sitePos = p;
	piece.axis = vec2(0.0, 1.0);
	piece.through = 1.0;
	piece.reachPx = 1.0;
	piece.seamPx = 1e4;
	piece.rimPx = 1e4;
	piece.open = 0.0;
#ifdef IN_PIECES
	if (!piece.held) return piece;

	vec2 px = 1.0 / uResolution;
	piece.own = site.b;
	piece.strength = site.a;
	piece.offset = site.xy;
	piece.sitePos = p - site.xy;
	piece.axis = cellAxis(piece.sitePos, piece.own);
	piece.through = cellGauge(site.xy, piece.axis, site.a);
	piece.reachPx = uGauge.x * uPxPerUnit * site.a;
	// One pixel across and one up, in seal units, to read slopes by.
	vec2 dx = vec2(1.0 / uPxPerUnit, 0.0);
	vec2 dy = vec2(0.0, 1.0 / uPxPerUnit);
	vec2 mine = vec2(
		cellGauge(site.xy + dx, piece.axis, site.a) - piece.through,
		cellGauge(site.xy + dy, piece.axis, site.a) - piece.through
	);
	piece.rimPx = (1.0 - piece.through) / max(length(mine), 1e-4);
	float ring = max(2.0, uLine.x * uPxPerUnit + 1.0);
	for (int k = 0; k < 8; k++) {
		float turn = float(k) * 0.7853982;
		// A whole number of pixels, so the neighbour read is of one exact place.
		vec2 hop = floor(vec2(cos(turn), sin(turn)) * ring + 0.5);
		vec4 other = texture2D(uSites, uv + hop * px);
		if (other.a <= 0.0) {
			piece.open = 1.0;
			continue;
		}
		vec2 theirs = p + hop / uPxPerUnit - other.xy;
		if (distance(theirs, piece.sitePos) * uPxPerUnit < 0.5) continue;
		vec2 theirAxis = cellAxis(theirs, other.b);
		float theirThrough = cellGauge(p - theirs, theirAxis, other.a);
		vec2 theirSlope = vec2(
			cellGauge(p + dx - theirs, theirAxis, other.a) - theirThrough,
			cellGauge(p + dy - theirs, theirAxis, other.a) - theirThrough
		);
		// How far the seam is: the gap between the two gauges, over how fast
		// that gap closes.
		float gap = max(0.0, theirThrough - piece.through);
		piece.seamPx = min(piece.seamPx, gap / max(length(theirSlope - mine), 1e-4));
	}
#endif
	return piece;
}
`;
