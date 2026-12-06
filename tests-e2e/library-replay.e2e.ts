/**
 * @file A library plate replays a row an older build saved.
 *
 * `library.e2e.ts` needs a database and previews a spell it has just saved, so
 * it only ever meets a row the running code wrote. A row in the real book can
 * be months older than the code, with a plan of that day's shape. When the
 * plan gained fields, every such replay died on its first frame and the plate
 * showed bare paper. This spec hands the book one of those rows and watches
 * its replay run to the end.
 */

import { expect, test } from '@playwright/test';

import savedBeforeForms from './fixtures/library/saved-before-forms.json' with { type: 'json' };
import { FIRE_SHOOT } from './fixtures/sampleSpells.js';
import { serveLibrary, type BookRow } from './helpers/libraryBook.js';
import { circleStroke } from './helpers/strokes.js';
import { DEFAULT_RING } from './pages/SpellCanvasPage.js';
import { totalMsFor } from '../src/lib/cast/score/beats.js';
import type { SpellPresetData } from '../src/lib/structures/spellPreset.js';
import type { SpellIR } from '../src/lib/types.js';

/**
 * The IR the build before the forms pass made for three balanced fire columns.
 * It is that build's own output and must stay so: regenerating it with the
 * running code would turn it into a row this spec cannot fail on.
 */
const STORED_IR = savedBeforeForms as unknown as SpellIR;

/** What the plate waits after the cast's last beat before it closes its replay. */
const END_GRACE_MS = 1600;
const SLACK_MS = 15_000;

/** A fire sigil ringed with columns, stored the way a preset is: its ring left open. */
function openRingDrawing(): SpellPresetData {
	const ring = circleStroke(DEFAULT_RING.center, DEFAULT_RING.radius, 100, 440);
	return {
		v: 1,
		strokes: [ring, ...FIRE_SHOOT.symbols].map((points) => ({ points })),
		placements: []
	};
}

const ROW: BookRow = {
	name: 'Saved before the forms pass',
	detail: {
		id: 'spell:00000000-0000-4000-8000-000000000001',
		data: openRingDrawing(),
		previewIr: STORED_IR
	}
};

test('the fixture is a row the running build could not have written', () => {
	for (const added of ['footprint', 'verbs', 'spray', 'forms']) {
		expect(STORED_IR.plan, `the stored plan predates ${added}`).not.toHaveProperty(added);
	}
	expect(STORED_IR.reading?.signs.length).toBeGreaterThan(0);
});

test('a plate saved under an older plan shape replays to its end', async ({ page }) => {
	// A replay that dies on a frame throws on the page, so the spec fails on
	// that fault and names it. The wait is dropped when the page closes.
	const faulted = page.waitForEvent('pageerror', { timeout: 0 }).then(
		(fault) => {
			throw new Error(`the replay faulted: ${fault.message}`);
		},
		() => undefined
	);
	await serveLibrary(page, [ROW]);

	await page.goto('/library');
	const plate = page.getByTestId('library-spell-card').filter({ hasText: ROW.name });
	await plate.getByTestId('spell-preview-toggle').click();
	const stage = plate.getByTestId('spell-preview-stage');
	await expect(stage).toBeVisible();

	// A plate closes its own replay when the cast is over. A replay whose frame
	// loop stopped never gets there.
	const replayMs = totalMsFor(STORED_IR.duration) + END_GRACE_MS;
	await Promise.race([expect(stage).toBeHidden({ timeout: replayMs + SLACK_MS }), faulted]);
});
