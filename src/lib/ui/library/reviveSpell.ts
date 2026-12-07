/**
 * @file Makes a stored library row performable by the stage engine, under
 * today's canon whenever it was saved.
 *
 * A row that carries a reading keeps it, named by the running dictionary, and
 * its plan is resolved again from that reading (`storedReading.ts` says why a
 * stored plan is never performed and a stored sign name is never trusted).
 * Rows saved before the Reading and Plan layers landed carry neither, and the
 * stage replay fell back to R-11's inert plan, a gray puff for every
 * pre-redesign spell whatever its ink says. Their drawing is still whole, so
 * the replay re-reads it through the same classifier the simulator runs (the
 * template pass, then the ML refinement that reads rotated signs).
 *
 * One classification runs at a time: the classifier client supersedes
 * concurrent requests by design, because it serves one live drawing. A wall
 * of cards queues here instead, and each drawing derives once, cached by the
 * IR's own content signature.
 */
import { CONFIG } from '../../config.js';
import { loadDictionary } from '../../dictionary/dictionaryLoader.js';
import { bakePlacementToStrokes } from '../../input/shapeBaker.js';
import { classifyDrawingOffThread } from '../../parser/drawingClassifierClient.js';
import { readSeal } from '../../compiler/reading/readSeal.js';
import { resolvePlan } from '../../compiler/plan/resolvePlan.js';
import { deserializeSpellPreset, type SpellPresetData } from '../../structures/spellPreset.js';
import type { ClassifiedDrawing, SpellIR } from '../../types.js';
import { replanStored, signManifestations } from './storedReading.js';

/** Canvas size the stored drawing is re-read at. Any fixed size works; the
 * parser normalizes ring-relative, so this only sets stroke resolution. */
const READ_SIZE = 1024;

/** How long to wait for the ML refinement before settling for the template
 * pass. The first inference pays the runtime load; later spells are fast. */
const ML_WAIT_MS = 6000;

/**
 * How long a caller may wait instead. A card cannot hold a reader for the ML
 * pass, so the default settles early and accepts the template's word. A caller
 * writing the reading down rather than showing it once has the opposite need,
 * and no reader waiting on it.
 */
export interface ReviveOptions {
	mlWaitMs?: number;
}

const revived = new Map<string, Promise<SpellIR>>();

/** The one-at-a-time gate in front of the classifier client. */
let queue: Promise<unknown> = Promise.resolve();

function enqueue<T>(job: () => Promise<T>): Promise<T> {
	const next = queue.then(job, job);
	queue = next.catch(() => undefined);
	return next;
}

/** The classifier's settled result: the ML refinement, or the template pass
 * if no refinement arrives inside the window. */
async function classifySettled(
	data: SpellPresetData,
	mlWaitMs: number
): Promise<ClassifiedDrawing> {
	const drawing = deserializeSpellPreset(data, READ_SIZE);
	const strokes = [
		...drawing.strokes,
		...drawing.placements.flatMap((placement) => bakePlacementToStrokes(placement))
	];
	const dictionary = await loadDictionary();
	let settle: (result: ClassifiedDrawing) => void;
	const refined = new Promise<ClassifiedDrawing>((resolve) => {
		settle = resolve;
	});
	const template = await classifyDrawingOffThread(
		{
			strokes,
			previousRing: null,
			canvasWidth: READ_SIZE,
			canvasHeight: READ_SIZE,
			guideReferenceSize: READ_SIZE,
			dictionary,
			config: CONFIG
		},
		(mlResult) => settle(mlResult)
	);
	const timeout = new Promise<ClassifiedDrawing>((resolve) => {
		setTimeout(() => resolve(template), mlWaitMs);
	});
	return Promise.race([refined, timeout]);
}

/**
 * The stored IR without the plan it was saved with, so a replay that could not
 * resolve one falls to R-11's inert plan and never to a stale one.
 */
function withoutPlan(stored: SpellIR): SpellIR {
	const { plan: _stale, ...rest } = stored;
	return rest as SpellIR;
}

/**
 * The row's drawing read again, one classification at a time and once per
 * signature. A drawing that cannot be read replays inert.
 */
function rereadDrawing(
	data: SpellPresetData,
	stored: SpellIR,
	options: ReviveOptions
): Promise<SpellIR> {
	const key = stored.signature;
	const cached = revived.get(key);
	if (cached) {
		return cached;
	}
	const job = enqueue(async () => {
		const classified = await classifySettled(data, options.mlWaitMs ?? ML_WAIT_MS);
		const reading = readSeal(classified.glyphAST);
		const plan = resolvePlan(reading);
		return {
			...stored,
			reading,
			plan,
			sigil: reading.sigil ?? stored.sigil,
			element: reading.element ?? stored.element
		};
	}).catch((error) => {
		console.error('spell revival failed, replaying it inert', error);
		return withoutPlan(stored);
	});
	revived.set(key, job);
	return job;
}

/**
 * The stored IR with a reading and a plan the stage engine can perform. A row
 * with a reading is planned again from it at once. A row without one has its
 * drawing re-read.
 */
export async function reviveSpellIr(
	data: SpellPresetData,
	stored: SpellIR,
	options: ReviveOptions = {}
): Promise<SpellIR> {
	const authored = signManifestations(await loadDictionary());
	return replanStored(stored, authored) ?? rereadDrawing(data, stored, options);
}
