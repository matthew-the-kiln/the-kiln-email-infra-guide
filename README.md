# The Kiln email infrastructure guide

How The Kiln sets up email infrastructure, in plain English: step-by-step guides, plus the essentials: the words you'll meet along the way.

## Reading the docs

Everything lives in [`docs/`](docs/) as Markdown. Each file reads on its own, diagrams included (they're Mermaid, which GitHub renders). The same docs are on the guide site, with search (Ctrl K or ⌘K), a reading time for each guide and the videos playing in the page.

Start with [Essentials](docs/essentials.md): 22 terms in plain English. The core six (DNS, MX, TXT, SPF, DKIM and DMARC) each get an analogy, a diagram, an example record and a common mistake. Every guide uses them.

The guides come in two parts.

### Part 1: Setting up

Read these in order:

1. [Choosing sending domains](docs/choosing-domains.md): what to name the domains you send cold email from, and which ending to buy
2. [Buying domains on Cloudflare](docs/buying-domains.md): registering them, step by step
3. [Adding an existing domain to Cloudflare](docs/adding-domains.md): moving the DNS of a domain bought elsewhere, like GoDaddy, to Cloudflare
4. [Setting up Google Workspace](docs/google-workspace.md): adding each sending domain to Workspace, creating its 2 mailboxes, and its MX, SPF, DKIM and DMARC records in Cloudflare
5. [Redirecting sending domains in bulk](docs/redirects.md): sending visitors of every sending domain to the main website with Cloudflare Bulk Redirects
6. [Connecting mailboxes to your sending tool](docs/connecting-mailboxes.md): connecting each mailbox to Instantly, Apollo or Smartlead with Google sign-in (OAuth)
7. [Forwarding replies from sending mailboxes to reps](docs/forwarding-replies.md): copying real replies from each sending mailbox to the rep's own address, without the warmup emails
8. [Warming up mailboxes](docs/warming-up.md): turning on warmup for every new mailbox with the same settings in each sending tool, and when it's ready for campaigns

### Part 2: Monitoring

Coming soon: guides for after launch, on watching the domains and mailboxes you set up and what to do when one starts to slip.

### Videos

To watch instead, [Video walkthroughs](docs/videos.md) has a recorded walkthrough for most of the setup, and each guide links to its part.

Link to a term with its heading anchor, like [`docs/essentials.md#spf`](docs/essentials.md#spf) or [`#mx-record`](docs/essentials.md#mx-record).
