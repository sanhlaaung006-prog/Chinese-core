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
- **Padauk contains no Latin at all** — no letters, no digits, no comma, no full stop. Only
  Burmese. So any string that mixes scripts ("HSK 1", "09 777 398549", a Burmese numeral
  followed by a comma) must be split into runs and each run shaped with a font that covers it.
  `splitRuns()` + `richText()` in `shaper.mjs` do this.
- **Runs need an explicit pen offset.** Each `shapeText()` call starts at x=0, so simply
  concatenating two runs puts them on top of each other. `richText()` passes the accumulated
  pen in as `x0`; wrapping runs in `<g transform>` instead does *not* work, because the path data
  is already in 26.6 fixed point and the group scale would be applied twice.
- **Burmese numerals look like Latin letters.** `၂` is a hook that resembles "J", `၀` is a
  circle, `၃` resembles "Q". `၂၀၀၁` correctly reads 2001. Do not "fix" this.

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

## Burmese numerals at display size

Burmese digits are drawn with the same strokes as Latin letters — `၂` is a hook that reads as
`J`, `၀` is a ring, `၃` resembles `Q`, `၆` resembles `၈` reversed. At 12px in a phone screenshot
they are unambiguous. At 30px as a headline figure they read as nonsense letters.

So big figures are written in Latin numerals (`24,217`, `100%`, `68B`) and left to Inter. Burmese
numerals stay in running Burmese text, where the surrounding words tell the reader what they are.
This is how commercial Burmese design actually handles it; it is not an inconsistency.

## The ra-hswe bracket is correct

`ကြ`, `ပြ`, `ြမန်` — HarfBuzz selects Padauk's *wide* ra-hswe (`u103C.wide`), which encloses the
consonant in a bracket: `ကြ` is drawn as `[` + `က`. In Noto Sans Myanmar the same cluster draws as
a hook under the consonant instead.

Both are correct. Padauk is the de-facto standard for Myanmar script, so the bracket is what native
readers expect. **Do not "fix" it** — at small sizes it resembles a missing-glyph box, which is
what makes it tempting to chase. If a reviewer flags it as a broken glyph, check the size and the
font, not the text.
