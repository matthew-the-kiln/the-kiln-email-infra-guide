# Forwarding replies from sending mailboxes *to reps*

Step by step: send every real reply that lands in a sending mailbox to the rep's own address, and leave warmup emails behind, with one Google Admin console rule per mailbox.

## How it works

Replies to `sam@getacmeoutreach.com` land in that sending mailbox. A **content compliance rule** in the Google Admin console spots them as they arrive and sends a copy to Sam's own address, `sam@acme-outreach.com`. The sending mailbox keeps the original, so the sending tool still sees every reply.

The rule skips anything carrying the mailbox's **warmup tag**, the code every warmup email includes. Without that, the rep's inbox fills up with warmup emails.

```mermaid
flowchart LR
    P["Email to sam@getacmeoutreach.com"] --> M["Original lands in the sending mailbox"]
    M --> T["Sending tool sees the reply"]
    P --> R{"Contains the warmup tag?"}
    R -->|"No, a real reply"| S["Copy to sam@acme-outreach.com"]
    R -->|"Yes, warmup"| X["Not forwarded"]
```

Why a rule and not Gmail's own forwarding setting: an admin sets it in one place, no confirmation code goes back and forth for each mailbox, and Gmail's forwarding can't leave warmup emails behind.

> **Our take:** the forwarded copy is a heads-up. Answer in the sending tool (Instantly's Unibox, Smartlead's Master Inbox), so the reply goes out from the sending mailbox and the tool keeps tracking the conversation. Answering from `sam@acme-outreach.com` puts the main domain into a cold email thread.

## Before you start

- **An admin of the Workspace account that holds the sending mailboxes**, with the Gmail settings privilege (a super admin has it). That's the main account or the separate outbound one, whichever you chose in [Setting up Google Workspace](google-workspace.md#how-its-set-up).
- **Content compliance in your Workspace edition.** Not every edition has it. If **Compliance** in step 2 shows no **Content compliance** setting, yours doesn't.
- **The mailboxes connected and warming up.** See [Connecting mailboxes to your sending tool](connecting-mailboxes.md).
- **A list of who gets which mailbox's replies**, like this:

| Sending mailbox | Rep's own address | Warmup tag |
| --- | --- | --- |
| `sam@getacmeoutreach.com` | `sam@acme-outreach.com` | from step 1 |
| `alex@getacmeoutreach.com` | `alex@acme-outreach.com` | from step 1 |

<!-- tab-picker -->

## Step 1: Find each mailbox's warmup tag

<!-- tabs -->

### Instantly

In Instantly, go to **Email Accounts**, select a mailbox, then **Settings**, **Basic Warmup Settings**. The **warmup filter tag** is there.

It's one tag for your whole Instantly workspace, so every rule uses the same tag. Instantly puts it in the subject and at the bottom of every warmup email.

> **Watch out:** if anyone changes the tag or selects **Generate random**, every rule quietly starts forwarding warmup emails. Update every rule whenever the tag changes.

### Apollo

Apollo's warmup emails carry **`wbx`** in the subject, so that's the tag to filter on. Apollo also labels them **Apollo mailwarming** in the sending mailbox on its own, but the label doesn't stop forwarding: the rule acts the moment an email arrives, before Apollo gets to label it.

`wbx` is short, so a real reply that happens to contain it won't be forwarded (see the warning below).

If the mailboxes warm up in another tool, like Instantly, use that tool's tag instead.

### Smartlead

In Smartlead, go to **Sender Accounts**, open a mailbox and select the **Warm Up** tab. The **Custom Warmup Identifier Tag** is there. **Bulk Update** shows the tags for many mailboxes at once.

Each mailbox has its own tag, so each rule needs its own mailbox's tag. Smartlead puts it in the body of every warmup email, never in the subject.

<!-- /tabs -->

> **Watch out:** a short tag can turn up in a real reply by chance, and that reply then isn't forwarded. Where the tool lets you set the tag, make it long and random-looking.

## Step 2: Create the rule for one mailbox

