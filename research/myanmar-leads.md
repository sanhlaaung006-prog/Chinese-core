# Myanmar Digital Services — Real Business Lead Research

**Prepared:** December 2026 · **Region focus:** Mandalay + Yangon · **Language:** English

## Why this list exists

You build websites and digital products. This document identifies **real, named businesses in
Myanmar that have an active online presence but no functional website** — meaning they already
spend money and effort on digital marketing, and are one step from being a paying web client.

### The core thesis (validated, not assumed)

The gap in Myanmar is **not** "businesses aren't online." It is: **businesses are online, but only
on Facebook.** Every lead below was found with a *working, active Facebook page* and a follower
count. Almost none have a domain.

Evidence found during research:

- **CSK Chinese Language Centre (Mandalay)** has **119,891 Facebook likes**. Its listing on the
  MyanmarYP business directory lists its "Website address" as
  `www.facebook.com/CskChineseLanguageCentre/` — i.e. the directory asked for a website and the
  school gave its Facebook URL. They have a TikTok but no domain. **This is the single clearest
  illustration of the market gap in this document.**
- Only **37% of Myanmar's ~280 registered marketing agencies** have their own website
  ([marketingmyanmar.com](https://marketingmyanmar.com/how-myanmar-businesses-can-get-more-traffic-from-google/)).
  If the *agencies* mostly lack websites, their clients certainly do.
- **Google Business Profile** is described as "the single highest-leverage action for local search
  visibility — and it is completely free." Most businesses here have not even claimed that.
- Facebook is restricted in Myanmar and typically reached via VPN, with reach **down 29.5% YoY**
  in 2025 ([marketingmyanmar.com](https://marketingmyanmar.com/starting-an-online-business-in-myanmar-2026-complete-marketing-setup-guide/)).
  Businesses are actively looking for a channel they own. That is your opening argument.

### Market size context

| Metric | Value | Source |
|---|---|---|
| Internet users | 39.8M (72.5% penetration), Oct 2025 | DataReportal Digital 2026 |
| Social media identities | 21.0M (52.6% of internet users) | DataReportal Digital 2026 |
| SMEs as share of all businesses | **>98%** | Verified Market Research |
| SME share of ICT spend | 62.1–62.9% | Mordor Intelligence / VMR |
| Median mobile download speed | 5.09 Mbps (Jan 2025, down 78% YoY) | Ookla via DataReportal |

**Two hard design constraints that come straight out of this data:**

1. **Mobile-first, and light.** Mobile traffic is ~80% of usage and median mobile speed fell to
   ~5 Mbps. A heavy template site will lose you the client's customers. A fast, static, sub-1MB
   site is a *sellable feature*, not a technical detail.
2. **The site is not the conversion point — Messenger/Viber is.** Customers here message to buy;
   they do not use "add to cart." Build sites whose primary CTA is "Message us on Messenger" /
   "Call on Viber" / "Order on Telegram", with the website doing the *credibility and discovery*
   work. This was confirmed directly by a Yangon e-commerce owner.

---

## Pricing reality (so you price like a local, not a tourist)

Do not quote USD 3,000 to a Mandalay cake shop. Benchmarks from live Myanmar agencies:

| Provider | Offer | Price (MMK) |
|---|---|---|
| Tha Khin Web Service | Simple 7-page site, .com + SSL | **400,000** |
| Tha Khin Web Service | Advanced 7-page site | 800,000 |
| Tha Khin Web Service | Premium | 1,050,000 |
| Myanmar Web Designer (MWD) | Entry packages | from **890,000** |
| Market guide (marketingmyanmar.com) | 5–10 page company site | 2,500,000 – 5,000,000 |
| Market guide | Landing page (template) | 1,000,000 – 2,000,000 |
| Market guide | E-commerce | 5,000,000 – 10,000,000+ |
| Market guide | Social retainer, freelancer tier | 500,000 – 900,000 / month |

**Recommended positioning (revised for a starter):** a three-step ladder, so a business that has
never had a website can say yes to the first rung.

| Package | MMK | Contents |
|---|---|---|
| Starter | **500,000** | 3–4 sections, one page, Viber CTA, mobile-tested, `.com` included |
| Standard | **750,000** | 5–7 sections, bilingual, gallery, programme or price table |
| Full | **1,000,000–1,500,000** | catalogue or multi-campus structure, Chinese-language set |

Charge **50% upfront** — the standard local payment structure. Add **150,000–300,000 MMK/year**
care. Note the benchmark directly above: Tha Khin sells a simple 7-page site at 400,000, so 500,000
is competitive rather than cheap, and the design work here is stronger than a template.


### Hosting and domain, decided

**Use `.com`, never `.com.mm`, for these clients.** `.com.mm` costs $99–133/year against ~$12 for a
`.com`, requires a Myanmar company registration certificate, and — the wall — Myanmar regulation
requires it to resolve through **local Myanmar nameservers**, so it cannot simply be pointed at
Cloudflare the way a `.com` can. Full detail and the free-database stack are in
`operations/hosting-playbook.md`.

> **Quote in MMK.** MMK was ~4,520/USD with ~25% annual inflation. Include a clause allowing
> quarterly fee review pegged to USD or CPI on any retainer of 6+ months.

---

## Tier A — Best-fit leads (China-linked, language, high follower counts, no website)

These are the highest-value prospects *for you specifically*, because the repo you are working in
is a **Chinese-learning app**. You have a genuine product angle for this entire segment: you can
offer a language school not just a website but a **branded HSK practice app** — exactly the
`index.html` dashboard, white-labelled with their logo and their course content. No other agency
in Mandalay can offer that.

### Chinese language centres (Mandalay) — the bullseye

| Business | Followers | Location / Contact | Website? | Angle |
|---|---|---|---|---|
| **CSK Chinese Language Centre** | **119,891 likes** | Yay Ni Canal St, bet. 39th A & 40th St / 72nd–73rd St, Mahar Aung Myay, Mandalay · +95 9 778 882114 · chinesecsk@gmail.com · TikTok @cskchinesecentre · since 2003 | **NONE** (directory lists Facebook as its website) | Flagship target. 119K followers, 92% recommend (324 reviews), zero web presence. Pitch: site + HSK app + enrolment form. |
| **Chel Chinese Class** | 24,217 followers | **68B**, 111×112, Mandalay · +95 9 799 280485 · **enrolment Viber/Telegram 09952548131** · chelauthor@gmail.com | **NONE** | 100% recommend (17 reviews). Training centre for Chinese speaking skills and HSK. Constant lesson-style posts — they already make content, they have nowhere to keep it. |
| **Sandar Chinese Language Center** (Mandalay) | 24,233 likes / 30K followers | 69 Street, bet. 41 & 42, Mandalay · +95 9 40701 9944 · sandarchinese150@gmail.com · TikTok @sandarchineseschool | **NONE** | 100% recommend (14 reviews). Teaching Chinese for university students and adults. Sells a **6 Months Job Package, Basic to HSK 4, certificate on completion**; also Regular Class (HSK-based) and Young Learner Class ages 6–13. Money lead: a career package, not a hobby course. **Posts also reference a Yangon campus — unverified, no address found.** |
| **Sandar Chinese Language Center** (Lashio) | 41,088 likes / 46K followers | Block 12, Thanlwan Street, Lashiogyi · +95 9 40701 9933 · sandarlaminlay150@gmail.com | **NONE** | 98% recommend (49 reviews). **A separate page and a separate business** from the Mandalay centre — different phone, different inbox, different Lashiogyi address. Do not merge the two leads. |
| **PCLC Chinese Language Centre** | 130 followers | Mandalay · +95 9 970 633119 · Telegram @pclc03 | **NONE** | Small/new. Lower budget, but fast yes and good portfolio filler. |
| **Goal Chinese Language Center** | 3,745 likes / 4.1K followers | Mandalay · +95 9 40142 0240 | **NONE** | Mid-size, active. |
| **Shwe Pyi Thit Agricultural Machinery** | 46,810 likes / 55K followers | 69(A) St, bet. 132nd & 133rd, Satmhu(1), Mandalay · +95 9 44272 1002 | **NONE** | (Not a language school — see Tier B. Listed here only as a scale comparison.) |

**Also in the Kyaung directory (underexplored, worth manual qualification):** CLDC Chinese Language
Centre Branch-2, KMP Chinese Language Centre, Bpmf Chinese Language Centre, MTM Chinese School
Agency, Intelligent Chinese Language Center, YS Chinese Language Center, MMK Chinese Language
Centre, Joy Chinese Language Centre, Yan Yan English & Chinese Education Centre, Ischool Chinese
Language Centre, Learn Chinese With Teacher Sandar, 银河线上课堂, ZQY Chinese Language Online Class,
AYE Chinese Language Class. Source: `kyaung.bib-mm.com/course/list` — a searchable directory of
Myanmar tuition centres, an excellent scraping target.

### Study-in-China / scholarship agencies

| Business | Signal | Contact | Website? | Angle |
|---|---|---|---|---|
| **GESC (Golden Education Sharing Center)**, Yangon | **10,000 students** in 2025 (up from 3,000 in 2023), ~90 teachers, 6 Yangon townships, partners with **500+ factories** | Yangon (Hlaingthaya) | none found | Explosive growth, 500 B2B partners, no owned channel. Pitch: B2B corporate-training portal + student enrolment system. |
| **Bowen Chinese School**, Yangon | ~1,400 students, 4 branches (Yangon + Nay Pyi Taw), 100+ teachers | Yangon | none found | Multi-branch, so it needs a branch locator and online enrolment. |
| **Le Hua International Education Center** | First org permitted to run HSK at Yangon University (June 2025, 200 candidates) | Yangon | none found | News-worthy credibility, no site to capitalise on it. |
| **CSCA Myanmar** | 670+ students guided, office in Yangon, phone +95 9 786482236, cscamyanmar@gmail.com | Yangon | **HAS** cscamyanmar.com | **Reverse lead** — already bought a site. Target for *upgrades*: student portal, application tracker, CRM. |

**Demand proof for this segment** (use this in the pitch): China-language demand in Myanmar is
growing **~23% per year** (Myanmar Ministry of Education, 2024). Factory workers can earn **2–3×
their previous salary** after learning Chinese, per a GESC teacher quoted by Xinhua (Dec 2025).
GESC alone grew from 3,000 to 7,000 to 10,000 students in two years. This is a segment with **money,
urgency, and growth** — the three things you want in a client.

---

## Tier B — Mandalay & Upper Myanmar (local, high-volume, low competition)

These are Mandalay-based businesses with meaningful Facebook followings. Local presence matters:
you can meet them in person, which closes deals in Myanmar far better than cold email.

### Retail, automotive & trade

| Business | Followers | Contact | Website? | Angle |
|---|---|---|---|---|
| **Tokyo Car Showroom** | 125,358 likes | 116 St, bet. 67th & 68th, Mandalay · +95 9 950 100700 · tokyoautomm@gmail.com | tokyoautomyanmar.com exists (needs audit) | 94% recommend (80 reviews). Car inventory is the perfect CMS use case — filterable stock listing. |
| **ကျော်ကြား Car ShowRoom** | 69,867 likes | Mandalay · +95 9 777 777765 · Kaunglinnsatt768mdy@gmail.com | **NONE** | 70K followers, posting cars daily, no searchable stock. Highest-value retail lead in Mandalay. |
| **JAZZ AUTO Car Showroom** | 28,250 likes | 62-34-35, Mandalay · +95 9 210 0034 · jazzautomandalay@gmail.com · TG @jazzauto623435 | **NONE** | Already runs Telegram + TikTok. Digitally literate buyer — short sales cycle. |
| **MK Myanmar – Jade & Jewellery** | **136,686 likes / 140K followers** | Yadanar Mall 2nd fl, No. B-130, 78th & 34th St, Mandalay · +95 9 777 398549 | **NONE** | Biggest jade retailer found. Sells to Chinese buyers, so it wants a **Chinese-language catalogue site**. Huge fit. |
| **Myat Yadanar San Gold & Jewellery** | 107,949 likes / 108K followers | 34th St, 71×72, Mandalay · +95 9 982 969414 | **NONE** | Gold pricing changes daily, so a live gold-rate widget + catalogue is a killer feature. |
| **Golden JL Gems Shop** | 18,624 likes / 45K followers | Yadanarpon Super Center 2nd fl, Mandalay · +95 9 979 526070 · Jinlingems@gmail.com | **NONE** | Jade. Cross-border Chinese buyers. |
| **Shwe Pyi Thit Agricultural Machinery** | 46,810 likes / 55K followers | 69(A) St, bet. 132nd & 133rd, Satmhu(1), Mandalay · +95 9 44272 1002 | **NONE** | Distributes nationwide. Needs dealer locator + product spec pages (Burmese + Chinese). |
| **CHITA Agricultural Implements** | 5,458 likes | Mandalay · +95 9 200 3437 · chita.implements@gmail.com | **NONE** | Manufacturer. Product specs + warranty registration. |
| **I V A L O N Garment Factory** | 14,270 likes | Mandalay | **NONE** | Export-oriented, so it needs an English B2B capability page for foreign buyers. |
| **C2 Printing & Packaging** | 20,876 likes / 21K followers | 86th St, bet. 36th & 37th, Mandalay · +95 9 983 455550 | **NONE** | Quote-request form + portfolio gallery. |
| **Bag box packaging Design Mandalay** | 13,524 likes / 14K followers | Mandalay · +95 9 777 904787 | **NONE** | Same play as above. |

### Food & beverage (Mandalay)

| Business | Followers | Contact | Website? | Angle |
|---|---|---|---|---|
| **MyFarm Restaurant** | 22,485 followers, **92% recommend from 1,090 reviews** | 35th St, near circular road, Mandalay · +95 9 44600 5507 | **NONE** | 1,090 reviews is exceptional — huge offline reputation, zero owned web presence. Menu + reservation + Google Maps. |
| **Golden Duck Mandalay** | 25,080 likes | 80th & 16th St corner, Mandalay · +95 9 255 944 959 · marketing@goldenduckmm.com | goldenduckmm.com exists (needs audit) | **Note the `marketing@` email** — they have a marketing function and a domain. Prime *redesign/upgrade* lead. |
| **77 Cakes Mandalay** | 41,435 likes / 41K followers | 73rd St, bet. 34th & 35th, Mandalay · +95 9 779 797708 · 77cakesmdy@gmail.com | **NONE** | 41K followers, cake ordering by DM. **Occasion-reminder + order form** is a direct revenue pitch. |
| **Goldenfly Cake & Bake** | 28,139 likes / 36K followers | 78/103, Hnin Si St, Mandalay · +95 9 769 000096 | **NONE** | 96% recommend (26 reviews). Sells via Viber/Telegram — needs a shared product catalogue. |
| **Enjoy Bakery** | 8,452 likes / 9.2K followers | 36th St & 89th St corner, Maha Aung Myay, Mandalay · +95 9 977 098601 | **NONE** | Birthday cake service. |
| **ရွှေပြည့်လျှံ မုန့်တိုက် (Shwe Pyae Shan)** | 17,102 followers | 90th St, bet. 25th & 26th, Mandalay · +95 9 882 257770 · shwepyaeshan.bakery@gmail.com | **NONE** | **Wholesale** bakery — needs a B2B order portal, not a pretty site. Higher ticket. |
| **Mandalay Restaurant (MDY Branch)** | 4,128 likes | 36th St bet. 77th & 78th, Mandalay · +95 9 200 3990 | **NONE** | Chinese + Thai. Menu site. |
| **ပခုက္ကူ မြန်မာထမင်းဆိုင်** | 5,037 followers | 33rd St, 85×86, Mandalay · +95 9 40255 5252 | **NONE** | Local Burmese. Note: **actively hiring** (10 waiters), a growing business. |

### Construction, interiors & property (Mandalay)

| Business | Followers | Contact | Website? | Angle |
|---|---|---|---|---|
| **YOO HTET Design & Construction Co., Ltd** | 8,190 likes / 8.8K | 62nd St, bet. 112th & 112(A), Chan Mya Thar Zi, Mandalay · +95 9 966 651744 | **NONE** (has YouTube + TikTok) | Already a video producer, so embed its project videos. |
| **PI Construction & Decoration** | 4,648 likes / 5.1K | Myo Oo St(5), Patheingyi, Mandalay · +95 9 797 778842 | piconstruction.net (needs audit) | Has a domain — upgrade lead. |
| **Zaw G Design & Construction** | 5,365 likes / 9.6K | 61st St bet. 41st & 42nd, Mahar Aung Myay, Mandalay · +95 9 976 916333 | zawgconstruction.com (needs audit) | Two domains. Upgrade lead. |
| **Unity Construction Group** | **1 like** | 110th St bet. 51st & 52nd, Mandalay · +95 9 787 755442 | **NONE** | Tiny — skip, or use as a cheap template demo. |

### Education & healthcare (Mandalay)

| Business | Followers | Contact | Website? | Angle |
|---|---|---|---|---|
| **UNITY Private School – Mandalay** | **40,767 likes** | Corner 30th & 56th St, Chan Aye Thar San, Mandalay · 09 2036142 / 09 43167345 · info@unity.edu.mm | **HAS ONE: unity.edu.mm** | **CORRECTION.** Earlier drafts listed this as "no website". It has a full site: about, admissions, per-campus pages, Burmese and English. Four campuses (Mandalay, Kyauk Se boys' and girls', Myingyan), est. 2001, Pearson Edexcel centre 92626/92666. Do **not** pitch a first website here. If you approach at all, the angle is a rebuild or an admissions/conversion improvement, and only after auditing the existing site. |
| **Yangon International School, Mandalay** | 13,336 followers | MA-42, Ye Mon Taung Qtr, Mahar Aung Myay, Mandalay · +95 9 777 603000 · admission.mdy@yis.edu.mm | yismyanmar.com exists | Has a site — audit for speed/mobile (likely slow). |
| **Sovereign Myanmar Pre-School** | 7,569 likes / 7.9K | 67th St bet. 104th & 105th, Mandalay · +95 9 201 0211 | **NONE** | **Moved from Facebook to Telegram** (Jan 2025) — actively migrating channels. Perfect moment to sell "own your presence." |
| **First Prize Private School & First Smile Pre School** | 4,372 likes / 5.3K | 48th St × Khaing Shwe War (School II); 52×53 Aung San St (I), Mandalay · +95 9 42831 7546 | **NONE** | Two campuses, so it needs campus pages and enrolment. |
| **MISY Mandalay** | n/a | No. 23, 48th St, Chan Mya Thar Si, Mandalay | mandalay.misy.edu.mm exists | Has Cambridge-branded site. Not a lead. |
| **Duwun Specialist Clinic & Diagnostic Centre** | 45,253 likes | No. 73, 28th St bet. 73rd & 74th, Chan Aye Thar Zan, Mandalay · +95 9 988 181818 | duwunhealthcare.com exists | 45K followers, 90% recommend. Upgrade lead — add specialist booking. |
| **Mandalar Dental Center** | 3,443 followers | 33rd St bet. 68th & 69th, Mandalay · +95 9 943 080 099 | mandalarhospital.com (parent site only) | **Sub-brand with no page of its own.** Sell a dedicated dental microsite + appointment booking. |
| **Lin Latt Kyal Dental Clinic** | 11,309 likes | 63B St, 40th × 40B, Mandalay · +95 9 956 973730 · thandarmay371@gmail.com | **NONE** | Cosmetic dentist posting before/after results. Reviews: 11K followers, 1 review. Easy win. |
| **FUJIYAMA Dental Implant Clinic** | 3,516 likes / 3.6K | 75th St bet. 35th & 36th, Mandalay · +95 9 889 588805 · fujiyamadic@gmail.com | **NONE** | High-ticket implant work from a Japan-trained dentist, so a high-LTV client. |
| **Lashio MINI Dental clinic** | 1,422 likes / 1.6K | 77th St, 29×30, Mandalay · +95 9 260 040 068 | **NONE** | 13 years operating. |
| **ပြုံးပိုင်ရှင် သွားနှင့်ခံတွင်းဆေးခန်း** | 846 likes | Pyin Oo Lwin Rd, Mandalay · +95 9 798 658530 · dr.htetpaingmyint@gmail.com | **NONE** | Small clinic. Low budget. |

---

## Tier C — Yangon & national (bigger budgets, longer sales cycle)

Yangon buyers pay more but close slower and expect more polish. Approach after you have 3–5
Mandalay case studies to show.

### Language & education (Yangon)

| Business | Followers | Contact | Website? | Notes |
|---|---|---|---|---|
| **Confidence Japanese Language Centre** | 82,950 likes / **134K followers** | Myaynigone Plaza 2nd fl, Bagaya St, Sanchaung, Yangon · +95 9 45034 6166 | **NONE** | 134K followers, zero website, strong 22-review reputation. **Tier-C #1 priority.** Japanese-language, so the same product logic as your Chinese app. |
| **OsakaCity Japanese Language Center** | 64,409 likes / 94K followers | Yangon · +95 9 42112 2300 | **NONE** | 94K followers, online + in-person classes. |
| **Shizuoka Japanese Language Center** | 61,018 likes / 110K followers | No.52-B Insein Rd, Kamayut, Yangon · +95 9 252 393 107 | shizuoka-jlc.com exists | 110K followers. Has a site — audit/redesign lead. |
| **JKT Japanese Language School** | 32,507 likes / 40K followers | No.86(B) 3rd fl, Shin Saw Pu Rd, Sanchaung, Yangon · +95 9 770 411708 | jktmyanmarint.com exists | Has site — upgrade lead (class schedule + JLPT results lookup). |
| **SJLC Japanese Language Center 2** | 669 likes / 870 followers | No.76 Ayeyarwaddy St, Alone, Yangon · +95 9 40440 5005 | **NONE** | New branch (Yangon + Myeik). Low budget, quick win. |
| **Center for Academic Advising & University Preparation (CAAUP)** | 13,349 likes / 18K followers | Yangon · +95 9 799 982148 · info@myanmarstudyabroad.org | myanmarstudyabroad.org exists | Study-abroad. Site exists but dated (2021 copyright). Redesign. |
| **Expert Education and Visa Services Myanmar** | large | YGN: Red Hill Tower 6th fl, 275 Pyay Rd · MDY: Asahi Condo Rm 806, 84th St bet. 24th & 25th | experteducation.com.au (franchise) | **Note they have a Mandalay office** — commission-based franchise, decent budget. |

### Food, fitness, beauty, retail (Yangon)

| Business | Followers | Contact | Website? | Angle |
|---|---|---|---|---|
| **POWER HOUSE FITNESS CLUB** | **131,562 followers**, 1,331 reviews | No.9 Kabar Aye Pagoda Rd, Bahan, Yangon · +95 9 42694 6991 | **NONE** | Biggest gym found with no website. Membership + class booking. |
| **TheFlex** | 16,220 likes | Skysuites Condo, No.23, Yangon · +95 9 885 555107 | theflexygn.com exists | They just shipped an app feature — digitally mature. Upsell. |
| **Rainbow Nail Beauty Studio** | 19,662 likes / **41K followers** | Thiri Myaing St, Hlaing, Yangon · +95 9 766 766669 | **NONE** | 41K followers. **"#နေ့တိုင်းbookingပြည့်" — "booked out every day."** They turn away demand. Booking system is a direct revenue argument. |
| **Me Time Nail Studio** | 3,498 likes / 3.7K | Diamond Crown Condo, Bo Yar Nyunt St, Dagon, Yangon · +95 9 791 597358 | **NONE** | Premium positioning, hiring. |
| **He&She Photo Studio** | 33,970 likes / 39K | Rm 1007/5A, Yadanar Hnin Si Condo, Dagon Seikkan, Yangon · +95 9 773 799238 | **NONE** | 96% recommend (17). Wedding/graduation. Gallery + booking. |
| **Exposure Wedding Studio** | 213,526 likes | Kandaw Mingalar Garden, U Wizara Rd, Yangon · +95 9 779 000112 | exposureweddingstudio.com exists | Audit lead. |
| **His & Hers Events and Wedding Studio** | 122,033 likes / 129K | No.560 Ma Soe Yane, Mayangone, Yangon · +95 9 250 188 137 | hisandhersphotostudio.com exists | Audit lead. |
| **Wforwedding Myanmar** | 49,842 likes / 50K | 20 Kone Myint Yeiktha Ave, Mayangon, Yangon · +95 9 953 141311 | wforwedding.com.mm exists | Audit lead. |
| **ESTAMP MYANMAR Real Estate Agency** | **504,943 likes** | Level 4, No.30 Zagawar St, Pyay Rd, Dagon, Yangon · +95 9 500 6267 | estatemyanmar.com.mm exists | 500K followers — the biggest audience in this document. Highest-ticket redesign/e-commerce opportunity. |
| **MF Real Estate** | 62,211 likes / 65K | Level 3, 85 Dhammazedi Rd, Sanchaung, Yangon · +95 1 470 5656 | **NONE** | 65K followers, no website. **Listing portal** is the obvious product. |
| **Angel Real Estate Service** | 28,149 followers | No.70, 166 St, Tamwe, Yangon · +95 9 792 444317 | angelrealtorygn.com exists | Audit lead. |
| **Property in Myanmar** | 47,985 likes | 40 Dhamika Waddy St, Yangon · +95 9 887 688367 | propertyinmyanmar.com exists | Audit lead. |
| **SML Medical & Diagnostic Centre** | 69,184 likes / 73K | Dagon Tower, Kabar Aye Pagoda Rd, Bahan, Yangon · +95 9 780 162447 | sml-healthcare.com exists | 73K followers. Patient portal / results lookup. |
| **Shwe Min Medical Laboratory & Clinic** | 17,793 followers | 3 branches: Thingangyun, Hlaing, Sanchaung · +95 9 795 555443 | **NONE** | **Three branches, no website.** Branch locator + test-price list + booking. |
| **Healthcare Mandalar Pharma & Lab** | 11,291 likes | No.449(A)4 Moe Ma Kha St, Bahan, Yangon · +95 9 797 357000 | hmpl.com.mm exists | Audit lead. |
| **MHP CO. Print & Pack** | 23,272 likes | Bldg 7 Rm 1, Nay Kyar St, Pazundaung, Yangon · +95 9 269 452 198 | mhpco.ltd exists | Note the **.ltd domain** — interesting, audit. |
| **JKL print pack** | 5,166 likes | No.21 14th St, Lanmadaw, Yangon · +95 9 45828 2121 | jklprintpack.com / printpackjkl.com exist | Two domains — messy. Consolidation pitch. |

### Transport & logistics (Yangon)

| Business | Followers | Website? | Angle |
|---|---|---|---|
| **BOSS Express** | **119,994 likes** | **NONE (own site)** | Yangon–Mandalay VIP bus, 120K followers, no website of its own. **Correction to an earlier draft:** they are NOT unbookable online — they sell through third-party agents **Easybook** and **12Go**, who take commission per ticket. Shwe Mandalar Express, by contrast, sells direct at `shwemandalarexpress.com.mm` (52,000 MMK/seat). So the pitch is not "you have no booking" — it's "**you are renting your ticket desk and paying commission on every seat, with no customer data**. Sell direct and keep the margin." Stronger, and it survives scrutiny. |
| **Shwe Mandalar Express** | n/a | shwemandalarexpress.com.mm (working booking flow) | **Proof that Myanmar customers will book online** — use as social proof, and as the threat in the BOSS Express pitch. |

**Logistics firms that already have sites (not leads — competitive intel):** KOSPA
(kospalogistics.com), Rhenus Myanmar, LMSL (lmsl-shipping.com), AIG Logistics (aiglmm.com).
These show the sector has budget and expects a professional site. Mid-tier freight forwarders
without sites are the untapped part of this market.

### B2B exporters (Yangon/Shan — highest ticket, longest cycle)

| Business | Website? | Angle |
|---|---|---|
| **United Agri (UAPPT / GBS Group)** — uappt.gbs.com.mm | exists | Rice, sesame, pulses, maize to Asia & Europe. |
| **Shwe Thazin Co., Ltd** — shwethazinmyanmar.com | exists (**Joomla**, dated template, "designed by BIGtheme.net") | Legacy CMS. **Strong rebuild lead** — they have 3 factories and international buyers. |
| **Pyei Phyo Aung Co., Ltd** — ppagroups.com | exists (multi-language: en/zh/fr/hi/ja/ms/th) | Already invested in i18n — good sign, audit for modernisation. |
| **Parami Green Mountain** (paramitea.com) | exists | Certified organic tea exporter, 60 yrs, EU/US markets. |
| **Paline / Myanmar Tea Leaf** (myanmartealeaf.com) | exists | Certified organic, exports to 9 countries. |
| **Maw Shan** (mawshan.com) | exists | Organic tea/coffee exporter. |

> **Insight for exporters:** the ones with websites already paid for Joomla-era sites. They are
> **upgrade clients**, not new clients — often easier to close because they already believe in
> websites, and they have real revenue. Lead with a **speed + mobile + language** audit rather
> than a redesign pitch.

---

## Where to find more leads (repeatable process)

The searches used here are repeatable. These are the highest-yield sources:

1. **Facebook page search** — any `site:facebook.com "<city>" <sector>` query returns phone,
   email, address, and (critically) whether a domain is listed. Absence of a domain in the About
   block is your qualifying filter.
2. **`kyaung.bib-mm.com/course/list`** — Myanmar tuition-centre directory. Lists ~40+ language
   schools by city and subject. Best single source for the education segment.
3. **`myanmaryp.com` and `edge.com.mm`** — Myanmar business directories. Myanmaryp's "Website
   address" field is a **direct gap detector**: when it says `facebook.com/...`, you have a
   qualified lead. (This is exactly how CSK was caught.)
4. **`myantrade.gov.mm/exporter-directory`** — official exporter directory, filterable by sector
   (Garment 404, Pulses & Beans 193, Marine 167, Rice 113, Timber 114…). Many entries have blank
   Website fields.
5. **UMFCCI + Mandalay Region Chamber (MRCCI)** — `mrcci.mdy@gmail.com`, Yadanarpon Super Centre
   4th fl, 34th & 78th St, Mandalay. ~30,000 members nationally. Membership directory = bulk B2B.
6. **`mandalaydirectory.com`** — Mandalay-only yellow pages.
7. **Google Maps** — search a sector + "Mandalay", filter to listings with a phone but no website
   link. Fastest way to build a 50-lead list in a day.

### Qualifying checklist (score each lead /5)

- [ ] Active in the last 30 days? (dead pages don't pay)
- [ ] Followers > 3,000? (enough revenue to afford 1M MMK)
- [ ] No domain in About section? (+ gap)
- [ ] Email or phone published? (contactable)
- [ ] Have a physical shop/office? (legitimacy + you can visit)

---

## How to pitch each segment (message-market fit)

**The universal opener, in Burmese-friendly English:**

> "You have [X] followers on Facebook but no website. When someone Googles
> '[your category] Mandalay', they find your competitors — not you. Facebook reach dropped 29% last
> year and you don't own it. A website costs less than one month of boosted posts, and it's yours
> forever. I can show you a working demo for your business this week."

| Segment | Lead pain | Your product | Price (MMK) |
|---|---|---|---|
| **Chinese language schools** | Content lives only on Facebook; students can't practise between classes | Website + **white-labelled HSK practice app** (your repo) + enrolment form | 1.2M–2.5M + 300K/yr |
| **Japanese language schools** | Same, plus JLPT results distribution by post | Site + JLPT/JLPT-style practice app + class schedule | 1.2M–2.5M |
| **International/private schools** | Parents can't find fees, calendar, or apply online | Site + online admission + parent portal | 2M–4M |
| **Car showrooms** | 70K followers but no searchable stock | Inventory CMS + filter + finance calculator | 1.5M–3M |
| **Jade/gold retailers** | Chinese buyers need a catalogue; gold price changes daily | Chinese+English catalogue + **live gold-rate widget** + WhatsApp/WeChat CTA | 1.5M–3M |
| **Bakeries/restaurants** | Orders via DM, lost messages, no menu online | Menu site + order form + occasion reminders + Google Maps | 600K–1.2M |
| **Clinics/dental** | No online booking; 45K followers, phone-only | Booking + doctor profiles + service pages + Google Business Profile | 1M–2M |
| **Bus/transport** | Competitor has online seat booking | Seat booking + route/timetable + KBZPay/Wave integration | 2M–5M |
| **Real estate** | 65K followers, listings scroll away in days | Listing portal + search filters + agent CRM | 2.5M–6M |
| **Exporters** | Joomla-era site, slow on mobile | Speed-optimised rebuild + multilingual + product specs + RFQ form | 3M–8M |

---

## Delivery notes specific to Myanmar

1. **Speed is the product.** Median mobile download ~5 Mbps and falling. Target **< 500 KB** first
   load, static HTML where possible. Your `index.html` in this repo is already a single
   self-contained file — that is genuinely the right architecture for this market. Say so.
2. **Burmese typography is hard.** Burmese script has complex stacked glyphs and needs a proper
   webfont (Noto Sans Myanmar / Padauk) and generous line-height. Get this right and you look
   expert instantly; get it wrong and the site looks broken to every local. Test on a real Android
   phone at 3G speed.
3. **Three languages, not two.** Mandalay and the jade trade need **Burmese + English + Chinese**.
   Build language switching in from day one — it's a differentiator almost no local agency offers.
4. **Payment rails:** KBZPay, Wave Money, and AYA Pay dominate. Do not propose Stripe. Cash-on-
   delivery still matters for physical goods outside Yangon.
5. **Contact CTAs:** Messenger, Viber, Telegram, and phone. WhatsApp for the jade/China trade and
   exporters. Never a bare contact form — always a one-tap message button.
6. **Hosting:** Cloudflare Pages / Netlify free tier is fine and costs nothing; charge for
   maintenance, not for hosting. This lets you hit the 700K–1.5M price point profitably.
7. **Payment terms:** 50% upfront is standard. For projects > 10M MMK: 30/30/30 + 10% held for
   30-day post-launch support.

---

## Recommended first 10 calls (in order)

1. **CSK Chinese Language Centre** — 119K followers, no website, directory literally lists
   Facebook as their site. Your Chinese-app angle is a perfect fit.
2. **Chel Chinese Class** — 24K followers, daily content creator, no site.
3. **Sandar Chinese Language Center** — 24K likes, university/adult market, no site.
4. ~~UNITY Private School – Mandalay~~ — **removed from the call list.** It already runs
   unity.edu.mm. Replaced by **MK Myanmar – Jade & Jewellery**.
5. **MK Myanmar – Jade & Jewellery** — 136K followers, Chinese buyers, needs a catalogue. Biggest
   single opportunity in Mandalay.
6. **ကျော်ကြား Car ShowRoom** — 70K followers, daily car posts, no searchable stock.
7. **77 Cakes Mandalay** — 41K followers, DM-only ordering. Fast, cheap, demonstrable win.
8. **BOSS Express** — 120K followers, VIP Yangon–Mandalay. They already sell through Easybook and
   12Go and pay commission on every ticket; the pitch is owning the booking desk and the customer
   data, not starting from zero.
9. **Confidence Japanese Language Centre** — 134K followers, no website. Biggest education
   opportunity in Yangon.
10. **Rainbow Nail Beauty Studio** — 41K followers, publicly posts that they are **booked out every
    day**. Booking system = instantly measurable revenue.

---

## Outreach assets

The first pitch asset is built: **`preview/family-concept.jpg`**, a family-facing homepage concept
for CSK Chinese Language Centre. It is trilingual — Burmese headlines with English and Chinese
throughout — because CSK teaches in all three, and because the parents who choose a language
school for their children read Burmese first.

The copy is limited to facts CSK publishes itself: founded 2003, HSK 1–6, 92% recommend from 324
reviews, the 180,000 MMK HSK 2–3 speaking class, their phone and email. Everything else reads
"On request" rather than guessing a number. The image is labelled *"Design concept, not a live
site"* so it can never be mistaken for something that already exists.

It is rendered as SVG rather than with ImageMagick, because ImageMagick has no complex-script
shaping and breaks every Burmese cluster. See `preview/renderer/README.md`.

### Chel Chinese Class — `preview/chel-concept.jpg`

The second asset. Jade-ink on exercise-book cream, deliberately unlike both the CSK page (a
fee table) and the MK page (a plum catalogue). The spine is a **lesson library**: their whole
problem is that good teaching content disappears down a Facebook feed, so the concept shows the
same lessons kept in one place.

Copy is limited to what Chel publishes: 24,217 followers, 100% recommend from 17 reviews, the
68B address at 111 × 112, HSK tuition, their phone, the TikTok enrolment Viber 09952548131, and
their email. **No fee appears anywhere** — the footer says fees are to be confirmed by them.

One claim was softened during review: an earlier draft said "we post a lesson every day". Their
feed is plainly very active, but nobody counted the days, so it now says the Facebook lessons are
collected in one place. That is true and checkable.

Three photographs, generated for the concept and labelled illustrative: handwritten pinyin
notes, an empty classroom with warm window light, and a phone filming a character-writing video.

### Sandar Chinese Language Center — `preview/sandar-concept.jpg`

The third asset, deliberately built unlike the other two. Chel is a lesson library, MK a jade
catalogue, CSK a fee table. Sandar sells a **career track**, so the page is a programme: a
twenty-month style ladder from HSK 1 to HSK 4 with months under each rung, two campus cards,
and the 6 Months Job Package as the hero product.

Palette is deep ink blue on warm sand — cooler and more institutional than Chel's jade, because
Sandar's audience is choosing a career, not a hobby.

Copy is limited to what Sandar publishes: 24,233 likes, 100% from 14 reviews, 69 Street between
41 and 42, both campuses, HSK-based teaching, the 6-month Basic-to-HSK-4 package with a
certificate, Regular Class, and Young Learner Class for ages 6–13. **No fee appears.** The dark
card reads "ဈေးနှုန်း မေးပါ / FEES ON REQUEST".

**Corrected after fact-checking.** The first version of this page said "Mandalay · Yangon" and put
a Yangon card on it. There is no verifiable Yangon address, phone or page. What does exist is a
second, separate Sandar page in **Lashio** — Block 12, Thanlwan Street, 09 40701 9933,
sandarlaminlay150@gmail.com, 41,088 likes, 98% from 49 reviews. The page now shows Mandalay and
Lashio, each with its own number, and the header lists all three cities because Sandar's own posts
name a Yangon campus.

Also left out: any claim that the 6-month package guarantees a job. Their copy says it prepares
you for the workplace, so the page says the same.

**The follow hook.** A section called `တစ်နေ့ တစ်လုံး` — one character a day — built around a
田字格 practice grid, the box Myanmar children use to learn a character. It shows 学 (xué, to
learn), its pinyin, its stroke count, and a Follow button to `@sandarchineseschool`.

The reasoning: a follower is not won by a "follow us" button, it is won by a reason to come back
tomorrow. A daily character is that reason, it costs the school nothing to run because they
already post lessons daily, and it turns their existing content habit into a product on their own
site instead of Facebook's.



---

## Honest caveats

- **Follower counts are not revenue.** A 119K-follower school in Mandalay charges ~39,000 MMK per
  course; a 3K-follower dental implant clinic may out-earn it per customer. Qualify on *ticket
  size*, not vanity metrics.
- **Some "no website" leads may have one I could not find.** Any lead marked "NONE" should be
  re-verified with a direct Google search of the trading name plus `.com`/`.com.mm` before you
  make the claim in a pitch. Getting this wrong in front of a prospect is costly.
- **The political/economic situation is a real risk.** Post-2021 instability, sanctions, power
  outages, and internet throttling all affect clients' ability to pay. Prefer **50% upfront**
  and short projects over long retainers. Expect the earthquake's aftermath (March 2025) to have
  hit Mandalay clients — Ayarwaddy River View Hotel publicly announced temporary closure due to
  structural damage. Be sensitive; some leads may be dormant for reasons unrelated to marketing.
- **Currency:** quote in MMK but know your USD equivalent. MMK depreciation can wipe out a
  6-month retainer's margin.
- **Agencies already exist and are cheap** (MWD at 890K, Tha Kin at 400K). Do not compete on
  price. Compete on **speed, Burmese typography quality, trilingual builds, and app products**
  that template shops cannot make.
