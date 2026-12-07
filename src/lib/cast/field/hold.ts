/**
 * @file The hold term: R-13's spring, ground truth section 6's force pair.
 *
 * A damped spring anchored at the hover locus. Inside the shell it slackens to
 * a gathering, so the ball keeps room to churn, and it reaches the whole zone
 * above the seal, so the strike's matter is recaptured instead of spraying a
 * skirt. Inside its reach the pair suspends weight and ageing by whatever
 * purchase the element gives it.
 *
 * R-18 needs no precedence rule for a column. The spring adds to the field like
 * everything else, so a live column outruns it. What the term adds for R-18 is
 * which way is out of the pair, because the pair bears only what has arrived
 * and the matter law has to know what is leaving.
 *
 * A whirl is the other driven form, and it turns in place. Summed with a
 * spring it would be wrung onto the locus as a spike, so the spring gives
 * back its draw on whatever a live whirl is turning. The drive wins while it
 * is driven, and as the turn winds down the grip takes the funnel in.
 *
 * A streaming element (section 6's wind) is held only across the axis. The
 * pair pumps it up through the locus as a wash and never keeps it.
 */

import { joinHold, type FieldSample, type FieldTerm } from './field.js';
import { smooth01 } from '../volume/noise.js';

export interface HoldTerm extends FieldTerm {
	/** The hover locus, seal space. */
	atX: number;
	atY: number;
	atZ: number;
	/** Seal units of shell the held mass churns in. The spring is off inside it. */
	radius: number;
	/** Seal units per second the spring draws matter in at, at full stretch. */
	pull: number;
	/** Tangential seal units per second on the shell (R-16). */
	spin: number;
	/** Seal units per second a streaming element is pumped up through the locus. */
	wash: number;
	/** 0..1, what purchase the pair gets on this cast's element (section 6). */
	purchase: number;
	/** 0..1, how flat the shell is. R-16's rotor is a disc. */
	squash: number;
	/**
	 * 0..1, how much of a grip the pair has. One recaptures and keeps whatever
	 * is in its zone. Zero only turns what stands in its own disc (R-16).
	 */
	tension: number;
	/** Seal units per second a gripless disc sheds matter out across itself. */
	shed: number;
	/** One and up, how much finer than its own scale the held mass churns. */
	grain: number;
	/** Seal units per second matter may leave at and still be the pair's (R-18). */
	catchSpeed: number;
	/** 0..1, the drive this step. */
	strength: number;
}

const HOLD_TUNING = {
	/** Seal units past the shell over which the spring reaches full stretch. */
	ramp: 0.25,
	/** Seal units from the locus where the capture zone ends. */
	zone: 2.4,
	/** Share of weight and ageing the pair leaves on what it grips. */
	residue: 0.1,
	/** How firmly the inside of the shell is held, so the ball churns but does not scatter. */
	slack: 0.45,
	/** Share of its churn a held mass loses, so it boils inside its shell and not out of it. */
	calm: 0.55,
	/** Share of its ageing a gripless disc still suspends in what turns in it. */
	passingKeep: 0.6,
	/** Share of a gripless disc's radius past its rim over which it lets go. */
	rim: 0.35,
	/** Share of the spring's draw that still gathers matter at the shell's own edge. */
	gather: 0.3,
	/** Share of a gripless disc's radius that turns as one body. */
	discCore: 0.35
} as const;

