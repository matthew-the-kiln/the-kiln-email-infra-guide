# Adding an existing domain *to Cloudflare*

Step by step: move the DNS of a domain bought somewhere else, like GoDaddy, to Cloudflare, so every sending domain is managed in one place.

If you bought the domain on Cloudflare, it's already set up: skip this guide.

> **Video:** watch [Part III.1](videos.md#part-iii1-transferring-domain-management-from-godaddy-to-cloudflare) and [Part III.2](videos.md#part-iii2-validating-if-transferred--testings) of the walkthrough.

## What changes and what doesn't

Adding a domain to Cloudflare moves its [DNS](essentials.md#dns): from now on, Cloudflare's nameservers answer for it and you edit its records in Cloudflare. The domain itself stays registered at GoDaddy, so renewals and billing stay there too.

```mermaid
flowchart LR
    R["GoDaddy, where the domain is registered"] -->|"Before"| G["GoDaddy nameservers"]
    R -->|"After"| C["Cloudflare nameservers"]
    C --> D["DNS records, edited in Cloudflare"]
```

Moving the registration itself to Cloudflare is a separate step (a transfer). You don't need it to manage the domain in Cloudflare.

## Before you start

- **A Cloudflare account**, the one that should manage the domain.
- **A GoDaddy login** with access to the domain.
- **Access to the GoDaddy account's email or 2-step verification app.** Domains with GoDaddy's Domain Protection ask for a one-time code before nameserver changes. If 2-step verification was turned on less than 24 hours ago, the code comes by email instead.
- **A quiet moment.** If the domain already sends or receives email, a missing record during the switch can interrupt it. Avoid doing this in the middle of a campaign.

> **Watch out:** GoDaddy sends at most 5 one-time codes per domain per action in 7 days. Changing nameservers over and over can lock you out of changing them again for days, so get them right the first time.

## Step 1: Back up the DNS records at GoDaddy

Optional, but worth the minute. It gives you a copy of every record to compare against in step 3, or to import into Cloudflare.

1. Sign in to GoDaddy and open your **Domain Portfolio**.
2. Select the domain to open its **Domain Settings**.
3. Select **DNS**, then choose **Export Zone File** from the **Actions** menu.

The file downloads to your computer. It's a standard zone file (BIND format), which Cloudflare can read.

## Step 2: Add the domain in Cloudflare

1. In the Cloudflare dashboard, go to **Domains** and select **Onboard a domain**.
2. Enter the domain without `www`, for example `getacmeoutreach.com`.
3. Choose how to add the DNS records. Let Cloudflare scan for them: it finds most existing records for you.
4. Select **Continue** and pick the **Free** plan.

Cloudflare then shows the records it found, and later the two nameservers it has assigned to the domain.

## Step 3: Review the DNS records

Cloudflare's scan looks for common record names and types, so it can miss some. Before you change any nameservers:

1. Compare the records Cloudflare found with your backup from step 1. Add anything missing.
2. Pay most attention to email records: [MX](essentials.md#mx-record), [SPF](essentials.md#spf), [DKIM](essentials.md#dkim) and [DMARC](essentials.md#dmarc). If one goes missing, email breaks when the nameservers switch.
3. Set every record used for email or verification to **DNS only** (grey cloud). Cloudflare turns proxying on by default for A, AAAA and CNAME records, and email records shouldn't go through the proxy. MX and TXT records are always DNS only.

> **Tip:** rather than adding missing records one by one, you can import the backup file. Once the domain is added, go to **DNS Records**, select **Import and Export**, and import the file. Untick **Proxy imported DNS records** so they come in as DNS only.

A brand-new domain with no records yet has nothing to review. Move on.

## Step 4: Turn off DNSSEC at GoDaddy

Only if it's on. Cloudflare's docs are firm on this: changing nameservers while DNSSEC is on can make the domain unreachable.

1. In GoDaddy, open the domain's **Domain Settings**.
2. Select **DNS**, then **DNSSEC**.
3. Select **Turn Off DNSSEC**, then **Remove**.

GoDaddy turns it off right away, but it can take up to 90 minutes to show in your account. You can turn DNSSEC back on later, through Cloudflare, once the domain is active.

## Step 5: Change the nameservers at GoDaddy

1. In Cloudflare, copy the two nameservers assigned to the domain. They end in `ns.cloudflare.com`, like `ada.ns.cloudflare.com`. If you've closed the setup screen, they're on the domain's **Overview** page.
2. In GoDaddy, open the domain's **Domain Settings**, then **DNS**, then the **Nameservers** tab, and select **Change Nameservers**.
3. GoDaddy warns that changing nameservers may break your website or email. Tick **I understand and wish to proceed with changing nameservers** and select **Continue**.
4. Choose **I'll use my own nameservers**.
5. Enter Cloudflare's two nameservers exactly as shown, and remove any GoDaddy ones.
6. Select **Save**, enter the one-time code if asked, and select **Continue**.

> **Watch out:** list only Cloudflare's two nameservers. If a GoDaddy nameserver stays in the list, Cloudflare won't activate the domain. And copy them exactly: one wrong letter and the domain stops resolving.

## Step 6: Check that it worked

**In Cloudflare.** The domain shows **Pending Nameserver Update** until Cloudflare sees the change. It checks after about a minute, then less and less often. You can ask it to check again from the domain's **Overview** page. Once it sees the new nameservers, the status changes to **Active** and Cloudflare emails you.

The switch usually takes under an hour, but GoDaddy says it can take up to 48 hours to update everywhere.

**From your own computer.** Ask a public DNS server which nameservers the domain uses. On a Mac, open Terminal and run:

```bash
dig ns getacmeoutreach.com @1.1.1.1 +short
```

On Windows, open Command Prompt and run:

```text
nslookup -type=ns getacmeoutreach.com 1.1.1.1
```

It worked when the answer lists only Cloudflare's two nameservers:

```text
ada.ns.cloudflare.com.
bob.ns.cloudflare.com.
```

Run it again with `8.8.8.8` (Google's DNS) in place of `1.1.1.1` to check a second source. If you'd rather use a website, [whatsmydns.net](https://www.whatsmydns.net/) shows the answer from servers around the world, though it can lag behind while old answers are cached.

**Then check the email records came across.** Look up the MX record the same way and compare it with your backup:

```bash
dig mx getacmeoutreach.com @1.1.1.1 +short
```

> **Watch out:** on the Free plan, Cloudflare deletes a domain that isn't active within 28 days. If it's still pending after a day or two, check the nameservers at GoDaddy again.

## Checklist

- [ ] DNS records backed up from GoDaddy
- [ ] Domain added to the right Cloudflare account, on the Free plan
- [ ] Records compared with the backup, nothing missing
- [ ] Email and verification records set to DNS only
- [ ] DNSSEC off at GoDaddy (if it was on)
- [ ] Only Cloudflare's two nameservers listed at GoDaddy
- [ ] Domain shows **Active** in Cloudflare
- [ ] `dig ns` shows Cloudflare's nameservers, and `dig mx` matches the backup

**Previous:** [Buying domains on Cloudflare](buying-domains.md)

**Next:** [Setting up Google Workspace](google-workspace.md)

---

Steps checked on 16 Dec 2026 against Cloudflare's docs ([Add a site](https://developers.cloudflare.com/fundamentals/manage-domains/add-site/), [Full setup](https://developers.cloudflare.com/dns/zone-setups/full-setup/setup/), [Domain status](https://developers.cloudflare.com/dns/zone-setups/reference/domain-status/), [Quick scan](https://developers.cloudflare.com/dns/zone-setups/reference/dns-quick-scan/), [Import and export](https://developers.cloudflare.com/dns/manage-dns-records/how-to/import-and-export/), [DNSSEC](https://developers.cloudflare.com/dns/dnssec/), [Proxy status](https://developers.cloudflare.com/dns/manage-dns-records/reference/proxied-dns-records/)) and GoDaddy's help pages ([Export zone file](https://www.godaddy.com/help/export-my-domains-zone-file-records-4166), [Change nameservers](https://www.godaddy.com/help/change-my-domain-nameservers-664), [DNSSEC](https://www.godaddy.com/help/turn-dnssec-on-or-off-6420), [One-time passwords](https://www.godaddy.com/help/what-is-a-one-time-password-32250)).
