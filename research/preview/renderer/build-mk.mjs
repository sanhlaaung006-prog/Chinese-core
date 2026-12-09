import sharp from 'sharp';
import { initHB, line, shapeText, richText } from './shaper.mjs';

const F='/tmp';
const SER=`${F}/f-nr500.ttf`, SERI=`${F}/f-nr500i.ttf`, SER6=`${F}/f-nr600.ttf`;
const EN4=`${F}/fonts-inter400.ttf`, EN5=`${F}/fonts-inter500.ttf`, EN6=`${F}/fonts-inter600.ttf`;
const MM4=`${F}/fonts-padauk400.ttf`, MM7=`${F}/fonts-padauk700.ttf`;
const CN4=`${F}/fonts-noto-sans-sc-sc-400-normal.ttf`, CN7=`${F}/fonts-noto-sans-sc-sc-700-normal.ttf`;

const W=1440, H=2480;
// Warm. Deep brown, terracotta and gold leaf instead of the previous cool sage.
const CREAM='#fdf6ec', CARD='#fffbf4', INK='#2a1c14', BODY='#5c4a3d',
      RULE='#e8d8c4', GOLD='#b07d34', CLAY='#a8543a', PLUM='#5c2f28',
      MUTED='#9b8877', BAND='#f6e8d5';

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
const wrap=(text,f,size,maxW)=>{const w=text.split(' ');const out=[];let c='';for(const x of w){const t=c?c+' '+x:x;if(measure(t,f,size)>maxW&&c){out.push(c);c=x}else c=t}if(c)out.push(c);return out;};

// photos, pre-rounded so the SVG stays simple
const PH = await Promise.all([
  sharp('assets/mk-shop.jpg').resize(660,430,{fit:'cover',position:'centre'}).png().toBuffer(),
  sharp('assets/mk-bangle.jpg').resize(300,220,{fit:'cover'}).png().toBuffer(),
  sharp('assets/mk-pendant.jpg').resize(300,220,{fit:'cover'}).png().toBuffer(),
  sharp('assets/mk-ring.jpg').resize(300,220,{fit:'cover'}).png().toBuffer(),
]);
const b64 = b => b.toString('base64');

// ---------------- top bar ----------------
svg += `<rect x="0" y="0" width="${W}" height="92" fill="${CARD}"/><line x1="0" y1="92" x2="${W}" y2="92" stroke="${RULE}"/>`;
T('MK', SER6, 26, 96, 58, PLUM);
T('MYANMAR', EN6, 11.5, 146, 47, INK);
T('ကျောက်စိမ်း ရတနာဆိုင်', MM4, 9, 146, 63, GOLD);
T('ပစ္စည်းများ', MM4, 12, 782, 57, BODY);
T('ဆိုင်အကြောင်း', MM4, 12, 906, 57, BODY);
T('တရုတ်မှ ဝယ်သူများ', MM4, 12, 1046, 57, BODY);
T('ဆက်သွယ်ရန်', MM4, 12, 1206, 57, BODY);
svg += `<rect x="1290" y="33" width="118" height="30" rx="4" fill="${PLUM}"/>`;
T('Viber မှ ဆက်သွယ်', MM4, 10.5, 1302, 53, '#ffffff');

// ---------------- hero: photo left, words right ----------------
// warm photo, full bleed to the left edge
svg += `<image x="0" y="92" width="620" height="430" preserveAspectRatio="xMidYMid slice" href="data:image/png;base64,${b64(PH[0])}"/>`;
svg += `<rect x="0" y="92" width="620" height="430" fill="none"/>`;

const RX = 682;
T('ရတနာပုံ စူပါစင်တာ · ဒုတိယထပ် · B-130', MM4, 12.5, RX, 152, GOLD);
T('ကျောက်စိမ်းစစ်စစ်၊', MM7, 42, RX, 216, INK);
T('လက်နဲ့ ရွေးပြီး ရောင်းပါတယ်', MM7, 29, RX, 266, INK);
T('မန္တလေး ကျောက်စိမ်းဆိုင်လေးပါ။ ပစ္စည်းတစ်ခုချင်းကို ကိုယ်တိုင် လက်နဲ့', MM4, 14, RX, 312, BODY);
T('ကိုင်ကြည့်ပြီး ရွေးထားပါတယ်။ ပုံထဲမှာ မြင်တာနဲ့ တကယ်ရမယ့် ပစ္စည်း', MM4, 14, RX, 338, BODY);
T('အတူတူပါပဲ။ ဟိုဟာ ဒီဟာ လဲလို့ မရပါဘူး။', MM4, 14, RX, 364, BODY);

// trust chips, Burmese first
const chips=[['၁၃၆,၆၈၆','ဖေ့စ်ဘွတ်ခ် လိုက်သူ'],['B-130','ရတနာပုံ ဒုတိယထပ်'],['အမြဲဖွင့်','မေားဖွင့်ချိန်']];
let cx0 = RX;
chips.forEach(([big,small])=>{
  T(big, SER, 19, cx0, 424, PLUM);
  T(small, MM4, 10.5, cx0, 444, MUTED);
  cx0 += 200;
});
svg += `<rect x="${RX}" y="472" width="150" height="34" rx="4" fill="${CLAY}"/>`;
T('ဈေးနှုန်း မေးပါ', MM4, 12.5, RX+26, 495, '#ffffff');

