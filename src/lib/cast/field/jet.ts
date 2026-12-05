/**
 * @file The jet term: R-05's aimed column as a tube of drive along the aim.
 *
 * Three parts, and continuity is why there are three. The tube carries matter
 * along the axis. Below it a draft pulls the surrounding matter in to the
 * axis, the way a chimney feeds, so a column stands on a gathered foot. And
 * where the push runs out the flow has to go somewhere, so the head spreads.
 *
 * `axis` is the plan's aim, which points where the long sign points and never
 * toward where it sits, so there is no lean term here to invert.
 *
 * R-29 squeezes the tube. A squeezed tube is thin along one line across its
 * axis and wide across that line, so two columns driven at each other raise a
 * wall. A squeezed tube that spins is wound back along its length as well,
 * which makes the wall a helix.
 */

import { joinHold, type FieldSample, type FieldTerm } from './field.js';
import {
	bladeAbout,
	blankBlade,
	squeezedAcross,
	squeezedAlong,
	type BladeFrame
} from './squeeze.js';
import { smooth01 } from '../volume/noise.js';

export interface JetTerm extends FieldTerm {
	/** Where the tube is rooted, seal space. */
	rootX: number;
	rootY: number;
	rootZ: number;
	/** Unit, seal space. */
	axisX: number;
	axisY: number;
	axisZ: number;
	/** Seal units per second on the axis. */
	speed: number;
	/** Seal units from the axis where the tube is at 1/e of its strength. */
	footprint: number;
	/** Seal units along the axis the push lasts. */
	reach: number;
	/** How hard the foot drafts matter onto the axis, as a share of the speed. */
	draft: number;
	/** 0..1, the drive this step. */
	strength: number;
	/** R-29. 0 round to 1 a sheet, and the unit line in the paper it is squeezed along. */
	squeeze: number;
	squeezeX: number;
	squeezeY: number;
	/** Radians a squeezed tube has turned about its axis. Its cell winds it. */
	turned: number;
	/** Radians per seal unit of length it is wound back by. */
	twist: number;
	/** Radians per second what rides it is carried round at. */
	spin: number;
	/**
	 * R-37. Seal units per second the tube drives what is in it back down its
	 * own axis. Zero while the column stands. Let go, it falls.
	 */
	fall: number;
}

const blade: BladeFrame = blankBlade();

const JET_TUNING = {
	/** How much the tube widens by the end of its reach. */
	widen: 0.3,
	/** Share of the reach over which the push holds before it eases. */
	sustain: 0.6,
	/** How far the draft reaches, in footprints. */
	draftReach: 1.7,
	/** Share of the speed the head spreads at. */
	head: 0.55,
	/** How far the tube's hold reaches, in footprints. Past it matter is on its own. */
	holdReach: 1.15,
	/**
	 * How firmly the tube holds matter at its root and well above it. A column
	 * is thrown at its mouth and only guided after that, so light matter is
	 * still carried while heavy matter flies, arcs over and falls back. A
	 * firmer tube is thick air to a heavy column: what it threw sinks through
	 * it at a crawl and stands on its own mouth.
	 */
	root: 0.4,
	aloft: 0.12,
	/**
	 * Share of its ageing the tube suspends. A column is fed for as long as it
	 * stands, so what rides it lasts to the end of its reach and dies past it.
	 */
	keeps: 0.6,
	/** How firmly a falling tube takes what is in it down, at any height. */
	fallHolds: 0.85,
	/**
	 * Per second: how hard a falling tube pushes on what is in it, as a share
	 * of its fall. A heavy row barely follows a drive, and a column has to be
	 * down before its ring has run out.
	 */
	fallPush: 8
} as const;

