# Essentials

The words you'll meet setting up email infrastructure, in plain English, with a picture of what happens behind the scenes.

## How email gets delivered and trusted

### DNS

The Domain Name System: the public directory that tells the internet where to find everything about a domain, including where its email goes and who's allowed to send it.

**Think of it as:** a phonebook for domains.

Every time an email is sent to or from acme-outreach.com, some server looks up acme-outreach.com in DNS. The answers come back as records: small lines of text like [MX](#mx-record), [TXT](#txt-record) and [CNAME](#cname). Nothing about email works until those records are right.

Two companies are involved, and they're often confused:

- **Registrar:** the company you bought the domain from (Namecheap, GoDaddy, Porkbun). It holds your ownership and says which nameservers are in charge.
- **Nameserver:** the company that actually answers DNS questions for the domain (often Cloudflare, sometimes the registrar itself). Your records live here.

**Behind the scenes:** when a mail server wants to know about acme-outreach.com, it asks a DNS resolver. The resolver checks which nameservers the registrar listed (here, Cloudflare), asks those nameservers, and hands the answer back.

```mermaid
flowchart TD
    A["Receiving mail server"] -->|"Asks about acme-outreach.com"| B["DNS resolver"]
    B -->|"Who's in charge?"| C["Registry, set by your registrar"]
    C -->|"Points to"| D["Cloudflare nameservers"]
    D -->|"Answers"| E["MX and TXT records go back to the mail server"]
```

**Example record** (the nameserver setting at the registrar):

```text
acme-outreach.com.   NS   ada.ns.cloudflare.com.
acme-outreach.com.   NS   bob.ns.cloudflare.com.
```

| Part | Meaning |
| --- | --- |
| `acme-outreach.com.` | The domain the record is about. The trailing dot means "this is the full name". |
| `NS` | Record type: nameserver. It says who answers DNS questions for this domain. |
| `ada.ns.cloudflare.com.` | The nameserver itself. Two are listed so one can take over if the other is down. |

> **Common mistake:** editing records at the registrar while the nameservers point to Cloudflare. The registrar's DNS page still lets you type, but nobody reads it. Make changes wherever the nameservers point.

### MX record

A DNS record that says which mail server receives email for a domain.

**Think of it as:** the mailroom address for a building.

Without an MX record, nobody can email sam@acme-outreach.com. With the wrong one, mail goes to a provider you don't use and disappears. Each MX record has a priority number: lower numbers are tried first.

**Behind the scenes:** the sender's server looks up the MX record for the part after the @, connects to that mail server and hands the message over. The provider then files it into the right mailbox.

```mermaid
flowchart LR
    A["Someone emails sam@acme-outreach.com"] --> B["Their server looks up the MX record"]
    B --> C["Google or Microsoft mail server"]
    C --> D["Sam's inbox"]
```

**Example record** (Google Workspace):

```text
acme-outreach.com.   3600   MX   1   smtp.google.com.
```

| Part | Meaning |
| --- | --- |
| `acme-outreach.com.` | The domain receiving mail. Most DNS dashboards show this as `@`. |
| `3600` | The [TTL](#ttl): how many seconds other servers may cache this answer. |
| `MX` | Record type: mail exchanger. |
| `1` | Priority. Lower is tried first. Google uses `1` for its single record. |
| `smtp.google.com.` | Google Workspace's mail server. |

For **Microsoft 365**, the value is `<MX token>.mail.protection.outlook.com` with a priority lower than any other MX record (for example `0`). The token is specific to your domain: copy it from the Microsoft 365 admin center under Settings, Domains, then your domain.

Google Workspace domains set up before 2023 may still have the older five records that start with `aspmx`. Google still supports them, so there's no need to change a working setup.

> **Common mistake:** leaving the old provider's MX records in place when moving to Google or Microsoft. Mail then gets split between two providers and some of it never shows up. Delete every MX record that isn't the new provider's.

### TXT record

A DNS record that holds a line of text. Email uses it to publish rules and proof that other servers read.

**Think of it as:** a sticky note on the front door.

TXT records do several unrelated jobs: proving to Google or Microsoft that you own the domain, publishing your [SPF](#spf) guest list, your [DKIM](#dkim) public key (for Google) and your [DMARC](#dmarc) rules. A domain can have many TXT records, each on its own host.

**Behind the scenes:** TXT records don't do anything by themselves. A server that cares, like a receiving mail server checking SPF, looks up the TXT record at a specific host and reads the text.

**Example record** (domain ownership check for Google Workspace):

```text
acme-outreach.com.   3600   TXT   "google-site-verification=rXOxyZounnZasA8Z7oaD3c14JdjS9aKSWvsR1EbUSIQ"
```

| Part | Meaning |
| --- | --- |
| `acme-outreach.com.` | The host. `@` in most dashboards. DKIM and DMARC use other hosts, like `_dmarc`. |
| `3600` | The [TTL](#ttl) in seconds. |
| `TXT` | Record type: text. |
| `"google-site-verification=..."` | The text itself. Google gives you this value and checks it's there before turning on Gmail. |

> **Common mistake:** typing the full name as the host, like `_dmarc.acme-outreach.com`, in a dashboard that adds the domain for you. The record ends up at `_dmarc.acme-outreach.com.acme-outreach.com` and nobody finds it. Most dashboards (Cloudflare included) want just `_dmarc` or `@`.

### SPF

Sender Policy Framework: a TXT record listing the servers allowed to send email for your domain.

**Think of it as:** the guest list at the door.

If acme-outreach.com sends through Google Workspace, its SPF record says "Google's servers are on the list". A server that isn't on the list and claims to send for acme-outreach.com fails the check.

**Behind the scenes:** the receiving server looks at the hidden return address on the email (the "envelope from", which bounces go back to), fetches that domain's SPF record and checks whether the sending server's IP address is covered.

```mermaid
flowchart TD
    A["Email arrives from a server claiming acme-outreach.com"] --> B["Receiver fetches the SPF record from DNS"]
    B --> C{"Is the sending server on the guest list?"}
    C -->|"Yes"| D["SPF pass"]
    C -->|"No"| E["SPF fail"]
```

**Example record** (Google Workspace, on host `@`):

```text
v=spf1 include:_spf.google.com ~all
```

| Part | Meaning |
| --- | --- |
| `v=spf1` | "This is an SPF record." Every SPF record starts with it. |
| `include:_spf.google.com` | Add Google Workspace's sending servers to the list. |
| `~all` | Anyone else is a soft fail: suspicious, but don't reject on SPF alone. Google recommends `~all`. |

For **Microsoft 365**, the include is `include:spf.protection.outlook.com`, and Microsoft's example ends in `-all` (hard fail): `v=spf1 include:spf.protection.outlook.com -all`. If you send through both, put both includes in one record: `v=spf1 include:_spf.google.com include:spf.protection.outlook.com ~all`.

**The ending: `~all`, `-all` and the others.** The last part of the record says what to do with a server that isn't on the list. The symbol in front of `all` sets how strict it is:

| Ending | Name | What the receiver is told | Use it? |
| --- | --- | --- | --- |
| `-all` | Hard fail | Anyone not on the list is not allowed to send. The receiver may reject the email outright. | Strictest. Fine once everything that sends for the domain is listed, but it can bounce forwarded email. |
| `~all` | Soft fail | Anyone not on the list is probably not allowed. Accept the email, but treat it as suspicious. | **What we use.** Google recommends it. |
| `?all` | Neutral | No opinion about anyone not on the list. | No. It's almost the same as having no SPF policy. |
| `+all` | Pass | Anyone at all may send for the domain. | Never. It lets anyone send as you and pass SPF. |

With [DMARC](#dmarc) in place, the gap between `~all` and `-all` mostly closes: DMARC counts both a soft fail and a hard fail as "SPF didn't pass", and the DMARC policy (`p=none`, `quarantine` or `reject`) decides what happens. The real difference: some receivers act on a hard fail straight away and reject the email before DMARC gets to check DKIM. Forwarded email is where that hurts. Forwarding breaks SPF (the forwarding server isn't on your list), but DKIM usually survives and would have passed DMARC on its own.

> **Our take:** end every sending domain's SPF record with `~all`. Let DMARC do the enforcing.

> **Common mistake:** adding a second SPF record for a new tool instead of adding an `include:` to the first one. Two SPF records on the same host count as an error and both fail. Keep one record, and stay under 10 DNS lookups across all includes.

### DKIM

DomainKeys Identified Mail: a digital signature on every email that proves it came from your domain and wasn't changed on the way.

**Think of it as:** a wax seal on the envelope.

Your mail provider signs each outgoing email with a private key only it has. You publish the matching public key in DNS. Anyone receiving the email can check the seal with the public key. Unlike SPF, the seal survives forwarding, because it travels with the message.

**Behind the scenes:** the signature sits in a header on the email and names a [selector](#selector). The receiver uses the selector to find the public key in DNS and checks that the signature matches the message.

```mermaid
sequenceDiagram
    participant S as Acme's mail provider
    participant R as Receiving server
    participant D as DNS
    Note over S: Signs the email with the private key
    S->>R: Sends the email with the signature attached
    R->>D: Asks DNS for the public key
    D-->>R: Returns the public key
    Note over R: Checks the signature against the email. A match means DKIM pass.
```

**Example record** (Google Workspace, a TXT record on host `google._domainkey`):

```text
v=DKIM1; k=rsa; p=MIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8AMIIBCgKCAQEAu1x...
```

| Part | Meaning |
| --- | --- |
| `google._domainkey` | The host. `google` is the [selector](#selector), Google's default. |
| `v=DKIM1` | "This is a DKIM key." |
| `k=rsa` | The type of key. |
| `p=MIIB...` | The public key itself. Google generates it in the Admin console. Pick 2048-bit if your DNS host supports it. |

For **Microsoft 365**, DKIM uses two [CNAME](#cname) records instead of a TXT record, so Microsoft can rotate the keys for you. The hosts are always `selector1._domainkey` and `selector2._domainkey`. For a custom domain added since May 2025, with an initial domain of acmeoutreach.onmicrosoft.com, the targets look like this:

```text
selector1._domainkey   CNAME   selector1-acme-outreach-com._domainkey.acmeoutreach.r-v1.dkim.mail.microsoft
selector2._domainkey   CNAME   selector2-acme-outreach-com._domainkey.acmeoutreach.r-v1.dkim.mail.microsoft
```

| Part | Meaning |
| --- | --- |
| `selector1-acme-outreach-com` | The selector plus your domain, with dots turned into dashes. |
| `acmeoutreach` | The start of your tenant's initial `onmicrosoft.com` domain. |
| `r-v1` | Microsoft assigns the letter (`r` or `n`). Copy it, don't guess it. |
| `dkim.mail.microsoft` | Microsoft's DKIM key host. |

Domains added before May 2025 use the older format, ending in `.acmeoutreach.onmicrosoft.com`. Always copy the exact values from the Microsoft Defender portal (Email authentication settings, DKIM tab).

> **Common mistake:** publishing the DKIM record and never turning signing on. In Google Admin you still have to click "Start authentication". In Microsoft Defender you still have to switch on "Sign messages for this domain with DKIM signatures". Until then, the key sits in DNS and nothing gets signed.

### DMARC

Domain-based Message Authentication, Reporting and Conformance: a TXT record that tells receivers what to do when an email fails SPF and DKIM, and where to send reports.

**Think of it as:** the bouncer's rules for anyone not on the list.

SPF and DKIM check things, but they don't say what happens next. DMARC does. It also adds one important rule: the domain that passed has to match the domain in the From line people see. That's what stops someone from putting acme-outreach.com in the From line while passing SPF with their own domain.

**Behind the scenes:** the receiver takes the SPF and DKIM results, checks whether at least one passed and matches the From domain, and if not, follows the policy in your DMARC record.

```mermaid
flowchart TD
    A["SPF result"] --> C{"At least one passed and matches the From domain?"}
    B["DKIM result"] --> C
    C -->|"Yes"| D["DMARC pass: deliver"]
    C -->|"No"| E["DMARC fail: apply the policy"]
    E -->|"p=none"| F["Deliver and report it"]
    E -->|"p=quarantine"| G["Send to spam"]
    E -->|"p=reject"| H["Bounce it"]
```

**Example record** (a TXT record on host `_dmarc`):

```text
v=DMARC1; p=none; rua=mailto:dmarc@acme-outreach.com
```

| Part | Meaning |
| --- | --- |
| `_dmarc` | The host. DMARC always lives here. |
| `v=DMARC1` | "This is a DMARC record." |
| `p=none` | The policy for failing email: `none` (deliver, just report), `quarantine` (spam folder) or `reject` (bounce). |
| `rua=mailto:dmarc@acme-outreach.com` | Where receivers send daily summary reports. |

Google and Microsoft both say to start at `p=none`, read the reports, then move to `quarantine` and later `reject`. Google suggests waiting 48 hours after setting up SPF and DKIM before adding DMARC.

> **Common mistake:** jumping straight to `p=reject` on a domain that also sends through other tools (a CRM, a billing system, a sequencer). Anything those tools send without SPF or DKIM set up for your domain starts bouncing. Start at `p=none` and check the reports first.

## Setup terms

### CNAME

A DNS record that points one name at another name, so the answer comes from wherever it points.

Microsoft 365 uses CNAMEs for [DKIM](#dkim), and sending tools use them for tracking links, like `track.acme-outreach.com` pointing at the tool's server.

### A record

A DNS record that points a name at an IPv4 address, like `acme-outreach.com` to `203.0.113.10`.

It's what makes a website load. Email doesn't use it directly, but most sending domains point it at a simple page or a redirect to the main site.

### TTL

Time to live: how many seconds other servers may cache a DNS answer before asking again.

A TTL of `3600` means a change can take up to an hour to show everywhere. Lower it to `300` a day before a planned change, and raise it back after.

### Propagation

The wait between changing a DNS record and every server seeing the new value.

It's usually minutes, and it depends on the old record's [TTL](#ttl). Providers still say to allow up to 48 hours, so don't panic if a check fails right after a change.

### Selector

The name that tells a receiver which [DKIM](#dkim) key to fetch, so one domain can have several keys at once.

Google's default selector is `google` (host `google._domainkey`). Microsoft 365 uses `selector1` and `selector2`.

### Tenant

Your organization's own account inside Microsoft 365, with its users, domains and settings.

Every tenant comes with an initial domain like `acmeoutreach.onmicrosoft.com`. It shows up in Microsoft's [DKIM](#dkim) records.

### Alias

An extra email address that delivers to an existing mailbox instead of being a mailbox of its own.

sales@acme-outreach.com can be an alias of sam@acme-outreach.com. Aliases are free in Google Workspace and Microsoft 365, but you can't log in as one.

### Catch-all

A domain setting that accepts email sent to any address, even ones that don't exist.

Email to `typo@acme-outreach.com` lands in a chosen mailbox instead of bouncing. On prospect domains, catch-alls make email verification tools return "unknown" because every address looks valid.

## Reputation terms

### Sender reputation

The score mailbox providers like Gmail and Outlook keep for your domain and sending servers, based on how people react to your email.

It decides whether you land in the inbox or spam. Bounces, spam complaints and sudden jumps in volume lower it.

### Warm-up

Raising a new mailbox or domain's sending volume slowly so providers learn to trust it.

A common ramp starts at 10 to 20 emails a day and grows over 2 to 4 weeks. Sending 500 cold emails on day one from a new domain is a fast way to the spam folder. Our settings for each sending tool are in [Warming up mailboxes](warming-up.md).

### Hard bounce

An email rejected for good, usually because the address or domain doesn't exist.

Remove hard-bounced addresses right away. Sending to them again tells providers your list is old or careless.

### Soft bounce

An email rejected for now, for a reason that might clear up, like a full mailbox or a busy server.

The sending server retries for a while. If the same address keeps soft bouncing, treat it as a [hard bounce](#hard-bounce).

### Spam rate

The share of your emails that recipients mark as spam.

Google's sender guidelines say to keep it under 0.1% and never reach 0.3%, as measured in Google Postmaster Tools. That's 1 complaint per 1,000 emails.

### Throttling

When a receiving server slows down how much email it accepts from you, usually by sending back "try again later".

It's an early warning about volume or reputation. Ease off, because pushing harder makes it worse.

### Blacklist

A public list of domains and IP addresses known for sending spam, also called a blocklist. Spamhaus is the best known.

Many receivers check these lists before accepting email. Getting listed can block delivery everywhere at once, and getting removed takes a request to the list's owner.

### Inbox placement

Where your emails actually land: the inbox, the promotions tab or the spam folder.

"Delivered" only means the server accepted the email. Inbox placement is what counts, and you test it by sending to seed mailboxes at Gmail and Outlook.

---

Google Workspace and Microsoft 365 record values checked against the official docs on 16 Dec 2026: Google's [MX](https://knowledge.workspace.google.com/admin/domains/set-up-mx-records-for-google-workspace), [SPF](https://knowledge.workspace.google.com/admin/security/set-up-spf), [DKIM](https://knowledge.workspace.google.com/admin/security/set-up-dkim) and [DMARC](https://knowledge.workspace.google.com/admin/security/set-up-dmarc) pages, and Microsoft's [DNS records](https://learn.microsoft.com/en-us/microsoft-365/enterprise/external-domain-name-system-records), [SPF](https://learn.microsoft.com/en-us/defender-office-365/email-authentication-spf-configure), [DKIM](https://learn.microsoft.com/en-us/defender-office-365/email-authentication-dkim-configure) and [DMARC](https://learn.microsoft.com/en-us/defender-office-365/email-authentication-dmarc-configure) pages. SPF endings checked against the SPF and DMARC specs on 16 Dec 2026: [RFC 7208](https://www.rfc-editor.org/rfc/rfc7208) (sections 2.6 and 4.6.2) and [RFC 7489](https://www.rfc-editor.org/rfc/rfc7489) (sections 4.2 and 10.1).
