# No USD access — what actually works

The constraint is not money. It is that you cannot pay in dollars. That changes the answer
completely, and it changes which cloud programs are reachable.

---

## The uncomfortable headline about startup programs

**Every startup program that hands out real cloud credits requires a credit card.** Not to charge
you — for "identity verification" — but it is required, and the cards you can get in Myanmar
without a bank account are usually exactly the ones they refuse.

| Program | Credits | Card needed? | Verdict for you |
|---|---|---|---|
| **Microsoft for Startups** | $200 → $5,000 → $150,000 Azure | **Yes.** Their terms explicitly say they do **not accept prepaid or virtual cards** | **Blocked.** Also rejects `@gmail.com` for the business email and wants incorporation documents |
| **AWS Activate** | $1,000–$100,000 | Yes | **Blocked** |
| **Google for Startups Cloud** | up to $200,000 | Yes | **Blocked** |
| **Cloudflare** free tier | unlimited static hosting | **No card at all** | **This is your path** |
| **Azure for Students** | $100, no card | **No card**, needs a school email | Possible if you are a student |
| **GitHub Student Developer Pack** | domains, tools, credits | **No card**, needs student verification | Possible if you are a student |

So the honest position: **the startup-program route is closed to you until you have either a card
or a registered company.** Do not pretend otherwise to a program — business verification is
checked, and a faked application gets the account banned and your name on a list.

**What is open:** Cloudflare's free tier, which needs no card and gives unlimited static bandwidth.
That is genuinely all you need to host these sites. The credits programs exist to sell you a cloud
you do not yet need.

---

## If you are a student, the door opens

Two things are free, need no card, and are legitimately available:

- **Azure for Students** — $100 credit for 12 months, renewable while you are enrolled. No card.
- **GitHub Student Developer Pack** — a free `.me` domain for a year, a Name.com domain on 25+
  endings, JetBrains IDEs, Figma education, and more.

Verification needs a school email address or a student ID. If you are enrolled anywhere, do this
this week, because it is the only free real domain you will get legitimately.

---

## The real solution: stop trying to get USD

You do not need a dollar account. You need a **payment rail**. In Myanmar the normal way to buy
anything in dollars is through someone who already has a card, and that is not a workaround — it is
how the market works.

| Need | Cost | How to actually pay it |
|---|---|---|
| `.com` domain (~$12) | small | **Local registrar or reseller.** Many Mandalay web shops sell `.com` registration and charge in kyat. You pay 55,000 MMK, they pay the registrar. |
| Cloudflare paid tier | $5/mo | Not needed yet. When it is, same route. |
| Zoho Mail paid | ~$1/user | Not needed until a client wants `@theirbrand` in Outlook. |
| Facebook ads | any | Ad agencies in Mandalay take kyat and run the spend on their account. |
| Everything in this playbook | **0** | Cloudflare, GitHub, D1, FormSubmit, UptimeRobot — none of them want a card |

**The rule: never let a client's project depend on you having a card.** Register the domain through
a local reseller, bill the client in kyat, and keep the receipt. If the reseller raises their price
next year, that is a line on the invoice, not a crisis.

---

## What to say to a client about the domain, given all this

> "ဒိုမိန်း ကို မန္တလေးက ဝန်ဆောင်မှု ဆိုင်ကနေ ဝယ်လို့ ရပါတယ်။ ကျွန်တော် ကူညီ ဝယ်ပေးနိုင်ပါတယ်။ ဈေးက
> ၅၅,၀၀၀ လောက်ပါ။ ဆိုင်နာမည်နဲ့ မှတ်ပုံတင်ပါမယ်။"

That is true, it keeps the domain in their name, and it does not require you to hold a dollar.

---

## Programs worth signing up for anyway — the free ones

None of these need a card, and each one saves you real time or money:

| Program | What you get | Why bother |
|---|---|---|
| **Cloudflare free account** | Pages, Workers, D1, R2, analytics | the whole stack |
| **GitHub free** | unlimited repos, Actions, Pages | version control and portfolio |
| **Vercel / Netlify free** | alternative hosting | backup if Cloudflare is blocked; not for client work |
| **Figma free** | 3 files | client presentations |
| **Notion free** | docs, client briefs | keep scopes where clients can see them |
| **Canva free** | social assets | one image per post to accompany the site |
| **Zoho Mail free** | 5 users, custom domain | only once a real domain exists |

**Skip:** every "startup credits" program until you have a card. They are sales channels for cloud
providers, and the cloud they are selling is not what a five-page cake shop needs.

---

## The thing to fix first

The real blocker is not USD. It is that **you have no way to receive or make international
payments at all**, and that will bite you the first time a client abroad wants to pay you, or you
need to renew a domain in a hurry.

Two things worth arranging before they are urgent:

1. **A local reseller relationship** — one web shop in Mandalay who will register domains and pay
   cloud bills for you in exchange for kyat. Ask what their markup is before you need them.
2. **A way to receive from abroad**, if you ever pitch outside Myanmar — a relative's PayPal, or a
   Wise account held by someone you trust, with everything in writing. Do not build this casually;
   money held in someone else's account is not yours.

Neither costs anything today. Both remove the single most likely reason a good project stalls.