export function createJetTerm(): JetTerm {
	return {
		group: 'own',
		rootX: 0,
		rootY: 0,
		rootZ: 0,
		axisX: 0,
		axisY: 0,
		axisZ: 1,
		speed: 0,
		footprint: 0.4,
		reach: 1,
		draft: 0.35,
		strength: 0,
		squeeze: 0,
		squeezeX: 1,
		squeezeY: 0,
		turned: 0,
		twist: 0,
		spin: 0,
		fall: 0,
		add(sample: FieldSample): void {
			if (this.strength <= 0) return;
			const dx = sample.x - this.rootX;
			const dy = sample.y - this.rootY;
			const dz = sample.z - this.rootZ;
			const along = dx * this.axisX + dy * this.axisY + dz * this.axisZ;
			const px = dx - along * this.axisX;
			const py = dy - along * this.axisY;
			const pz = dz - along * this.axisZ;
			const rho = Math.hypot(px, py, pz);
			const reach = Math.max(0.05, this.reach);
			const sn = along / reach;
			const radius = this.footprint * (1 + JET_TUNING.widen * Math.min(1.5, Math.max(0, sn)));
			// Which way is out of the tube here, and how far out this is. A round
			// tube measures both from its axis. A squeezed one measures by its blade.
			let across = rho / radius;
			let outX = rho > 1e-4 ? px / rho : 0;
			let outY = rho > 1e-4 ? py / rho : 0;
			let outZ = rho > 1e-4 ? pz / rho : 0;
			if (this.squeeze > 0) {
				bladeAbout(
					this.axisX,
					this.axisY,
					this.axisZ,
					this.squeezeX,
					this.squeezeY,
					this.turned - this.twist * along,
					blade
				);
				const thin =
					(px * blade.thinX + py * blade.thinY + pz * blade.thinZ) /
					(radius * squeezedAlong(this.squeeze));
				const wide =
					(px * blade.wideX + py * blade.wideY + pz * blade.wideZ) /
					(radius * squeezedAcross(this.squeeze));
				across = Math.hypot(thin, wide);
				const gx = thin * squeezedAcross(this.squeeze);
				const gy = wide * squeezedAlong(this.squeeze);
				const steep = Math.hypot(gx, gy) || 1;
				outX = (blade.thinX * gx + blade.wideX * gy) / steep;
				outY = (blade.thinY * gx + blade.wideY * gy) / steep;
				outZ = (blade.thinZ * gx + blade.wideZ * gy) / steep;
			}
			const tube = Math.exp(-across * across);
			// Nothing vents out of the back of the root.
			const ahead = smooth01((along + 0.5 * radius) / (0.5 * radius));
			const pushing = ahead * (1 - smooth01((sn - JET_TUNING.sustain) / 0.85));
			// Let go, the whole tube runs back down its axis, crown first.
			const standing = ahead * (1 - smooth01((sn - 1.05) / 0.5));
			const forward = this.speed * tube * pushing - this.fall * tube * standing;
			sample.ux += this.axisX * forward;
			sample.uy += this.axisY * forward;
			sample.uz += this.axisZ * forward;
			if (this.fall > 0) {
				const push = this.fall * JET_TUNING.fallPush * tube * standing;
				sample.ax -= this.axisX * push;
				sample.ay -= this.axisY * push;
				sample.az -= this.axisZ * push;
			}

			if (rho > 1e-4) {
				const wide = across / JET_TUNING.draftReach;
				const drafting =
					this.draft * this.speed * across * Math.exp(-wide * wide) * (1 - smooth01(sn / 0.6));
				const spreading =
					JET_TUNING.head * this.speed * across * tube * smooth01((sn - 0.75) / 0.5);
				const radial = (spreading - drafting) * ahead;
				sample.ux += outX * radial;
				sample.uy += outY * radial;
				sample.uz += outZ * radial;
			}
			if (this.spin !== 0) {
				// What rides a turning blade goes round with it.
				const round = this.spin * tube * pushing;
				sample.ux += (this.axisY * pz - this.axisZ * py) * round;
				sample.uy += (this.axisZ * px - this.axisX * pz) * round;
				sample.uz += (this.axisX * py - this.axisY * px) * round;
			}

			const wide = across / JET_TUNING.holdReach;
			const inTube =
				this.strength * Math.exp(-wide * wide) * ahead * (1 - smooth01((sn - 1.05) / 0.5));
			const firm =
				this.fall > 0
					? JET_TUNING.fallHolds
					: JET_TUNING.aloft + (JET_TUNING.root - JET_TUNING.aloft) * (1 - smooth01(sn / 0.45));
			joinHold(sample, inTube * firm, inTube);
			sample.keep = Math.max(sample.keep, JET_TUNING.keeps * inTube);
		}
	};
}
