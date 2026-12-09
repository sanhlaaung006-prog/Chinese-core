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

  let d = '', penX = 0, penY = 0;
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

  return { d: `<path d="${d.trim()}"/>`, raw: d.trim(), advance: penX, glyphs: infos.length, upm,
           ascent: (face.ascender||upm*0.8)/upm*fontSize };
}

export function line(hb, fontPath, text, x, y, size, fill, opts={}){
  const r = shapeText(hb, fontPath, text, size, opts);
  return { svg:`<g transform="translate(${x},${y})" fill="${fill}">${r.d}</g>`, width:r.advance, ascent:r.ascent };
}
