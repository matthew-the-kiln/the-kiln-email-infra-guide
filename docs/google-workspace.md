# Setting up *Google Workspace*

Step by step: add each sending domain to your Google Workspace account, create its 2 mailboxes, and publish the DNS records in Cloudflare that let Gmail deliver and sign its email.

> **Video:** watch [Part I](videos.md#part-i-connecting-google-workspace-to-godaddy) and [Part II](videos.md#part-ii-setting-up-google-workspace-dns-and-verification) of the walkthrough.

## How it's set up

First decide which Google Workspace account the sending domains live in. Both work, and it's a choice to make per company:

- **The main account**, the one on your main domain (acme-outreach.com). Sending mailboxes sit in the same admin console and on the same bill as the team's everyday email.
- **A separate account just for outbound.** It's signed up on one of the sending domains, and the other sending domains join it. Cold email stays apart from the company's day-to-day Workspace.

Either way, every sending domain gets its own 2 mailboxes, and each one is added to the account as a **secondary domain** (apart from the one a separate outbound account was signed up on, see the tip below).

```mermaid
flowchart LR
    W["Google Workspace account: the main one, or one just for outbound"] --> A["getacmeoutreach.com"]
    W --> B["tryacmeoutreach.com and the other sending domains, 2 mailboxes each"]
    A --> A1["sam@getacmeoutreach.com"]
    A --> A2["alex@getacmeoutreach.com"]
```

> **Tip:** in a separate outbound account, the sending domain you signed up with is already the account's primary domain and was verified at sign-up. For that one domain, skip steps 1 and 2 and start at step 3. Signing up for the account itself isn't covered here.

Google offers two ways to add a domain, and only one fits outbound:

- **Secondary domain:** the domain gets its own users, each with their own mailbox. This is the one to use.
- **User alias domain:** existing users get a second address on the new domain, sharing one mailbox. Don't use this for sending domains: every domain would share the same mailboxes.

## Before you start

- **Super admin access** to the Google Workspace account you chose (main or outbound).
- **The sending domain active on Cloudflare.** See [Buying domains on Cloudflare](buying-domains.md) or [Adding an existing domain to Cloudflare](adding-domains.md).
- **Names for the 2 mailboxes** on each domain. Why 2: see [How many to buy](choosing-domains.md#how-many-to-buy).
- **Budget for the licenses.** Every user on a secondary domain is a paid Workspace license. On the Flexible plan, adding users raises the monthly bill automatically.
- **About 3 to 5 days.** Most steps take minutes, but Google asks you to wait between some of them:

| After | Wait |
| --- | --- |
| Adding the verification record | Up to 72 hours for Google to confirm the domain |
| Adding the MX record and activating Gmail | Up to 72 hours |
| Creating a user | Up to 24 hours before every Google service works for them |
| Activating Gmail | 24 to 72 hours before Google gives you the DKIM key |
| Turning on DKIM | Up to 48 hours before signing works |
| Setting up SPF and DKIM | 48 hours before adding DMARC |

Most of the time it's much faster. These are Google's upper limits.

> **Tip:** do steps 1 to 5 for every sending domain in one sitting, then come back for DKIM and DMARC a few days later. The waits overlap and the whole batch is done in one go.

## Step 1: Add the sending domain

1. Sign in to the Google Admin console and go to **Menu**, **Account**, **Domains**, **Manage domains**.
2. Select **Add a domain**.
3. Enter the sending domain, for example `getacmeoutreach.com`.
4. Choose **Secondary domain**.
5. Select **Add domain & start verification**.

## Step 2: Verify the domain

Google needs proof that you own the domain: a [TXT record](essentials.md#txt-record) with a code it gives you.

1. In the Admin console, select **Verify domain**. Choose Cloudflare if it's in the list of domain hosts, otherwise **My domain uses a different host**.
2. Copy the **TXT record** value. It starts with `google-site-verification=`.
3. In Cloudflare, open the domain, go to the **DNS Records** page and select **Add record**:

| Field | Enter |
| --- | --- |
| Type | `TXT` |
| Name | `@` |
| Content | The `google-site-verification=...` value you copied |
| TTL | Auto |

4. Select **Save**.
5. Back in the Admin console, select **Confirm**.

It can take up to 72 hours for Google to see the record, though it's usually minutes. Leave the record in place afterwards.

## Step 3: Add the MX record and activate Gmail

The [MX record](essentials.md#mx-record) tells other mail servers to deliver this domain's email to Gmail.

1. In Cloudflare, on the domain's **DNS Records** page, delete any MX records already there. They're left over from parking or another email service.
2. Select **Add record**:

| Field | Enter |
| --- | --- |
| Type | `MX` |
| Name | `@` |
| Mail server | `smtp.google.com` |
| Priority | `1` |
| TTL | Auto |

3. Select **Save**.
4. In the Admin console, go back to **Manage domains**, find the domain and select **Activate Gmail**.

Gmail can take up to 72 hours to start receiving for the domain.

## Step 4: Create the 2 mailboxes

1. In the Admin console, go to **Menu**, **Directory**, **Users** and select **Add new user**.
2. Enter the first and last name.
3. Under **Primary email**, type the username, then select the arrow next to `@` and choose the sending domain, for example `getacmeoutreach.com`.
4. Choose a password option.
5. Select **Add new user**, then **Copy password** or **Preview and send** to share the sign-in details, and **Done**.
6. Repeat for the second mailbox.

New users can take up to 24 hours before every Google service works for them.

## Step 5: Add the SPF record

[SPF](essentials.md#spf) lists the servers allowed to send for the domain. In Cloudflare, add:

| Field | Enter |
| --- | --- |
| Type | `TXT` |
| Name | `@` |
| Content | `v=spf1 include:_spf.google.com ~all` |
| TTL | Auto |

It ends in `~all` (soft fail), not `-all` (hard fail). For what each ending does and why we use `~all`, see [SPF](essentials.md#spf) in the essentials.

> **Watch out:** a domain gets exactly one SPF record. The Google verification record from step 2 is also a TXT on `@`, and that's fine: only records starting with `v=spf1` count. If a `v=spf1` record already exists, edit it to add `include:_spf.google.com` instead of adding a second one.

## Step 6: Turn on DKIM

[DKIM](essentials.md#dkim) signs every email so receivers can tell it really came from the domain. Google only hands out the key 24 to 72 hours after Gmail is activated for the domain, so this step usually happens on a later day.

1. In the Admin console, go to **Menu**, **Apps**, **Google Workspace**, **Gmail**, **Authenticate email**.
2. Under **Selected domain**, choose the sending domain.
3. Select **Generate new record**, choose **2048** as the key length and keep the prefix selector as `google`.
4. Select **Generate**. Don't select **Start authentication** yet.
5. In Cloudflare, add the key Google shows:

| Field | Enter |
| --- | --- |
| Type | `TXT` |
| Name | `google._domainkey` |
| Content | The value Google shows, starting `v=DKIM1; k=rsa; p=`, pasted as one line |
| TTL | Auto |

6. Back in the Admin console, select **Start authentication**.

Signing can take up to 48 hours to start working. Each domain needs its own key: repeat this step for every sending domain, switching **Selected domain** each time.

> **Watch out:** select **Start authentication** only after the record is saved in Cloudflare. Until you select it, Gmail signs with Google's fallback DKIM, not your domain's key, even with the record in place. [Step 9](#step-9-send-a-test-email) shows how to tell the two apart.

## Step 7: Add the DMARC record

[DMARC](essentials.md#dmarc) tells receivers what to do with email that fails SPF and DKIM. Google asks you to wait 48 hours after setting up SPF and DKIM before adding it.

In Cloudflare, add:

| Field | Enter |
| --- | --- |
| Type | `TXT` |
| Name | `_dmarc` |
| Content | `v=DMARC1; p=none; rua=mailto:dmarc@getacmeoutreach.com` |
| TTL | Auto |

`p=none` means failing email is still delivered, and you get reports about it. That's the right start: move to `quarantine` and then `reject` once the reports look clean.

`rua` is where the daily reports go. Google recommends a dedicated address, not someone's own inbox. A free [alias](essentials.md#alias) like `dmarc@` on one of the domain's mailboxes works. Sending reports to an address on another domain needs an extra record on that domain, so keep it on the same domain for now.

## Step 8: Check everything

Look up each record from your computer. On a Mac, open Terminal and run these one at a time (on Windows, use `nslookup -type=mx getacmeoutreach.com 1.1.1.1` and so on):

```bash
dig mx getacmeoutreach.com @1.1.1.1 +short
dig txt getacmeoutreach.com @1.1.1.1 +short
dig txt google._domainkey.getacmeoutreach.com @1.1.1.1 +short
dig txt _dmarc.getacmeoutreach.com @1.1.1.1 +short
```

Each answer should match what you added:

| Lookup | Expect |
| --- | --- |
| `mx` | `1 smtp.google.com.` and nothing else |
| `txt` on the domain | The `google-site-verification=...` record and one `v=spf1 include:_spf.google.com ~all` |
| `txt` on `google._domainkey` | `v=DKIM1; k=rsa; p=...` |
| `txt` on `_dmarc` | `v=DMARC1; p=none; ...` |

If you'd rather not use the terminal, Google's [Admin Toolbox Dig](https://toolbox.googleapps.com/apps/dig/) runs the same lookups in the browser, and [Check MX](https://toolbox.googleapps.com/apps/checkmx/) checks the MX and SPF setup for you.

## Step 9: Send a test email

The lookups show the records exist. A real email shows whether Gmail trusts them. Do this for each mailbox, once DKIM has been on for a while (step 6 can take up to 48 hours).

1. From the sending mailbox, send a short email to a Gmail or Google Workspace address **outside this account**, like a personal Gmail. Google says a test sent to yourself can't confirm DKIM.
2. Open the email in that inbox. Next to **Reply**, select **More** (⋮), then **Show original**.
3. At the top, Gmail sums up the checks. **SPF**, **DKIM** and **DMARC** should each say **PASS**, and the DKIM line should name the sending domain:

| Row | Expect |
| --- | --- |
| SPF | `PASS`, with an IP address |
| DKIM | `'PASS'` with domain `getacmeoutreach.com` |
| DMARC | `'PASS'` |

> **Watch out:** DKIM can say **PASS** and still be wrong. If its domain ends in `gappssmtp.com`, like `getacmeoutreach-com.20230601.gappssmtp.com`, that's **Google's fallback DKIM**: the key Google signs with when the domain's own DKIM isn't on yet. It isn't your domain, so it doesn't count toward DMARC, and DMARC passes on SPF alone. Finish [step 6](#step-6-turn-on-dkim) until DKIM names your domain.

4. To be sure, find the `Authentication-Results` line in the header below. It should read like this:

```text
spf=pass smtp.mailfrom=sam@getacmeoutreach.com;
dkim=pass header.i=@getacmeoutreach.com;
dmarc=pass (p=NONE) header.from=getacmeoutreach.com
```

If something doesn't pass:

| You see | What it means | Fix |
| --- | --- | --- |
| SPF `FAIL` or `SOFTFAIL` | The SPF record is missing or doesn't include Google | [Step 5](#step-5-add-the-spf-record) |
| DKIM `'PASS'` with a domain ending in `gappssmtp.com` | Google's fallback DKIM: your domain's own key isn't signing yet | [Step 6](#step-6-turn-on-dkim): check the status says it's authenticating, then wait and test again |
| No DKIM result at all | Nothing signed the email | [Step 6](#step-6-turn-on-dkim) |
| DMARC `FAIL` | Neither SPF nor DKIM passed for the domain in the From line | Fix SPF or DKIM first |
| No DMARC result | No DMARC record found | [Step 7](#step-7-add-the-dmarc-record) |

> **Tip:** **Copy to clipboard** on the Show original page, pasted into Google's [Messageheader](https://toolbox.googleapps.com/apps/messageheader/) tool, lays the same checks out in a table.

## Checklist

For each sending domain:

- [ ] Added as a **secondary domain** in Google Workspace
- [ ] Verified with the TXT record
- [ ] Only one MX record: `smtp.google.com`, priority 1
- [ ] Gmail activated
- [ ] 2 mailboxes created
- [ ] One SPF record with `include:_spf.google.com`
- [ ] DKIM record added and **Start authentication** selected
- [ ] DMARC record added, starting at `p=none`
- [ ] All four lookups match
- [ ] A test email to an outside Gmail shows **PASS** for SPF, DKIM and DMARC, with DKIM for your domain (not `gappssmtp.com`)

**Previous:** [Adding an existing domain to Cloudflare](adding-domains.md)

**Next:** [Redirecting sending domains in bulk](redirects.md)

---

Steps checked on 16 Dec 2026 against Google's Workspace Admin Help ([Add a secondary domain](https://knowledge.workspace.google.com/admin/domains/add-a-user-alias-domain-or-secondary-domain), [Verify with a TXT record](https://knowledge.workspace.google.com/admin/domains/verify-your-domain-with-a-txt-record), [MX records](https://knowledge.workspace.google.com/admin/domains/set-up-mx-records-for-google-workspace), [Add a user](https://knowledge.workspace.google.com/admin/users/add-an-account-for-a-new-user), [SPF](https://knowledge.workspace.google.com/admin/security/set-up-spf), [DKIM](https://knowledge.workspace.google.com/admin/security/set-up-dkim), [DMARC](https://knowledge.workspace.google.com/admin/security/set-up-dmarc)) and Cloudflare's [Create DNS records](https://developers.cloudflare.com/dns/manage-dns-records/how-to/create-dns-records/). The test email in step 9 checked on 17 Dec 2026 against Google's [Set up DKIM](https://knowledge.workspace.google.com/admin/security/set-up-dkim) Gmail's [Trace an email with its full headers](https://support.google.com/mail/answer/29436) and Google's [Enhance security for outgoing email (DKIM)](https://support.google.com/a/answer/180504), on the fallback key.
