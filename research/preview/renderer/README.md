# Preview renderer

Renders `../family-concept.jpg` — a family-facing design concept for CSK Chinese Language Centre.

## Why this exists as code

ImageMagick cannot shape Burmese script: it has no OpenType shaping engine (no HarfBuzz, no
Pango) in this environment. Every Burmese cluster came out broken — `ကျောင်း` rendered as
`ကျာင််း`, and conjuncts got dotted-circle artifacts. So the page is rendered as SVG with
proper shaping, then rasterised with sharp.

## Pipeline

1. **HarfBuzz** (`harfbuzzjs`) shapes each string: cluster reordering, mark positioning, the
   `ိ` + `ု` conjuncts, and Burmese syllable order.
2. **opentype.js** turns the resulting glyph IDs into outline paths. HarfBuzz supplies the
   glyph order and positions; opentype supplies the vector data. `glyphToPath` in harfbuzzjs
   was unreliable, so it is not used.
3. **sharp** rasterises the composed SVG.

Fonts: Padauk (Burmese), Newsreader (Latin display), Inter (Latin UI), Noto Sans SC (Chinese).

## Two gotchas worth knowing

- With `font.setScale(size * 64)`, HarfBuzz returns **both** glyph path coordinates and glyph
  positions in 26.6 fixed point. Divide both by 64 for pixels.
- `fs.readFileSync()` returns a Buffer that may share a pooled `ArrayBuffer`. Passing `.buffer`
  straight to `opentype.parse()` silently yields a font with no glyphs. Slice it:
  `buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength)`.

## Run

```bash
npm i harfbuzzjs opentype.js sharp
node build.mjs
```

Writes two files:

- `../family-concept.jpg` — 1440x1800, quality 93. The email/attachment version.
- `../family-concept-2x.png` — 2880x3600, lossless. For slides, print, or zooming in on
  the Burmese glyphs. It is rasterised from the SVG at `density: 144`, not upscaled from
  the JPEG, so the curves stay sharp.

Copy the Inter / Newsreader / Padauk / Noto Sans SC TTFs to the paths named at the top of
`build.mjs`.
