import fs from 'node:fs';
import opentypeLib from 'opentype.js';

let HB = null;
export async function initHB(){ if(!HB) HB = await import('harfbuzzjs'); return HB; }

const hbCache = new Map();
const otCache = new Map();

function hbFont(hb, path){
  if(hbCache.has(path)) return hbCache.get(path);
  const blob = new hb.Blob(fs.readFileSync(path));
  const face = new hb.Face(blob);
  const font = new hb.Font(face);
  const e = {blob, face, font, upm: face.upem || 1000};
  hbCache.set(path, e); return e;
}
function otFont(path){
  if(otCache.has(path)) return otCache.get(path);
  const raw = fs.readFileSync(path);
  const ab  = raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength);
  const f = opentypeLib.parse(ab);
  otCache.set(path, f); return f;
}

/**
 * Shape with HarfBuzz (correct cluster reordering / mark positioning),
 * outline with opentype.js (reliable paths).
 * Returns an SVG <g> positioned at the origin, in pixels.
 */
export function shapeText(hb, fontPath, text, fontSize, opts={}){
  const {face, font, upm} = hbFont(hb, fontPath);
  const ot = otFont(fontPath);

  font.setScale(fontSize*64, fontSize*64);
  const buf = new hb.Buffer();
  buf.addText(text);
  buf.guessSegmentProperties();
  if(opts.direction) buf.setDirection(opts.direction);
  if(opts.script)    buf.setScript(opts.script);
  if(opts.language)  buf.setLanguage(opts.language);
  hb.shape(font, buf);

  const infos = buf.getGlyphInfos();
  const pos   = buf.getGlyphPositions();

  // Every run starts at its own origin, so a mixed-script line would stack all
  // runs on top of each other unless the caller hands in a starting pen.
  let d = '', penX = opts.x0 || 0, penY = 0;
  for(let i=0;i<infos.length;i++){
    const gid = infos[i].codepoint;
    const g   = ot.glyphs.get(gid);
    if(g){
      const x = penX + pos[i].xOffset/64;
      const y = penY + pos[i].yOffset/64;     // opentype flips y internally
      d += g.getPath(x, y, fontSize).toPathData(2) + ' ';
    }
    penX += pos[i].xAdvance/64;
    penY += pos[i].yAdvance/64;
  }

  return { d: `<path d="${d.trim()}"/>`, raw: d.trim(), advance: penX - (opts.x0 || 0), glyphs: infos.length, upm,
           ascent: (face.ascender||upm*0.8)/upm*fontSize };
}

export function line(hb, fontPath, text, x, y, size, fill, opts={}){
  const r = shapeText(hb, fontPath, text, size, opts);
  return { svg:`<g transform="translate(${x},${y})" fill="${fill}">${r.d}</g>`, width:r.advance, ascent:r.ascent };
}

/**
 * Which script is this character? Padauk has NO Latin letters, digits or
 * punctuation — only Burmese. So "HSK 1" or "09 777" sent to Padauk renders
 * as .notdef boxes. Every run needs the font that actually covers it.
 */
export function scriptOf(ch){
  const cp = ch.codePointAt(0);
  if ((cp >= 0x1000 && cp <= 0x109f) || (cp >= 0xaa60 && cp <= 0xaa7f) ||
      (cp >= 0xa9e0 && cp <= 0xa9ff)) return 'my';
  if ((cp >= 0x4e00 && cp <= 0x9fff) || (cp >= 0x3400 && cp <= 0x4dbf) ||
      (cp >= 0xf900 && cp <= 0xfaff)) return 'zh';
  return 'latin';
}

/** Split text into [{script, text}] runs, preserving order. */
export function splitRuns(text){
  const runs = [];
  for (const ch of text){
    const sc = scriptOf(ch);
    const last = runs[runs.length-1];
    if (last && last.script === sc) last.text += ch;
    else runs.push({script:sc, text:ch});
  }
  return runs;
}

/**
 * One mixed-script line. fonts: {my, zh, latin} paths. Each run is shaped with
 * its own font by HarfBuzz and the pen advances across runs.
 */
export function richText(hb, fonts, text, x, y, size, fill, opts={}){
  const runs = splitRuns(text);
  let d = '', penX = 0, ascent = 0, glyphs = 0;
  for (const run of runs){
    const fp = fonts[run.script] || fonts.latin;
    const r = shapeText(hb, fp, run.text, size, {...opts, x0: penX});
    d += r.d;
    penX += r.advance;
    ascent = Math.max(ascent, r.ascent);
    glyphs += r.glyphs;
  }
  return {svg:`<g transform="translate(${x},${y})" fill="${fill}">${d}</g>`,
          advance:penX, ascent, glyphs, runs:runs.length};
}

