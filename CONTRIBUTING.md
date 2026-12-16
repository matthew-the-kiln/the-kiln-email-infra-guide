# Working on the guide

How to run and edit the email infrastructure guide. For the guide itself, see the [README](README.md).

## Running the site

The site is built with [Astro](https://astro.build). At build time it reads `docs/*.md` and turns every doc into a finished HTML page with The Kiln's Ink & Kiln look, so pages load instantly and read without JavaScript. It never keeps its own copy of the text: edit the Markdown and the site follows.

You need Node 22 or later (`.node-version` says 24). Then, from the repo root:

```bash
npm install      # once
npm run dev      # live preview at http://localhost:4321, reloads as you edit docs/
npm run build    # builds the site into dist/
npm run preview  # serves dist/ to check the build
npm run check    # builds, then fails on any broken internal link or #anchor
```

Pages live at clean addresses: the home page at `/`, each guide at `/<name>/` (for example `/buying-domains/`), and Essentials at `/essentials/`, where `/essentials/#spf` opens the SPF row. The old `/glossary/` address redirects there.

Mermaid 12.4.1 (diagrams) loads from jsDelivr only when a diagram is first shown. Fonts come from Google Fonts.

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
| Links like `[SPF](essentials.md#spf)` | Work on GitHub and on the site, where they open the right page or Essentials row |
| Links to other sites, like the vendor pages in a footer | Open in a new tab on the site |
| `> **Unverified:** ...` | An amber box on the page, and an "Unverified" badge on the home page card. Use it for guides nobody has run end to end yet. |
| `**Previous:** [Choosing sending domains](choosing-domains.md)` and `**Next:** [...](...)` | Previous and Next cards at the bottom of the page. A Next with no link, like `**Next:** Setting up DNS records (coming soon)`, shows as a quiet "coming soon" card. |
| Anything after a `---` line | The page footer, for the date facts were last checked |

To add a guide, put the `.md` file in `docs/`, add its name to `HOME` in `src/lib/content.mjs` and add it to the README's reading list. Its page appears at `/<name>/` on the next build. That list sets the home page: the featured Essentials card first, then the parts of the guide: Part 1, Setting up, as numbered steps in reading order (a step with two names shows them side by side as either/or), and Part 2, Monitoring, as a "coming soon" card until its guides exist (its `comingSoon` entry in `HOME` holds the text and the Essentials terms it links to). Then the videos. A guide with a `> **Video:**` box gets a "Video" tag on its card. Each guide's card and page show a reading time, worked out from its word count at 200 words a minute.

## Editing Essentials

Essentials (`docs/essentials.md`) is the glossary: the terms every guide uses. The site splits it by its headings, so keep this shape:

| Markdown | Becomes |
| --- | --- |
| `# Essentials` and the paragraph under it | Page title and subheading |
| `## Group name` | A section label |
| `### Term` | One accordion row. Its id is the heading slug (`SPF` is `#spf`, `MX record` is `#mx-record`). |
| First paragraph under a term | The one-line summary, shown when the row is closed |
| A paragraph starting `**Think of it as:**` | The analogy chip, shown when the row is closed. Every term with one also gets a tile in the Essentials card on the home page (today: DNS, MX, TXT, SPF, DKIM and DMARC). |
| Everything else under the term | The expanded body: text, ` ```mermaid ` diagrams, records, tables |
| A `> **Common mistake:** ...` quote | The highlighted callout |
| Anything after a `---` line | The page footer (the date values were last checked) |

Diagrams: 8 nodes at most, plain-English labels, quotes around any label with `:`, `=`, `@` or parentheses, and no `%%{init}%%` block (the site sets the colors).

Copy rules (from the Ink & Kiln voice guide): sentence case, no em-dashes, no buzzwords, real numbers.

## Repo layout

```text
CLAUDE.md                    which files to update together when content changes
docs/                        Markdown, the single source of truth
astro.config.mjs             Astro settings (static site, clean URLs)
scripts/check-links.mjs      the link and anchor check behind npm run check
package.json                 npm scripts and pinned versions (astro, marked, linkedom)
wrangler.jsonc               Cloudflare: serves dist/ as the site
src/
  lib/content.mjs            reads docs/*.md at build time: Markdown to HTML, steps,
                             callouts, tabs, video players, Essentials rows, search index.
                             HOME (the home page list) is here.
  layouts/Base.astro         the frame every page shares (head, header, footer)
  pages/
    index.astro              home page: cards and step by step views
    [slug].astro             every guide, at /<name>/
    essentials.astro         Essentials (the glossary), at /essentials/
    search.json.js           the search index, built from docs/
  scripts/                   what runs in the browser
    guide.js                 sending-tool picker, "Here it is" marker
    glossary.js              Essentials accordion, its search, deep links
    search.js                Ctrl K / ⌘K search
    mermaid.js               diagrams in brand colors, light and dark
    email-check-simulator.js the "Try it" row
    copy.js, arrows.js       copy buttons, hand-drawn arrows
  styles/kiln.css            Ink & Kiln styles
public/
  brand/                     Kiln logo, doodle and glaze texture
  _headers                   Cloudflare: caching for the built files
  _redirects                 Cloudflare: the old /glossary/ address goes to /essentials/
```

The "Try it" simulator at the top of the Essentials page is the one site-only extra. It lives in `src/scripts/email-check-simulator.js`.
