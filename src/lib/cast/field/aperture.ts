/**
 * @file R-09's aperture as geometry: which part of the seal disc emits, and
 * which way its exhaust runs from each point of it.
 *
 * One shape per aperture kind, each answering the same three questions, so the
 * valve and every mouth read a region the same way and neither switches on its
 * kind. The plan resolved the region. This only draws it.
 *
 * @example
 * const shape = shapeAperture(layer.aperture, layer.exhaust);
 * shape.place(site, rng); // a birth lands on the part of the disc that emits
 */

import { smooth01 } from '../volume/noise.js';
import type { Aperture, Vec3, Vector } from '../../types.js';

export interface ApertureShape {
	/** Where the opening is centred on the seal plane, and seal units across half of it. */
	readonly center: Vector;
	readonly radius: number;
	/** Moves a birth site on the seal plane onto the part of the disc that emits. */
	place(site: Vector, rng: () => number): void;
	/** 0..1, whether a point of the seal plane lies in the opening. Soft at its edge. */
	covers(x: number, y: number): number;
	/** The unit exhaust direction over a point of the seal plane. */
	directionAt(x: number, y: number, out: Vec3): void;
}

type ShapeOf<K extends Aperture['kind']> = (
	aperture: Extract<Aperture, { kind: K }>,
	exhaust: Vec3
) => ApertureShape;

const APERTURE_TUNING = {
	/** Seal units of opening a disc exhausts through. */
	discRadius: 0.56,
	/** Seal units a point aperture is across, and the share of a mouth it keeps. */
	pointRadius: 0.16,
	pointShare: 0.2,
	/** Seal units over which an opening's edge fades. */
	soft: 0.14,
	/** Seal units from the axis a band may run to. */
	bandSpan: 1.15,
	/** Seal units from the axis where the disc ends and magic begins to thin. */
	discEdge: 1
} as const;

const UP: Vec3 = { x: 0, y: 0, z: 1 };
const RADIANS = Math.PI / 180;

/** One direction for the whole opening: the exhaust itself, or up when it has none. */
function straight(exhaust: Vec3): ApertureShape['directionAt'] {
	const length = Math.hypot(exhaust.x, exhaust.y, exhaust.z);
	const unit =
		length > 1e-6 ? { x: exhaust.x / length, y: exhaust.y / length, z: exhaust.z / length } : UP;
	return (_x, _y, out) => {
		out.x = unit.x;
		out.y = unit.y;
		out.z = unit.z;
	};
}

/**
 * A curved fence exhausts along its own outward normal wherever the plan's
 * vector leaves room (R-09), so a moat fans outward and a pinch rises.
 */
function radial(exhaust: Vec3): ApertureShape['directionAt'] {
	const planar = Math.sqrt(Math.max(0, 1 - (exhaust.x ** 2 + exhaust.y ** 2 + exhaust.z ** 2)));
	return (x, y, out) => {
		const rho = Math.hypot(x, y);
		const dx = exhaust.x + (rho > 1e-4 ? (x / rho) * planar : 0);
		const dy = exhaust.y + (rho > 1e-4 ? (y / rho) * planar : 0);
		const length = Math.hypot(dx, dy, exhaust.z) || 1;
		out.x = dx / length;
		out.y = dy / length;
		out.z = exhaust.z / length;
	};
}

/** Radians from `bearing` to `angle`, wrapped into [-pi, pi]. */
function turnFrom(bearing: number, angle: number): number {
	let turn = (angle - bearing) % (Math.PI * 2);
	if (turn > Math.PI) turn -= Math.PI * 2;
	if (turn < -Math.PI) turn += Math.PI * 2;
	return turn;
}

/** 0..1, whether a value sits inside [lo, hi], soft at both ends. */
function within(value: number, lo: number, hi: number, soft: number): number {
	return smooth01((value - lo) / soft + 1) * smooth01((hi - value) / soft + 1);
}

