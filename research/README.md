# Myanmar Digital Services — Lead Research

Research into **real, named businesses in Myanmar** that need websites and digital services,
with a focus on Mandalay and Yangon.

## Files

| File | What it is |
|---|---|
| **`leads.html`** | Interactive, filterable lead tracker. 63 leads, searchable by city, sector, and website gap. Click-to-call and "called" state (saved locally). Mobile-first, single file, ~30 KB. |
| **`myanmar-leads.md`** | The full research write-up: the market thesis, pricing benchmarks, all leads grouped by tier with contact details and a pitch angle each, a repeatable lead-sourcing process, and delivery notes. |
| **`preview/family-concept.jpg`** | A family-facing homepage design concept prepared for **CSK Chinese Language Centre**, the flagship lead. Trilingual (Burmese, English, Chinese), 1440×1800. Labelled a design concept, not a live site. |
| **`preview/renderer/`** | The renderer that produces that image — HarfBuzz shaping into SVG, rasterised with sharp. Needed because ImageMagick cannot shape Burmese script correctly. |

## The finding in one paragraph

Myanmar businesses are not offline — they are **online only on Facebook**. CSK Chinese Language
Centre in Mandalay has **119,891 Facebook likes** and no website; its business-directory listing
literally uses its Facebook URL in the "Website" field. Only 37% of Myanmar's ~280 marketing
agencies have their own website. Facebook reach fell 29.5% year-on-year in 2025 and the platform
is VPN-gated, so businesses are actively looking for a channel they own. That gap is the
opportunity.

## Strongest lead segments

1. **Chinese & Japanese language schools** — 7 Chinese-language leads, all 7 with no website.
   Hundreds of thousands of followers between them. Natural fit: this repo's Chinese-learning app
   can be white-labelled for them. Language-education demand is growing ~23%/yr.
2. **Jade & gold retailers (Mandalay)** — 155K + 108K followers, no sites, and a Chinese-speaking
   buyer base that needs a catalogue. Trilingual builds are a differentiator almost no local
   agency offers.
3. **Car showrooms** — 223K followers across 3 leads, 2 with no site. Inventory systems are an
   obvious product.
4. **Bakeries & restaurants** — 95K + 57K followers, order-by-DM operations. Cheap builds, fast
   visible wins, good portfolio material.

## Pricing (from live Myanmar agencies)

Simple 7-page site: **400,000 MMK** (Tha Khin) to **890,000 MMK** (MWD). Market guide rates a
5–10 page company site at **2.5M–5M MMK**. Recommended entry product: a "Facebook-to-website"
package at **700,000–1,500,000 MMK**, 50% upfront, plus a **150K–300K MMK/year** care plan.
Payments: KBZPay, Wave Money, AYA Pay — not Stripe.

## Using the tracker

Open `leads.html` in a browser (or run `python3 -m http.server` in this folder). Filter with the
chips, sort by followers or priority, and use the call/email buttons. The first ten calls are
ranked at the top and marked with a green rail.

## Before you pitch

Re-verify that a lead still has no website — search the trading name plus `.com` / `.com.mm`.
Follower counts are not revenue; qualify on ticket size. Quote in MMK, take 50% upfront, and keep
projects short given currency and political risk.
