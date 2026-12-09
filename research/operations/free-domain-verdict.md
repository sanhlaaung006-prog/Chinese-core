# Can you use a free dev domain? Yes — with one real cost

Short answer: **yes for the pitch, yes for the first client if you say so in writing, and no as a
permanent home.** The reason is not hosting. It is email and ownership.

---

## What actually works on `clientsite.pages.dev`

| Thing | Works? | Notes |
|---|---|---|
| HTTPS | yes | free, automatic |
| Fast in Myanmar | yes | Cloudflare edge |
| Mobile | yes | same site |
| Google indexing | yes, slowly | `pages.dev` subdomains do get indexed. Shared reputation, so it takes longer. |
| Viber / Messenger buttons | yes | just links |
| Contact form | yes | FormSubmit into any inbox |
| Analytics | yes | Cloudflare Web Analytics |
| **`hello@clientsite.com`** | **NO** | you cannot set up mail on a domain you do not control |
| Portability | **no** | leave Cloudflare and the address is gone |
| Client "ownership" | **no** | they own nothing they can take with them |

## The cost nobody mentions: email

A shop with `77cakes.pages.dev` cannot have `order@77cakes.com`. They keep using their Gmail. That is
not fatal — most Mandalay businesses sell from a Gmail address today — but it means the website
does not make them look *more* professional, only *more findable*. Those are different sales.

Custom-domain email, free, if and when a real domain exists:

| Service | Free allowance | Catch |
|---|---|---|
| **Zoho Mail Forever Free** | 5 users, 5 GB each, 1 domain | **Web-only** — no IMAP, so no Outlook, Apple Mail or Gmail app. Only in select data centres. |
| **Cloudflare Email Routing** | unlimited inbound forwarding | **Forward only.** Sending from the domain is not on the free plan. |
| **ImprovMX** | 1 domain, 25 aliases, 500/day | Forwarding only, no sending |
| **MailMoose** | 3 domains, 5 inboxes, 3,000/30 days | No IMAP; web inbox only |

**Important:** Google is dropping Gmail's "Send mail as" for third-party addresses from
**January 2027**, which kills the old trick of forwarding to Gmail and replying as
`you@yourdomain.com`. Do not build a client's mail flow on that.

Verdict: **if a client needs `@theirbrand`, they need a domain.** There is no clean free path to it.

---

## What I would actually do

**Stage 1 — no money, no clients yet.**
Host everything on `pages.dev`. Pitch with those addresses. Lose nothing, because you are not
selling a finished brand, you are selling a design.

**Stage 2 — first client says yes.**
Their 250,000 deposit arrives. It buys their `.com` (~55,000). The free domain got you the meeting;
the paid domain is what you deliver. This is the whole reason the deposit exists.

**Stage 3 — a client refuses to pay for a domain.**
Launch on `pages.dev` anyway, but write one line in the handover:

> "ဒီဝဘ်ဆိုက်က pages.dev လိပ်စာမှာ ရှိပါတယ်။ ဆိုင်နာမည်နဲ့ ဒိုမိန်း မဝယ်ရသေးလို့ပါ။ နောင်တစ်ချိန် ဝယ်ချင်ရင်
> ကူညီပေးနိုင်ပါတယ်။"

Then it is their choice, on the record, and it is not your failure.

---

## Where `pages.dev` is genuinely better than nothing

Three real cases:

1. **A shop that sells only through Facebook and Viber.** They do not need a brand domain to take
   orders; they need a page they can send people to. `pages.dev` does that on day one, free.
2. **A school testing whether a website brings students.** Prove it on free hosting, buy the domain
   when the enquiries arrive. That is a better pitch than asking for 55,000 up front.
3. **Your own portfolio.** Use `pages.dev` for every concept. It costs nothing to show four designs.

Where it is genuinely worse: any business that will print the address on a signboard, a menu, or a
Facebook cover. Printed addresses need a domain that will still be theirs in three years.

---

## The honest line to use in a pitch

> "အခုက လင့်ခ်ကို pages.dev နဲ့ ပြထားပါတယ်။ ဒါက ဒီဇိုင်း ပြတဲ့ လင့်ခ်ပါ။ အတည်ဖြစ်ရင် ဆိုင်နာမည်နဲ့
> ဒိုမိန်း လွှင့်ပေးပါမယ် — ဒိုမိန်းက ၅၅,၀၀၀ လောက် ကုန်ပါတယ်။"

That is true, it is free for you, and it sets up the upsell without any pressure.
