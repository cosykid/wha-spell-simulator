# src/lib/cast/volume/wash

The wash painter: the cast's matter painted as ink and wash. Every visible
tracer is splatted into a few offscreen images, and one pass over the page
reads them the way a painter reads a pencil sketch. Where the body's sum
crosses a level there is an edge, and everything else is laid against that
edge: the wash inside it, the pigment pooled along it, the ink line drawn on
it, the shine just inside it, the bleed outside it, and the flecks and strokes
that left the body altogether.

This is what the stage paints. The marching-cubes skin one directory up is kept
behind `?skin=mesh` for a side-by-side and nothing else reaches it.

The ruling is the 2026-11-28 addendum of
[`../../../../../docs/animation-volume.md`](../../../../../docs/animation-volume.md).
Seal space everywhere (spec R-03), and every length in a row is in seal units.

## The shape of it

```
VolumeSubstrate (tracer arrays and their trails)
        |
   WashField.render                          every shape drawn marks WashCover
        |-- body image     r body, g body x heat          (dabs, coarse)
        |-- marks image    b flecks, a strokes            (page size)
        |-- ground image   the dabs dropped flat on the paper   (coarser)
        |-- sites image    which piece owns each pixel    (rows in pieces only)
        |-- residue image  r mark, g its heat, b veil, a veil x youth   (coarse)
        |
   compositor: the marked tiles of the page, one program per element row
        pieces -> edge -> body paint -> paper paint (shade, stain) -> veil -> strokes -> paper tooth
```

A kind still says where matter goes and an element still says how it moves.
A row here only says how that matter is drawn.

## File map

- [`painter.ts`](painter.ts): `WashPainter`, the assembly. Warm once, attach a
  row and a strike time, paint at a cast time, detach.
- [`page.ts`](page.ts): `PageFrame`, where the seal sits on the page in
  pixels, plus the limits on what is drawn on the paper: `PAGE_EDGE`,
  `SHADE_FROM` and `STRIKE_DRAWN`. The compositor's program is built from the
  same constants.
- [`cover.ts`](cover.ts): `WashCover`, the part of the page a paint touches,
  as tiles. Every image pass marks it and the compositor is drawn over it.
- [`field.ts`](field.ts): `WashField`. The order the images are drawn in,
  their sizes, and `WashImages`, the seam the compositor reads them through.
- [`dabs.ts`](dabs.ts): `WashDabs`, the body's soft capsules.
  [`flecks.ts`](flecks.ts): `WashFlecks`, a tight dab on a tracer's head.
  [`strokes.ts`](strokes.ts): `WashStrokes`, a tapered ribbon along the path a
  tracer really took. [`ground.ts`](ground.ts): `WashGround`, what the body
  casts on the paper, drawn from the dabs a second time.
- [`sites.ts`](sites.ts): `WashSites`, a Voronoi diagram settled by the depth
  test, and `CELL_GAUGE`, the measure of a piece that the site pass and the
  compositor share.
- [`residue.ts`](residue.ts): `WashResidue`, what a cast leaves (R-39). The
  substrate's stain laid flat on the paper as one quad, and a soft dab a puff
  of veil.
- [`quads.ts`](quads.ts): `QuadBatch`, many quads in one plain draw.
  [`sums.ts`](sums.ts): what the summed images share, `sumScale` among it.
  [`seat.ts`](seat.ts): a tracer's own stable number.
- [`composite.ts`](composite.ts): the compositor's material, one row's style
  bound as uniforms.
