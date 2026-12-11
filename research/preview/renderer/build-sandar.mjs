import sharp from 'sharp';
import { initHB, richText } from './shaper.mjs';

const F='/tmp';
const SER6=`${F}/f-nr600.ttf`, SERI=`${F}/f-nr500i.ttf`;
const EN4=`${F}/fonts-inter400.ttf`, EN5=`${F}/fonts-inter500.ttf`, EN6=`${F}/fonts-inter600.ttf`;
const MM4=`${F}/fonts-padauk400.ttf`, MM7=`${F}/fonts-padauk700.ttf`;
const CN4=`${F}/fonts-noto-sans-sc-sc-400-normal.ttf`, CN7=`${F}/fonts-noto-sans-sc-sc-700-normal.ttf`;

const W=1440, H=2780;
// Deep ink blue against warm sand. Rust carries the twenty-month ladder.
// Cooler and more institutional than Chel, because Sandar sells careers, not lessons.
const BG='#f6f1e8', INK='#14263b', BODY='#4a5a6b', RULE='#d8cebd',
      RUST='#a8542a', BRASS='#b08a3e', MUTED='#8b8272', DARK='#101c2c', SAND='#e9dfd0';

const hb=await initHB();
const R={[MM4]:{my:MM4,zh:CN4,latin:EN4},[MM7]:{my:MM7,zh:CN4,latin:EN6},
  [SER6]:{my:MM7,zh:CN4,latin:SER6},[SERI]:{my:MM4,zh:CN4,latin:SERI},
  [EN4]:{my:MM4,zh:CN4,latin:EN4},[EN5]:{my:MM4,zh:CN4,latin:EN5},
  [EN6]:{my:MM4,zh:CN4,latin:EN6},[CN7]:{my:MM7,zh:CN7,latin:EN6}};

let svg=`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><rect width="${W}" height="${H}" fill="${BG}"/>`;
const m=(t,f,s)=>richText(hb,R[f],t,0,0,s).advance;
const T=(t,f,s,x,y,c=BODY)=>{svg+=richText(hb,R[f],t,x,y,s,c).svg};
const fit=(t,f,s,max,id)=>{const a=m(t,f,s);if(a>max)console.log(`OVERFLOW ${id}: ${a|0}>${max}`)};
const wrap=(t,f,s,max)=>{const o=[];let c='';for(const w of t.split(' ')){const n=c?c+' '+w:w;
  if(m(n,f,s)>max&&c){o.push(c);c=w}else c=n}if(c)o.push(c);return o};
const rule=(x1,y,x2,c=RULE,w=1)=>svg+=`<line x1="${x1}" y1="${y}" x2="${x2}" y2="${y}" stroke="${c}" stroke-width="${w}"/>`;
const vr=(x,y1,y2,c=RULE)=>svg+=`<line x1="${x}" y1="${y1}" x2="${x}" y2="${y2}" stroke="${c}"/>`;
const micro=(t,x,y,c=MUTED)=>T(t,EN5,9.5,x,y,c);
const img=(b,x,y,w,h)=>svg+=`<image x="${x}" y="${y}" width="${w}" height="${h}" preserveAspectRatio="xMidYMid slice" href="data:image/png;base64,${b.toString('base64')}"/>`;

const PH=await Promise.all([
  sharp('assets/sandar-adults.jpg').resize(560,470,{fit:'cover',position:'right'}).png().toBuffer(),
  sharp('assets/sandar-hsk.jpg').resize(430,300,{fit:'cover'}).png().toBuffer(),
  sharp('assets/sandar-street.jpg').resize(W,260,{fit:'cover'}).png().toBuffer(),
]);

// ---- bar ----
svg+=`<rect width="${W}" height="86" fill="${BG}"/>`;
T('SCLC',SER6,26,64,56,INK);
micro('SANDAR CHINESE LANGUAGE CENTER',140,50,INK);
micro('MANDALAY',140,64,MUTED);
T('သင်တန်းများ',MM4,11.5,924,54,BODY);
T('ကျောင်းသားဘဝ',MM4,11.5,1010,54,BODY);
T('ဆက်သွယ်ရန်',MM4,11.5,1112,54,BODY);
svg+=`<rect x="1256" y="28" width="120" height="30" fill="${INK}"/>`;
T('Viber',MM4,11,1290,48,'#fff');
rule(0,86,W,INK);

