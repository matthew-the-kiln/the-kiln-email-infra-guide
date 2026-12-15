# Buying domains on *Cloudflare*

Step by step: register your sending domains with Cloudflare, so each domain and its DNS live in one account.

> **Unverified:** these steps come from Cloudflare's docs and haven't been run end to end by the team yet. Expect small differences in the dashboard, and flag anything that doesn't match.

If you haven't picked names yet, start with [Choosing sending domains](choosing-domains.md).

## Why Cloudflare

- **One place for everything.** Domains registered with Cloudflare always use Cloudflare's [nameservers](glossary.md#dns), so the company you buy from and the company that answers DNS questions are the same account. That rules out the classic mistake of editing records in the wrong place.
- **No markup.** Cloudflare charges what the registry and ICANN charge, for the first year and for renewals. Renewals are at the registry's list price.
- **Privacy included.** Your personal details are hidden from public WHOIS lookups for free.

The tradeoff: while a domain is registered with Cloudflare, you can't point it at another DNS provider. To do that, you'd have to move the domain to another registrar. For sending domains that's rarely a problem.

## Before you start

- **A Cloudflare account with a verified email address.** Cloudflare won't register domains without one.
- **The account that should own the domains.** Decide this first. Moving domains to another account later means a transfer, and new domains can't be transferred anywhere for 60 days.
- **Your list of names**, checked against [the checklist](choosing-domains.md#checklist-before-you-buy).
- **The registrant's contact details:** first and last name, email, phone, street address, city, state, country and postal code. They must be accurate: wrong details can get the domain suspended or cancelled.
- **A way to pay.** The price for each domain shows when you search and at checkout.

## Step 1: Search for the domain

1. In the Cloudflare dashboard, open the **Register domains** page.
2. Type the name you want, for example `getacmeoutreach.com`, and select **Search**.
3. Check the results. Each available name shows its price.

> **Tip:** search for the exact name, not just keywords. Cloudflare suggests related names, and it's easy to click a close-but-wrong one.

## Step 2: Pick the domain and the term

1. Select **Purchase** next to the domain.
2. Under **Payment option**, choose how many years to register for. The expiry date and price update as you change it.

Most endings can be registered for up to 10 years. Some have their own limits: .co, for example, caps at 5.

Our take: register sending domains for 1 year. If one gets burned and you retire it, you haven't paid for years you won't use.

## Step 3: Enter the contact details

Fill in the registrant's details:

| Field | Required |
| --- | --- |
| First name, last name | Yes, at least 2 letters each |
| Email | Yes |
| Phone | Yes, with country code, numbers only |
| Address 1, city, state, country, postal code | Yes |
| Organization, address 2, extension | No |

Use plain English letters only (no accents or other scripts).

## Step 4: Pay and complete the purchase

1. Under **Payment**, choose how to pay.
2. Read and accept the agreements.
3. Select **Complete purchase**. Registration can take up to 30 seconds.

Repeat steps 1 to 4 for each domain. The checkout covers one domain at a time.

> **Watch out:** bought the wrong name? If you delete a domain within 5 days of registering it, it's released right away. After that, it goes into a redemption period instead.

## Step 5: Check the settings

Open the domain from **Manage domains** and check:

- **The registrant email is verified.** If Cloudflare sends a verification email to the registrant, click the link. An unverified email gets the domain put on hold, and Cloudflare swaps in parking nameservers until it's sorted.
- **Auto-renew is on.** It is by default. Cloudflare first tries to renew about 30 days before the domain expires, and makes the last attempt the day before. If a payment fails, it retries 3 more times, then you have to renew by hand.
- **WHOIS shows "Data Redacted"** for your personal details. Your state or province and country stay visible, as the rules require.

> **Watch out:** renewals are final and Cloudflare doesn't refund them. If you're retiring a domain, turn auto-renew off at least 30 days before it expires.

## Step 6: Write down what you bought

Keep one list of every sending domain, so renewals and retirements don't surprise anyone:

| Domain | Bought | Renews | Cloudflare account | Used for |
| --- | --- | --- | --- | --- |
| `getacmeoutreach.com` | 16 Dec 2026 | 16 Dec 2027 | Acme Outreach | Outbound, mailboxes 1 and 2 |
| `tryacmeoutreach.com` | 16 Dec 2026 | 16 Dec 2027 | Acme Outreach | Outbound, mailboxes 3 and 4 |

**Previous:** [Choosing sending domains](choosing-domains.md)

**Next:** [Adding an existing domain to Cloudflare](adding-domains.md), for domains bought somewhere else

---

Cloudflare steps and rules checked against Cloudflare's Registrar docs on 16 Dec 2026: [Register a new domain](https://developers.cloudflare.com/registrar/get-started/register-domain/), [FAQ](https://developers.cloudflare.com/registrar/faq/), [Renew domains](https://developers.cloudflare.com/registrar/account-options/renew-domains/), [WHOIS redaction](https://developers.cloudflare.com/registrar/account-options/whois-redaction/) and [Transfer out](https://developers.cloudflare.com/registrar/account-options/transfer-out-from-cloudflare/).