// ---------------- section: ဘာတွေ ရှိလဲ ----------------
let y = 596;
T('ဘာတွေ ရောင်းပါသလဲ', MM7, 32, 96, y, INK);
T('ပစ္စည်း အမျိုးအစား', MM4, 14, 96, y+32, GOLD);
T('အားလုံးကို ဆိုင်မှာ လက်နဲ့ ကိုင်ပြီး ကြည့်နိုင်ပါတယ်', MM4, 13.5, 96, y+58, BODY);

y += 92;
const items=[
  ['လက်ကောက်','Bangle', PH[1], 'လက်တိုင်း တိုင်းပြီး ဝတ်လို့ရမယ့် အရွယ်ကို ပြောပေးပါတယ်'],
  ['ဆွဲကြိုး','Pendant', PH[2], 'ကျောက်စိမ်းသားနဲ့ ရွှေချိတ်ကို ခွဲပြီး ရှင်းပြပါတယ်'],
  ['လက်စွပ်','Ring', PH[3], 'အရွယ်အစား မှန်အောင် ဖုန်းနဲ့ တိုင်းတာ ပြောနိုင်ပါတယ်'],
];
let ix = 96;
items.forEach(([mm,en,img,note],i)=>{
  svg += `<rect x="${ix}" y="${y}" width="386" height="392" fill="${CARD}" stroke="${RULE}"/>`;
  svg += `<image x="${ix+1}" y="${y+1}" width="384" height="248" preserveAspectRatio="xMidYMid slice" href="data:image/png;base64,${b64(img)}"/>`;
  T(mm, MM7, 27, ix+24, y+296, INK);
  T(en, EN5, 11.5, ix+24, y+318, GOLD);
  wrap(note, MM4, 13, 330).forEach((l,li)=> T(l, MM4, 13, ix+24, y+346+li*21, BODY));
  T('ဈေးနှုန်း မေးပါ', MM4, 12.5, ix+24, y+380, MUTED);
  ix += 418;
});

// ---------------- persuasion band ----------------
y += 452;
svg += `<rect x="0" y="${y}" width="${W}" height="196" fill="${BAND}"/>`;
T('ဒီဆိုင်မှာ ဝယ်ရတာ ဘာကြောင့် စိတ်ချရသလဲ', MM7, 26, 96, y+56, INK);
const why=[
  ['၁. ပုံတိုင်း ကိုယ်တိုင် ရိုက်တယ်','ဖေ့စ်ဘွတ်ခ်မှာ တင်တဲ့ ပုံတွေက ဆိုင်ထဲက ပစ္စည်း တကယ် ရိုက်ထားတာပါ'],
  ['၂. တိုင်းတာချက် အတိအကျ','အလေးချိန်၊ အရွယ်အစား၊ အရောင် — ဖုန်းနဲ့ မေးပြီး ချက်ချင်း ပြောနိုင်ပါတယ်'],
  ['၃. ရှင်းရှင်းလင်းလင်း','ဈေးနှုန်းနဲ့ ပို့ဆောင်ရေးကို ကြိုပြီး ရှင်းပြပါတယ်။ နောက်မှ ထပ်တိုးတာ မရှိပါဘူး'],
];
let wx = 96;
why.forEach(([h,d])=>{
  T(h, MM7, 14, wx, y+106, PLUM);
  wrap(d, MM4, 12, 350).forEach((l,li)=> T(l, MM4, 12, wx, y+134+li*19, BODY));
  wx += 400;
});

// ---------------- for buyers from China ----------------
y += 260;
T('တရုတ်မှ ဝယ်ယူသူများအတွက်', MM7, 30, 96, y, INK);
T('中文买家', CN4, 15, 96, y+28, GOLD);
T('ဘာသာစကား မတူလည်း စိတ်အေးအေးနဲ့ ဝယ်နိုင်ပါတယ်', MM4, 13, 96, y+54, BODY);

y += 92;
const cn=[
  ['ပုံနဲ့ တိုင်းတာချက်','一物一拍','ပစ္စည်းတစ်ခုကို ပုံတစ်စုံတည်း။ မြင်တဲ့ အတိုင်း ရပါမယ်'],
  ['တရုတ်လို ရှင်းလင်းချက်','中文说明','အရောင်၊ အသား၊ အရွယ်အစားကို တရုတ်လို ရေးပြထားပါတယ်'],
  ['ဆက်သွယ်ရ လွယ်','微信 · Viber','WeChat ဒါမှမဟုတ် Viber နဲ့ တိုက်ရိုက် ဆက်သွယ်နိုင်ပါတယ်'],
];
let nx = 96;
cn.forEach(([mm,c,desc])=>{
  svg += `<rect x="${nx}" y="${y}" width="386" height="196" fill="${CARD}" stroke="${RULE}"/>`;
  T(mm, MM7, 15, nx+24, y+44, INK);
  T(c, CN7, 13, nx+24, y+66, GOLD);
  wrap(desc, MM4, 12, 330).forEach((l,li)=> T(l, MM4, 12, nx+24, y+98+li*19, BODY));
  nx += 418;
});

