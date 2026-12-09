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

If you register the domain for them because they cannot pay internationally, that is fine — but
put the domain in *their* name at the registrar, with your email as the technical contact. Then
transfer it to their account on request, at cost. Say that in writing before you take money.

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

Suggested shape, matching the ranges already used in these proposals:

- **Build:** 700,000–1,500,000 MMK, 50% upfront.
- **Care:** 150,000–300,000 MMK a year. What it buys: they send you a new price or a photo on
  Viber and you update the site within a few days; you fix things that break; you keep it online.
- **Domain:** at cost, billed to them, or they pay the registrar directly. Do not mark it up. The
  goodwill is worth more than 10,000 MMK.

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
