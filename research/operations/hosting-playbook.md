# Hosting playbook — from "yes" to live site

What to actually do when a lead agrees. Written for static sites, which is what these concepts
are, and which is the right answer for a Mandalay small business anyway: fast on a weak mobile
connection, nothing to patch, nothing to break.

---

## The decision that matters most: who owns what

Get this right at the start and everything else is easy. Get it wrong and you will lose the
client in month eight in the worst possible way.

| Thing | Who holds it | Why |
|---|---|---|
| **Domain name** | **The client, in their own name** | Never yours. A domain in your name is leverage, and clients smell it. |
| **Cloudflare account** | **You**, during the build | You need it to deploy. Hand over at the end, or keep it under a written care contract. |
| **Site files (Git repo)** | **You** | This is your work. The client buys the *site*, not your source. |
| **Their email** | **The client** | Do not touch it. Do not "set up email hosting". Keep their Gmail. |
| **Logo, photos, price list** | **The client** | You need copies, not ownership. |

The rule in one line: **they own the address, you own the workshop.**

---

## The domain question, answered properly

**Do not use `.com.mm` for these clients.** Three reasons, and the second one is a technical wall.

1. **Price.** `.com.mm` runs $99–$133 a year from registrars, against roughly $10–15 for a `.com`.
   It is not a cheap local option; it is the most expensive option on the menu.
2. **Local DNS is mandatory.** Myanmar regulation requires `.com.mm` domains to resolve through
   **Myanmar-based nameservers** — "no external DNS allowed". That means you cannot simply point
   it at Cloudflare as a normal zone, which is exactly what Cloudflare Pages needs. You would be
   fighting the registry's DNS requirement and Cloudflare's zone requirement at the same time.
3. **Company registration documents.** `.com.mm` needs a Myanmar company registration certificate
   and takes days to weeks to process. Most of your leads are a Facebook page and a phone number.

### Use `.com`, and say why

| Option | Cost/year | Documents | Works with Cloudflare | Notes |
|---|---|---|---|---|
| `.com` | ~$10–15 | none | yes, clean | **This is the one.** |
| `.com.mm` | $99–133 | Myanmar company cert | **no** — local DNS mandated | Only if the client already has a company and insists |
| `.mm` | varies | local presence | no | Not needed |

A `.com` is instantly available, costs less than a bowl of noodles a month, needs no paperwork, and
behaves normally with Cloudflare. Clients do not care about the extension; they care that the
address opens fast and looks like a real business.

**If a client already owns a `.com.mm`**, that is fine — you can still launch the site on
`theircompany.pages.dev` and point the `.com.mm` at it through their existing Myanmar DNS
provider with a CNAME. It works, it is just a manual hop and you should charge for the extra
fiddling.

**If they have no domain at all**, register a `.com` in *their* name, take the ~$12 as a line item
on the invoice at cost, and move on.

---


## Starting with no capital

You do not need a domain to make a first sale, and you should not buy one for a client.

**The domain is the client's cost, and it comes out of their deposit.** A 500,000 MMK package takes
250,000 upfront. A `.com` is about 55,000 MMK. So the client's own deposit pays for their own
domain, and you are never out of pocket. Register it in *their* name, take the cost as a line on
the invoice at cost, and move on.

That single reframing removes the capital problem entirely. You are not funding the client's
domain; you are passing through a cost they were always going to pay.

### What you show before any money changes hands

Launch the concept on **`clientsite.pages.dev`**. Free, HTTPS, fast, live in minutes. Send that
address in the Viber message as the preview.

It is honest: a `pages.dev` address is clearly a work in progress, and the pitch already says the
page is a design concept, not a live site. Nobody expects a finished domain at the proposal stage.

Then the offer is simple: *"ဒိုမိန်း နာမည်အတွက် ၅၅,၀၀၀ လောက် ကုန်ပါမယ်။ အဲဒါက ဆိုင်နာမည်နဲ့ ဖြစ်ရပါမယ်။
ဒီဇိုင်း အတည်ဖြစ်ရင် ဒိုမိန်း ဝယ်ပြီး ဆိုင်နာမည်နဲ့ လွှင့်ပေးပါမယ်။"*