const SHAPES: { [K in Aperture['kind']]: ShapeOf<K> } = {
	disc(aperture, exhaust) {
		const center = { x: aperture.bias?.x ?? 0, y: aperture.bias?.y ?? 0 };
		const radius = APERTURE_TUNING.discRadius;
		return {
			center,
			radius,
			place(site) {
				site.x += center.x;
				site.y += center.y;
			},
			covers: (x, y) =>
				1 - smooth01((Math.hypot(x - center.x, y - center.y) - radius) / APERTURE_TUNING.soft),
			directionAt: straight(exhaust)
		};
	},
	annulus(aperture, exhaust) {
		const bearing = (aperture.bearingDeg ?? 0) * RADIANS;
		const halfArc = aperture.arcDeg === undefined ? Math.PI : (aperture.arcDeg / 2) * RADIANS;
		const mid = (aperture.inner + aperture.outer) / 2;
		const confined = halfArc < Math.PI;
		return {
			center: confined
				? { x: Math.cos(bearing) * mid, y: Math.sin(bearing) * mid }
				: { x: 0, y: 0 },
			radius: confined ? mid * Math.sin(Math.min(halfArc, Math.PI / 2)) : aperture.outer,
			place(site, rng) {
				// The site keeps its bearing, squeezed onto the arc that emits, so
				// whatever was uneven around a mouth stays uneven around the ring.
				const drawn =
					Math.hypot(site.x, site.y) > 1e-3 ? Math.atan2(site.y, site.x) : rng() * 2 * Math.PI;
				const angle = bearing + (turnFrom(bearing, drawn) / Math.PI) * halfArc;
				// Magic thins off the disc (section 5's prox), so an opening that
				// lies outside the ring crowds onto the ring line it fans from.
				const across = rng();
				const share = aperture.inner >= APERTURE_TUNING.discEdge ? across * across : across;
				const r = aperture.inner + (aperture.outer - aperture.inner) * share;
				site.x = Math.cos(angle) * r;
				site.y = Math.sin(angle) * r;
			},
			covers(x, y) {
				const ring = within(Math.hypot(x, y), aperture.inner, aperture.outer, APERTURE_TUNING.soft);
				if (!confined) return ring;
				const turn = Math.abs(turnFrom(bearing, Math.atan2(y, x)));
				return ring * (1 - smooth01((turn - halfArc) / 0.2));
			},
			directionAt: radial(exhaust)
		};
	},
	sector(aperture, exhaust) {
		const bearing = aperture.bearingDeg * RADIANS;
		const half = aperture.halfAngleDeg * RADIANS;
		const mid = (aperture.inner + aperture.outer) / 2;
		return {
			center: { x: Math.cos(bearing) * mid, y: Math.sin(bearing) * mid },
			radius: Math.max(0.2, mid * Math.sin(Math.min(half, Math.PI / 2))),
			place(site, rng) {
				const angle = bearing + (rng() * 2 - 1) * half;
				const r = aperture.inner + (aperture.outer - aperture.inner) * Math.sqrt(rng());
				site.x = Math.cos(angle) * r;
				site.y = Math.sin(angle) * r;
			},
			covers(x, y) {
				const turn = Math.abs(turnFrom(bearing, Math.atan2(y, x)));
				return (
					within(Math.hypot(x, y), aperture.inner, aperture.outer, APERTURE_TUNING.soft) *
					(1 - smooth01((turn - half) / 0.2))
				);
			},
			directionAt: straight(exhaust)
		};
	},
	band(aperture, exhaust) {
		const { normal, offset, width } = aperture;
		const span = Math.sqrt(Math.max(0.05, APERTURE_TUNING.bandSpan ** 2 - offset ** 2));
		return {
			center: { x: normal.x * offset, y: normal.y * offset },
			radius: span,
			place(site, rng) {
				const across = offset + (rng() - 0.5) * width;
				const along = (rng() * 2 - 1) * span;
				site.x = normal.x * across - normal.y * along;
				site.y = normal.y * across + normal.x * along;
			},
			covers(x, y) {
				const across = x * normal.x + y * normal.y;
				const along = -x * normal.y + y * normal.x;
				return (
					within(across, offset - width / 2, offset + width / 2, APERTURE_TUNING.soft) *
					within(along, -span, span, APERTURE_TUNING.soft)
				);
			},
			directionAt: straight(exhaust)
		};
	},
	point(aperture, exhaust) {
		const center = { x: aperture.at.x, y: aperture.at.y };
		const radius = APERTURE_TUNING.pointRadius;
		return {
			center,
			radius,
			place(site) {
				site.x = center.x + site.x * APERTURE_TUNING.pointShare;
				site.y = center.y + site.y * APERTURE_TUNING.pointShare;
			},
			covers: (x, y) =>
				1 - smooth01((Math.hypot(x - center.x, y - center.y) - radius) / APERTURE_TUNING.soft),
			directionAt: straight(exhaust)
		};
	}
};

/** The aperture a layer emits through, as something a mouth and a valve can ask. */
export function shapeAperture(aperture: Aperture, exhaust: Vec3): ApertureShape {
	const shape = SHAPES[aperture.kind] as ShapeOf<Aperture['kind']>;
	return shape(aperture, exhaust);
}

/** R-09 row 1: the whole disc, exhausting nowhere in particular. */
export const OPEN_DISC: ApertureShape = shapeAperture({ kind: 'disc' }, { x: 0, y: 0, z: 0 });
