# Choosing *sending domains*

What to call the domains you send cold email from, and which ending to buy, so prospects recognize your brand and your main domain stays safe.

Examples use a made-up company, Acme Outreach, whose website and everyday email live on acme-outreach.com.

## Why buy separate sending domains

**Cold email can hurt a domain's reputation, so it never goes out from the company's main domain.**

Every cold email puts the sending domain's [reputation](essentials.md#sender-reputation) on the line. If spam complaints or bounces climb, mail from that domain starts landing in spam. On the main domain, that would mean customer replies, invoices and the team's everyday email landing in spam too.

So cold email goes out from a few separate domains that look like the brand. Anyone who visits one gets forwarded to the main website.

There's a second benefit: a sending domain can be replaced. If one gets burned, you retire it and switch to a spare, and the main domain never notices. The main domain is the one you can't swap out.

```mermaid
flowchart LR
    S["Sending domains, like getacmeoutreach.com"] -->|"Cold email"| P["Prospects"]
    P -->|"Visit the sending domain"| R["Redirect"]
    R --> M["acme-outreach.com, the main website"]
    C["Customers and the team"] -->|"Everyday email"| M
```

> **Watch out:** never send cold email from your main domain, even "just a few". It's the one domain you can't replace.

## What a good sending domain looks like

A good sending domain passes a simple test: a prospect who sees it in their inbox thinks "that's Acme Outreach", not "what's this?".

1. **Built from the brand name.** Add a short, natural word before or after it.
2. **Short and easy to say.** If you'd have to spell it out on a call, it's too long.
3. **No hyphens or numbers.** They look improvised and are easy to mistype. Your main domain may have one (acme-outreach.com does), but new ones don't need to.
4. **No salesy or mail-ish words.** Skip words like mail, email, sales, leads, marketing, promo, offer, deals and free.
5. **Never someone else's brand.** Don't use another company's name or a near copy of it. It misleads people and can get the domain taken away.
6. **Not a misspelling of your own domain.** acme-outrech.com looks like phishing, even when it's yours.

Patterns that work well:

| Pattern | Example | Reads as |
| --- | --- | --- |
| `get` + brand | `getacmeoutreach.com` | "Get the product" |
| `try` + brand | `tryacmeoutreach.com` | "Try the product" |
| brand + `hq` | `acmeoutreachhq.com` | The company's home base |
| brand + `team` | `acmeoutreachteam.com` | People at the company |
| `join` + brand | `joinacmeoutreach.com` | Community or hiring |
| `with` + brand | `withacmeoutreach.com` | Working together |

And some to skip:

| Avoid | Why |
| --- | --- |
| `acme-outreach-sales.com` | Two hyphens and a salesy word |
| `acmeoutreach1.com` | A number makes it look throwaway |
| `bestleadsfromacme.com` | Spammy words, doesn't read as the brand |
| `acme-outrech.com` | A misspelling of the real domain |

> **Tip:** buy names that would still make sense if a prospect replied asking "is this really Acme Outreach?". If the answer is obviously yes, the name works.

## Which ending to buy

**Mostly .com.** It's what people expect, it looks the most established, and it's what prospects type from memory.

When the .com versions of your best names are taken:

- **.co and .net are fine backups.** They read as normal business domains. Cloudflare sells both (it caps .co registrations at 5 years).
- **.org is usually a poor fit** unless the company is a nonprofit, because people read it as one.
- **A country ending (like .co.uk or .de)** can work if most prospects are in that country and the main site already uses it.
- **Skip the cheap new endings**, like .xyz, .top, .click or .online. Our take: they're popular with spammers because they cost so little, so filters and people trust them less.

> **Tip:** get the .com first, then fill gaps with .co or .net, rather than buying one name across many endings. getacmeoutreach.com plus tryacmeoutreach.com is better than getacmeoutreach.com plus getacmeoutreach.xyz.

## How many to buy

Work it out from how much you'll send each day:

```text
domains = daily cold emails / (2 mailboxes per domain x emails per mailbox per day)
```

Keep it to **2 mailboxes per domain**. Every mailbox on a domain shares that domain's reputation, so when one mailbox racks up spam complaints or bounces, the others on the same domain start landing in spam too. With 2 per domain, one bad mailbox can only drag down one other.

For example, at 30 emails per mailbox a day, each domain carries 60 emails a day. Sending 450 a day then needs 8 domains (450 / 60 = 7.5, rounded up). The 30 is an example: the warm-up guide will set the real daily limit per mailbox.

Buy one or two spares on top. New domains need a few weeks of [warm-up](essentials.md#warm-up) before they send at full volume, so a spare that's already warm can step in when another domain gets burned.

## Checklist before you buy

- [ ] Each name is clearly the brand, with a short word added
- [ ] No hyphens, numbers or salesy words
- [ ] .com where you can get it, .co or .net where you can't
- [ ] Nothing copies or misspells another brand, or your own
- [ ] Easy to say out loud on a call
- [ ] Enough domains for your daily volume at 2 mailboxes each, plus one or two spares

**Next:** [Buying domains on Cloudflare](buying-domains.md)
