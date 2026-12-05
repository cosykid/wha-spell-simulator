/**
 * @file The body, as the compositor paints it: where its edge runs, and the
 * wash, the pooled pigment, the ink line and the shine laid against that edge.
 *
 * A row's program holds only the edge that row has. `SHARDS` is defined for a
 * body that is its pieces and `PUFFED` for an edge that swells into lobes.
 */

export const BODY = /* glsl */ `
#ifdef SHARDS
const bool shards = true;
#else
const bool shards = false;
#endif

/** Where the body's edge runs past one pixel. */
struct Edge {
	Reading here;
	// The sum the edge sits at, once tongues and lobes have moved it.
	float level;
	float cover;
	// Pixels inside the edge, negative outside it.
	float inside;
	// The way to the nearest lobe's centre, zero on a row with no puffs.
	vec2 toLobe;
};

Edge edgeAt(vec2 uv, vec2 p, Piece piece) {
	vec2 px = 1.0 / uResolution;
	Edge edge;
	edge.level = uLevel;
	edge.toLobe = vec2(0.0);
#ifdef SHARDS
	// The pieces are the body. A face is flat, so it is read once, at its site.
	edge.here = readField(piece.held ? (piece.sitePos * uPxPerUnit + uCenter) * px : uv);
	edge.cover = piece.held ? mix(1.0, smoothstep(0.0, 1.2, piece.rimPx), piece.open) : 0.0;
	edge.inside = piece.held ? mix(1e4, piece.rimPx, piece.open) : -1e4;
#else
	// How old the matter here is decides how ragged its edge gets.
	vec4 first = texture2D(uBody, uv);
	float firstHeat = first.r > 1e-4 ? clamp(first.g / first.r, 0.0, 1.0) : 0.0;
	float ragged = mix(uWarp.w, 1.0, firstHeat);
	// The warp: the lookup wanders, rising with time, so edges are laid by hand.
	vec2 wp = p * uWarp.y * vec2(1.0, uWarp.z) - vec2(0.0, uTime * uLick.w);
	vec2 wander = (vec2(fbm(wp), fbm(wp + 31.7)) - 0.5) * uWarp.x * ragged;
	edge.here = readField(uv + wander * uPxPerUnit * px);
	// The lick: the level itself is cut into rising tongues of two sizes.
	vec2 lp = vec2(p.x * uLick.y, p.y * uLick.z - uTime * uLick.w * 1.7);
	float tongues = mix(vnoise(lp), vnoise(lp * vec2(2.3, 1.6) + 5.0), 0.35);
	edge.level *= 1.0 + uLick.x * ragged * (abs(tongues * 2.0 - 1.0) - 0.45);
#ifdef PUFFED
	// Puffs: the edge swells round a scatter of lobes.
	edge.toLobe = lobe(p / uPuff.y - vec2(0.0, uTime * uPuff.z));
	edge.level *= 1.0 + uPuff.x * (length(edge.toLobe) - 0.48) * 2.0;
#endif
	edge.inside = (edge.here.body - edge.level) / max(length(edge.here.slope), 1e-5);
	float soft = max(0.8, uEdgeSoft * uPxPerUnit);
	edge.cover = smoothstep(-soft, soft, edge.inside);
#endif
	return edge;
}

/**
 * The body's paint at a pixel and how opaque it is, not premultiplied. The
 * depth it hands back is how far into the body the pixel sits, 0..1.
 */
vec4 bodyPaint(vec2 p, Edge edge, Piece piece, float speck, out float depth) {
	Reading here = edge.here;
	float insideU = edge.inside / uPxPerUnit;
	depth = clamp((here.body - edge.level) / (edge.level * uTone.w), 0.0, 1.0);
	vec2 inward = here.slope / max(length(here.slope), 1e-5);
	// Positive on the side of the body turned from the light.
	float turned = dot(inward, LIGHT);
	float lit = clamp(-turned, 0.0, 1.0);

	// The wash: one ramp, read by heat, by depth and by which way the body
	// faces, laid in a few flat steps.
	float tone = uTone.x + uTone.y * here.heat + uTone.z * depth;
	float ridge = 0.0;
	float faceLit = 0.0;
	if (piece.held) {
		// A stone melts into the wash where it has no neighbour. A shard does not.
		float kept = shards ? 1.0 : 1.0 - smoothstep(0.7, 1.0, piece.through);
		vec2 off = piece.offset / (uGauge.x * piece.strength);
		vec2 flank = vec2(piece.axis.y, -piece.axis.x);
		float side = dot(off, flank);
		// A shard is a prism: the face on the light's side of its ridge is lit.
		faceLit = step(0.0, side * dot(flank, LIGHT));
		ridge = shards ? (1.0 - smoothstep(0.4, 1.4, abs(side) * piece.reachPx)) * step(dot(off, piece.axis), 0.55) : 0.0;
		tone += kept * (uCells.x * (piece.own - 0.5) + uCells.y * dot(off, LIGHT) + uCellFace.x * dot(off, piece.axis) + uCellFace.y * (faceLit - 0.5));
	}
	tone += shards ? 0.0 : (fbm(p * 2.7 + 11.0) - 0.5) * 0.12 - uToneLit * turned * (1.0 - depth);
	// Each lobe is lit as a ball of its own.
	tone -= uPuff.w * dot(edge.toLobe, LIGHT);
	float stepped = tone * uBands.x;
	float laid = (floor(stepped) + smoothstep(0.5 - uBands.y, 0.5 + uBands.y, fract(stepped))) / uBands.x;
	vec3 color = pigment(clamp(laid, 0.0, 1.0));

	// Pigment pools where a wash stops.
	float pooled = (1.0 - smoothstep(0.0, uPool.y, insideU)) * uPool.x;
	color = mix(color, pigment(clamp(laid - uPool.z, 0.0, 1.0)), pooled);

	// The ink line, heavier on the side turned from the light and never even.
	float weight = uLine.x * uPxPerUnit * (0.55 + 0.9 * vnoise(p * uLine.z + 5.0)) * (1.0 + uLine.w * turned);
	weight = max(weight, 0.9);
	float line = 1.0 - smoothstep(weight * 0.5, weight * 0.5 + 1.0, abs(edge.inside - weight * 0.5));
	line *= shards ? 1.0 : smoothstep(0.18, 0.4, vnoise(p * uLine.z * 0.45 + 9.0) + 0.35 * turned + 0.2);
	// Seams between pieces are drawn thinner than the outline, and thinner
	// still where the pieces are small on the screen.
	float seamWidth = clamp(0.07 * piece.reachPx, 0.3, 1.3);
	float seam = piece.held ? uCells.z * (1.0 - smoothstep(seamWidth * 0.4, seamWidth * 1.3, piece.seamPx)) * (shards ? 1.0 : edge.cover) : 0.0;
	line = max(line, seam) * uLine.y;

	// Shine: a broken band just inside the lit edge and glints on the swells,
	// or a shard's ridge and the odd whole face catching the light.
	float shine;
	if (shards) {
		shine = max(0.7 * ridge, faceLit * step(0.78, fract(piece.own * 5.3))) * edge.cover;
	} else {
		float band = smoothstep(uShine.y, uShine.y + 0.012, insideU) * (1.0 - smoothstep(uShine.z, uShine.z + 0.02, insideU));
		band *= smoothstep(0.25, 0.6, lit) * smoothstep(0.42, 0.6, vnoise(p * 7.0 + uTime * 0.35));
		vec3 swell = normalize(vec3(-here.slope * uPxPerUnit * uShine.w, 1.0));
		float glint = smoothstep(0.80, 0.86, dot(swell, normalize(vec3(LIGHT, 1.35)))) * smoothstep(0.1, 0.5, depth);
		shine = clamp(band + glint, 0.0, 1.0);
	}
	shine *= uShine.x;

	color = mix(color, uShineColor, max(shine, speck * uFleck.w));
	color = mix(color, uInk, line);
	float alpha = edge.cover * uOpacity * mix(uAgeFade, 1.0, smoothstep(0.0, 0.45, here.heat));
	return vec4(color, alpha);
}
`;