// ---- hero: text left, photo bleeds right ----
const X=64;
micro('MANDALAY · LASHIO · YANGON',X,150,RUST);
fit('တရုတ်စကားနဲ့',MM7,50,560,'h1');
T('တရုတ်စကားနဲ့',MM7,50,X,216,INK);
T('အလုပ်အကိုင် တံခါး',MM7,50,X,274,INK);
T('တက္ကသိုလ် ကျောင်းသား၊ အလုပ်လုပ်နေသူတွေ အတွက် တရုတ်စကား။',MM4,13.5,X,326,BODY);
T('မန္တလေး၊ လားရှိုး နဲ့ ရန်ကုန် — သင်တန်းခွဲတွေ ရှိပါတယ်။',MM4,13.5,X,348,BODY);
svg+=`<rect x="${X}" y="386" width="190" height="44" fill="${RUST}"/>`;
T('သင်တန်း ကြည့်မယ်',MM4,12,X+24,413,'#fff');
svg+=`<rect x="${X+202}" y="386" width="150" height="44" fill="none" stroke="${INK}"/>`;
T('ဈေးနှုန်း မေးမယ်',MM4,12,X+226,413,INK);
img(PH[0],660,86,780,470);
rule(660,86,660,INK);

// ---- two campuses ----
let y=610;
rule(0,y,W,INK);
micro('02 — CAMPUSES',64,y+48,RUST);
fit('တက္ကသိုလ်ဝင်တန်း မှ အလုပ်ခွင်အထိ',MM7,26,600,'c2');
T('နှစ်နေရာ၊ တစ်သင်ရိုး',MM7,26,64,y+92,INK);
T('အတန်းတွေ ကို တစ်နေရာတည်းမှာ ကြည့်ပြီး ကိုယ့်အဆင့် ကိုယ်ရွေးနိုင်ပါတယ်။',MM4,12.5,64,y+124,BODY);
y+=164;
const C=[['မန္တလေး','၆၉ လမ်း၊ ၄၁ × ၄၂ လမ်းကြား','MANDALAY'],
         ['လားရှိုး','Block 12၊ Thanlwan လမ်း','LASHIO']];
C.forEach(([t,a,en],i)=>{const cx=64+i*664;
  svg+=`<rect x="${cx}" y="${y}" width="620" height="96" fill="${SAND}"/>`;
  T(t,MM7,19,cx+28,y+40,INK);
  T(a,MM4,12,cx+28,y+66,BODY);
  T(i?'၀၉ ၄၀၇ ၀၁ ၉၉၃၃':'၀၉ ၄၀၇ ၀၁ ၉၉၄၄',MM4,11,cx+300,y+66,MUTED);
  micro(en,cx+520,y+40,MUTED);
  svg+=`<rect x="${cx+584}" y="${y+34}" width="4" height="28" fill="${RUST}"/>`;});
y+=96;

// ---- the ladder ----
y+=86;
micro('03 — THE PROGRAMME',64,y,RUST);
T('၆ လ အတွင်း HSK 4',MM7,36,64,y+46,INK);
T('六個月 · HSK 四級',CN7,13,1160,y+22,RUST);
T('အခြေခံ မှ စပြီး တစ်ဆင့်ချင်း တက်သွားတဲ့ အစီအစဉ်။',MM4,12.5,64,y+80,BODY);
y+=104;

const LX=104, RXl=1336, LY=y+58;
rule(LX,LY,RXl,BRASS,2);
const nodes=[['၁','HSK 1','အခြေခံ','လ ၁–၂'],['၂','HSK 2','စကားပြော','လ ၂–၃'],
             ['၃','HSK 3','အလုပ်ခွင်','လ ၄–၅'],['၄','HSK 4','လက်မှတ်','လ ၆']];
