/**
 * @file Everything the compositor paints under the body: what its matter left
 * on the paper (`residue.ts`), what the body casts on the paper, the strike
 * drawn across the page, the thin bleed outside the edge, and the flecks that
 * left the body altogether.
 */

import { PAGE_EDGE, SHADE_FROM, STRIKE_DRAWN } from '../page.js';

export const PAPER = /* glsl */ `
/**
 * The strike, drawn on the paper. Before it a ring closes on the seal and the
 * page brightens under it. After it a ring runs out, with dashes thrown ahead
 * of it. The pixel lies that far across the paper, and that much on the page.
 */
vec4 strikeOver(vec4 under, vec2 p, float across, float onPage) {
	bool before = uStrike < 0.0;
	float lead = -uStrike / ${STRIKE_DRAWN.before.toFixed(2)};
	float run = before ? 1.5 * pow(lead, 0.8) : 0.2 + 3.4 * uStrike * (1.0 - 0.65 * uStrike);
	float seen = before ? 1.0 - lead * lead : 1.0 - smoothstep(0.12, 0.55, uStrike);
	float width = before ? 0.02 + 0.03 * lead : 0.03 + 0.06 * uStrike;
	float ring = 1.0 - smoothstep(width * 0.4, width, abs(across - run));
	float slots = 26.0;
	float turn = atan(p.y / uSquash, p.x) / 6.2832 * slots;
	float lot = hash21(vec2(floor(turn), 3.7));
	float off = abs(fract(turn) - 0.5) * 6.2832 / slots * across;
	float reach = run * (0.6 + 0.8 * lot);
	float dash = (1.0 - smoothstep(0.004, 0.012, off)) * step(0.3, lot);
	dash *= smoothstep(reach - 0.25, reach - 0.04, across) * (1.0 - smoothstep(reach, reach + 0.03, across));
	float flash = before
		? 0.45 * (1.0 - lead) * (1.0 - lead) * (1.0 - smoothstep(0.0, 0.5, across))
		: 0.6 * exp(-uStrike / 0.08) * (1.0 - smoothstep(0.0, run + 0.6, across));
	under = laidOver(under, pigment(0.94), flash * onPage);
	return laidOver(under, uInk, max(0.5 * ring, 0.7 * dash) * seen * onPage);
}

/** The paint under the body at a pixel, not premultiplied. */
vec4 paperPaint(vec2 p, vec4 raw, vec4 ground, vec4 residue, float cover, float speck) {
	// What the body casts on the paper, fading out before the page's edge.
	float groundHeat = ground.r > 1e-4 ? clamp(ground.g / ground.r, 0.0, 1.0) : 0.0;
	float across = length(vec2(p.x, p.y / uSquash));
	float onPage = 1.0 - smoothstep(1.3, ${PAGE_EDGE.toFixed(2)}, across);
	float thrown = (1.0 - exp(-ground.r * uCast.z)) * onPage;
	thrown *= uCast.x * mix(1.0, 0.3 + 0.7 * groundHeat, uCast.y);
	// Lowest of all lies what is on the paper itself: the shade of a page that
	// is lit from one place, then whatever the matter left there.
	vec4 under = vec4(0.0);
#ifdef LIT
	float shaded = 1.0 - smoothstep(${SHADE_FROM.toFixed(2)}, ${PAGE_EDGE.toFixed(2)}, across);
	under = vec4(uLitShade, shadeOn(ground.r, shaded));
#endif
#ifdef STAINED
	vec4 stain = stainPaint(vec2(p.x, p.y / uSquash), residue, onPage);
	under = laidOver(under, stain.rgb, stain.a);
#endif
	under = laidOver(under, mix(uInk, pigment(0.88), uCast.y), thrown);

	if (striking()) under = strikeOver(under, p, across, onPage);

	// Outside the body: the bleed, then flecks. Spent matter bleeds in its own
	// tone, which is how flame leaves smoke.
	float clear = 1.0 - cover;
	float bleed = uHalo.x * pow(smoothstep(0.0, uLevel, raw.r), uHalo.z) * clear;
	float rawHeat = raw.r > 1e-4 ? clamp(raw.g / raw.r, 0.0, 1.0) : 0.0;
	under = laidOver(under, pigment(mix(uHalo.w, uHalo.y, rawHeat)), bleed);
	float fleckRim = speck - smoothstep(uFleck.y * 1.9, uFleck.y * 2.6, raw.b);
	vec3 fleckColor = mix(pigment(uFleck.z), uInk, 0.55 * fleckRim);
	return laidOver(under, fleckColor, speck * uFleck.x * clear);
}
`;
