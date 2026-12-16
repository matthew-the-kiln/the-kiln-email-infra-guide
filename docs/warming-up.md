# Warming up *mailboxes*

Step by step: turn on warmup for every new sending mailbox in Instantly, Apollo or Smartlead, with the same settings everywhere, and know when it's ready for campaigns.

## How it works

A new mailbox that suddenly sends cold email looks like spam to Gmail and Outlook. [Warm-up](essentials.md#warm-up) builds trust first: the sending tool trades small batches of emails between your mailbox and thousands of others in its network, opens them, replies to some and rescues any that land in spam. Each day the batch gets a little bigger.

These are our settings for every new mailbox:

| Setting | Value |
| --- | --- |
| Start | 10 warmup emails a day |
| Ramp | Up by 2 a day |
| Maximum | 30 warmup emails a day |
| Reply rate | 30% |
| Campaigns | Only after at least 2 weeks of warmup |
| After that | Warmup stays on for as long as the mailbox sends |

```mermaid
flowchart LR
    A["Day 1: about 10 a day"] --> B["Up by 2 a day"]
    B --> C["About day 11: 30 a day"]
    C --> D["Day 15 or later: campaigns start, warmup stays on"]
```

> **Watch out:** Instantly and Smartlead have no "start at" setting. You set the maximum, the daily increase and the reply rate, and the ramp starts low on its own. In Instantly it starts at 1 a day, so with +2 a day it reaches 30 around day 15. Only Apollo takes the starting number of 10.

## Before you start

- **The mailboxes connected to your sending tool.** See [Connecting mailboxes to your sending tool](connecting-mailboxes.md).
- **The warmup tag in mind.** The forwarding rules from [Forwarding replies from sending mailboxes to reps](forwarding-replies.md) skip anything carrying it. If you change a tag here, update those rules.
- **For Apollo: a paid plan.** Warmup is for mailboxes on your own domain, so Google Workspace qualifies. Apollo includes 1 warmup mailbox per seat, then charges 200 credits per mailbox every 30 days.

<!-- tab-picker -->

## Step 1: Turn on warmup

<!-- tabs -->

### Instantly

For one mailbox: on the **Email Accounts** page, select the **flame icon** on the right of its row.

For many at once: tick the mailboxes (or **Select All Results**), select the three dots at the top right, then **Enable warmup**.

Warmup starts sending after the next midnight UTC.

### Apollo

1. Go to **Settings**, **Outbound**, **Domains & Mailboxes**, and switch to the **Mailboxes only** view.
2. Turn on **Start warm up** for the mailbox. For many at once, tick them and select **Start warmup**.
3. Apollo asks you to **Sign in with Google** for each mailbox. This is a separate sign-in for Apollo's warmup network, on top of the one from connecting the mailbox.

Apollo then asks for the settings in step 2.

### Smartlead

1. Go to **Email Accounts**, open the mailbox and select the **Warm Up** tab.
2. Turn on **Enable Email Warmup**, and turn on **Daily Rampup** at the same time. Smartlead says turning on the ramp later doesn't work as intended.

For many at once: tick the mailboxes on **Email Accounts** and select **Bulk Update**. Set **Bulk Update Warmup Status** and **Daily Ramp-Up** there, along with the settings in step 2.

<!-- /tabs -->

## Step 2: Set the warmup settings

<!-- tabs -->

### Instantly

Open the mailbox, select **Settings** and scroll to **Warmup settings**. For many mailboxes at once, tick them and select **Edit Accounts**.

| Setting | Value |
| --- | --- |
| Daily warmup limit | `30` |
| Increase per day | `2` |
| Reply rate % | `30` |
| Disable slow warmup | Off (leave it unticked: it skips the ramp, and Instantly says not to use it on new mailboxes) |
| Warmup filter tag | Leave it as it is. The forwarding rules use it. |

Select **Save**.

### Apollo

| Setting | Value |
| --- | --- |
| Schedule | **Progressive** |
| Minimum emails per day | `10` |
| Maximum emails per day | `30` |
| Reply rate per day | `30` |
| End date | At least 2 weeks out. See step 4 for keeping warmup on after that. |

Select **Warm up mailbox**.

### Smartlead

In the mailbox's **Warm Up** tab:

| Setting | Value |
| --- | --- |
| Total number of warm up emails per day | `30` (a new mailbox starts at 40, so lower it) |
| Daily Rampup | On, increase of `2` |
| Randomise number of warm up emails per day | Off |
| Reply Rate (%) | `30` |
| Custom Warmup Identifier Tag | Leave it as it is. The forwarding rules use it. |

Select **Update**. With **Bulk Update**, the same settings are **Total Daily Emails**, **Daily Ramp-Up** and **Reply Rate**.

<!-- /tabs -->

## Step 3: Wait 2 weeks and watch the health

Leave the mailbox alone for at least 2 weeks: no campaigns, no bulk sending. Check its warmup health every few days.

<!-- tabs -->

### Instantly

The **Health Score** column on **Email Accounts**, or the mailbox's **Warmup** tab. It's the share of warmup emails that reached the inbox over the last 7 days. Wait until it's above 90%.

### Apollo

The **Warmup** column in the **Mailboxes only** view shows each mailbox's warmup status.

### Smartlead

The mailbox's **Warm Up** tab shows its warmup reputation, and its **Overview** tab shows inbox against spam day by day. Wait until the reputation holds at about 90%. Below about 75% means mail is landing in spam.

<!-- /tabs -->

> **Watch out:** a mailbox whose health won't climb usually has a DNS problem. Check its records with steps 8 and 9 of [Setting up Google Workspace](google-workspace.md#step-8-check-everything): the lookups, then a test email that should show **PASS** for SPF, DKIM and DMARC.

## Step 4: Start campaigns, keep warmup on

After 2 weeks, with healthy numbers, the mailbox can join campaigns. **Leave warmup on**: it keeps running in the background for as long as the mailbox sends, which keeps its reputation steady.

In Apollo, warmup stops at the end date you set in step 2. Move the end date out before it passes, so warmup keeps running.

## Checklist

- [ ] Warmup on for every new sending mailbox
- [ ] Maximum 30 a day, up by 2 a day, reply rate 30% (Apollo: minimum 10, **Progressive**)
- [ ] Instantly: **Disable slow warmup** left off
- [ ] Warmup tags unchanged, or the forwarding rules updated to match
- [ ] At least 2 weeks of warmup, with healthy numbers, before the first campaign
- [ ] Warmup still on once campaigns run (Apollo: end date moved out)

**Previous:** [Forwarding replies from sending mailboxes to reps](forwarding-replies.md)

**Next:** Monitoring (coming soon)

---

Steps checked on 17 Dec 2026 against Instantly's [Enable warmup](https://help.instantly.ai/en/articles/5975330-how-to-enable-warmup), [Warmup settings](https://help.instantly.ai/en/articles/7988514-warmup-settings), [When your email account is ready for campaigns](https://help.instantly.ai/en/articles/13938078-when-your-email-account-is-ready-for-campaigns) and [Warmup health score](https://help.instantly.ai/en/articles/13939939-warmup-health-score), Apollo's [Use Email Warmup to improve deliverability](https://knowledge.apollo.io/hc/en-us/articles/26772718460045-Use-Email-Warmup-to-Improve-Deliverability), and Smartlead's [Enable AI email account warm-ups](https://helpcenter.smartlead.ai/en/articles/52-how-to-enable-ai-email-account-warm-ups), [Bulk update warmup](https://helpcenter.smartlead.ai/en/articles/269-how-to-bulk-update-warmup-for-mailboxes) and [Daily ramp-up](https://helpcenter.smartlead.ai/en/articles/164-understanding-the-daily-ramp-up-feature-in-smartlead-s-email-warm-up).
