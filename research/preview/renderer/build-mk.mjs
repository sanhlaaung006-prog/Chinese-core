import sharp from 'sharp';
import { initHB, line, shapeText, richText } from './shaper.mjs';

const F='/tmp';
const SER=`${F}/f-nr500.ttf`, SERI=`${F}/f-nr500i.ttf`, SER6=`${F}/f-nr600.ttf`;
const EN4=`${F}/fonts-inter400.ttf`, EN5=`${F}/fonts-inter500.ttf`, EN6=`${F}/fonts-inter600.ttf`;
const MM4=`${F}/fonts-padauk400.ttf`, MM7=`${F}/fonts-padauk700.ttf`;
const CN4=`${F}/fonts-noto-sans-sc-sc-400-normal.ttf`, CN7=`${F}/fonts-noto-sans-sc-sc-700-normal.ttf`;

const W=1440, H=1820;
const PAPER='#f8f6f1', CARD='#fffefb', INK='#1b201d', BODY='#4d544e',
      RULE='#d9dcd3', JADE='#2f5d4a', JADE_L='#7d9a87', MUTED='#8b908a',
      CELL='#eef1ea';

const hb = await initHB();

// Map the requested face to a full script set, so a mixed line keeps its
// intended style: serif display stays serif, and Burmese runs still get Padauk.
const BURMESE = new Set([MM4, MM7]);
const RICH = {[MM4]:{my:MM4,  zh:CN4, latin:EN4},
              [MM7]:{my:MM7,  zh:CN4, latin:EN6},
              [SER]:{my:MM4,  zh:CN4, latin:SER},
              [SERI]:{my:MM4, zh:CN4, latin:SERI},
              [SER6]:{my:MM7, zh:CN4, latin:SER6},
              [EN4]:{my:MM4,  zh:CN4, latin:EN4},
              [EN5]:{my:MM4,  zh:CN4, latin:EN5},
              [EN6]:{my:MM7,  zh:CN4, latin:EN6},
              [CN4]:{my:MM4,  zh:CN4, latin:EN4},
              [CN7]:{my:MM7,  zh:CN7, latin:EN6}};