// ---------------- how to buy ----------------
y += 268;
T('ဝယ်ယူပုံ လွယ်လွယ်လေး', MM7, 30, 96, y, INK);
T('သုံးဆင့် ပဲ ရှိပါတယ်', MM4, 14, 96, y+30, GOLD);
y += 56;
svg += `<line x1="96" y1="${y}" x2="1344" y2="${y}" stroke="${INK}" stroke-width="1.5"/>`;
const C=[96,190,700,1120];
T('အဆင့်',MM4,12,C[0],y+26,MUTED);
T('ဘာလုပ်ရမလဲ',MM4,12,C[1],y+26,MUTED);
T('ဘယ်လောက် ကြာလဲ',MM4,12,C[2],y+26,MUTED);
T('ကုန်ကျစရိတ်',MM4,12,C[3],y+26,MUTED);
svg += `<line x1="96" y1="${y+44}" x2="1344" y2="${y+44}" stroke="${RULE}"/>`;
const steps=[
  ['၁','Viber မှာ ကြိုက်တဲ့ ပစ္စည်းရဲ့ ပုံကို ပို့ပါ','တစ်ရက်အတွင်း','အခမဲ့'],
  ['၂','အလေးချိန်၊ အရွယ်အစားနဲ့ ဈေးကို ဆိုင်က ပြန်ပြောပါမယ်','တစ်ရက်အတွင်း','အခမဲ့'],
  ['၃','မန္တလေးမှာ လာယူနိုင်၊ ဒါမှမဟုတ် ပို့ဆောင်ပေးပါတယ်','တစ်ရက်ကနေ သုံးရက်','ပစ္စည်းအလိုက်'],
];
let ry=y+84;
steps.forEach((r,i)=>{
  T(r[0], MM7, 18, C[0], ry, CLAY);
  T(r[1], MM4, 13, C[1], ry, INK);
  T(r[2], MM4, 12.5, C[2], ry, BODY);
  T(r[3], MM4, 12.5, C[3], ry, i===2?MUTED:GOLD);
  svg += `<line x1="96" y1="${ry+28}" x2="1344" y2="${ry+28}" stroke="${RULE}"/>`;
  ry += 62;
});

// ---------------- closing invitation ----------------
y = ry + 44;
svg += `<rect x="96" y="${y}" width="1248" height="150" fill="${PLUM}"/>`;
T('ဖုန်းနဲ့ ဆွေးနွေးကြည့်ရအောင်', MM7, 24, 132, y+58, '#ffffff');
T('၁၀ မိနစ် လောက်ပဲ ကြာပါမယ်။ ဒီဇိုင်းကို ကြည့်ပြီး ကြိုက် မကြိုက် ဖုန်းမှာ ပြောပေးပါ', MM4, 13, 132, y+90, '#f0dcc4');
T('၀၉ ၇၇၇ ၃၉၈ ၅၄၉', MM7, 17, 132, y+124, '#f3c98b');
T('ကိုမင်ခန့်', MM4, 11.5, 396, y+124, '#c9a98a');

// ---------------- footer ----------------
const FY = H-150;
svg += `<rect x="0" y="${FY}" width="${W}" height="150" fill="${BAND}"/><line x1="0" y1="${FY}" x2="${W}" y2="${FY}" stroke="${RULE}"/>`;
T('MK ကျောက်စိမ်း ရတနာဆိုင်', MM7, 14, 96, FY+38, INK);
T('ရတနာပုံ စူပါစင်တာ ဒုတိယထပ်၊ ဆိုင်အမှတ် B-130၊ ၇၈ လမ်းနဲ့ ၃၄ လမ်းထောင့်၊ မန္တလေး', MM4, 12, 96, FY+62, BODY);
T('၀၉ ၇၇၇ ၃၉၈ ၅၄၉', MM4, 12.5, 96, FY+88, CLAY);
T('kmin66149@gmail.com', EN4, 11.5, 96, FY+108, BODY);
T('TikTok  mk.myanmarjade.offical', EN4, 11.5, 96, FY+128, MUTED);
T('Design concept, not a live site.', EN4, 11, 1074, FY+62, MUTED);
T('Photographs are illustrative, not MK stock.', EN4, 11, 1074, FY+80, MUTED);

svg += '</svg>';
const buf = Buffer.from(svg);
await sharp(buf).jpeg({quality:93}).toFile('mk-concept.jpg');
await sharp(buf,{density:144}).png({compressionLevel:9}).toFile('mk-concept-2x.png');
console.log('OK closing bottom=',y+150,' footer top=',FY);