If a client refuses even to pay for their own domain, they are telling you something about how the
whole project will go. Believe them and walk.

### If you still want a real-looking address with zero money

Ranked by how much I would trust them for a paying client:

| Option | Cost | Wait | Honest verdict |
|---|---|---|---|
| **`clientsite.pages.dev`** | free | instant | **Use this.** Clean, HTTPS, obviously a preview. |
| **`clientsite.vercel.app`** | free | instant | Same idea, if you deploy on Vercel. |
| **GitHub Student Pack** | free 1 year | verify student status | If you are a student: a free `.me` at Namecheap and a free domain at Name.com on 25+ extensions. Best free real domain that exists. Read the terms; renewal is paid. |
| **EU.org** (`yourname.eu.org`) | free forever | **weeks to months**, manual review | Real DNS control, has run since 1996. Too slow to plan a launch around. |
| **is-a.dev** | free | a few days, GitHub PR | For developer portfolios only. Site must already be live. Not for a client's business. |
| **dpdns.org** | free | minutes | Freenom's successor by reputation. A subdomain of someone else's name. |
| **Freenom (.tk/.ml/.ga/.cf/.gq)** | ~~free~~ | — | **Dead.** Paused 2023 after Meta sued, ICANN terminated it, ~12.6 million domains stopped resolving. Now sells at about €10/year. Do not plan on it. |

**Do not put a paying client on a free subdomain.** The address carries someone else's name, you
cannot take it with you, and the operator can withdraw it. OK for your own portfolio, not for a
business being handed over.

### The honest sequence with no money

1. Build the concept on `pages.dev`. Free.
2. Pitch it. The preview URL is fine for a proposal.
3. Client says yes and pays 50%.
4. **Their deposit buys their domain**, in their name.
5. Point the domain at Pages. Done.

You never spend a kyat of your own on infrastructure. The only thing you are spending is time.

---

## The build, in order

1. **Collect content before you build.** Real photos, logo, price list, opening hours, phone and
   Viber numbers, the names of actual courses or products. Nothing invented goes live.
2. **Replace every AI photograph.** See the trap below. This is not optional.
3. **Register or point the domain.** Client's name on the registration.
4. **Deploy to Cloudflare Pages.** Free, and static bandwidth is unlimited on the free plan, so a
   traffic spike costs you nothing. Limits that matter: 500 builds a month, 20,000 files per site,
   25 MiB per file, 100 projects per account.
5. **Point DNS at Cloudflare.** Add the domain as a zone, then add a CNAME from `www` to the
   Pages project. Cloudflare issues the SSL certificate automatically, free.
6. **Test on a real phone, on mobile data.** Not on your laptop, not on wifi. Burmese text at
   small sizes, tap targets at least 44px, and check that the Viber button opens Viber.
7. **Redirect the old habit.** If they had `facebook.com/theirsite` as their "website", put that
   link on the new site, and ask them to update their Facebook page contact field to the new
   domain. Otherwise nobody finds it.
8. **Set up the one thing they will actually use.** A "Message on Viber" button beats a contact
   form. Myanmar customers do not fill in forms; they message.

---

## What it costs you, and what to charge

Hosting on Cloudflare Pages: **0 MMK**. Bandwidth: **0 MMK**, unlimited on static assets. SSL:
**0 MMK**. Domain: roughly 20,000–40,000 MMK a year depending on the extension.

So hosting is free — which is exactly why you must not sell hosting.

**Charge for the build and for care, never for hosting.** A client who thinks they are paying
300,000 MMK a year for hosting will eventually meet someone who says "hosting is free, you're being
robbed", and they will believe them. A client paying for *updates, fixes and support* is buying
something the other person is not offering.

Starter ladder — deliberately below the 700K–1M band, because a first website for a business that
has never had one should be easy to say yes to:

| Package | MMK | What is in it |
|---|---|---|
| **Starter** | 500,000 | 3–4 sections, one page, designed to convert, Viber button, mobile-tested |
| **Standard** | 750,000 | 5–7 sections, bilingual, gallery, programme or price table |
| **Full** | 1,000,000–1,500,000 | everything, plus a catalogue or multi-campus structure, Chinese-language set |

- **Build:** as above, 50% upfront. Quote the package, not an hourly rate.
- **Care:** 150,000–300,000 MMK a year, billed as a support contract. What it buys: they send a
  new price or photo on Viber and you update within a few days; you fix what breaks; you keep it
  online and backed up.
- **Domain:** at cost, in their name. Do not mark it up. The goodwill is worth more than 10,000 MMK.
- **Hosting:** free. Never a line item. See above.

A starter at 500,000 is better business than a 1,000,000 quote that never closes, because the
first five sites are the ones that give you a portfolio, reference customers and a reason to raise
prices on site six.

If they will not pay for care, hand over and walk. An abandoned site that you still host is a
support ticket you fund forever.

---

## Handover pack

When the site goes live, send one message containing:

1. The live URL.
2. **Who owns the domain**, and the registrar login (in their name).
3. A one-page "how to change your prices" note, if you built the care relationship. If you did
   not, say plainly that changes go through you, and what that costs.
4. **Written sign-off that the content is correct** — a screenshot of the site with "please confirm
   prices, hours, phone numbers and photos are correct" and their reply. Keep it. This is the
   single document that protects you if a customer complains about a wrong price.
5. Your invoice, marked paid.

---

## The traps

### 1. AI photographs must never go live

Every concept in this repo uses generated photographs, labelled "illustrative, not [shop] stock".
**That label exists for the mockup, not for the launch.** A live business site showing AI jade
that the shop does not sell, or a classroom that is not theirs, is a false claim to their
customers — and in Myanmar's jade trade, a claim about stones is a claim about money.

The first job after a yes is a photo session. Their stock, their shop, their classroom. If they
cannot supply photos, launch with a clean, photo-light layout rather than with someone else's
or invented images.

### 2. Do not sell hosting

Covered above. It is free, and selling it makes you look either ignorant or dishonest.

### 3. Do not become their IT department for free

"Since you made the website, can you also fix my Facebook, my email, my laptop" arrives within a
month. Decide now what care covers, write it in one sentence, and quote separately for anything
outside it.

### 4. Do not put their phone number in your own pitch

Already handled in the templates. Their number belongs on their site; yours does not.

### 5. Check the 48-hour project limit

Cloudflare restricts how many new Pages projects a brand-new account can create in its first
48 hours. If you sign up today and try to launch three client sites tonight, you will be blocked.
Create the account early, or space launches out.

### 6. Myanmar payment reality

International card payments are unreliable for many Myanmar businesses. Domains and any paid
service often get paid through a local reseller, a relative abroad, or in cash to someone with a
card. Do not build a proposal that assumes the client can pay Cloudflare directly. Take your fee
in MMK by KBZPay, Wave Money or cash — never build in Stripe, which does not serve Myanmar. The
earlier research notes already say this; it bears repeating because it is the step that kills
deals that were otherwise agreed.

---

## A 30-day launch checklist

- [ ] Money in, 50% received
- [ ] Content collected, including real photos
- [ ] Domain registered in the client's name
- [ ] Site built, no placeholder text, no invented numbers
- [ ] Every AI image replaced or removed
- [ ] Tested on a real phone over mobile data
- [ ] SSL working, `https` and `www` both resolve
- [ ] Viber / Messenger / phone buttons all open correctly
- [ ] Facebook page updated to point at the new domain
- [ ] Client signed off on prices, hours, numbers, photos
- [ ] Handover message sent, domain ownership stated in writing
- [ ] Care contract agreed or explicitly declined

---

## Free database and backend stack

These concepts are static pages, so they need **no** backend. But the moment a client says "I want
to add products myself" or "can someone book a class", you need one. These are the free tiers worth
stacking, and they all work alongside Cloudflare Pages.