1. Sign in to the Google Admin console and go to **Menu**, **Apps**, **Google Workspace**, **Gmail**, **Compliance**.
2. On the left, pick the top-level organization, or the organizational unit that holds the sending mailboxes. A rule applies to that unit and every unit below it.
3. Point to **Content compliance** and select **Configure**. If a rule already exists, select **Add another**.
4. Name the rule after the mailbox, like `Forward replies: sam@getacmeoutreach.com`.
5. Under **Email messages to affect**, tick **Inbound messages**.
6. Under **Add expressions that describe the content you want to search for in each message**, choose **If ALL of the following match the message**, then add these two with **Add**, **Advanced content match**:

| Location | Match type | Content |
| --- | --- | --- |
| Any envelope recipient | Equals | `sam@getacmeoutreach.com` (the sending mailbox) |
| Headers and body | Not contains text | The mailbox's warmup tag from step 1 |

7. Under **If the above expressions match, do the following**, choose **Modify message**.
8. Tick **Add more recipients**, select **Add**, choose **Basic** and enter the rep's address, `sam@acme-outreach.com`. Select **Save**.
9. Select **Save** at the bottom of the rule.

Google says changes can take up to 24 hours, though they usually apply within minutes.

## Step 3: Repeat for every mailbox

One rule per sending mailbox. In **Content compliance**, select **Add another** and repeat step 2 with the next mailbox's address, its rep and its warmup tag.

> **Tip:** two mailboxes on the same domain often go to two different reps, so check the list from "Before you start" as you go. A rule can add up to 100 recipients, so a mailbox whose replies should reach a whole team needs only one rule.

## Step 4: Test it

Wait until the rules apply, then for each mailbox:

1. From an address **outside** this Workspace account, like a personal Gmail, send an email to the sending mailbox.
2. The rep gets a copy at their own address.
3. The original is still in the sending mailbox, and the reply shows up in the sending tool.
4. In the rep's inbox, search for the warmup tag. Nothing should come up.

The test email has to come from outside: the rule only covers **inbound** messages, which Google defines as mail from outside the Workspace account.

## What doesn't get forwarded

- **Email from other mailboxes in the same Workspace account.** That's internal mail, not inbound, including any warmup between your own mailboxes.
- **Email to any other address on the domain**, like an alias or a catch-all. **Equals** only matches the exact mailbox address.
- **Anything containing the warmup tag**, as intended.

## Checklist

- [ ] Each sending mailbox's warmup tag noted
- [ ] One content compliance rule per mailbox: **Inbound messages**, **If ALL of the following match the message**
- [ ] Each rule matches its mailbox (**Any envelope recipient**, **Equals**) and skips its warmup tag (**Headers and body**, **Not contains text**)
- [ ] Each rule adds the right rep with **Add more recipients**, **Basic**
- [ ] A test email from outside reached the rep, and stayed in the sending mailbox and the tool
- [ ] No warmup emails in the reps' inboxes
- [ ] The team answers replies in the sending tool, not from their own address

**Previous:** [Connecting mailboxes to your sending tool](connecting-mailboxes.md)

**Next:** [Warming up mailboxes](warming-up.md)

---

Steps checked on 16 Dec 2026 against Google's Workspace Admin Help ([Advanced content filtering rules](https://knowledge.workspace.google.com/admin/gmail/advanced/set-up-rules-for-advanced-email-content-filtering), [Gmail routing settings](https://knowledge.workspace.google.com/admin/gmail/advanced/add-gmail-routing-settings), [Dual delivery](https://support.google.com/a/answer/9228551)), Instantly's [Warmup filters](https://help.instantly.ai/en/articles/5998398-warmup-filters-google-and-microsoft) and [Warmup settings explained](https://help.instantly.ai/en/articles/7988514-warmup-settings-explained), and Smartlead's [Filter Smartlead warmup emails in your inbox](https://helpcenter.smartlead.ai/en/articles/70-how-to-filter-smartlead-warmup-emails-in-your-inbox). Apollo's warmup tag checked on 17 Dec 2026 against Apollo's [Use Email Warmup to improve deliverability](https://knowledge.apollo.io/hc/en-us/articles/26772718460045-Use-Email-Warmup-to-Improve-Deliverability).
