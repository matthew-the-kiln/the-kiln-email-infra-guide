# Redirecting sending domains *in bulk*

Step by step: send anyone who visits a sending domain to your main website, for every sending domain at once, with Cloudflare's Bulk Redirects.

> **Video:** watch [Part IV](videos.md#part-iv-cloudflare-bulk-redirects) of the walkthrough.

## Why redirect, and why in bulk

Prospects who get a cold email often look up the sender's domain. If getacmeoutreach.com shows an error or a parked page, it looks fake. Redirecting it to acme-outreach.com, the main website, shows a real company instead.

**Bulk Redirects** keeps every sending domain's redirect in one list, in your Cloudflare account. Adding a new domain later means adding one line to that list. The alternative, a separate redirect rule set up inside each domain, means repeating the same setup for every domain you buy.

Redirects only touch website visits. Email keeps flowing exactly as before.

```mermaid
flowchart LR
    V["Someone visits getacmeoutreach.com"] --> C["Cloudflare checks the redirect list"]
    C -->|"301 redirect"| M["acme-outreach.com, the main website"]
    E["Email to sam@getacmeoutreach.com"] -->|"MX record, unchanged"| G["Gmail"]
```

## Before you start

- **Each sending domain active on Cloudflare**, in the same Cloudflare account. See [Adding an existing domain to Cloudflare](adding-domains.md) if it isn't.
- **The main website's address**, for example `https://acme-outreach.com`.
- **The list of sending domains** to redirect.

Bulk Redirects is free. The Free plan allows 5 redirect lists and 10,000 redirects across them, far more than outbound needs.

## Step 1: Point each domain at Cloudflare's proxy

A redirect only runs on visits that go through Cloudflare's proxy. A sending domain with no website usually has no record for that, so give it two. For each sending domain, on its **DNS Records** page, add:

| Type | Name | Content | Proxy status |
| --- | --- | --- | --- |
| `A` | `@` | `192.0.2.1` | Proxied (orange cloud) |
| `CNAME` | `www` | `getacmeoutreach.com` (the domain itself) | Proxied (orange cloud) |

`192.0.2.1` is an address reserved for examples, so it never points at a real server. Any address works here: visitors never reach it, because Cloudflare answers with the redirect first.

> **Tip:** if you skip this step, Cloudflare may offer to create the missing records when you save the redirect rule in step 4. Accepting that works too.

> **Watch out:** leave the email records alone. MX and TXT records can't be proxied and aren't affected. If the domain has other records that must not redirect, like a sending tool's tracking domain, keep those **DNS only** (grey cloud): redirects never see DNS-only traffic.

## Step 2: Decide the redirect settings

Every sending domain gets the same redirect. Whichever way you add them in step 3, these are the settings:

| Setting | Value | Meaning |
| --- | --- | --- |
| Source URL | `getacmeoutreach.com/` | The sending domain. No `https://`, so it covers both http and https. |
| Target URL | `https://acme-outreach.com/` | Where visitors end up |
| Status | `301` | A permanent redirect |
| Preserve query string | Off | Drop anything after `?` in the visited address |
| Include subdomains | On | Also redirect `www.getacmeoutreach.com` and any other proxied subdomain |
| Subpath matching | On | Also redirect every page, like `getacmeoutreach.com/pricing` |
| Preserve path suffix | Off | Send every page to the homepage, not to the same page on the main site |

## Step 3: Create the Bulk Redirect List

1. In the Cloudflare dashboard, go to your account's **Bulk redirects** page.
2. Under **Bulk Redirect Lists**, select **Create Bulk Redirect List**.
3. Name it, for example `sending-domains`, add a description, and select **Next**.
4. Add the redirects with a CSV file (option A) or by hand (option B).
5. Check the redirects Cloudflare shows, select **Next**, then **Continue to Redirect Rules**.

### Option A: Upload a CSV

Quickest for more than a few domains. Make one line per sending domain, with the settings from step 2 in this order: source, target, status, preserve query string, include subdomains, subpath matching, preserve path suffix.

```text
getacmeoutreach.com/,https://acme-outreach.com/,301,FALSE,TRUE,TRUE,FALSE
tryacmeoutreach.com/,https://acme-outreach.com/,301,FALSE,TRUE,TRUE,FALSE
```

Save it as a `.csv` file, for example `sending-domain-redirects.csv`, and upload it when the list asks for redirects (step 3, item 4). Don't add a header row: Cloudflare's format doesn't allow one.

### Option B: Add each redirect by hand

Fine for a handful of domains. When the list asks for redirects (step 3, item 4):

1. Select **Or, manually add URL redirects**.
2. Enter the **Source URL** (`getacmeoutreach.com/`), the **Target URL** (`https://acme-outreach.com/`) and the **Status** (`301`).
3. Open **Edit parameters** and set them as in step 2: **Include subdomains** and **Subpath matching** on, **Preserve query string** and **Preserve path suffix** off.
4. Repeat for each sending domain.

> **Watch out:** Preserve path suffix is on by default. Leave it on and `getacmeoutreach.com/pricing` goes to `acme-outreach.com/pricing`, which may not exist.

## Step 4: Create the Bulk Redirect Rule

The list on its own does nothing. A rule switches it on.

1. Under **Create Bulk Redirect Rule**, enter a name, for example `Sending domains to main site`.
2. Select the `sending-domains` list.
3. Select **Save and Deploy**.

## Step 5: Test it

Visit each sending domain in a private browser window, with and without `www` and with a made-up page like `/pricing`. Each should land on the main website's homepage.

Or check from the terminal (Mac, or Windows with `curl.exe`):

```bash
curl -sI https://getacmeoutreach.com/pricing
```

It worked when the answer starts with a 301 and points to the main site:

```text
HTTP/2 301
location: https://acme-outreach.com/
```

Then make sure email wasn't touched: `dig mx getacmeoutreach.com @1.1.1.1 +short` should still show `1 smtp.google.com.`

> **Tip:** if a redirect doesn't fire, Cloudflare's [Rules simulator](https://developers.cloudflare.com/rules/simulator/) shows whether the rule matches a given URL. The most common cause is a missing proxied record from step 1.

## Adding a domain later

1. Do step 1 for the new domain.
2. On the **Bulk redirects** page, open the `sending-domains` list and add one redirect by hand, with the settings from step 2.

The rule already points at the list, so there's nothing else to change.

## Checklist

- [ ] Every sending domain has a proxied `A` record on `@` and a proxied `CNAME` on `www`
- [ ] Email and tracking records left as they were (DNS only)
- [ ] One line per sending domain in the `sending-domains` list
- [ ] Bulk Redirect Rule saved and deployed
- [ ] Each domain, its `www` and a made-up page all land on the main website
- [ ] MX records unchanged

**Previous:** [Setting up Google Workspace](google-workspace.md)

**Next:** [Connecting mailboxes to your sending tool](connecting-mailboxes.md)

---

Steps checked on 16 Dec 2026 against Cloudflare's docs: [Bulk Redirects](https://developers.cloudflare.com/rules/url-forwarding/bulk-redirects/), [Create in the dashboard](https://developers.cloudflare.com/rules/url-forwarding/bulk-redirects/create-dashboard/), [Parameters](https://developers.cloudflare.com/rules/url-forwarding/bulk-redirects/reference/parameters/), [CSV format](https://developers.cloudflare.com/rules/url-forwarding/bulk-redirects/reference/csv-file-format/), [Availability](https://developers.cloudflare.com/rules/url-forwarding/) and [Proxy status](https://developers.cloudflare.com/dns/proxy-status/).