export function createHoldTerm(): HoldTerm {
	// What the spring drew at the sample in hand, kept for the gate.
	const drawn = { x: 0, y: 0, z: 0 };
	return {
		group: 'own',
		atX: 0,
		atY: 0,
		atZ: 0.8,
		radius: 0.3,
		pull: 0,
		spin: 0,
		wash: 0,
		purchase: 1,
		squash: 0,
		tension: 1,
		shed: 0,
		grain: 1,
		catchSpeed: 0.55,
		strength: 0,
		add(sample: FieldSample): void {
			drawn.x = 0;
			drawn.y = 0;
			drawn.z = 0;
			if (this.strength <= 0) return;
			const dx = sample.x - this.atX;
			const dy = sample.y - this.atY;
			const rise = sample.z - this.atZ;
			// A squashed shell measures height more strictly, so a rotor stays flat.
			const flat = Math.max(0.2, 1 - this.squash);
			const dz = rise / flat;
			const across = Math.hypot(dx, dy);
			const distance = Math.hypot(dx, dy, dz);
			const radius = Math.max(0.05, this.radius);
			// The zone is measured in true distance: a flat shell still has to
			// reach the paper to draw its feed up from the seal.
			const reach = Math.hypot(dx, dy, rise);
			const zone = 1 - smooth01((reach - HOLD_TUNING.zone * 0.6) / (HOLD_TUNING.zone * 0.4));
			// Without tension the pair reaches only its own disc. What leaves
			// that is let go, so a rotor sheds off its rim and never gathers.
			const disc =
				(1 - smooth01((across - radius) / (HOLD_TUNING.rim * radius))) *
				(1 - smooth01((Math.abs(rise) - radius * flat) / HOLD_TUNING.ramp));
			const governs = zone * (disc + (1 - disc) * this.tension);
			const purchase = this.purchase;

			// The gripped share is drawn onto the locus from every side. Inside
			// the shell the draw is only a gathering, so the held mass rounds
			// into a ball as big as its content and is never squeezed to a point.
			const past = distance - radius;
			if (purchase > 0 && distance > 1e-4) {
				const stretch =
					past > 0
						? smooth01(past / HOLD_TUNING.ramp)
						: HOLD_TUNING.gather * this.tension * (distance / radius);
				const draw = (purchase * this.pull * Math.max(stretch, 0) * governs) / distance;
				sample.ux -= dx * draw;
				sample.uy -= dy * draw;
				sample.uz -= dz * draw;
				drawn.x += dx * draw;
				drawn.y += dy * draw;
				drawn.z += dz * draw;
			}
			// The streaming share is drawn only onto the axis and thrown up it.
			if (purchase < 1) {
				const wide = across - radius;
				if (wide > 0 && across > 1e-4) {
					const draw = ((1 - purchase) * this.pull * smooth01(wide / HOLD_TUNING.ramp)) / across;
					sample.ux -= dx * draw;
					sample.uy -= dy * draw;
					drawn.x += dx * draw;
					drawn.y += dy * draw;
				}
				const column = across / (radius * 1.4);
				sample.uz += (1 - purchase) * this.wash * Math.exp(-column * column) * zone;
			}

			if (across > 1e-4 && (this.spin !== 0 || this.shed !== 0)) {
				const level = dz / (radius * 1.5);
				const onLevel = Math.exp(-level * level);
				// A held ball turns as one body. A disc with no grip has nothing
				// to make it rigid, so it turns fastest near its middle and its
				// unevenness is wound into a spiral.
				const core = radius * (HOLD_TUNING.discCore + (1 - HOLD_TUNING.discCore) * this.tension);
				const tangential =
					this.spin *
					(across < core ? across / core : Math.pow(core / across, 1 - 0.5 * (1 - this.tension))) *
					onLevel;
				// A disc with no grip throws what it turns: out across itself and
				// off its rim, where nothing draws it back.
				const outward = this.shed * Math.min(1, across / radius) * onLevel * zone;
				sample.ux += (-dy / across) * tangential + (dx / across) * outward;
				sample.uy += (dx / across) * tangential + (dy / across) * outward;
			}

			const inside = 1 - smooth01(past / HOLD_TUNING.ramp);
			joinHold(
				sample,
				this.strength * governs * Math.max(HOLD_TUNING.slack * inside, 1 - inside),
				this.strength * governs
			);
			// The pair bears the weight of everything it governs that is not
			// leaving it, so the feed rises into the ball instead of fighting
			// its way up.
			const kept = this.strength * purchase * (1 - HOLD_TUNING.residue);
			const keeps = HOLD_TUNING.passingKeep + (1 - HOLD_TUNING.passingKeep) * this.tension;
			const lift = kept * governs;
			if (lift > sample.lift) {
				sample.lift = lift;
				// Which way is out of this pair, for the matter law's R-18.
				const leave = reach > 1e-4 ? 1 / (reach * Math.max(0.05, this.catchSpeed)) : 0;
				sample.awayX = dx * leave;
				sample.awayY = dy * leave;
				sample.awayZ = rise * leave;
			}
			sample.grip = Math.max(sample.grip, lift);
			sample.keep = Math.max(sample.keep, kept * inside * keeps);
			sample.calm = Math.max(sample.calm, HOLD_TUNING.calm * inside * this.strength);
			sample.grain = Math.max(sample.grain, 1 + (this.grain - 1) * inside * this.strength);
		},
		gate(sample: FieldSample): void {
			// R-18: the drive wins while driven. Nothing is given back where no
			// whirl turns, so a cast without one is summed exactly as before.
			if (sample.turning <= 0) return;
			sample.ux += drawn.x * sample.turning;
			sample.uy += drawn.y * sample.turning;
			sample.uz += drawn.z * sample.turning;
		}
	};
}