| Service | Free tier | The catch you must know | Use it for |
|---|---|---|---|
| **Cloudflare D1** | 5M rows read + 100K written **per day**, 5 GB storage, 10 databases, 500 MB per database | Limits are **per account**, not per database. Exceed the daily write limit and **every** D1 database on your account stops until midnight UTC. | The default. Products, prices, bookings. Same account as the site. |
| **Cloudflare KV** | 100K reads/day, 1K writes/day | 1,000 writes a day is very small. Do not put a busy form on it. | Site settings, redirects, cached fragments |
| **Cloudflare R2** | 10 GB storage, no egress fees | Slightly different API than normal S3 | Images and files, instead of stuffing them in the repo |
| **Supabase** | 500 MB database, 1 GB file storage, 5 GB egress, 50K monthly users, 2 projects | **Free projects pause after 7 days of inactivity.** A quiet month and the client's site goes down until you resume it by hand. | When you need real Postgres, logins, or a proper admin panel |
| **Neon** | Generous serverless Postgres, branching | Sleeps when idle, first query is slow | Postgres without Supabase's pause risk |
| **Turso** | 100 databases, 5 GB, 500M reads/month | Being acquired by Supabase, so watch it | Edge SQLite if you outgrow D1's write cap |

### The rule that saves you

**One client, one Cloudflare account — or at least know that they share one quota.**

D1 and Workers limits are counted **per account**. Put five client sites on your personal
Cloudflare account and one client's traffic spike can exhaust the daily writes and take the other
four down with it. Either:

- give each paying client their own Cloudflare account, which they own, and deploy with your own
  access — this is also the clean handover story, and the right one; or
- keep them on one account and accept that a busy day on one site can break the rest.

The first option is more admin and it is the professional one. A client who owns their own
Cloudflare account cannot be held hostage by you, and you cannot be held hostage by them.

### Do not reach for a database too early

For a five-page shop site, products belong in the HTML or a JSON file, edited by you and deployed.
A database adds a monthly bill, a backup job and a thing that breaks. Reach for D1 when the client
genuinely needs to edit stock themselves, not because software people find databases normal.

---

## About giving me (or anyone) your Cloudflare API token

Do not paste a long-lived token into a chat, and do not commit one into this repo. If an agent or a
contractor needs access, use a **scoped, expiring API token**:

1. Cloudflare dashboard → **My Profile → API Tokens → Create Token**.
2. Use a template: **"Edit Cloudflare Workers"** covers Pages deploys.
3. **Scope it to one account and, where the dashboard allows, one zone** — not "All accounts".
4. **Set an expiry** of a day or two, not forever.
5. Paste it into the environment or a secret store, never into a file that gets committed.
6. **Roll it** — delete and reissue — as soon as the work is done.

If a token does leak, revoke it in the same panel immediately; the revoke takes effect at once.

The honest answer to "can you set it up for me": **the account, the domain and the client's
sign-off have to be yours, not mine.** I can write the build and the deploy config. The three
things that need a human are the payment method, the domain being in the client's name, and the
written sign-off on prices and photos. Those are also the three things that protect you later.

---

## The full free stack — beyond Cloudflare

You asked for everything free, stacked, not just Cloudflare. Here it is, by job. Every row was
checked in late 2026; free tiers change, so re-check before you build a business on one.

### Tier 1 — host the thing

| Service | Free allowance | Catch | Use for |
|---|---|---|---|
| **Cloudflare Pages** | unlimited static bandwidth, 500 builds/mo, 20,000 files | 48-hour new-project limit on new accounts | **Default.** Fastest in Myanmar, free SSL. |
| **Cloudflare Workers** | 100K requests/day | Static assets are free; anything that runs code counts | Forms, APIs, small logic |
| **Vercel** | 100 GB bandwidth/mo, generous builds | Free tier is **non-commercial** — a business site technically violates it | Personal projects and your own portfolio only |
| **Netlify** | 100 GB bandwidth, 300 build-min/mo | Bandwidth overage is billable | Alternative if Cloudflare is blocked for you |
| **GitHub Pages** | 100 GB/mo, 1 GB site | Public repos only; no server-side anything | Docs, your portfolio, quick demos |