const fontsFor = f => RICH[f] || {my:MM4, zh:CN4, latin:f};
let svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><rect width="${W}" height="${H}" fill="${PAPER}"/>`;
// Text that may mix Burmese + English + Chinese + digits: pick a font per run.
const T=(t,f,s,x,y,fill=BODY)=> { svg += richText(hb,fontsFor(f),t,x,y,s,fill).svg; };
// Always route through richText — even a one-font string can contain a digit or
// a comma that font does not have (Padauk has no Latin at all).
const T2=(t,f,s,x,y,fill=BODY)=> T(t,f,s,x,y,fill);
// Pure-Latin helper, kept for strings that are guaranteed single-script.
const TL=(t,f,s,x,y,fill=BODY)=> { svg += line(hb,f,t,x,y,s,fill).svg; };
const measure=(t,f,s)=> richText(hb,fontsFor(f),t,0,0,s).advance;
const wrap=(text,f,size,maxW)=>{const w=text.split(' ');const out=[];let c='';for(const x of w){const t=c?c+' '+x:x;if(measure(t,f,size)>maxW&&c){out.push(c);c=x}else c=t}if(c)out.push(c);return out;};

// ---------- top bar ----------
svg += `<rect x="0" y="0" width="${W}" height="86" fill="${CARD}"/><line x1="0" y1="86" x2="${W}" y2="86" stroke="${RULE}"/>`;
T('MK', SER6, 24, 96, 54, JADE);
T('MYANMAR', EN6, 11, 142, 44, INK);
T('JADE & JEWELLERY', EN5, 9.5, 142, 60, MUTED);
T('Collection', EN5, 12, 806, 54, BODY);
T('Our shop', EN5, 12, 906, 54, BODY);
T('Buyers from China', CN4, 12, 1002, 54, BODY);
T('Contact', EN5, 12, 1160, 54, BODY);
svg += `<rect x="1262" y="30" width="122" height="30" rx="15" fill="${JADE}"/>`;
T('Viber us', EN6, 11.5, 1288, 50, '#ffffff');

// ---------- hero ----------
T('မြန်မာ့ကျောက်စိမ်း', MM4, 25, 96, 176, JADE);
T('Jade from Mandalay,', SER, 56, 96, 240, INK);
T('chosen piece by piece', SERI, 56, 96, 300, INK);
T('We buy and sell natural Myanmar jade at Yadanar Mall. Each piece is photographed and described', EN4, 14, 96, 344, BODY);
T('before it is offered, so you know what you are looking at before you ask.', EN4, 14, 96, 366, BODY);

// 3 marks
const marks=[['၂၀၀၁','Established'],['B-130','Shop, 2nd floor'],['Yangon','and Mandalay buyers']];
let mx=96;
marks.forEach(([big,small])=>{
  T(big, SER, 22, mx, 424, INK);
  T(small, EN4, 11.5, mx, 446, MUTED);
  mx += 176;
});

// ---------- collection panel (right) ----------
const CX=800, CY=150, CW=544, CH=420;
svg += `<rect x="${CX}" y="${CY}" width="${CW}" height="${CH}" fill="${CARD}" stroke="${RULE}"/>`;
T('Selected pieces', SERI, 21, CX+30, CY+44, INK);
T('လက်ချွန် ရွေးချယ်ထားသော', MM4, 12, CX+30, CY+64, MUTED);
svg += `<line x1="${CX+30}" y1="${CY+92}" x2="${CX+CW-30}" y2="${CY+92}" stroke="${RULE}"/>`;

// three deliberate jade cells — flat, no gradients, no photo frames
const sw=148, sh=148, gap=20;
const cols=[[CELL, JADE_L],[CELL, JADE],[CELL, JADE_L]];
cols.forEach(([bg,fg], i)=>{
  const x=CX+30+i*(sw+gap), y=CY+112;
  svg += `<rect x="${x}" y="${y}" width="${sw}" height="${sh}" fill="${bg}"/>`;
  // a bangle: two concentric circles, flat fill
  const cxx=x+sw/2, cyy=y+sh/2;
  svg += `<circle cx="${cxx}" cy="${cyy}" r="44" fill="none" stroke="${fg}" stroke-width="17"/>`;
  T(['Bangle','Pendant','Ring'][i], EN6, 11, x, y+sh+22, INK);
  T(['လက်ကောက်','ဆွဲကြိုး','လက်စွပ်'][i], MM4, 11, x, y+sh+40, MUTED);
  T('Price on request', EN4, 10.5, x, y+sh+58, JADE_L);
});

// flat colour band, deliberately not a gradient
svg += `<rect x="${CX+30}" y="${CY+CH-56}" width="${CW-60}" height="26" fill="${JADE}"/>`;
T('Natural colour. Every stone photographed as it is.', EN5, 11, CX+42, CY+CH-38, '#ffffff');

// ---------- trust strip ----------
const SY=628;
svg += `<line x1="96" y1="${SY}" x2="1344" y2="${SY}" stroke="${RULE}"/>`;
const strip=[
  ['136,686','Facebook likes','Followers on our page'],
  ['B-130','Yadanar Mall','2nd floor, 78th & 34th'],
  ['09 777 398549','Viber and phone','Ask for Ko Min Khant'],
  ['Open daily','Mall hours','Come and see in person'],
];
let sx=96;
strip.forEach(([big,mid,small])=>{
  T(big, SER, 23, sx, SY+50, INK);
  T(mid, EN6, 11.5, sx, SY+70, JADE);
  T(small, EN4, 11, sx, SY+88, MUTED);
  sx += 312;
});
svg += `<line x1="96" y1="${SY+116}" x2="1344" y2="${SY+116}" stroke="${RULE}"/>`;

// ---------- for buyers from China ----------
let by = SY + 196;
T('For buyers from China', SERI, 30, 96, by, INK);
T('တရုတ်မှ ဝယ်ယူသူများအတွက်', MM4, 14, 96, by+28, MUTED);

by += 68;
const cards=[
  ['中文商品说明','Every listing carries Chinese measurements and stone details, written by us, not translated by a machine.'],
  ['一物一拍','One piece, one set of photographs. What you see in the message is the piece you are sent.'],
  ['直接联系','Message in Chinese or Burmese. We answer on WeChat, Viber or Telegram, whichever you already use.'],
];
let cx2=96;
cards.forEach(([cn,desc])=>{
  svg += `<rect x="${cx2}" y="${by}" width="386" height="188" fill="${CARD}" stroke="${RULE}"/>`;
  T(cn, CN7, 17, cx2+26, by+48, JADE);
  svg += `<line x1="${cx2+26}" y1="${by+66}" x2="${cx2+80}" y2="${by+66}" stroke="${JADE_L}" stroke-width="2"/>`;
  wrap(desc, EN4, 12.5, 330).forEach((l,i)=> T(l, EN4, 12.5, cx2+26, by+96+i*20, BODY));
  cx2 += 418;
});

// ---------- how to buy ----------
let hy = by + 268;
T('How to buy', SERI, 30, 96, hy, INK);
T('ဝယ်ယူပုံ', MM4, 14, 96, hy+28, MUTED);

hy += 60;   // Burmese descenders hang low; keep them off the rule
svg += `<line x1="96" y1="${hy}" x2="1344" y2="${hy}" stroke="${INK}" stroke-width="1.5"/>`;
const C=[96,300,760,1180];
T('STEP',EN6,10,C[0],hy+26,MUTED);
T('WHAT HAPPENS',EN6,10,C[1],hy+26,MUTED);
T('HOW LONG',EN6,10,C[2],hy+26,MUTED);
T('COST',EN6,10,C[3],hy+26,MUTED);
svg += `<line x1="96" y1="${hy+44}" x2="1344" y2="${hy+44}" stroke="${RULE}"/>`;
const steps=[
  ['၁','Send us a message on Viber with the piece you like.','Same day','Free'],
  ['၂','We confirm the piece, its measurements and the price.','Same day','Free'],
  ['၃','Deliver in Mandalay, or ship within Myanmar.','One to three days','Quoted per order'],
];
let ry=hy+82;
steps.forEach((r,i)=>{
  T(r[0], MM7, 17, C[0], ry, JADE);
  // r[0] is a Burmese numeral; it must go through the run splitter, not Padauk alone
  T(r[1], EN4, 13.5, C[1], ry, INK);
  T(r[2], EN4, 12.5, C[2], ry, BODY);
  T(r[3], i===2?EN4:EN5, 12.5, C[3], ry, i===2?MUTED:JADE);
  svg += `<line x1="96" y1="${ry+26}" x2="1344" y2="${ry+26}" stroke="${RULE}"/>`;
  ry += 62;
});

// ---------- footer ----------
const FY = H-176;
svg += `<rect x="0" y="${FY}" width="${W}" height="176" fill="${CELL}"/><line x1="0" y1="${FY}" x2="${W}" y2="${FY}" stroke="${RULE}"/>`;
T('MK MYANMAR — JADE & JEWELLERY', EN6, 12.5, 96, FY+40, INK);
T('Shop B-130, 2nd floor, Yadanar Mall, corner of 78th & 34th St, Chan Aye Thar San, Mandalay', EN4, 12, 96, FY+62, BODY);
T('09 777 398549', EN6, 13, 96, FY+90, JADE);
T('kmin66149@gmail.com', EN4, 12, 96, FY+110, BODY);
T('TikTok  mk.myanmarjade.offical', EN4, 12, 96, FY+130, BODY);
T('ဆိုင်ဖွင့်ချိန် မေးမြန်းရန် Viber မှ ဆက်သွယ်ပါ', MM4, 13, 96, FY+156, BODY);
T('Design concept, not a live site.', EN4, 11, 1080, FY+62, MUTED);
T('Details from MK public pages only.', EN4, 11, 1080, FY+80, MUTED);

svg += '</svg>';
const buf = Buffer.from(svg);
await sharp(buf).jpeg({quality:93}).toFile('mk-concept.jpg');
await sharp(buf,{density:144}).png({compressionLevel:9}).toFile('mk-concept-2x.png');
const m = await sharp('mk-concept-2x.png').metadata();
console.log('OK  steps bottom=',ry,' footer top=',FY,' 2x=',m.width+'x'+m.height);
