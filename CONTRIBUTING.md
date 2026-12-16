# Working on the guide

How to run, deploy and edit the email infrastructure guide. For the guide itself, see the [README](README.md).

## Running the site

The site in [`site/`](site/) is plain HTML, CSS and JavaScript, with no build step and nothing to install. It reads `docs/*.md` in the browser and shows them with The Kiln's Ink & Kiln look. It never keeps its own copy of the text: edit the Markdown, refresh, and the site follows.

To preview it locally, start any static server from the **repo root** (the site loads `../docs`, so serving `site/` alone won't work, and opening the file directly won't either):

```bash
python3 -m http.server 8000
```

Then open http://localhost:8000. The root page forwards to `site/`, which lists the docs. Guides open at `/site/doc/?d=<name>` (for example `?d=buying-domains`), and the glossary at `/site/glossary/`, where a link like `/site/glossary/#spf` opens the SPF row.

Two libraries load from jsDelivr at pinned versions: [marked](https://marked.js.org) 18.4.2 (Markdown) and [Mermaid](https://mermaid.js.org) 12.4.1 (diagrams, loaded only when a diagram is first opened). Fonts come from Google Fonts.

## Deploying to Cloudflare Pages

The site is static, so Cloudflare Pages serves the repo as it is, with no build. The free plan is enough.

1. In the Cloudflare dashboard, go to **Workers & Pages**, **Create**, **Pages**, **Connect to Git**, and pick this repo.
2. Production branch: `main`. Framework preset: **None**.
3. Build command: leave it **blank**. Build output directory: `/` (the repo root, since the site loads `docs/` from beside `site/`).
4. Save and deploy. The guide is then at `https://<project>.pages.dev/`, and every push to `main` redeploys it. Pull requests get their own preview URL.

[`_headers`](_headers) at the root serves the Markdown and `llms.txt` as UTF-8 text, so they read cleanly in a browser and for AI agents. It isn't served itself.

**Who can see it:** a `pages.dev` site is public, even though this repo is private. To keep it to the team, put it behind Cloudflare Access (Zero Trust, free for up to 50 users) with a rule allowing your company's email domain.

All paths in the site are relative, so it also works on a custom domain or a sub-path.

## For AI agents

[`llms.txt`](llms.txt) at the root lists every doc with a one-line summary, in reading order, for agents that read the guide. Keep it in step with `HOME` in `site/assets/docs.js` when you add or rename a guide.

The docs are the source of truth. An agent answering email infrastructure questions should read them first, then check the vendor pages in each guide's footer for anything that has changed since the date there.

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
| `> **Video:** ...` | A boxed video card with a play tile, for pointing a guide at its video. Links inside it get a small ▶. |
| `- [ ] Item` | A checklist (tickable on the site, nothing is saved) |
| Links like `[SPF](glossary.md#spf)` | Work on GitHub and on the site, where they open the right page or glossary row |
| `> **Unverified:** ...` | An amber box on the page, and an "Unverified" badge on the home page card. Use it for guides nobody has run end to end yet. |
| `**Previous:** [Choosing sending domains](choosing-domains.md)` and `**Next:** [...](...)` | Previous and Next cards at the bottom of the page. A Next with no link, like `**Next:** Setting up DNS records (coming soon)`, shows as a quiet "coming soon" card. |
| Anything after a `---` line | The page footer, for the date facts were last checked |

To add a guide, put the `.md` file in `docs/`, add its name to `HOME` in `site/assets/docs.js`, and add it to [`llms.txt`](llms.txt). That list sets the home page: numbered steps in reading order (a step with two names shows them side by side as either/or), then the reference pages. A guide with a `> **Video:**` box gets a "Video" tag on its card. Each guide's card and page show a reading time, worked out from its word count at 200 words a minute.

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
_headers                     Cloudflare Pages: serve .md and llms.txt as UTF-8 text
llms.txt                     the docs listed for AI agents
docs/                        Markdown, the single source of truth
site/
  index.html                 home page (list of docs)
  glossary/index.html        the glossary page
  doc/index.html             any guide, as doc/?d=<name>
  assets/
    docs.js                  loads and splits ../docs/*.md (marked)
    accordion.js             rows, search, expand and collapse all, deep links
    search.js                Ctrl K / ⌘K search across every doc
    tabs.js                  the sending-tool picker
    mermaid.js               renders the diagrams in brand colors, light and dark
    email-check-simulator.js the "Try it" row
    glossary.js, doc.js,
    home.js                  page scripts
    kiln.css                 Ink & Kiln styles
  brand/                     Kiln logo, doodle and glaze texture
```

The "Try it" simulator at the top of the glossary page is the one site-only extra. It lives in `site/assets/email-check-simulator.js`.
