import sharp from 'sharp';
import { initHB, richText } from './shaper.mjs';

// ---- tokens -----------------------------------------------------------------
const F='/tmp';
const SER=`${F}/f-nr500.ttf`, SER6=`${F}/f-nr600.ttf`;
const EN4=`${F}/fonts-inter400.ttf`, EN5=`${F}/fonts-inter500.ttf`, EN6=`${F}/fonts-inter600.ttf`;
const MM4=`${F}/fonts-padauk400.ttf`, MM7=`${F}/fonts-padauk700.ttf`;
const CN4=`${F}/fonts-noto-sans-sc-sc-400-normal.ttf`, CN7=`${F}/fonts-noto-sans-sc-sc-700-normal.ttf`;

const W=1440, H=2112;
// Warm bone ground, warm near-black ink. Teal and amba create the warm/cool tension;
// nothing glows, nothing blurs. Futuristic has to come from precision, not effects.
const BG='#f2ebe0', INK='#1c1410', BODY='#5b4c40', RULE='#d9ccb8',
      AMBA='#c8862f', TERRA='#b04a26', TEAL='#1c4a44', MUTED='#94836f', DARK='#241812';

const hb = await initHB();
const R = {[MM4]:{my:MM4,zh:CN4,latin:EN4},[MM7]:{my:MM7,zh:CN4,latin:EN6},
  [SER]:{my:MM4,zh:CN4,latin:SER},[SER6]:{my:MM7,zh:CN4,latin:SER6},
  [EN4]:{my:MM4,zh:CN4,latin:EN4},[EN5]:{my:MM4,zh:CN4,latin:EN5},
  [EN6]:{my:MM4,zh:CN4,latin:EN6},[CN4]:{my:MM4,zh:CN4,latin:EN4},
  [CN7]:{my:MM7,zh:CN7,latin:EN6}};

let svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><rect width="${W}" height="${H}" fill="${BG}"/>`;
const m=(t,f,s)=> richText(hb,R[f]||R[MM4],t,0,0,s).advance;
const T=(t,f,s,x,y,c=BODY)=>{ svg+=richText(hb,R[f]||R[MM4],t,x,y,s,c).svg; };
const fit=(t,f,s,max,id)=>{const a=m(t,f,s); if(a>max) console.log(`OVERFLOW ${id}: ${a|0}>${max}`); };
const wrap=(t,f,s,max)=>{const o=[];let c='';for(const w of t.split(' ')){const n=c?c+' '+w:w;
  if(m(n,f,s)>max&&c){o.push(c);c=w}else c=n}if(c)o.push(c);return o};
const rule=(x1,y,x2,c=RULE)=> svg+=`<line x1="${x1}" y1="${y}" x2="${x2}" y2="${y}" stroke="${c}" stroke-width="1"/>`;
const vrule=(x,y1,y2,c=RULE)=> svg+=`<line x1="${x}" y1="${y1}" x2="${x}" y2="${y2}" stroke="${c}" stroke-width="1"/>`;
// registration ticks: the one "engineered" flourish, four 6px marks on a grid intersection
const tick=(x,y,c=AMBA)=> svg+=`<path d="M${x-7} ${y}h6M${x+1} ${y}h6M${x} ${y-7}v6M${x} ${y+1}v6" stroke="${c}" stroke-width="1" fill="none"/>`;
const micro=(t,x,y,c=MUTED)=> T(t,EN5,9.5,x,y,c);

const PH = await Promise.all([
  sharp('assets/chel-notes.jpg').resize(560,470,{fit:'cover'}).png().toBuffer(),
  sharp('assets/chel-classroom.jpg').resize(1248,300,{fit:'cover'}).png().toBuffer(),
  sharp('assets/chel-video.jpg').resize(300,220,{fit:'cover'}).png().toBuffer(),
]);
const img=(b,x,y,w,h)=> svg+=`<image x="${x}" y="${y}" width="${w}" height="${h}" preserveAspectRatio="xMidYMid slice" href="data:image/png;base64,${b.toString('base64')}"/>`;

// ---- bar ---------------------------------------------------------------------
svg+=`<rect width="${W}" height="86" fill="${BG}"/>`;
T('CHEL',SER6,26,64,56,INK);
micro('CHINESE CLASS',152,53,INK);
micro('MANDALAY',152,65,MUTED);
T('သင်ခန်းစာများ',MM4,11.5,806,54,BODY); T('အတန်း',MM4,11.5,918,54,BODY);
T('ဆက်သွယ်ရန်',MM4,11.5,978,54,BODY);
svg+=`<rect x="1272" y="28" width="104" height="30" fill="${TEAL}"/>`;
T('Viber',MM4,11,1300,48,'#fff');
rule(0,86,W,INK);

// ---- hero --------------------------------------------------------------------
img(PH[0],0,86,560,470);
const X=632, RW=W-X-64;
micro('01 — THE IDEA',X,140,AMBA);
fit('တရုတ်စကား၊',MM7,52,RW,'h1a');
T('တရုတ်စကား၊',MM7,52,X,200,INK);
T('ဒီကနေ့ စလိုက်',MM7,52,X,260,INK);
T('အတန်း တက်ဖို့ အချိန် မရှိသေးလည်း ရပါတယ်။ ဖေ့စ်ဘွတ်ခ်မှာ တင်ထားတဲ့',MM4,13.5,X,312,BODY);
T('သင်ခန်းစာတွေကို တစ်နေရာတည်းမှာ ပြန်ကြည့်နိုင်ပါတယ်။ HSK အတွက် ပြင်ဆင်ပေးပါတယ်။',MM4,13.5,X,334,BODY);
svg+=`<rect x="${X}" y="372" width="188" height="44" fill="${TERRA}"/>`;
T('သင်ခန်းစာ ကြည့်မယ်',MM4,12,X+22,399,'#fff');
svg+=`<rect x="${X+200}" y="372" width="150" height="44" fill="none" stroke="${INK}"/>`;
T('အတန်း စစ်မယ်',MM4,12,X+228,399,INK);
tick(X,468,AMBA);

// ---- stat strip --------------------------------------------------------------
const SY=608; rule(0,SY,W,INK);
const S=[['24,217','ဖေ့စ်ဘွတ်ခ် လိုက်လာသူ',EN6],['100%','အကြံပြု · ၁၇ ဦး',EN6],
         ['HSK','ပြင်ဆင်ပေးသည်',EN5],['68B','၁၁၁ × ၁၁၂ လမ်း',EN6]];
S.forEach(([v,l,f],i)=>{const x=64+i*340;
  T(v,f,i===2?24:30,x,SY+58,INK); T(l,MM4,11.5,x,SY+82,MUTED);
  if(i) vrule(x-42,SY+22,SY+96);});
rule(0,SY+120,W);

// ---- lesson library ----------------------------------------------------------
let y=SY+196;
micro('02 — LIBRARY',64,y,AMBA);
T('ဒီနေ့ သင်ခန်းစာ',SER6,36,64,y+46,INK);
T('每日一课',CN7,13,1290,y+22,TERRA);
T('ဖေ့စ်ဘွတ်ခ်မှာ တင်ထားတဲ့ သင်ခန်းစာတွေ ဒီမှာ စုစည်းထားပါတယ်။',MM4,12.5,64,y+80,BODY);

y+=118;
img(PH[2],64,y,300,220);
const L=[['01','အသံထွက်','zh နဲ့ z၊ ch နဲ့ c — ဘယ်လို ကွာသလဲ','၂ မိနစ် ဗီဒီယို'],
         ['02','စကားလုံး','နေ့စဉ်သုံး စကားလုံး ၁၀ လုံး၊ ပုံနဲ့ တွဲပြီး','ပုံ ၁၀ ပုံ'],
         ['03','ဝါကျ','"ဒါက ဘယ်လောက်လဲ" ကို တရုတ်လို မေးနည်း','၁ မိနစ် အသံ']];
L.forEach(([n,h,d,tag],i)=>{const ly=y+i*96;
  T(n,EN6,11,420,ly+18,TERRA); T(h,MM7,19,450,ly+18,INK);
  fit(d,MM4,12.5,700,'L'+i); T(d,MM4,12.5,450,ly+44,BODY);
  T(tag,MM4,10.5,1180,ly+18,MUTED);
  rule(420,ly+70,W-64,RULE);});
tick(W-64,y+208);

// ---- full-bleed band ---------------------------------------------------------
y+=286;
img(PH[1],0,y,W,300);
rule(0,y+300,W,INK);
T('68B၊ ၁၁၁ × ၁၁၂ လမ်း၊ မန္တလေး',MM4,12,24,y+332,BODY);
micro('CLASSROOM — COME AND SEE',1030,y+332);

// ---- dark panel --------------------------------------------------------------
y+=392;
svg+=`<rect x="0" y="${y}" width="${W}" height="368" fill="${DARK}"/>`;
micro('03 — NEXT STEP',64,y+52,AMBA);
T('အဆင်ပြေရင် Viber မှာ မေးပါ',MM7,32,64,y+118,'#f6ecdc');
T('အတန်း အချက်အလက်၊ ဈေးနှုန်း၊ အချိန်ဇယား — တိုက်ရိုက် ပြောပေးပါမယ်။',MM4,13,64,y+156,'#bda893');
rule(64,y+212,W-64,'#4a3628');
T('၀၉ ၉၅ ၂၅ ၄၈ ၁၃၁',MM7,20,64,y+282,AMBA);
T('သင်တန်း အပ်ရန် Viber',MM4,10.5,64,y+308,'#8d7862');
T('chelauthor@gmail.com',EN4,14,560,y+282,'#f6ecdc');
micro('EMAIL',560,y+308,'#8d7862');
T('68B',EN6,14,960,y+282,'#f6ecdc'); T('၁၁၁ × ၁၁၂ လမ်း',MM4,10.5,960,y+308,'#8d7862');
T('HSK',EN5,14,1160,y+282,'#f6ecdc'); T('ပြင်ဆင်ပေးသည်',MM4,10.5,1160,y+308,'#8d7862');
tick(W-64,y+52,AMBA);

// ---- footer ------------------------------------------------------------------
const FY=H-108;
svg+=`<rect x="0" y="${FY}" width="${W}" height="96" fill="${BG}"/>`;
rule(0,FY,W,INK);
T('CHEL Chinese Class',EN6,12,64,FY+36,INK);
T('Design concept, not a live site.',EN4,10.5,64,FY+58,MUTED);
T('Photographs illustrative, not Chel classrooms.',EN4,10.5,64,FY+74,MUTED);
T('Fees and schedule to be confirmed by Chel Chinese Class.',EN4,10.5,1000,FY+58,MUTED);
T('@chelchineseclass2023',EN4,10.5,1000,FY+74,MUTED);

svg+='</svg>';
const buf=Buffer.from(svg);
await sharp(buf).jpeg({quality:93}).toFile('chel-concept.jpg');
await sharp(buf,{density:144}).png({compressionLevel:9}).toFile('chel-concept-2x.png');
console.log('dark panel ends', y+368, ' footer', FY, ' H', H);
