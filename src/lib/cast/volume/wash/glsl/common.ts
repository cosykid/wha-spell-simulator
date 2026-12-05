/**
 * @file What every part of the wash compositor's program shares: its uniforms,
 * the noise it wanders by, how it reads the field, and how one layer of paint
 * is laid over another.
 */

import { STRIKE_DRAWN } from '../page.js';

export const UNIFORMS = /* glsl */ `
uniform sampler2D uBody;
uniform sampler2D uMarks;
uniform sampler2D uGround;
uniform sampler2D uSites;
uniform sampler2D uResidue;
uniform vec2 uResolution;
uniform vec2 uCenter;
uniform float uPxPerUnit;
uniform float uSquash;
uniform float uTime;
uniform float uStrike;
uniform float uLevel;
uniform float uEdgeSoft;
uniform float uOpacity;
uniform float uAgeFade;
uniform vec4 uWarp;
uniform vec4 uLick;
uniform vec4 uTone;
uniform float uToneLit;
uniform vec2 uBands;
uniform vec3 uPool;
uniform vec4 uLine;
uniform vec3 uInk;
uniform vec4 uShine;
uniform vec3 uShineColor;
uniform vec4 uStroke;
uniform vec2 uStrokeDark;
uniform vec3 uStrokeColor;
uniform vec4 uFleck;
uniform vec4 uHalo;
uniform vec3 uCast;
uniform vec3 uCells;
uniform vec2 uCellFace;
uniform vec4 uPuff;
uniform float uGrain;
uniform vec4 uStain;
uniform vec4 uStainEdge;
uniform vec3 uStainGrain;
uniform vec3 uStainColor;
uniform vec3 uStainFringe;
uniform vec3 uStainAccent;
uniform vec4 uVeil;
uniform vec3 uVeilYoung;
uniform vec3 uVeilOld;
uniform vec2 uLit;
uniform vec3 uLitShade;
uniform float uFadeOut;
uniform float uPresence;
`;

export const NOISE = /* glsl */ `
const vec2 LIGHT = vec2(-0.55, 0.83);

float hash21(vec2 p) {
	p = fract(p * vec2(123.34, 456.21));
	p += dot(p, p + 45.32);
	return fract(p.x * p.y);
}

float vnoise(vec2 p) {
	vec2 i = floor(p);
	vec2 f = fract(p);
	f = f * f * (3.0 - 2.0 * f);
	return mix(
		mix(hash21(i), hash21(i + vec2(1.0, 0.0)), f.x),
		mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), f.x),
		f.y
	);
}

float fbm(vec2 p) {
	return 0.57 * vnoise(p) + 0.29 * vnoise(p * 2.03 + 7.1) + 0.14 * vnoise(p * 4.11 + 3.3);
}

/** The way from q to the nearest of a scatter of lobe centres, one a cell. */
vec2 lobe(vec2 q) {
	vec2 cell = floor(q);
	vec2 f = fract(q);
	vec2 nearest = vec2(4.0);
	for (int y = -1; y <= 1; y++) {
		for (int x = -1; x <= 1; x++) {
			vec2 o = vec2(float(x), float(y));
			vec2 to = o + vec2(hash21(cell + o), hash21(cell + o + 17.3)) - f;
			if (dot(to, to) < dot(nearest, nearest)) nearest = to;
		}
	}
	return nearest;
}
`;

export const READING = /* glsl */ `
/** The field at one place: how much body, how hot, and how the body slopes. */
struct Reading {
	float body;
	float heat;
	vec2 slope;
};

Reading readField(vec2 at) {
	vec2 px = 1.0 / uResolution;
	vec4 field = texture2D(uBody, at);
	Reading r;
	r.body = field.r;
	r.heat = field.r > 1e-4 ? clamp(field.g / field.r, 0.0, 1.0) : 0.0;
	r.slope = vec2(
		texture2D(uBody, at + vec2(px.x * 1.5, 0.0)).r - texture2D(uBody, at - vec2(px.x * 1.5, 0.0)).r,
		texture2D(uBody, at + vec2(0.0, px.y * 1.5)).r - texture2D(uBody, at - vec2(0.0, px.y * 1.5)).r
	) / 3.0;
	return r;
}

/** One more layer of paint over what is already down. Neither is premultiplied. */
vec4 laidOver(vec4 under, vec3 color, float alpha) {
	vec3 mixed = mix(under.rgb, color, alpha / max(alpha + under.a * (1.0 - alpha), 1e-4));
	return vec4(mixed, under.a + (1.0 - under.a) * alpha);
}

/** True while the strike is being drawn on the paper. */
bool striking() {
	return uStrike > -${STRIKE_DRAWN.before.toFixed(2)} && uStrike < ${STRIKE_DRAWN.after.toFixed(2)};
}
`;
