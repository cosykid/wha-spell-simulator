/**
 * @file What the compositor paints of a cast's residue (R-39): the stain on
 * the paper, the veil in the air, and the shade a row that lights the page
 * leaves on what it does not reach.
 *
 * The residue image holds soft sums and nothing else. Every edge here is found
 * the way the body's is, by reading a level through noise, so a mark is ragged
 * at the scale of the paper and never at the scale of the grid it was kept in.
 */

export const RESIDUE = /* glsl */ `
/**
 * What matter left on the paper at \`q\`, a place on the paper itself. A mark
 * with a ragged edge, a thinner fringe outside it, a line where it dried just
 * inside it, specks lying in it and specks that glow while it is hot.
 */
vec4 stainPaint(vec2 q, vec4 residue, float onPage) {
	// The paper turned a little, so no grain of the mark runs along the grid it was kept in.
	vec2 g = mat2(0.8, -0.6, 0.6, 0.8) * q;
	float rough = fbm(g * uStainGrain.x);
	float mark = residue.r * (1.0 + (rough - 0.5) * 2.0 * uStain.w);
	float edge = uStain.y + uStain.z;
	float laid = smoothstep(uStain.y, edge, mark);
	float fringe = smoothstep(uStain.y * 0.25, uStain.y, mark) * (1.0 - laid);
	float rim = laid * (1.0 - smoothstep(edge, edge + 0.2, mark));
	// Pigment settles unevenly, so the inside of a mark is never one flat tone.
	float fine = vnoise(g * uStainGrain.y);
	vec4 paint = vec4(uStainFringe, fringe * uStainEdge.x);
	paint = laidOver(paint, uStainColor, min(1.0, laid * uStain.x * (0.72 + 0.28 * fine) + rim * uStainEdge.y));
	// Specks lie scattered in the mark, each a round grain. Those that glow do
	// so in patches that shrink as the mark cools, so they wink out a few at a time.
	float grain = 1.0 - smoothstep(0.1, 0.34, length(lobe(g * uStainGrain.z)));
	float cold = 1.0 - 0.75 * residue.g;
	float lit = smoothstep(cold - 0.1, cold + 0.1, rough + 0.25) * step(0.03, residue.g);
	float flick = 0.8 + 0.2 * sin(uTime * 9.0 + rough * 31.0);
	paint = laidOver(paint, uStainAccent, laid * grain * max(uStainEdge.z, lit * flick * uStainEdge.w));
	paint.a *= onPage * uFadeOut;
	return paint;
}

/**
 * What hangs in the air, laid over \`under\` as a thin wash that blooms: ragged
 * at its edge, denser at its heart, and never one even tone.
 */
vec4 veilOver(vec4 under, vec2 p, vec4 residue) {
	float thick = 1.0 - exp(-residue.b * uVeil.x);
	float bloom = fbm(p * uVeil.y + vec2(0.0, -0.12 * uTime));
	float wash = thick * (1.0 + (bloom - 0.5) * 2.0 * uVeil.z);
	float laid = 0.55 * smoothstep(0.1, 0.22, wash) + 0.45 * smoothstep(0.42, 0.62, wash);
	float youth = residue.b > 1e-4 ? clamp(residue.a / residue.b, 0.0, 1.0) : 0.0;
	return laidOver(under, mix(uVeilOld, uVeilYoung, youth), laid * uVeil.w * uFadeOut);
}

/**
 * The shade round a row that lights the page. \`thrown\` is its light on the
 * paper here and \`near\` how close to the seal this is, 0..1. Darkening what
 * lies round a light is how paint makes it shine, so the shade is deepest
 * beside the light and gone well before the paper ends.
 */
float shadeOn(float thrown, float near) {
	return uLit.x * uPresence * exp(-thrown * uLit.y) * near * uFadeOut;
}
`;