- [`shader.ts`](shader.ts): the compositor's program, a short `main` over the
  parts in `glsl/`: [`common.ts`](glsl/common.ts) (uniforms, noise, the field
  reading), [`pieces.ts`](glsl/pieces.ts) (whose pixel it is),
  [`body.ts`](glsl/body.ts) (the edge and the body's paint),
  [`paper.ts`](glsl/paper.ts) (the ground cast, the strike, the bleed, the
  flecks) and [`residue.ts`](glsl/residue.ts) (the stain, the veil and the
  shade round a row that lights the page).
- [`style.ts`](style.ts): `WashStyle`, the contract a row fills in.
  [`table.ts`](table.ts): `WASH_STYLE`. `rows/`: one file per element row.
- [`../trail.ts`](../trail.ts): each tracer's sampled path, which the strokes
  are drawn along.

## Invariants and gotchas

**The painter is stateless per paint.** Every image is redrawn from the tracer
arrays, so pixels are a pure function of the CPU state, the camera and the cast
clock. Nothing is accumulated between paints. `uTime` and `uStrike` are cast
time and never the wall clock, so a lick, a twinkle and the strike land on the
same frame in a fresh replay and an incremental one.

**Nothing in the simulation reads the painter.** The trail is sampled by step
count and read only here. A change in this directory cannot move a cast
baseline, only a look baseline.

**The edge is found per pixel.** It comes from the sum and its slope at the
pixel, so it is as sharp as the screen at any canvas size. This is why a body
has no chips, and why no deposit cutoff or loner floor applies here.

**A row is a hand and never a shape.** Where matter is comes from the tracers.
A row decides how it is drawn: cut edge or soft, licked or puffed, in one piece
or in pieces, lined with strokes or flecked. A look that needs matter somewhere
else is a term in [`../../field/`](../../field/CLAUDE.md).

**The cover only errs wide.** The compositor never runs outside the marked
tiles, so a pixel that can be painted and is not marked is cut off at a tile's
square edge. Each pass marks the quad its vertex program draws, pushed out by
however far the compositor reads that image from a pixel. Change a quad's size
in a vertex program, or add a lookup that reaches further, and the mark beside
it has to move with it. `castWashCover.test.ts` pins the marking and nothing
can pin the agreement with the GLSL, so check a change like that against
captures with and without it.

**Bare pixels still leave early.** A marked tile has bare pixels in it, and
the compositor discards a pixel when no image has anything near it. The reach
it checks is the warp's. A lookup that reaches further has to widen that check
as well as the mark.

**Many shapes are a batch and never instances.** A renderer with no GPU behind
it runs an instanced draw as one draw per instance, and that bookkeeping costs
more than the pixels. Dabs, flecks and sites are `QuadBatch`es. The strokes
are still instanced, a few hundred at a time, and are the next thing to move
if that renderer has to be faster. The compositor's tile runs are instanced
and are a few dozen.

**A sum's image is as fine as its dabs and no finer.** The body and the ground
are sized by `sumScale` from the row's own widths, so a bigger canvas does not
cost more of them and a small one does not go blocky. Marks and sites are
lines and points and stay at the page's size.

**A row's program holds only what the row paints.** `IN_PIECES`, `SHARDS`,
`PUFFED`, `STAINED`, `VEILED` and `LIT` are defines set from the row in
`shader.ts`. A software renderer runs
both sides of a branch, so paint that most rows do not have is compiled out
and never tested for at run time.

**Strokes do not add up.** The stroke mesh blends with `MaxEquation`, so where
two cross the channel keeps the stronger. A sum swells a crowd of strokes into
a slab. Max also leaves the fleck sum beside it untouched, because a stroke
writes zero to it.

**The site pass and the compositor share one gauge.** `CELL_GAUGE` is included
in both programs and both read one `Vector4`. Retype it in one place and a
piece ends in two different places.

**Neighbour reads of the sites image hop whole pixels.** The image is read
unfiltered. A fractional hop reads a pixel other than the one its site was
reasoned about, the same-site test fails, and every piece becomes all seam.

**Residue has no detail of its own.** The stain is a grid of 72 cells a side
and a puff is one round dab, so the residue image is soft sums and nothing
else. The compositor finds a mark's edge the way it finds the body's, by
reading a level through noise, so a mark is ragged at the scale of the paper
and never at the scale of its grid. Do not sharpen the image to sharpen a
mark.

**Residue goes with the afterglow, in the compositor.** It stays whole for
the first two fifths of the afterglow and then fades with `uFadeOut`. The
substrate's stain is not wiped to do it, so the simulation still never reads
the painter.

**A row that lights the page marks all of it.** Light darkens the paper it
does not reach, which is how paint makes a light shine. While that shade is
worth drawing the painter marks the whole paper, the way it does for the
strike, and `VolumeSubstrate.presence` brings the shade in and out with the
matter.

**The medium is motes and never body (R-10).** The shimmer channel draws no
dab and owns no piece. It shows as flecks and strokes, as loud as the row's
`medium` says and as the medium is thick.

**Paint composites, it never adds.** The compositor blends premultiplied over
the page. Fire and light read as light because of their ramp and their bleed.

**The strike is the one mark that is not matter.** The compositor draws it on
the paper from `uStrike`: a ring closing on the seal before it, and a ring with
thrown dashes and a flash after it. While it is drawn the painter marks the
whole paper.

**A program is built by drawing with it.** Linking is not enough on every
device. `warm` draws each image pass once with one shape of nothing when the
stage first renders. The compositor's program is the element's own and is
built on `attach`, inside the charge.

**The canvas is not multisampled.** Whole tiles and per-pixel edges have
nothing for it to smooth. `VOLUME_ANTIALIAS` one directory up asks for it only
under the mesh skin.

**`cast` is a reserved word in GLSL.** Name nothing `cast` in a program. A
shader that does fails to compile only on the GPU, with the body gone.

**A row's `strokeEvery` and `fleckEvery` are strides.** Zero is an endless
loop. `castWash.test.ts` pins that and the other things a row must keep.

## Extending

- **Tune how an element is drawn:** its file in `rows/`. Iterate at
  `/tools/spell-effect-lab?preset=<id>&frameMs=<n>&sigil=<id>` and re-record the
  look tier.
- **A new element row:** a file in `rows/` and a line in `table.ts`. The
  table is a `Record` over `VolumeElement`, so a missing row does not compile.
- **A new mark a row can draw:** a field on `WashStyle` (every row then has to
  fill it in), a uniform in `composite.ts` and `glsl/common.ts`, and its paint
  in `glsl/body.ts` or `glsl/paper.ts`. If only some rows have it, a define in
  `shader.ts`.
- **A new image:** a class beside `flecks.ts` over a `QuadBatch`, a member of
  `WashImages`, a mark on the cover for every shape it draws, and a line in
  `WashField.warm`.
- **Never from here:** the score, a cell, or the look table. The ESLint wall
  that names `cast/volume/**` covers this directory.

## Related

- [`../CLAUDE.md`](../CLAUDE.md): the matter this paints, and the pigment ramps
  a row's tones are positions on.
- [`../../stage/CLAUDE.md`](../../stage/CLAUDE.md): what calls the painter, and
  how often.
- [`../../../../../docs/animation-volume.md`](../../../../../docs/animation-volume.md):
  the painting rulings, the latest of which this directory executes, and what
  a paint costs.
