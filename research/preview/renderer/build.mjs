import sharp from 'sharp';
import { initHB, line, shapeText } from './shaper.mjs';

const F='/tmp';
const SER=`${F}/f-nr500.ttf`, SERI=`${F}/f-nr500i.ttf`, SER6=`${F}/f-nr600.ttf`;
const EN4=`${F}/fonts-inter400.ttf`, EN5=`${F}/fonts-inter500.ttf`, EN6=`${F}/fonts-inter600.ttf`;
const MM4=`${F}/fonts-padauk400.ttf`, MM7=`${F}/fonts-padauk700.ttf`;
const CN4=`${F}/fonts-noto-sans-sc-sc-400-normal.ttf`, CN7=`${F}/fonts-noto-sans-sc-sc-700-normal.ttf`;

const W=1440, H=1800;
const CREAM='#fdf8ef', CARD='#fffdf9', INK='#22201d', BODY='#54504a',
      RULE='#e3d9c8', WARM='#b4622f', SAGE='#5d6b52', MUTED='#8a8275',
      PANEL='#f4ecdd';

const hb = await initHB();
let svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><rect width="${W}" height="${H}" fill="${CREAM}"/>`;

const measure = (t,f,s) => shapeText(hb,f,t,s).advance;
const T = (t,f,s,x,y,fill=BODY) => { svg += line(hb,f,t,x,y,s,fill).svg; };

// wrap helper that returns array of lines
const wrap = (text,f,size,maxW) => {
  const words = text.split(' '); const out=[]; let cur='';
  for(const w of words){
    const test = cur ? cur+' '+w : w;
    if(measure(test,f,size) > maxW && cur){ out.push(cur); cur=w; } else cur=test;
  }
  if(cur) out.push(cur);
  return out;
};

// ---------------- top bar ----------------
svg += `<rect x="0" y="0" width="${W}" height="82" fill="${CARD}"/>
<line x1="0" y1="82" x2="${W}" y2="82" stroke="${RULE}"/>`;
T('CSK', EN6, 21, 96, 52, WARM);
T('Chinese Language Centre', EN5, 14, 148, 51, BODY);
T('Courses', EN5, 12, 1042, 51, BODY);
T('Timetable', EN5, 12, 1112, 51, BODY);
T('Fees', EN5, 12, 1194, 51, BODY);
T('Contact', EN5, 12, 1242, 51, BODY);

// ---------------- hero (left) ----------------
const LX = 96;
let y = 176;
y += 6;  T('တရုတ်စာကို သင်ယူကြရအောင်', MM7, 44, LX, y, INK);
y += 62; T('Learn Chinese', SER, 54, LX, y, INK);
y += 56; T('in Mandalay', SERI, 54, LX, y, INK);
y += 44;
T('ကလေးများ၊ ကျောင်းသားများနှင့် အလုပ်လုပ်နေသူများအတွက်', MM4, 17, LX, y, BODY);
y += 30;
T('For children, students and working adults.', SERI, 21, LX, y, BODY);
y += 32;
svg += `<line x1="${LX}" y1="${y}" x2="${LX+180}" y2="${y}" stroke="${WARM}" stroke-width="3"/>`;

// trio of practical promises (Burmese first)
const trio = [
  ['အတန်းချိန် သင့်တော်သလို', 'Class times built around school and work'],
  ['ဆရာနှင့် တိုက်ရိုက် ဆက်သွယ်နိုင်', 'Message a teacher directly, any day'],
  ['စာအုပ်နှင့် စာမေးပွဲ ပြင်ဆင်မှု ပါဝင်', 'Books and exam preparation included'],
];
let ty = y + 54;
for(const [mm,en] of trio){
  svg += `<circle cx="${LX+4}" cy="${ty-6}" r="3.5" fill="${SAGE}"/>`;
  T(mm, MM4, 18, LX+22, ty, INK);
  T(en, EN4, 12.5, LX+22, ty+19, MUTED);
  ty += 58;
}

// ---------------- enrolment card (right) — real information, no invented imagery ----------------
const CX=760, CY=140, CW=584, CH=470;
svg += `<rect x="${CX}" y="${CY}" width="${CW}" height="${CH}" rx="16" fill="${PANEL}" stroke="${RULE}"/>`;
T('အပ်နှံရန် လွယ်ကူသည်', MM7, 27, CX+34, CY+62, INK);
T('How to enrol', SERI, 19, CX+34, CY+92, BODY);
svg += `<line x1="${CX+34}" y1="${CY+112}" x2="${CX+CW-34}" y2="${CY+112}" stroke="${RULE}"/>`;

const steps = [
  ['1', 'ဖုန်းဆက်ပါ သို့မဟုတ် စာပို့ပါ', 'Call or message us on Messenger or Viber.'],
  ['2', 'သင့်တော်သော အဆင့်ကို ရွေးပါ', 'We help you pick the right level, free of charge.'],
  ['3', 'စာသင်ခန်း စတင်ပါ', 'Start class. Ask us about the next intake.'],
];
let sy = CY + 152;
for(const [num, mm, en] of steps){
  svg += `<circle cx="${CX+49}" cy="${sy-9}" r="15" fill="#e6d7bd"/>`;
  T(num, EN6, 13, CX+44.5, sy-4, WARM);
  T(mm, MM4, 17, CX+78, sy-8, INK);
  const lines = wrap(en, EN4, 13, CW-150);
  lines.forEach((l,i)=> T(l, EN4, 13, CX+78, sy+14+i*18, BODY));
  sy += 34 + lines.length*18 + 22;
}
svg += `<line x1="${CX+34}" y1="${CY+CH-72}" x2="${CX+CW-34}" y2="${CY+CH-72}" stroke="${RULE}"/>`;
T('09 778 882114', EN6, 20, CX+34, CY+CH-32, WARM);
T('chinesecsk@gmail.com', EN4, 13, CX+248, CY+CH-32, BODY);

// ---------------- stats ----------------
const statY = 648;
svg += `<line x1="96" y1="${statY}" x2="1344" y2="${statY}" stroke="${RULE}"/>`;
const stats = [
  ['2003','Teaching since','သင်ကြားခဲ့သည့် နှစ်'],
  ['92%','Recommend · 324 reviews','အကြံပြုချက်'],
  ['HSK 1–6','Levels taught','အဆင့်များ'],
  ['3','Languages of instruction','ဘာသာစကား'],
];
let sx = 96;
for(const [big,en,mm] of stats){
  T(big, SER, 29, sx, statY+46, INK);
  T(en, EN4, 12, sx, statY+70, BODY);
  T(mm, MM4, 12.5, sx, statY+92, MUTED);
  sx += 312;
}
svg += `<line x1="96" y1="${statY+122}" x2="1344" y2="${statY+122}" stroke="${RULE}"/>`;

// ---------------- who it's for ----------------
let wy = statY + 196;
T('ဘယ်သူတွေအတွက်လဲ', MM4, 29, 96, wy, INK);
T('Who the classes are for', SERI, 20, 96, wy+32, BODY);

wy += 62;
const who = [
  ['ကလေးများ','Children','Weekend and after-school classes, from about six years old.'],
  ['ကျောင်းသားများ','Students','HSK preparation for university entry and scholarships in China.'],
  ['အလုပ်လုပ်နေသူများ','Working adults','Evening and online classes that fit around a job.'],
];
let wx = 96;
for(const [mm,en,desc] of who){
  svg += `<rect x="${wx}" y="${wy}" width="386" height="182" rx="14" fill="${CARD}" stroke="${RULE}"/>`;
  T(mm, MM4, 20, wx+26, wy+46, INK);
  T(en, EN6, 12.5, wx+26, wy+70, WARM);
  wrap(desc, EN4, 13, 330).forEach((l,i)=> T(l, EN4, 13, wx+26, wy+104+i*20, BODY));
  wx += 418;
}

// ---------------- courses ----------------
let cy2 = wy + 268;
T('သင်တန်းများ', MM4, 29, 96, cy2, INK);
T('Courses', SERI, 20, 96, cy2+32, BODY);
T('Fees and intake dates are set by the school.', EN4, 12.5, 96, cy2+58, MUTED);

cy2 += 88;
svg += `<line x1="96" y1="${cy2}" x2="1344" y2="${cy2}" stroke="${INK}" stroke-width="1.5"/>`;
const C=[96,320,800,1230];
T('LEVEL',EN6,10,C[0],cy2+26,MUTED);
T('COURSE',EN6,10,C[1],cy2+26,MUTED);
T('DETAIL',EN6,10,C[2],cy2+26,MUTED);
T('FEE (MMK)',EN6,10,C[3],cy2+26,MUTED);
svg += `<line x1="96" y1="${cy2+42}" x2="1344" y2="${cy2+42}" stroke="${RULE}"/>`;

const rows=[
  ['Beginner','Chinese from first principles','Pinyin, tones and everyday conversation.','On request'],
  ['HSK 2–3','Speaking','360 speaking patterns, 600 words. Three months.','180,000'],
  ['HSK 4–6','Intensive','For university entry and scholarships in China.','On request'],
];
let ry = cy2 + 80;
rows.forEach((r,i)=>{
  T(r[0],SER,18,C[0],ry,INK);
  T(r[1],SER,18,C[1],ry,INK);
  T(r[2],EN4,13,C[2],ry-1,BODY);
  T(r[3],i===1?EN6:EN4,13,C[3],ry-1,i===1?INK:MUTED);
  svg += `<line x1="96" y1="${ry+24}" x2="1344" y2="${ry+24}" stroke="${RULE}"/>`;
  ry += 62;
});

// ---------------- footer ----------------
const FY = H-190;
svg += `<rect x="0" y="${FY}" width="${W}" height="190" fill="${PANEL}"/>
<line x1="0" y1="${FY}" x2="${W}" y2="${FY}" stroke="${RULE}"/>`;
T('CSK Chinese Language Centre', EN6, 14, 96, FY+40, INK);
T('Yay Ni Canal St, bet. 39A & 40th / 72nd & 73rd, Mahar Aung Myay, Mandalay', EN4, 12, 96, FY+62, BODY);
T('09 778 882114', EN6, 13, 96, FY+92, WARM);
T('chinesecsk@gmail.com', EN4, 12.5, 96, FY+112, BODY);
T('အလွယ်တကူ ဆက်သွယ်နိုင်ပါသည်', MM4, 15, 96, FY+146, BODY);
T('Design concept, not a live site.', EN4, 11, 1090, FY+62, MUTED);
T('Contents from CSK public pages only.', EN4, 11, 1090, FY+80, MUTED);

svg += '</svg>';
const svgBuf = Buffer.from(svg);

// Email / attachment version: 1440px wide, small enough to attach anywhere.
await sharp(svgBuf).jpeg({quality:93}).toFile('family-concept.jpg');

// Presentation / print version: 2x, lossless PNG. Scaled via SVG density so the
// vector is re-rasterised rather than the JPEG being upscaled.
await sharp(svgBuf, {density:144}).png({compressionLevel:9}).toFile('family-concept-2x.png');

const meta = await sharp('family-concept-2x.png').metadata();
console.log('OK  H=',H,' courses bottom=',ry, ' footer top=',FY);
console.log('   2x export:', meta.width+'x'+meta.height);
