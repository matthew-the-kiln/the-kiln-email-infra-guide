# Connecting mailboxes *to your sending tool*

Step by step: connect each Google Workspace mailbox to Instantly, Apollo or Smartlead with Google sign-in (OAuth), so the tool can send and read replies.

> **Unverified:** these steps come from each tool's help center and Google's docs, and haven't been run end to end by the team yet. The Apollo steps rest on excerpts of Apollo's help pages, so check those first.

## How OAuth works here

With OAuth, you sign in to the mailbox with Google and approve the tool's access. The tool never sees the mailbox's password, and access can be taken back from Google at any time.

Two things are true in all three tools:

- **A Google Workspace admin approves the tool once.** After that, every mailbox in the account can connect.
- **Mailboxes connect one at a time.** None of the three offers bulk sign-in for Google mailboxes. Their bulk CSV imports use app passwords, not OAuth.

## Before you start

- **The mailboxes, set up and working.** See [Setting up Google Workspace](google-workspace.md).
- **A Google Workspace admin** who can manage app access (a super admin can).
- **The sign-in details for each mailbox.**
- **A browser that allows pop-ups** from the tool. A private window helps when switching between mailboxes, because it doesn't remember the last Google account.
- **A plan with room for the mailboxes.** Plans limit how many you can connect: Instantly's free trial allows 2, and Apollo's limits depend on the plan.

<!-- tab-picker -->

## Step 1: Allow the tool in Google Workspace

Do this once for the whole Workspace account, not per mailbox.

1. Sign in to the Google Admin console and go to **Menu**, **Security**, **Access and data control**, **API controls**.
2. Select **Manage App Access** (some accounts show **Manage Third-Party App Access**).
3. Select **Configure new app**.
4. Search for your tool as described below, and select it.
5. Choose who it applies to: all users, or the organizational unit that holds the sending mailboxes. Select **Continue**.
6. Choose **Trusted**, select **Continue**, check the summary and select **Finish**.

Google says changes can take up to 24 hours, though they usually apply within minutes.

<!-- tabs -->

### Instantly

Instantly can only be found by its Client ID: searching "Instantly" by name doesn't work. Paste this into the search box:

```text
536726988839-pt93oro4685dtb1emb0pp2vjgjol5mls.apps.googleusercontent.com
```

The app shows up as **Instantly OAuth Email v1**. Instantly also shows the Client ID in its own window: **Email Accounts**, **Add or Buy Accounts**, **Connect existing accounts**, **Google**, **Option 1: oAuth**.

### Apollo

Search for **Apollo** by name. Apollo doesn't publish a Client ID.

Apollo says the admin *may* need to trust it: some Workspace accounts let users approve apps on their own. If you skip this step and linking a mailbox later fails with an "access blocked" error, come back and trust Apollo here.

### Smartlead

Smartlead is found by its Client ID, which Smartlead shows in its own window. Keep that window open while you do this step:

1. In Smartlead, go to **Sender Accounts** and select **+ Add**.
2. Choose **Smartlead's Infrastructure**, then **Google OAuth**.
3. Select **Copy Client ID** and paste it into the Admin console search box.

The app shows up as **Smartlead.ai**. Smartlead says the change takes about 10 minutes to apply.

<!-- /tabs -->

## Step 2: Connect each mailbox

<!-- tabs -->

### Instantly

1. In Instantly, go to **Email Accounts** and select **Add or Buy Accounts**.
2. Select **Connect existing accounts**, then **Google**, then **Option 1: oAuth**.
3. Select **Login**.
4. In the Google window, pick the mailbox, or select **Use another account** and sign in to it.
5. Select **Continue**, then **Allow**.

Repeat for every mailbox. Each one has to be connected on its own, even within the same Workspace account.

> **Video:** watch [Part V](videos.md#part-v-setting-up-instantly-oauth-and-email-warmups) of the walkthrough for this in Instantly.

### Apollo

1. In Apollo, go to **Settings**, **Outbound**, **Domains & Mailboxes**, and switch to the **Mailboxes only** view.
2. Select **Add email & domain**, then **Link a mailbox I already have**.
3. Choose **Google**.
4. Agree to the terms and select **Link mailbox**.
5. In the Google window, sign in to the mailbox, review the permissions and allow them.

Repeat for every mailbox. A mailbox can only be linked to one Apollo account at a time. If Apollo says you can't link mailboxes, an Apollo admin has to turn on mailbox linking for your user, or link it for you.

### Smartlead

1. In Smartlead, go to **Sender Accounts** and select **+ Add**.
2. Choose **Smartlead's Infrastructure**, then **Google OAuth**.
3. Select **Connect Account**.
4. In the Google pop-up, pick the mailbox, review the permissions and select **Allow**.
5. Wait to be sent back to Smartlead.

Repeat for every mailbox. Smartlead uses the name on the Google account as the sender name: to change it, change it in Google first, then reconnect the mailbox.

<!-- /tabs -->

## Step 3: Check the connection

<!-- tabs -->

### Instantly

On the **Email Accounts** page, the **Status** column should read **Active** for every mailbox.

If Google shows **This app is blocked**, step 1 isn't done, or the mailbox is in an organizational unit that isn't covered. Check that **Instantly OAuth Email v1** is listed as **Trusted** under **Manage App Access**, then retry in a private window.

### Apollo

Go to **Settings**, **Outbound**, **Domains & Mailboxes**, **Mailboxes only**. Every linked mailbox should be listed, with its status.

If Google shows **Access blocked** (`admin_policy_enforced`), the Workspace admin hasn't allowed Apollo: do step 1 for Apollo, then link again. If a mailbox later shows as disconnected, the mailbox's owner uses **Relink mailbox** rather than removing it.

### Smartlead

Every mailbox should show a green **Connected** status under **Sender Accounts**.

If Google shows **This app is blocked**, wait a few minutes for step 1 to apply and select **Connect Account** again. If the pop-up never opens, allow pop-ups for Smartlead. Smartlead doesn't email you when a mailbox disconnects, so check now and then with **Filter**, **Disconnected**.

<!-- /tabs -->

> **Watch out:** connected doesn't mean ready to send. New mailboxes need a few weeks of [warm-up](glossary.md#warm-up) before they send campaigns.

## Checklist

- [ ] The tool is **Trusted** in the Google Admin console, for the right organizational units
- [ ] Every mailbox connected with OAuth, one by one
- [ ] Every mailbox shows as active or connected in the tool
- [ ] No campaigns sending from new mailboxes until they're warmed up

**Previous:** [Redirecting sending domains in bulk](redirects.md)

**Next:** Warming up mailboxes (coming soon)

---

Steps checked on 16 Dec 2026 against Google's [Control which apps access Google Workspace data](https://knowledge.workspace.google.com/admin/apps/control-which-apps-access-google-workspace-data), Instantly's [Connect Google accounts via OAuth](https://help.instantly.ai/en/articles/6697278-how-to-connect-google-accounts-via-google-oauth-method) and [Google blocking app access](https://help.instantly.ai/en/articles/7930507-google-blocking-app-access), Apollo's [Link your mailbox](https://knowledge.apollo.io/hc/en-us/articles/4409127806093-Link-Your-Mailbox-to-Apollo), and Smartlead's [Google OAuth 1 click authentication](https://helpcenter.smartlead.ai/en/articles/18-gmailgoogle-oauth-1-click-authentication) and [Reconnect a disconnected account](https://helpcenter.smartlead.ai/en/articles/179-how-to-reconnect-a-disconnected-email-account-in-smartlead).