nodes.forEach(([n,h,d,mo],i)=>{
  const nx=LX+i*((RXl-LX)/3);
  svg+=`<circle cx="${nx}" cy="${LY}" r="7" fill="${BG}" stroke="${RUST}" stroke-width="2"/>`;
  svg+=`<circle cx="${nx}" cy="${LY}" r="2.5" fill="${RUST}"/>`;
  vr(nx,LY+16,LY+34,RULE);
  T(h,EN6,17,nx,LY+58,INK);
  T(d,MM4,12.5,nx,LY+80,BODY);
  micro(mo,nx,LY+100);
});
y=LY+148;
svg+=`<rect x="64" y="${y}" width="628" height="132" fill="${SAND}"/>`;
T('၆ Months Job Package',SER6,21,96,y+42,INK);
T('ပြီးဆုံးရင် လက်မှတ် ပေးပါတယ်။ အလုပ်ခွင် အတွက် ပြင်ဆင်ပေးတဲ့ အတန်း။',MM4,12,96,y+72,BODY);
micro('BASIC TO HSK 4 · CERTIFICATE ON COMPLETION',96,y+96,MUTED);
img(PH[1],716,y,460,132);
svg+=`<rect x="1200" y="${y}" width="176" height="132" fill="${DARK}"/>`;
T('ဈေးနှုန်း',MM4,11,1228,y+40,'#a99a86');
T('မေးပါ',MM7,20,1228,y+72,'#f2e8d8');
micro('FEES ON REQUEST',1228,y+96,'#7f7260');

// ---- two tracks ----
y+=200;
micro('04 — OTHER CLASSES',64,y,RUST);
T('တခြား အတန်းတွေ',MM7,30,64,y+42,INK);
y+=76;
const K=[['Regular Class','HSK သင်ရိုး ကို အခြေခံပြီး ကိုယ့်နှုန်းနဲ့ သင်ယူ','UNIVERSITY & ADULTS'],
         ['Young Learner Class','အသက် ၆ နှစ် မှ ၁၃ နှစ် ကလေးများ အတွက်','AGES 6–13']];
K.forEach(([h,d,tag],i)=>{const kx=64+i*664;
  rule(kx,y,kx+620,INK,2);
  T(h,EN6,19,kx,y+38,INK);
  T(d,MM4,12.5,kx,y+66,BODY);
  micro(tag,kx,y+96,MUTED);});
y+=140;


// ---- daily character: the follow hook -----------------------------------------
// A 田字格 practice grid, the same one every Myanmar child uses to learn a
// character. Give people one character a day and they have a reason to follow.
// Precise geometry means it needs no effects to look deliberate.
y += 24;
micro('05 — ONE CHARACTER A DAY',64,y,RUST);
const GX=64, GY=y+34, GS=232;
svg+=`<rect x="${GX}" y="${GY}" width="${GS}" height="${GS}" fill="none" stroke="${INK}" stroke-width="1.5"/>`;
svg+=`<line x1="${GX}" y1="${GY+GS/2}" x2="${GX+GS}" y2="${GY+GS/2}" stroke="${RULE}" stroke-width="1" stroke-dasharray="4 5"/>`;
svg+=`<line x1="${GX+GS/2}" y1="${GY}" x2="${GX+GS/2}" y2="${GY+GS}" stroke="${RULE}" stroke-width="1" stroke-dasharray="4 5"/>`;
T('学',CN7,132,GX+46,GY+160,INK);
micro('田字格',GX+4,GY+GS+18,MUTED);
micro('TIANZIGE',GX+GS-72,GY+GS+18,MUTED);

