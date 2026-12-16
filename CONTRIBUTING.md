# Working on the guide

How to run and edit the email infrastructure guide. For the guide itself, see the [README](README.md).

## Running the site

The site in [`site/`](site/) is plain HTML, CSS and JavaScript, with no build step and nothing to install. It reads `docs/*.md` in the browser and shows them with The Kiln's Ink & Kiln look. It never keeps its own copy of the text: edit the Markdown, refresh, and the site follows.

To preview it locally, start any static server from the **repo root** (the site loads `../docs`, so serving `site/` alone won't work, and opening the file directly won't either):

```bash
python3 -m http.server 8000
```

Then open http://localhost:8000. The root page forwards to `site/`, which lists the docs. Guides open at `/site/doc/?d=<name>` (for example `?d=buying-domains`), and the glossary at `/site/glossary/`, where a link like `/site/glossary/#spf` opens the SPF row.

Two libraries load from jsDelivr at pinned versions: [marked](https://marked.js.org) 18.4.2 (Markdown) and [Mermaid](https://mermaid.js.org) 12.4.1 (diagrams, loaded only when a diagram is first opened). Fonts come from Google Fonts.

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
| Links to other sites, like the vendor pages in a footer | Open in a new tab on the site |
| `> **Unverified:** ...` | An amber box on the page, and an "Unverified" badge on the home page card. Use it for guides nobody has run end to end yet. |
| `**Previous:** [Choosing sending domains](choosing-domains.md)` and `**Next:** [...](...)` | Previous and Next cards at the bottom of the page. A Next with no link, like `**Next:** Setting up DNS records (coming soon)`, shows as a quiet "coming soon" card. |
| Anything after a `---` line | The page footer, for the date facts were last checked |

To add a guide, put the `.md` file in `docs/`, add its name to `HOME` in `site/assets/docs.js` and add it to the README's reading list. That list sets the home page: numbered steps in reading order (a step with two names shows them side by side as either/or), then the reference pages. A guide with a `> **Video:**` box gets a "Video" tag on its card. Each guide's card and page show a reading time, worked out from its word count at 200 words a minute.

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
CLAUDE.md                    which files to update together when content changes
_headers                     Cloudflare Pages: serve .md as UTF-8 text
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
