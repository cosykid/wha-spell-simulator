/**
 * @file Serves the library book from rows a spec hands it, with no database.
 *
 * The book fetches its feed and each plate's drawing from the browser, so
 * answering those requests is all it takes to put any saved row on a plate.
 * That includes rows no running build could write, which is the point: the
 * real book holds rows older than the code that replays them.
 *
 * @example
 * await serveLibrary(page, [{ name: 'Fire Shoot', detail }]);
 * await page.goto('/library');
 */

import type { Page } from '@playwright/test';

import type { LibraryCard, LibraryPage, SpellDetail } from '../../src/lib/structures/savedSpell.js';
import { buildSpellThumbnail } from '../../src/lib/structures/spellThumbnail.js';

/** A published row: the name on its plate and what a reader fetches by opening it. */
export interface BookRow {
	name: string;
	detail: SpellDetail;
}

/** Any fixed day. Nothing a spec asserts reads it. */
const SAVED_AT = '2026-10-01T00:00:00.000Z';

function plateOf(row: BookRow): LibraryCard {
	return {
		id: row.detail.id,
		name: row.name,
		element: row.detail.previewIr?.element ?? null,
		thumbnail: buildSpellThumbnail(row.detail.data),
		canPreview: row.detail.previewIr?.valid === true,
		publishedAt: SAVED_AT,
		upvoteCount: 0,
		updatedAt: SAVED_AT,
		author: 'witch'
	};
}

/** Answers every `/api/spells` request the book makes from `rows`. Call it before `goto`. */
export async function serveLibrary(page: Page, rows: BookRow[]): Promise<void> {
	const feed: LibraryPage = { spells: rows.map(plateOf), nextCursor: null };
	await page.route('**/api/spells**', (route) => {
		const { pathname } = new URL(route.request().url());
		const asked = decodeURIComponent(pathname.split('/api/spells/')[1] ?? '');
		if (asked === '') {
			return route.fulfill({ json: feed });
		}
		if (asked === 'upvotes') {
			return route.fulfill({ json: { ids: [] } });
		}
		const row = rows.find((candidate) => candidate.detail.id === asked);
		return row
			? route.fulfill({ json: { spell: row.detail } })
			: route.fulfill({ status: 404, json: { message: 'No such spell' } });
	});
}