**Read that Vercel line again.** Their hobby tier forbids commercial use. Hosting a client's shop
on Vercel free is a terms violation, and if it gets popular enough to notice, you lose the site. Use
Cloudflare Pages for clients.

### Tier 2 — data

| Service | Free allowance | Catch | Use for |
|---|---|---|---|
| **Cloudflare D1** | 5M reads + 100K writes/day, 5 GB, 10 DBs | Limits are **per account** — one busy site can starve the others | Products, bookings, prices |
| **Cloudflare KV** | 100K reads/day, 1K writes/day | 1,000 writes a day is tiny | Settings, redirects, cached fragments |
| **Cloudflare R2** | 10 GB storage, **no egress fees** | S3-style API | Images and files instead of bloating the repo |
| **Supabase** | 500 MB DB, 1 GB files, 5 GB egress, 50K users | **Pauses after 7 days of inactivity** — the client's site goes down | When you need logins or a real admin panel |
| **Neon** | Serverless Postgres, generous | Sleeps when idle; first query is slow | Postgres without Supabase's pause risk |
| **Turso** | 100 DBs, 5 GB, 500M reads/mo | Being acquired by Supabase — watch it | Edge SQLite if D1's write cap bites |
| **Firebase (Firestore)** | 1 GB storage, 50K reads/day | Google lock-in; messy pricing if it grows | Only if the client already lives in Google |

### Tier 3 — the things clients actually ask for

| Service | Free allowance | Catch | Use for |
|---|---|---|---|
| **FormSubmit** | 50 submissions/mo | One form per free account | Contact form → their email, no backend |
| **Google Forms** | unlimited | Looks like Google; not on-brand | Quick intake form while you build |
| **Cloudflare Images** | limited free transform quota | Paid past the allowance | Resizing shop photos automatically |
| **GitHub** | unlimited public + private repos | — | Every project. Non-negotiable. |
| **Resend** | 100 emails/day, 3,000/mo | Needs a verified sending domain — i.e. a real domain | Order confirmations, later stage |
| **Telegram Bot API** | free, unlimited | Customer must use Telegram | Instant "new enquiry" alerts to your phone |
| **UptimeRobot** | 50 monitors, 5-min checks | Free tier emails only | Know before the client does when a site dies |

### Tier 4 — do the work

| Service | Free allowance | Use for |
|---|---|---|
| **Figma** | 3 files, unlimited viewers | Wireframes and showing clients a design |
| **Google Fonts** | free, self-hostable | Never pay for type |
| **Unsplash / Pexels** | free, commercial use allowed | Placeholder photography — **never for a live client site**, see the trap |
| **Cloudflare Web Analytics** | free | Traffic numbers to show the client in month one |
| **GitHub Actions** | 2,000 min/mo | Auto-rebuild and deploy on every push |

### The stack I would actually run

For a 500,000 MMK client site, all free, no card:

```
GitHub            — source of truth
Cloudflare Pages  — hosting, HTTPS, unlimited static bandwidth
Cloudflare D1     — only if they need to edit stock themselves
FormSubmit        — contact form into their email
Telegram bot      — "new enquiry" ping to your phone
UptimeRobot       — you find out before they do
Cloudflare Analytics — the report you show in month one
```

Total monthly cost: **0 MMK**. Total setup time: an afternoon.

### What you should be willing to pay for, when money comes

Only two things, and both are about trust rather than features:

1. **A `.com` domain, ~55,000 MMK/yr** — the client pays, at cost.
2. **Cloudflare Workers Paid, $5/mo** — the day a client's traffic exceeds 100,000 daily requests.
   That is a good problem, and at that point the client is paying you care fees that cover it.

Everything else can stay free for years. Do not stack more services than this; every service you
add is another thing that can break, another login, another invoice, and another way to lose a
client's data.