const DX=344;
T('တစ်နေ့ တစ်လုံး',MM7,30,DX,GY+48,INK);
T('xué',EN5,15,DX,GY+80,BRASS);
T('သင်ယူခြင်း · လေ့လာခြင်း',MM4,13,DX,GY+104,BODY);
micro('HSK 1 · 8 STROKES · 学',DX,GY+128,MUTED);
rule(DX,GY+150,DX+430,RULE);
T('နေ့စဉ် တစ်လုံး တင်ပါတယ်။ ဖေ့စ်ဘွတ်ခ်နဲ့ TikTok မှာ လိုက်ကြည့်ရင်',MM4,12.5,DX,GY+178,BODY);
T('မနေ့တနေ့ သင့်ဝေါဟာရ တစ်လုံး တိုးလာပါမယ်။',MM4,12.5,DX,GY+198,BODY);
svg+=`<rect x="${DX}" y="${GY+214}" width="132" height="30" fill="${RUST}"/>`;
T('Follow',EN6,11.5,DX+22,GY+234,'#fff');
micro('@sandarchineseschool',DX+148,GY+234,MUTED);

// proof, not decoration: the two numbers that make a follow safe
const proof=[['24,233','Facebook like'],['30K','followers'],['100%','Mandalay recommend']];
const PW=440;
proof.forEach(([v,l],i)=>{const px=880+i*(PW/3);
  T(v,EN6,22,px,GY+34,INK); micro(l.toUpperCase(),px,GY+56,MUTED);});
rule(880,GY+82,880+PW,INK);
T('ဖေ့စ်ဘွတ်ခ်နဲ့ TikTok မှာ နေ့စဉ် တင်ပါတယ်',MM4,11.5,880,GY+112,BODY);

y = GY + GS + 46;

// ---- street band ----
img(PH[2],0,y,W,260);
rule(0,y,W,INK);
micro('69 STREET · BETWEEN 41 & 42 · MANDALAY',24,y+288,BODY);
micro('PHOTOGRAPH IS ILLUSTRATIVE',1100,y+288,MUTED);

// ---- closing ----
y+=334;
svg+=`<rect x="0" y="${y}" width="${W}" height="330" fill="${DARK}"/>`;
micro('06 — ENROL',64,y+50,BRASS);
T('ဘယ်အတန်း ဝင်ရမလဲ ဆွေးနွေးရအောင်',MM7,29,64,y+104,'#f2e8d8');
T('အခမဲ့ အဆင့် စစ်ဆေးပေးပါတယ်။ ဈေးနှုန်းနဲ့ အချိန်ဇယားကို ဖုန်းမှာ ပြောပါမယ်။',MM4,12.5,64,y+136,'#a99a86');
rule(64,y+176,W-64,'#2c3a4a');
T('၀၉ ၄၀၇ ၀၁၉ ၉၄၄',MM7,20,64,y+228,BRASS);
T('Viber မှ ဆက်သွယ်ပါ',MM4,10.5,64,y+254,'#7f7260');
// The school's inbox, NOT the designer's. My address belongs in the Viber message only.
T('sandarchinese150@gmail.com',EN4,12.5,520,y+228,'#f2e8d8');
micro('EMAIL',520,y+254,'#7f7260');
T('69 Street',EN6,13.5,940,y+228,'#f2e8d8');
T('၄၁ × ၄၂ လမ်းကြား',MM4,10.5,940,y+254,'#7f7260');
T('3 campuses',EN5,13.5,1160,y+228,'#f2e8d8');
T('မန္တလေး · လားရှိုး · ရန်ကုန်',MM4,10.5,1160,y+254,'#7f7260');

// ---- footer ----
const FY=H-96;
svg+=`<rect x="0" y="${FY}" width="${W}" height="96" fill="${BG}"/>`;
rule(0,FY,W,INK);
T('SCLC Sandar Chinese Language Center',EN6,12,64,FY+36,INK);
T('Design concept, not a live site.',EN4,10.5,64,FY+58,MUTED);
T('Photographs illustrative, not Sandar campuses.',EN4,10.5,64,FY+74,MUTED);
T('Fees and schedule to be confirmed by Sandar.',EN4,10.5,1010,FY+58,MUTED);
T('@sandarchineseschool',EN4,10.5,1010,FY+74,MUTED);

svg+='</svg>';
const buf=Buffer.from(svg);
await sharp(buf).jpeg({quality:93}).toFile('sandar-concept.jpg');
await sharp(buf,{density:144}).png({compressionLevel:9}).toFile('sandar-concept-2x.png');
console.log('closing bottom', y+330, 'footer', FY, 'H', H);
