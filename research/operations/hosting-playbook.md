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
