# The Kiln email infrastructure guide

How The Kiln sets up email infrastructure, in plain English: step-by-step guides plus a glossary of the words you'll meet along the way.

## Reading the docs

Everything lives in [`docs/`](docs/) as Markdown. Open a file on GitHub and it reads on its own, diagrams included (they're Mermaid, which GitHub renders).

Read them in this order:

1. [Choosing sending domains](docs/choosing-domains.md): what to name the domains you send cold email from, and which ending to buy
2. [Buying domains on Cloudflare](docs/buying-domains.md): registering them, step by step
3. [Adding an existing domain to Cloudflare](docs/adding-domains.md): moving the DNS of a domain bought elsewhere, like GoDaddy, to Cloudflare
4. [Setting up Google Workspace](docs/google-workspace.md): adding each sending domain to Workspace, creating its 2 mailboxes, and its MX, SPF, DKIM and DMARC records in Cloudflare
5. [Redirecting sending domains in bulk](docs/redirects.md): sending visitors of every sending domain to the main website with Cloudflare Bulk Redirects
6. [Connecting mailboxes to your sending tool](docs/connecting-mailboxes.md): connecting each mailbox to Instantly, Apollo or Smartlead with Google sign-in (OAuth)

To watch instead, [Video walkthroughs](docs/videos.md) has a recorded walkthrough for most of the setup, and each guide links to its part.

And for reference:

- [Glossary](docs/glossary.md): 22 terms. The core six (DNS, MX, TXT, SPF, DKIM and DMARC) each get an analogy, a diagram, an example record and a common mistake.

Link to a term with its heading anchor, like [`docs/glossary.md#spf`](docs/glossary.md#spf) or [`#mx-record`](docs/glossary.md#mx-record).

## Running the site

The site in [`site/`](site/) is plain HTML, CSS and JavaScript, with no build step and nothing to install. It reads `docs/*.md` in the browser and shows them with The Kiln's Ink & Kiln look. It never keeps its own copy of the text: edit the Markdown, refresh, and the site follows.

To preview it locally, start any static server from the **repo root** (the site loads `../docs`, so serving `site/` alone won't work, and opening the file directly won't either):

```bash
python3 -m http.server 8000
```

Then open http://localhost:8000. The root page forwards to `site/`, which lists the docs. Guides open at `/site/doc/?d=<name>` (for example `?d=buying-domains`), and the glossary at `/site/glossary/`, where a link like `/site/glossary/#spf` opens the SPF row.

Two libraries load from jsDelivr at pinned versions: [marked](https://marked.js.org) 18.4.2 (Markdown) and [Mermaid](https://mermaid.js.org) 12.4.1 (diagrams, loaded only when a diagram is first opened). Fonts come from Google Fonts.

## Deploying to GitHub Pages

1. Push the repo to GitHub.
2. In the repo, go to Settings, Pages, and under "Build and deployment" pick **Deploy from a branch**, branch `main`, folder `/ (root)`.
3. The guide is then at `https://<org>.github.io/<repo>/`.

The `.nojekyll` file at the root stops GitHub from running Jekyll, which would otherwise turn `docs/*.md` into HTML pages, and the site needs the raw Markdown. All paths in the site are relative, so it works under the `/<repo>/` sub-path.

## Writing a guide

Guides are plain Markdown in `docs/`. The site picks up a few conventions:

| Markdown | Becomes |
| --- | --- |
| `# Buying domains on *Cloudflare*` | The page title. The *italic* phrase gets the hand-drawn underline (with no italic, the whole title does). |
| The paragraph under the title | The subheading |
| `## Step 1: Search for the domain` | A numbered step, listed in "On this page" |
| `> **Tip:** ...` or `> **Our take:** ...` | A teal tip box |
| `> **Watch out:** ...` or `> **Common mistake:** ...` | An amber warning box |
| `<!-- tabs -->`, then `### Instantly`, `### Apollo`... then `<!-- /tabs -->` | Tool-specific parts. One picker per page (placed at `<!-- tab-picker -->`, or before the first tabbed part) switches every one of them at once. The choice is remembered, and `#apollo` selects that tool. On GitHub the sections read one after another. |
| A line that's only a Loom link, like `[Watch on Loom](https://www.loom.com/share/...)` | An embedded video player, with an "Open in Loom" link under it |
| `> **Video:** ...` | A teal box, for pointing a guide at its video |
| `- [ ] Item` | A checklist (tickable on the site, nothing is saved) |
| Links like `[SPF](glossary.md#spf)` | Work on GitHub and on the site, where they open the right page or glossary row |
| `> **Unverified:** ...` | An amber box on the page, and an "Unverified" badge on the home page card. Use it for guides nobody has run end to end yet. |
| `**Previous:** [Choosing sending domains](choosing-domains.md)` and `**Next:** [...](...)` | Previous and Next cards at the bottom of the page. A Next with no link, like `**Next:** Setting up DNS records (coming soon)`, shows as a quiet "coming soon" card. |
| Anything after a `---` line | The page footer, for the date facts were last checked |

To add a guide, put the `.md` file in `docs/` and add its name to `HOME` in `site/assets/docs.js`. That list sets the home page: numbered steps in reading order (a step with two names shows them side by side as either/or), then the reference pages. A guide with a `> **Video:**` box gets a "Video" tag on its card.

## Editing the glossary

The site splits `docs/glossary.md` by its headings, so keep this shape:

| Markdown | Becomes |
| --- | --- |
| `# Glossary` and the paragraph under it | Page title and subheading |
| `## Group name` | A section label |
| `### Term` | One accordion row. Its id is the heading slug (`SPF` is `#spf`, `MX record` is `#mx-record`). |
| First paragraph under a term | The one-line summary, shown when the row is closed |
| A paragraph starting `**Think of it as:**` | The analogy chip, shown when the row is closed |
| Everything else under the term | The expanded body: text, ` ```mermaid ` diagrams, records, tables |
| A `> **Common mistake:** ...` quote | The highlighted callout |
| Anything after a `---` line | The page footer (the date values were last checked) |

Diagrams: 8 nodes at most, plain-English labels, quotes around any label with `:`, `=`, `@` or parentheses, and no `%%{init}%%` block (the site sets the colors).

Copy rules (from the Ink & Kiln voice guide): sentence case, no em-dashes, no buzzwords, real numbers.

## Repo layout

```text
index.html                   forwards to site/
.nojekyll                    tells GitHub Pages to serve files as they are
docs/                        Markdown, the single source of truth
site/
  index.html                 home page (list of docs)
  glossary/index.html        the glossary page
  doc/index.html             any guide, as doc/?d=<name>
  assets/
    docs.js                  loads and splits ../docs/*.md (marked)
    accordion.js             rows, search, expand and collapse all, deep links
    mermaid.js               renders the diagrams in brand colors, light and dark
    email-check-simulator.js the "Try it" row
    glossary.js, doc.js,
    home.js                  page scripts
    kiln.css                 Ink & Kiln styles
  brand/                     Kiln logo, doodle and glaze texture
```

The "Try it" simulator at the top of the glossary page is the one site-only extra. It lives in `site/assets/email-check-simulator.js`.
