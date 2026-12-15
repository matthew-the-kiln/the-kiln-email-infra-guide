// Loads docs/*.md in the browser and splits them into pieces the pages lay out.
// The Markdown files are the only source of text and diagrams: nothing here
// adds to or rewrites the content.
import { Marked } from "https://cdn.jsdelivr.net/npm/marked@18.4.2/lib/marked.esm.js";

/** Docs listed on the home page, by file name in docs/ (without .md). */
export const DOCS = ["glossary"];

// docs/ sits two levels above this file (site/assets/docs.js), so the same URL
// works on GitHub Pages (user.github.io/<repo>/...) and on a local server.
const DOCS_URL = new URL("../../docs/", import.meta.url);

const escapeHtml = (s) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

const md = new Marked({ gfm: true });
md.use({
  renderer: {
    // Mermaid fences become placeholders the page swaps for rendered diagrams.
    code({ text, lang }) {
      if (lang === "mermaid") return `<pre class="mermaid-source"><code>${escapeHtml(text)}</code></pre>\n`;
      return false;
    },
  },
});

export async function fetchDoc(slug) {
  const res = await fetch(new URL(`${slug}.md`, DOCS_URL));
  if (!res.ok) throw new Error(`Couldn't load docs/${slug}.md (${res.status})`);
  return res.text();
}

export function docUrl(slug) {
  return new URL(`${slug}.md`, DOCS_URL).href;
}

/** Heading ids the way GitHub makes them, so #spf means the same thing in both places. */
export function createSlugger() {
  const seen = new Map();
  return (text) => {
    const base = text.toLowerCase().trim().replace(/[^\p{L}\p{N}\p{M}\s_-]/gu, "").replace(/\s/g, "-");
    const n = seen.get(base) ?? 0;
    seen.set(base, n + 1);
    return n ? `${base}-${n}` : base;
  };
}

/** Block tokens to a DOM fragment, with tables wrapped so they scroll on phones. */
export function renderBlocks(tokens) {
  const list = Object.assign([...tokens], { links: {} });
  const tpl = document.createElement("template");
  tpl.innerHTML = md.parser(list);
  for (const table of tpl.content.querySelectorAll("table")) {
    const wrap = document.createElement("div");
    wrap.className = "table-wrap";
    table.replaceWith(wrap);
    wrap.append(table);
  }
  return tpl.content;
}

/**
 * Inline Markdown to a DOM fragment. Links are unwrapped (text kept) because
 * summaries and analogies sit inside the row's toggle button.
 */
export function renderInline(text, { unlink = false } = {}) {
  const tpl = document.createElement("template");
  tpl.innerHTML = md.parseInline(text);
  if (unlink) for (const a of tpl.content.querySelectorAll("a")) a.replaceWith(...a.childNodes);
  return tpl.content;
}

export function plainText(inlineMarkdown) {
  return renderInline(inlineMarkdown).textContent.trim();
}

const ANALOGY = /^\*\*think of it as:?\*\*\s*/i;
const isAnalogy = (t) => t.type === "paragraph" && ANALOGY.test(t.text);

/** First heading and first paragraph, for the home page list. */
export function docSummary(source) {
  const tokens = md.lexer(source);
  const h1 = tokens.find((t) => t.type === "heading" && t.depth === 1);
  const intro = tokens.find((t) => t.type === "paragraph");
  return { title: h1 ? plainText(h1.text) : "", intro: intro ? plainText(intro.text) : "" };
}

/**
 * Splits glossary.md by its headings:
 *   #   title (the paragraph under it is the intro)
 *   ##  group
 *   ### term: first paragraph = summary, "**Think of it as:**" paragraph = analogy, the rest = body
 *   --- everything after is the footer
 */
export function parseGlossary(source) {
  const slug = createSlugger();
  const tokens = md.lexer(source);
  const doc = { title: "", intro: "", groups: [], footer: [] };
  let term = null;
  let inFooter = false;

  for (const token of tokens) {
    if (inFooter) {
      doc.footer.push(token);
      continue;
    }
    if (token.type === "hr") {
      inFooter = true;
      continue;
    }
    if (token.type === "heading") {
      const name = plainText(token.text);
      const id = slug(name);
      if (token.depth === 1) doc.title = name;
      if (token.depth === 2) {
        doc.groups.push({ id, name, terms: [] });
        term = null;
      }
      if (token.depth === 3) {
        const group = doc.groups.at(-1);
        if (!group) throw new Error(`glossary.md: "${name}" sits outside any ## group`);
        term = { id, name, tokens: [] };
        group.terms.push(term);
      }
      continue;
    }
    if (token.type === "space") continue;
    if (term) term.tokens.push(token);
    else if (!doc.intro && token.type === "paragraph" && doc.groups.length === 0) doc.intro = plainText(token.text);
  }

  for (const group of doc.groups) {
    for (const t of group.terms) {
      const summary = t.tokens.find((x) => x.type === "paragraph" && !isAnalogy(x));
      if (!summary) throw new Error(`glossary.md: "${t.name}" has no one-line summary`);
      const analogy = t.tokens.find(isAnalogy);
      t.summary = summary.text;
      t.summaryText = plainText(summary.text);
      t.analogy = analogy ? analogy.text.replace(ANALOGY, "") : null;
      t.body = t.tokens.filter((x) => x !== summary && x !== analogy);
      delete t.tokens;
    }
  }
  return doc;
}
