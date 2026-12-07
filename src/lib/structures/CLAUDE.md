# src/lib/structures

Data shapes that cross a boundary: browser to database, page to page, session to session. Nothing here
draws, recognizes, or talks to the network.

## Files

- [`spellPreset.ts`](spellPreset.ts): the saved-spell format. Preset v1, its zod schema,
  `serializeSpellPreset` / `deserializeSpellPreset`, and `cutRingGap`. The only file here with logic.
- [`savedSpell.ts`](savedSpell.ts): types only. `SpellCard`, `LibraryCard`, `SpellDetail`, `LibrarySort`,
  `LibraryPage`. Deliberately outside `$lib/server` because the drawer, the library page, and the remote
  functions all import them.
- [`spellThumbnail.ts`](spellThumbnail.ts): `buildSpellThumbnail`, which reduces a preset to the polylines
  a plate draws. Built once at save time and stored, never per request.
- [`labelledSample.ts`](labelledSample.ts): types only. One handwriting sample for glyph training.
  Strokes are stored raw, with `meta` capturing the canvas size and DPR needed to reinterpret them later.
- [`arrayWithHistory.svelte.ts`](arrayWithHistory.svelte.ts): `makeReactiveArrayWithHistory`, a `$state`
  array with push / undo / redo. Backs the simulator's stroke and placement stores.

## How the preset format works

A preset is `{ v: 1, strokes, placements }`. Coordinates are canvas-size independent, so a spell saved on
one screen restores on another.

- `serializeSpellPreset(drawing, canvasSize, ring)` divides every stroke point and every placement
  `cx`/`cy`/`scaleX`/`scaleY` by `canvasSize`.
- `deserializeSpellPreset(data, canvasSize)` multiplies them back and mints fresh ids (`s1…`, `p1…`).
- Placement `baseStrokes` already live in their own 0..1 template box, so they pass through untouched in
  both directions. Normalizing them again would shrink every stamp.
- Point `t` values are copied verbatim, not rescaled.

Because the scale factors normalize too, `deserializeSpellPreset(data, 1)` yields a 0..1 drawing, which is
how [`spellThumbnail.ts`](spellThumbnail.ts) builds preview polylines.

## A stored spell travels in two pieces

A preset holds the drawing at pointer resolution: the shared library averaged 48KB a spell, and a plate
rendered none of it. So listing and opening are separate reads.

- **`SpellCard`** is what a plate draws: name, element, tally, and the stored `thumbnail`. `LibraryCard`
  adds the author. Small enough to send twenty at a time.
- **`SpellDetail`** is `data` plus `previewIr`, fetched from `GET /api/spells/[id]` for the one spell a
  reader opens or previews.

`buildSpellThumbnail` fits the seal into the shared 100x100 preview box and then thins each stroke with
`simplifyPath` at a quarter-unit tolerance. A plate is 150 to 215px wide, so that is under half a pixel of
drift and about four fifths fewer points. Change the tolerance and existing rows keep their old
thumbnails until `npm run spells:backfill-thumbnails -- --all` rebuilds them.

## Invariants and gotchas

**A stored plan is never performed.** `previewIr` keeps the whole IR a spell was saved with, and its
`plan` has the shape and the rulings of that day. The score compiler reads today's plan and throws on
an older one, which is how every library preview once went blank after the plan gained fields. A
replay keeps the stored `reading` and resolves the plan again
([`../ui/library/storedReading.ts`](../ui/library/storedReading.ts)), which is pure and cheap, and
only a row with no reading has its drawing read again. A new reader of `previewIr` goes through
`reviveSpellIr` and never hands `previewIr.plan` to the stage. The frozen `classic` engine reads none
of the plan and takes the stored IR as it is.

**A stored sign name is not trusted either.** Each sign in a stored `reading` carries the
`manifestation` the dictionary authored for it the day the spell was saved. Casting the spell reads
its drawing under the running dictionary, so the replay names every stored sign from that dictionary
by its `id` before it plans, and a preview shows what a cast gives. Rows saved while the float sign
was authored as `levitation` are the standing case. Re-authoring a sign's manifestation therefore
changes how every saved spell that drew it replays, with no migration.

**A preset is always stored unsealed.** When the drawing is serialized with a closed ring,
`serializeSpellPreset` routes the strokes through `cutRingGap` first, which removes the points inside a
45 degree sector centered at -90 degrees and splits the ring into one stroke per surviving run. A recalled
spell therefore arrives prepared and the caster must seal it by hand. Do not add a "save sealed" path.
Loading one would fire the spell the instant it appeared on the canvas.

**`PRESET_RING_GAP_DEG` duplicates `RING_GAP_DEG` in
[`../input/shapeLibrary.ts`](../input/shapeLibrary.ts).** That constant is module-private, so the
duplication is deliberate, but the two values must be changed together or a recalled ring and a stamped
ring will have different gap widths. Only the width matches today. The stamped ring template's gap sits at
0 degrees (a dropped ring has `rotationDeg: 0`), while `cutRingGap` always cuts at the top.

**`cutRingGap` is a heuristic, not ring detection.** A stroke counts as ring only when every one of its
points stays inside 0.8x..1.2x the ring radius and it spans at least 90 degrees. A very wobbly hand-drawn
ring that strays outside that band is left sealed, and a short arc stamped on the band (a sign) is
correctly spared. If a saved spell comes back already active, suspect this band check first.

**`SpellPresetDataSchema` is the trust boundary.** It is parsed server-side in
[`../spells/spells.remote.ts`](../spells/spells.remote.ts) and again in
[`../ui/spells/castHandoff.ts`](../ui/spells/castHandoff.ts) when reading the hand-off out of
sessionStorage. Caps: 400 strokes, 2000 points per stroke, 64 placements, 32 base strokes per placement,
coordinates within -1..2, axis scales non-zero and within +/-4, and at least one stroke or placement.
Raising a cap raises the size of a payload anyone can post.

**Bump `SPELL_PRESET_VERSION` for any shape change.** `deserializeSpellPreset` throws on a version it does
not recognize, and the schema pins `v` to a literal, so old rows fail closed rather than half-loading.

**`arrayWithHistory` is a stack, not a command history.** `undo()` pops the last item and `redo()` pushes
it back. Any new push clears the redo stack. `pushCount()` only grows until `clear()`, which is what makes
it safe for minting collision-free ids. Being a `.svelte.ts` runes module, it cannot be imported by the
`node:test` unit suite.

**`labelledSample.ts` carries no version field**, despite what its file docstring says. `schema_version`
was dropped in `migrations/003_drop_schema_version.sql`.

## Extending

- **New preset field**: add it to the zod schema with a cap, write it in `serializeSpellPreset`, read it in
  `deserializeSpellPreset`, bump `SPELL_PRESET_VERSION`, and cover the round trip in
  [`tests/spellPreset.test.ts`](../../../tests/spellPreset.test.ts).
- **New stored-spell field**: decide first whether a plate draws it. If it does, extend `SpellCard` here,
  then the `spells` table in [`../server/storage/db.ts`](../server/storage/db.ts), `CARD_COLUMNS` and
  `rowToCard` in [`../server/storage/spellStore.ts`](../server/storage/spellStore.ts), and add an
  idempotent migration. If it does not, put it on `SpellDetail` and leave the card alone: every byte on a
  card is sent twenty times over.
- Keep this directory free of `$lib/server` imports. Anything here may be bundled into the client.

## Related

- Storage and remote functions: [`../server/CLAUDE.md`](../server/CLAUDE.md).
- Tests: [`tests/spellPreset.test.ts`](../../../tests/spellPreset.test.ts).
