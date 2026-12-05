/**
 * @file The wash compositor's shader: the one fragment program that turns the
 * wash field's images into paint on the page.
 *
 * It reads the field the way a painter reads a pencil sketch. Where the body
 * sum crosses a level there is an edge, and everything else is laid against
 * that edge: the wash inside it, toned by heat and by depth, the pigment that
 * pools along it, the ink line drawn on it with a varying hand, the shine just
 * inside it on the lit side, the thin bleed outside it, and the flecks and
 * strokes that left the body altogether. Under all of it lies what the body
 * casts on the paper.
 *
 * The edge is found per pixel from the sum and its slope, so it is as sharp as
 * the screen. Noise moves the lookup before the level is read, which is what
 * makes a flame lick and a mound crumble where a bare sum would be a blob.
 *
 * The program is assembled from parts, in the order a pixel is painted:
 * `glsl/pieces.ts` (whose pixel it is, on a row painted as pieces),
 * `glsl/body.ts` (the edge and the body's paint), `glsl/residue.ts` (what the
 * matter left behind it), `glsl/paper.ts` (what lies under the body), then `main` below, which lays one over the other and the
 * strokes over both. `glsl/common.ts` holds what they all share.
 *
 * A row's program holds only what that row paints. Pieces, shards, puffs,
 * stains, veils and the lit page's shade are compiled in for the rows that have them and left out of the rest, so a
 * renderer that cannot skip a branch does not pay for them on every pixel.
 */

import { rampGlsl } from '../pigment.js';
import { TILE_PX } from './cover.js';
import { BODY } from './glsl/body.js';
import { NOISE, READING, UNIFORMS } from './glsl/common.js';
import { PAPER } from './glsl/paper.js';
import { PIECES } from './glsl/pieces.js';
import { RESIDUE } from './glsl/residue.js';
import { CELL_GAUGE } from './sites.js';
import type { VolumeElement } from '../elements.js';
import type { WashStyle } from './style.js';

/**
 * The compositor is laid over runs of the cover's tiles. `iRun` is a run's
 * first column, one past its last, and its row.
 */
export const WASH_VERTEX = /* glsl */ `
attribute vec3 iRun;
uniform vec2 uResolution;
void main() {
	vec2 corner = vec2(mix(iRun.x, iRun.y, position.x), iRun.z + position.y) * ${TILE_PX.toFixed(1)};
	gl_Position = vec4(corner / uResolution * 2.0 - 1.0, 0.0, 1.0);
}
`;

const MAIN = /* glsl */ `
void main() {
	vec2 frag = gl_FragCoord.xy;
	vec2 uv = frag / uResolution;
	// The page in seal units, y up the screen, so every texture below keeps its
	// scale whatever size the canvas is.
	vec2 p = (frag - uCenter) / uPxPerUnit;
	vec2 px = 1.0 / uResolution;

	// The body's sums, then the marks: flecks and strokes.
	vec4 raw = vec4(texture2D(uBody, uv).rg, texture2D(uMarks, uv).ba);
	vec4 ground = texture2D(uGround, uv);
	vec4 residue = texture2D(uResidue, uv);
#ifdef IN_PIECES
	vec4 site = texture2D(uSites, uv);
#else
	vec4 site = vec4(0.0);
#endif
	// A marked tile still has bare pixels in it. Nothing below can paint where
	// no image has anything and no strike is being drawn.
	bool bare = raw == vec4(0.0) && ground.r <= 0.0 && site.a <= 0.0 && residue == vec4(0.0);
	if (!striking() && bare && uLit.x * uPresence <= 0.0) {
		// A warped lookup reaches at most this far, so a bare neighbourhood is bare.
		vec2 reach = px * uPxPerUnit * (uWarp.x * max(1.0, uWarp.w) + 0.02);
		float near = texture2D(uBody, uv + vec2(reach.x, 0.0)).r + texture2D(uBody, uv - vec2(reach.x, 0.0)).r;
		near += texture2D(uBody, uv + vec2(0.0, reach.y)).r + texture2D(uBody, uv - vec2(0.0, reach.y)).r;
		if (near <= 0.0) discard;
	}

	Piece piece = pieceAt(uv, p, site);
	Edge edge = edgeAt(uv, p, piece);
	float speck = smoothstep(uFleck.y, uFleck.y * 1.6, raw.b);
	float depth;
	vec4 body = bodyPaint(p, edge, piece, speck, depth);
	vec4 below = paperPaint(p, raw, ground, residue, edge.cover, speck);
#ifdef VEILED
	below = veilOver(below, p, residue);
#endif
	vec4 paint = laidOver(below, body.rgb, body.a);

	// Strokes are laid last, over the body and the air alike, so a thin veil
	// can still carry bold lines. Each is a light ribbon with an ink edge.
	float stroke = smoothstep(uStroke.x, uStroke.y, raw.a);
	float edged = smoothstep(uStroke.x * 0.35, uStroke.x * 0.8, raw.a) * (1.0 - stroke);
	paint = laidOver(paint, uInk, edged * mix(uStrokeDark.y, uStrokeDark.x, edge.cover));
	paint = laidOver(paint, uStrokeColor, stroke * mix(uStroke.w, uStroke.z, edge.cover));

	// Paper tooth: thin paint shows the grain it settled into.
	float tooth = 0.6 * vnoise(frag * 0.37) + 0.4 * vnoise(frag * 0.93 + 4.0);
	paint.a *= 1.0 - uGrain * tooth * (1.0 - 0.75 * depth * edge.cover);

	gl_FragColor = vec4(paint.rgb * paint.a, paint.a);
}
`;

/** What a row paints that other rows do not, as the defines its program is built with. */
function traits(style: WashStyle): string {
	return [
		style.cells.every > 0 ? '#define IN_PIECES' : '',
		style.cells.shards ? '#define SHARDS' : '',
		style.puff.amount > 0 ? '#define PUFFED' : '',
		style.stain.amount > 0 ? '#define STAINED' : '',
		style.veil.amount > 0 ? '#define VEILED' : '',
		style.lit.shade > 0 ? '#define LIT' : ''
	].join('\n');
}

/** The compositor's fragment program for one element row: its pigment ramp and its style. */
export function washFragment(element: VolumeElement, style: WashStyle): string {
	return [
		traits(style),
		UNIFORMS,
		CELL_GAUGE,
		rampGlsl(element),
		NOISE,
		READING,
		PIECES,
		BODY,
		RESIDUE,
		PAPER,
		MAIN
	].join('\n');
}
