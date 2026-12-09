import sharp from 'sharp';
import { initHB, richText } from './shaper.mjs';

const F='/tmp';
const SER=`${F}/f-nr500.ttf`, SERI=`${F}/f-nr500i.ttf`, SER6=`${F}/f-nr600.ttf`;
const EN4=`${F}/fonts-inter400.ttf`, EN5=`${F}/fonts-inter500.ttf`, EN6=`${F}/fonts-inter600.ttf`;
const MM4=`${F}/fonts-padauk400.ttf`, MM7=`${F}/fonts-padauk700.ttf`;
const CN4=`${F}/fonts-noto-sans-sc-sc-400-normal.ttf`, CN7=`${F}/fonts-noto-sans-sc-sc-700-normal.ttf`;

const W=1440, H=2540;
// Jade ink on exercise-book cream. Seal red used once, as a stamp - not as decoration.
const CREAM='#fbf7ee', PAPER='#ffffff', INK='#1f2a24', BODY='#4e5a52',
      RULE='#dbe2d6', JADE='#2f6b52', DEEP='#1d4a38', SEAL='#b23b2e',
      MUTED='#8a9a8c', BAND='#eef1e7';

const hb = await initHB();
const RICH = {[MM4]:{my:MM4,zh:CN4,latin:EN4},[MM7]:{my:MM7,zh:CN4,latin:EN6},
              [SER]:{my:MM4,zh:CN4,latin:SER},[SERI]:{my:MM4,zh:CN4,latin:SERI},
              [SER6]:{my:MM7,zh:CN4,latin:SER6},[EN4]:{my:MM4,zh:CN4,latin:EN4},
              [EN5]:{my:MM4,zh:CN4,latin:EN5},[EN6]:{my:MM7,zh:CN4,latin:EN6},
              [CN4]:{my:MM4,zh:CN4,latin:EN4},[CN7]:{my:MM7,zh:CN7,latin:EN6}};
const fontsFor = f => RICH[f] || {my:MM4,zh:CN4,latin:f};

let svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><rect width="${W}" height="${H}" fill="${CREAM}"/>`;
const measure=(t,f,s)=> richText(hb,fontsFor(f),t,0,0,s).advance;
const T=(t,f,s,x,y,fill=BODY)=> { svg += richText(hb,fontsFor(f),t,x,y,s,fill).svg; };
const wrap=(text,f,size,maxW)=>{const w=text.split(' ');const out=[];let c='';
  for(const x of w){const t=c?c+' '+x:x;if(measure(t,f,size)>maxW&&c){out.push(c);c=x}else c=t}
  if(c)out.push(c);return out;};
const fits=(t,f,s,maxW,label)=>{const a=measure(t,f,s);
  if(a>maxW) console.log(`  OVERFLOW ${label}: ${a.toFixed(0)} > ${maxW}`); return a;};

const PH = await Promise.all([
  sharp('assets/chel-notes.jpg').resize(640,470,{fit:'cover',position:'centre'}).png().toBuffer(),
  sharp('assets/chel-video.jpg').resize(420,330,{fit:'cover',position:'centre'}).png().toBuffer(),
  sharp('assets/chel-classroom.jpg').resize(1248,340,{fit:'cover',position:'centre'}).png().toBuffer(),
]);
const b64 = b => b.toString('base64');

// ---------------- bar ----------------
svg += `<rect x="0" y="0" width="${W}" height="92" fill="${PAPER}"/><line x1="0" y1="92" x2="${W}" y2="92" stroke="${RULE}"/>`;
T('CHEL', SER6, 27, 96, 61, DEEP);
T('CHINESE CLASS', EN6, 10, 172, 48, INK);
T('မန္တလေး', MM4, 9.5, 172, 66, MUTED);
T('သင်ခန်းစာများ', MM4, 12, 806, 57, BODY);
T('အတန်းများ', MM4, 12, 916, 57, BODY);
T('ဆက်သွယ်ရန်', MM4, 12, 1006, 57, BODY);
svg += `<rect x="1272" y="32" width="136" height="30" rx="3" fill="${JADE}"/>`;
T('Viber မှ မေးပါ', MM4, 10.5, 1284, 52, '#ffffff');

// ---------------- hero ----------------
svg += `<image x="0" y="92" width="640" height="470" preserveAspectRatio="xMidYMid slice" href="data:image/png;base64,${b64(PH[0])}"/>`;
const RX = 700, RW = W - RX - 96;
T('68B · ၁၁၁ × ၁၁၂ လမ်း · မန္တလေး', MM4, 12.5, RX, 152, JADE);
fits('တရုတ်စကားကို နေ့တိုင်း', MM7, 40, RW, 'hero h2');
T('တရုတ်စကားကို နေ့တိုင်း', MM7, 40, RX, 216, INK);
T('တစ်ဆင့်ချင်း', MM7, 40, RX, 272, INK);
T('အတန်းတက်ဖို့ အချိန် မရှိသေးလည်း ရပါတယ်။ ဖေ့စ်ဘွတ်ခ်မှာ နေ့တိုင်း', MM4, 13.5, RX, 316, BODY);
T('တင်နေတဲ့ သင်ခန်းစာလေးတွေကို တစ်နေရာတည်းမှာ ပြန်ကြည့်နိုင်ပါတယ်။', MM4, 13.5, RX, 338, BODY);
fits('HSK အတွက် ပြင်ဆင်ပေးပါတယ်။ ဖုန်းနဲ့ ဖတ်ရလွယ်အောင် စီထားပါတယ်။', MM4, 13.5, RW, 'hero l3');
T('HSK အတွက် ပြင်ဆင်ပေးပါတယ်။ ဖုန်းနဲ့ ဖတ်ရလွယ်အောင် စီထားပါတယ်။', MM4, 13.5, RX, 360, BODY);

svg += `<rect x="${RX}" y="396" width="196" height="46" rx="3" fill="${DEEP}"/>`;
T('သင်ခန်းစာ ကြည့်မယ်', MM4, 12.5, RX+24, 424, '#ffffff');
svg += `<rect x="${RX+212}" y="396" width="170" height="46" rx="3" fill="none" stroke="${RULE}"/>`;
T('Viber မှ မေးမယ်', MM4, 12.5, RX+234, 424, JADE);

// seal, sitting quietly under the buttons
svg += `<rect x="${RX}" y="486" width="52" height="52" fill="${SEAL}"/>`;
T('中文', CN7, 18, RX+10, 519, '#ffffff');
T('နေ့စဉ် တရုတ်စကား', MM4, 11.5, RX+66, 508, MUTED);
T('Chinese, a little every day', EN4, 10, RX+66, 524, MUTED);

// ---------------- stats ----------------
const SY = 562;
svg += `<line x1="0" y1="${SY}" x2="${W}" y2="${SY}" stroke="${RULE}"/>`;
const stats=[
  ['24,217','ဖေ့စ်ဘွတ်ခ် လိုက်လာသူ'],
  ['100%','အကြံပြု · ၁၇ ဦး'],
  ['နေ့စဉ်','သင်ခန်းစာ အသစ် တစ်ခု'],
  ['68B','မန္တလေး · ၁၁၁ × ၁၁၂ လမ်း'],
];
let sx=96;
stats.forEach(([v,l])=>{
  T(v, EN6, 29, sx, SY+62, INK);
  T(l, MM4, 11.5, sx, SY+90, MUTED);
  sx += 320;
});
svg += `<line x1="0" y1="${SY+134}" x2="${W}" y2="${SY+134}" stroke="${RULE}"/>`;

// ---------------- daily lesson ----------------
let y = SY + 200;
T('နေ့တိုင်း ထပ်တူ မဟုတ်', MM4, 12, 96, y, JADE);
fits('ဒီနေ့ သင်ခန်းစာ', SER6, 34, 700, 'sec1');
T('ဒီနေ့ သင်ခန်းစာ', SER6, 34, 96, y+42, INK);
T('每日一课', CN7, 13, 1236, y+14, SEAL);
T('သင်ခန်းစာ တစ်ခု၊ စကားလုံး သုံးလုံး၊ ဝါကျ တစ်ကြောင်း။ ဖေ့စ်ဘွတ်ခ်မှာ တင်ထားတာ တွေ စုစည်းပြထားပါတယ်။', MM4, 12.5, 96, y+72, BODY);

y += 118;
svg += `<image x="96" y="${y}" width="420" height="330" preserveAspectRatio="xMidYMid slice" href="data:image/png;base64,${b64(PH[1])}"/>`;

const rows=[
  ['01','အသံထွက်','zh နဲ့ z၊ ch နဲ့ c — ဘယ်လို ကွာသလဲ','ဗီဒီယို · ၂ မိနစ်'],
  ['02','စကားလုံး','နေ့စဉ်သုံး စကားလုံး ၁၀ လုံး၊ ပုံနဲ့ တွဲပြီး','ပုံ ၁၀ ပုံ'],
  ['03','ဝါကျ','"ဒါက ဘယ်လောက်လဲ" ကို တရုတ်လို မေးနည်း','အသံ · ၁ မိနစ်'],
];
let ly = y;
rows.forEach(([n,head,desc,tag],i)=>{
  T(n, EN6, 18, 560, ly+34, SEAL);
  T(head, MM7, 19, 600, ly+34, INK);
  fits(desc, MM4, 12.5, 540, 'lesson-'+i);
  T(desc, MM4, 12.5, 600, ly+62, BODY);
  T(tag, MM4, 11, 600, ly+84, MUTED);
  svg += `<line x1="560" y1="${ly+108}" x2="1344" y2="${ly+108}" stroke="${RULE}"/>`;
  ly += 110;
});

// ---------------- who it is for ----------------
y = ly + 76;
T('ဘယ်သူတွေ အတွက်လဲ', SER6, 30, 96, y, INK);
fits('ဘယ်သူတွေ အတွက်လဲ', SER6, 30, 800, 'sec2');
y += 28;
svg += `<line x1="96" y1="${y}" x2="1344" y2="${y}" stroke="${RULE}"/>`;
const groups=[
  ['ကျောင်းသား','တက္ကသိုလ်ဝင်တန်း၊ ပညာသင်ဆု အတွက် အခြေခံ ခိုင်ဖို့'],
  ['အလုပ်လုပ်နေသူ','ညနေ အတန်း၊ ဒါမှမဟုတ် ဖုန်းကနေ လေ့ကျင့်'],
  ['စီးပွားရေး','တရုတ် ဖောက်သည်နဲ့ ကိုယ်တိုင် ဆက်ဆံနိုင်ဖို့'],
];
let gx=96;
groups.forEach(([h,d],i)=>{
  T(h, MM7, 16, gx, y+44, JADE);
  wrap(d, MM4, 12.5, 360).forEach((l,li)=> T(l, MM4, 12.5, gx, y+72+li*21, BODY));
  if(i<2) svg += `<line x1="${gx+392}" y1="${y+20}" x2="${gx+392}" y2="${y+120}" stroke="${RULE}"/>`;
  gx += 416;
});

// ---------------- classroom band ----------------
y += 178;
svg += `<image x="96" y="${y}" width="1248" height="340" preserveAspectRatio="xMidYMid slice" href="data:image/png;base64,${b64(PH[2])}"/>`;
svg += `<rect x="96" y="${y+340}" width="1248" height="46" fill="${BAND}"/>`;
T('68B၊ ၁၁၁ × ၁၁၂ လမ်း၊ မန္တလေး — စာသင်ခန်း တိုက်ရိုက်', MM4, 12, 120, y+370, BODY);
T('အတန်း လာကြည့်ချင်ရင် ကြိုတင် ပြောပေးပါ', MM4, 11.5, 1100, y+370, MUTED);

// ---------------- how to start ----------------
y += 480;
T('စပြီး ဘယ်လို စမလဲ', SER6, 30, 96, y, INK);
y += 46;
const steps=[
  ['Viber မှာ စာပို့ပါ','ဘယ်အဆင့် ရှိပြီလဲ၊ ဘာလိုချင်လဲ ပြောပါ'],
  ['အဆင့် စစ်ပါ','အခမဲ့။ ဘယ်အတန်း ဝင်သင့်လဲ ဆရာမ က ပြောပါမယ်'],
  ['စာသင် စမယ်','ဈေးနှုန်းနဲ့ အချိန်ကို တိုက်ရိုက် ညှိပါ'],
];
let cx2=96;
steps.forEach(([h,d],i)=>{
  T('0'+(i+1), EN6, 12, cx2, y, SEAL);
  T(h, MM7, 15, cx2, y+30, INK);
  wrap(d, MM4, 12.5, 340).forEach((l,li)=> T(l, MM4, 12.5, cx2, y+56+li*21, BODY));
  if(i<2) svg += `<line x1="${cx2+388}" y1="${y-12}" x2="${cx2+388}" y2="${y+96}" stroke="${RULE}"/>`;
  cx2 += 416;
});

// ---------------- closing ----------------
y += 132;
svg += `<rect x="96" y="${y}" width="1248" height="150" fill="${DEEP}"/>`;
T('အဆင်ပြေရင် Viber မှာ မေးကြည့်ပါ', MM7, 23, 132, y+56, '#ffffff');
T('အတန်း အချက်အလက်၊ ဈေးနှုန်း၊ အချိန်ဇယား — တိုက်ရိုက် ပြောပေးပါမယ်', MM4, 13, 132, y+88, '#cfe0d6');
T('၀၉ ၉၅ ၂၅ ၄၈ ၁၃၁', MM7, 17, 132, y+124, '#b9d9c7');
T('သင်တန်း အပ်ရန် Viber', MM4, 10.5, 340, y+126, '#8fb3a0');
T('chelauthor@gmail.com', EN4, 12.5, 508, y+123, '#cfe0d6');

// ---------------- footer ----------------
const FY = H-158;
svg += `<rect x="0" y="${FY}" width="${W}" height="158" fill="${BAND}"/><line x1="0" y1="${FY}" x2="${W}" y2="${FY}" stroke="${RULE}"/>`;
T('CHEL Chinese Class', SER6, 15, 96, FY+40, INK);
T('68B၊ ၁၁၁ × ၁၁၂ လမ်း၊ မန္တလေး', MM4, 12, 96, FY+66, BODY);
T('၀၉ ၇၉၉ ၂၈၀ ၄၈၅', MM4, 12.5, 96, FY+92, JADE);
T('chelauthor@gmail.com', EN4, 11.5, 96, FY+114, BODY);
T('TikTok  @chelchineseclass2023', EN4, 11.5, 96, FY+134, MUTED);
T('Design concept, not a live site.', EN4, 11, 1054, FY+66, MUTED);
T('Photographs are illustrative, not Chel classrooms.', EN4, 11, 1054, FY+84, MUTED);
T('Fees and class schedule to be confirmed by Chel Chinese Class.', EN4, 11, 1054, FY+102, MUTED);

svg += '</svg>';
const buf = Buffer.from(svg);
await sharp(buf).jpeg({quality:93}).toFile('chel-concept.jpg');
await sharp(buf,{density:144}).png({compressionLevel:9}).toFile('chel-concept-2x.png');
console.log('closing bottom=', y+150, ' footer top=', FY, ' H=', H);
