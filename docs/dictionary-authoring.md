# Dictionary Authoring

- [Introduction](#introduction)
- [Entry Types](#entry-types)
  - [Sigils](#sigils)
  - [Signs](#signs)
  - [Sample Spells](#sample-spells)
- [Common Properties](#common-properties)
  - [`referenceSizeNorm`](#referencesizenorm)
- [`strokeTemplate`](#stroketemplate)
- [Recognition Examples](#recognition-examples)
- [Sigil-Only Properties](#sigil-only-properties)
- [Sign-Only Properties](#sign-only-properties)
- [Creating A Template With The Reference Maker](#creating-a-template-with-the-reference-maker)
- [Viewing A Template As An Image](#viewing-a-template-as-an-image)
- [Adding A New Sigil](#adding-a-new-sigil)
- [Adding A New Sign](#adding-a-new-sign)
- [Adding A Sample Spell](#adding-a-sample-spell)
- [Testing Notes](#testing-notes)

## Introduction

This document explains how to add or edit sigils, signs, and sample spells in:

- `src/lib/dictionary/sigils/*.json`
- `src/lib/dictionary/signs/*.json`
- `src/lib/dictionary/sample-spells.json`

Sigils and signs are split one entry per file. The numeric filename prefix controls dictionary order; the `id` field inside the file remains the stable symbol identifier.

The sigil and sign dictionaries define both recognition data and spell meaning. Recognition is seeded from `strokeTemplate`; semantics tell the compiler what the recognized symbol should do. Sample spells are drawing references shown in the Dictionary panel, not compiler grammar.

## Entry Types

### Sigils

Sigils define the spell's primary element or elemental variant. The current compiler selects one primary sigil and emits it as `SpellIR.element`.

The current compiler supports one recognized sigil per spell. If the parser recognizes extra sigils, the spell compiles as unsupported until multi-element behavior is designed.

Current sigil ids:

- `aeroform`
- `crystal`
- `earth`
- `fire`
- `light`
- `water`
- `wind-directs-air`
- `wind-underfoot`

### Signs

Signs modify how the primary element manifests. They affect `manifestations`, direction, force, focus, spread, range, and lifetime bias.

Current sign ids:

- `billowing`
- `collection`
- `column`
- `convergence`
- `crush`
- `dispersion`
- `float`
- `levitation`
- `pull`
- `region`
- `repetition`
- `weave`

### Sample Spells

Sample spells are complete seal layouts stored in `src/lib/dictionary/sample-spells.json` and shown in the Dictionary panel. They are reference-only examples for us to copy by eye. They do not load strokes into the canvas, feed recognition, or affect compiler output.

## Common Properties

### `id`

Stable machine-readable identifier. Use lowercase kebab-case.

Example:

```json
"id": "wind-directs-air"
```

Do not rename an id casually; parser output, tests, and known spell fixtures may refer to it.

### `displayName`

Human-readable label shown in the Dictionary panel.

Example:

```json
"displayName": "Wind (Directs Air)"
```

### `allowedLayers`

Where the symbol is expected inside the ring.

Current values:

- `center`
- `middle`
- `outer`

Typical use:

- Sigils: `["center", "middle", "outer"]`
- Signs: `["middle", "outer"]`
- Directional signs often prefer `["outer"]`

Layer matching is part of recognition confidence. A good shape in the wrong layer can still score lower.

### `sourceNotes`

Longer explanatory notes. Currently used mainly by signs and shown under the Signs tab expander.

Example:

```json
"sourceNotes": "Column causes the magic of its glyph to manifest in a column or beam above the glyph."
```

### `referenceSizeNorm`

This glyph's regular footprint as a fraction of the ring diameter. The recognizer divides the drawn symbol size (`sizeNorm`) by `referenceSizeNorm` to produce `sizeRatio`, where `1` means regular size for that glyph.

`sizeRatio` drives spell strength and effect scale after recognition. The value belongs in each JSON entry because it differs by glyph, but the explanation belongs here rather than in repeated `$comment` fields.

Most existing values were seeded from labelled-sample medians with `models/glyph-reference-sizes.ts`.

Example:

```json
"referenceSizeNorm": 0.21
```

### `recognitionRotationInvariant`

Controls whether the learned ML recognizer should treat a glyph as the same class at any drawn angle. The training pipeline reads this field and applies full-range rotation augmentation when it is `true`.

Current sigils and signs set this explicitly to `true`, so the browser model can learn to recognize each glyph even when it is drawn rotated. Use `false` only when the authored upright silhouette should be the only accepted pose, or when changing orientation should create a different class.

For the template matcher, sigils use this field directly. Signs are special: sign templates are authored in a canonical bottom-of-ring pose, at `270` degrees, and the parser rotates a recognition copy of each sign candidate into that pose before matching. The template fallback then allows only a small tolerance, even when `recognitionRotationInvariant` is `true`, because sign orientation still carries spell meaning.

The default in code is effectively `true` for sigils when the field is omitted and `false` for signs in the training policy. Keep the field explicit on authored dictionary entries so training behavior is obvious in review.

Use `allowedRotationsDeg` when a glyph should allow only specific class-preserving rotations instead of arbitrary rotation.

## `strokeTemplate`

`strokeTemplate` is the normalized reference drawing used to seed shape recognition examples.

Shape:

```json
"strokeTemplate": {
  "sourceAspectRatio": 1,
  "strokes": [
    [
      { "x": 0.1, "y": 0.2 },
      { "x": 0.2, "y": 0.3 }
    ]
  ]
}
```

Properties:

- `sourceAspectRatio`: width divided by height of the source reference bounds.
- `strokes`: list of strokes.
- Each stroke is a list of normalized points.
- Each point uses `x` and `y` from `0` to `1`.

Important conventions:

- Preserve stroke order when possible.
- Draw cleanly, but do not over-optimize. The user drawing will be imperfect.
- The tool for stroke template maker exports only the `strokeTemplate` object. Paste that object into the dictionary entry.
- The template matcher is tolerant of stroke order during point-cloud matching, but stroke count and stroke-length profile still influence structural confidence and the template verifier used by the hybrid recognizer.
- Keep a multi-stroke symbol as separate strokes when those strokes are natural lifts in the intended drawing. Candidate grouping works on whole strokes: live and prepared drawings group by stroke affinity, and complete rings refine each component with a recognition-guided partition search. It does not split a single stroke into fragments.

## Recognition Examples

At runtime, dictionary templates are converted into internal `RecognitionExample` objects with `buildExamplesFromDictionary(...)`. The template matcher compares candidates against those examples with point-cloud distance, chamfer distance, and nearest-neighbor voting. When the static ONNX model is available, the browser also runs the trained ResNet18 recognizer and uses the template result as geometric verification.

Shape:

```ts
{
	id: string;
	kind: 'sigil' | 'sign';
	symbolId: string;
	strokes: Point[][];
	source: string;
	rotationInvariant: boolean;
	allowedRotationsDeg?: number[];
}
```

The template recognition corpus is derived from dictionary `strokeTemplate`s at runtime via `buildExamplesFromDictionary(...)`. Additional examples can still be passed to the recognizer API without changing dictionary entry shape. The ML recognizer is trained separately from labelled handwriting samples captured through the Sample Maker; as of June 16, 2026, that dataset contains more than 8,000 hand-drawn samples. Runtime recognition does not query the database.

## Sigil-Only Properties

### `element`

Primary element emitted into `SpellIR.element` by the current single-element compiler.

Current values:

- `fire`
- `water`
- `wind`
- `earth`
- `light`

This field is required for sigils. Missing or unsupported elements compile to invalid `SpellIR` instead of falling back to another effect.

Multiple sigils may share one element when they represent variants.

Even though sigils can be recognized in the center, middle, or outer layer, the current compiler still accepts only one primary sigil in a spell.

### `semantic`

Sigil semantic data modifies base spell parameters.

Shape:

```json
"semantic": {
  "force": 0.12,
  "focus": 0.04,
  "spread": 0.02,
  "range": 0.08,
  "lifetimeBias": 0.08
}
```

Numeric semantic fields are deltas applied by the compiler:

- `force`: power/intensity
- `focus`: concentration/narrowness
- `spread`: width/dispersal
- `range`: reach
- `lifetimeBias`: bias applied to compiled spell lifetime

`lifetimeBias` is not direct seconds. The compiler combines it with glyph quality and neatness, then emits `SpellIR.duration` as the active spell lifetime in seconds.

Suggested range for deltas:

- `-0.20` to `0.20` for normal modifiers
- Up to about `0.35` for a strong defining behavior

Keep values conservative. Signs also modify these parameters, and everything is clamped later.

## Sign-Only Properties

### `semantic.manifestation`

The sign's main behavior. The compiler aggregates signs into `SpellIR.manifestations`, so different sign types can coexist in one spell.

Current values:

- `billowing`
- `collection`
- `column`
- `convergence`
- `crush`
- `directed`
- `dispersion`
- `float`
- `levitation`
- `pull`
- `repetition`
- `weave`

### `semantic.directionMode`

How the sign contributes to spell direction.

Current values:

- `position`: direction comes from the sign's position around the ring.
- `orientation`: direction comes from the drawn stroke orientation.
- `inward`: direction points from the sign toward the ring center.

Use `inward` when a sign placed on one side should push the effect toward the opposite side of the ring. For example, a `column` sign on the left side sends the effect rightward.

### Numeric Sign Semantics

Signs use the same numeric delta fields as sigils:

- `force`
- `focus`
- `spread`
- `range`
- `lifetimeBias`

These are multiplied by sign influence. Sign influence currently depends on recognition confidence, neatness, size, stroke length, layer, and distance from center. Elongated signs also get a small built-in boost to direction weight, force, and focus, so a longer column stem naturally reads as a stronger directional push (as in the anime). Uniformly larger or naturally elongated signs should keep their identity, while sideways distortion or missing simple sign strokes can lower structural confidence.

### Sign Template Orientation

Author sign `strokeTemplate` drawings as if the sign is placed at the bottom of the ring, at `270` degrees. When a player draws the same sign at another ring position, the recognizer rotates the candidate back into this canonical pose before comparing ink.

For example, a sign at the top of the ring, `90` degrees, is compared with a 180 degree rotation back to the bottom reference. A sign at the right side of the ring, `0` degrees, is compared with a 270 degree rotation back to the bottom reference.

## Creating A Template With The Reference Maker

The tool is a SvelteKit route at:

```txt
/tools/stroke-template-maker
```

Workflow:

1. Start the dev server with `npm start`.
2. Open the reference maker (linked from the `/tools` index).
3. Draw one clean sigil or sign reference on the paper.
4. Click `Export`.
5. Copy the exported JSON object.
6. Paste it into the matching dictionary entry as `strokeTemplate`.

## Viewing A Template As An Image

Use the reverse viewer when you want to inspect a `strokeTemplate` from JSON:

```txt
/tools/stroke-template-viewer
```

The viewer accepts either:

- a raw `strokeTemplate` object
- a full dictionary entry containing `strokeTemplate`

Workflow:

1. Paste the JSON into the Template JSON box.
2. Click `Render`.
3. Inspect the reconstructed strokes on the paper preview.
4. Check the metrics panel for aspect ratio, stroke count, and point count.

This is useful after editing dictionary JSON by hand because it shows whether the stored normalized strokes still look like the intended sigil or sign.

The export should look like:

```json
{
	"sourceAspectRatio": 1.12,
	"strokes": [
		[
			{ "x": 0, "y": 0.5 },
			{ "x": 1, "y": 0.5 }
		]
	]
}
```

Paste it like:

```json
{
	"id": "example-sign",
	"displayName": "Example Sign",
	"strokeTemplate": {
		"sourceAspectRatio": 1.12,
		"strokes": []
	}
}
```

## Adding A New Sigil

Use this checklist:

1. Add a new entry file to `src/lib/dictionary/sigils/NN-example-sigil.json`.
2. Choose a stable `id`.
3. Set `displayName`.
4. Set `element`.
5. Set `referenceSizeNorm`.
6. Set `allowedLayers`.
7. Add `semantic`.
8. Create and paste `strokeTemplate`.
9. Set `recognitionRotationInvariant`.
10. Test in the main app with Diagnostics enabled.

Minimal shape:

```json
{
	"id": "example-sigil",
	"displayName": "Example Sigil",
	"element": "light",
	"referenceSizeNorm": 0.25,
	"allowedLayers": ["center", "middle", "outer"],
	"strokeTemplate": {
		"sourceAspectRatio": 1,
		"strokes": []
	},
	"recognitionRotationInvariant": false,
	"semantic": {
		"force": 0,
		"focus": 0,
		"spread": 0,
		"range": 0,
		"lifetimeBias": 0
	}
}
```

## Adding A New Sign

Use this checklist:

1. Add a new entry file to `src/lib/dictionary/signs/NN-example-sign.json`.
2. Choose a stable `id`.
3. Set `displayName`.
4. Set `referenceSizeNorm`.
5. Set `allowedLayers`.
6. Set `sourceNotes` when there is useful player-facing context.
7. Add `semantic.manifestation`.
8. Add `semantic.directionMode`.
9. Add numeric semantic deltas.
10. Create and paste `strokeTemplate`.
11. Set `recognitionRotationInvariant`.
12. Test in the main app with Diagnostics enabled.

Minimal shape:

```json
{
	"id": "example-sign",
	"displayName": "Example Sign",
	"recognitionRotationInvariant": true,
	"referenceSizeNorm": 0.2,
	"allowedLayers": ["middle", "outer"],
	"sourceNotes": "Longer explanation shown in the Signs tab.",
	"semantic": {
		"manifestation": "column",
		"directionMode": "orientation",
		"force": 0,
		"focus": 0,
		"spread": 0,
		"range": 0,
		"lifetimeBias": 0
	},
	"strokeTemplate": {
		"sourceAspectRatio": 1,
		"strokes": []
	}
}
```

## Adding A Sample Spell

Use this checklist:

1. Add a new entry to `src/lib/dictionary/sample-spells.json`.
2. Choose a stable `id`.
3. Set `displayName` and a short `description`.
4. Set `element` to the primary element shown by the sample.
5. Set `manifestations` to the sign behaviors shown by the sample.
6. Add normalized `strokes` for the complete reference drawing.
7. Check the Dictionary panel preview.

Minimal shape:

```json
{
	"id": "example-sample",
	"displayName": "Example Sample",
	"description": "Short description shown on the sample card.",
	"element": "water",
	"manifestations": ["convergence"],
	"strokes": []
}
```

## Testing Notes

After adding or changing an entry:

1. Open the main app.
2. Enable Diagnostics.
3. Draw a ring, the sigil, and optionally signs.
4. Check Parser, AST, and IR output.
5. Confirm the expected id appears in recognitions and `SpellIR.manifestations`.

For sample spells, check the Dictionary panel preview instead. Sample spell entries are visual references and should not change Parser, AST, or IR output.

If recognition fails, check:

- Is the symbol grouped as one candidate?
- Are strokes that belong to the same symbol within reach of each other (about a fifth of the ring radius) so they share one affinity component?
- Is it inside an allowed layer?
- Is the drawing big enough to be legible without becoming a merged or distorted candidate?
- Is the final recognition score below `CONFIG.recognition.minConfidence`?
- Is another same-kind entry scoring too close?
