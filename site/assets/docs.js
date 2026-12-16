// Loads docs/*.md in the browser and splits them into pieces the pages lay out.
// The Markdown files are the only source of text and diagrams: nothing here
// adds to or rewrites the content.
import { Marked } from "https://cdn.jsdelivr.net/npm/marked@18.4.2/lib/marked.esm.js";

/**
 * How the home page groups the docs (file names in docs/, without .md).
 * In a numbered section each item is one step; a step with two names is an
 * either/or choice, shown side by side.
 */
export const HOME = [
  {
    id: "set-up",
    title: "Set it up, step by step",
    numbered: true,
    items: [["choosing-domains"], ["buying-domains", "adding-domains"], ["google-workspace"], ["redirects"], ["connecting-mailboxes"], ["forwarding-replies"]],
  },
  {
    id: "reference",
    title: "Look things up",
    note: "Plain-English definitions, and recorded walkthroughs of the setup.",
    items: [["glossary"], ["videos"]],
  },
];

/** Every doc the site serves, in home page order. */
export const DOCS = HOME.flatMap((s) => s.items.flat());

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

/** Markdown to block tokens (the search index reads headings and text from these). */
export const lexDoc = (source) => md.lexer(source);

export async function fetchDoc(slug) {
  const res = await fetch(new URL(`${slug}.md`, DOCS_URL));
  if (!res.ok) throw new Error(`Couldn't load docs/${slug}.md (${res.status})`);
  return res.text();
}

export function docUrl(slug) {
  return new URL(`${slug}.md`, DOCS_URL).href;
}

/** The site page that shows a doc. The glossary has its own layout; every other doc uses doc/. */
export function pageUrl(slug, hash = "") {
  const path = slug === "glossary" ? "../glossary/" : `../doc/?d=${encodeURIComponent(slug)}`;
  return new URL(path, import.meta.url).href + hash;
}

// Links between docs are written as relative .md links so they work on GitHub
// ([SPF](glossary.md#spf)). On the site they point at the matching page.
const MD_LINK = /^(?:\.\/)?([a-z0-9-]+)\.md(#[\w-]*)?$/i;

function rewriteLinks(root) {
  for (const a of root.querySelectorAll("a[href]")) {
    const m = a.getAttribute("href").match(MD_LINK);
    if (m) a.href = pageUrl(m[1], m[2] ?? "");
    // Links to other sites (vendor docs in the footers, tools, videos) open in a new tab,
    // so the reader keeps their place in the guide.
    else if (/^https?:\/\//i.test(a.getAttribute("href")) && new URL(a.href).origin !== location.origin) {
      a.target = "_blank";
      a.rel = "noopener noreferrer";
    }
  }
}

// "> **Tip:** ..." quotes get the calm style; "> **Watch out:**" and
// "> **Common mistake:**" get the warning style.
function styleCallouts(root) {
  for (const quote of root.querySelectorAll("blockquote")) {
    const label = quote.querySelector("p > strong:first-child")?.textContent ?? "";
    // "> **Video:** ..." gets its own boxed style with a play tile, and its links a small play icon.
    if (/^video\b/i.test(label)) {
      quote.classList.add("callout-video");
      const badge = document.createElement("span");
      badge.className = "video-badge";
      badge.setAttribute("aria-hidden", "true");
      badge.innerHTML = PLAY_ICON;
      const text = document.createElement("div");
      text.className = "callout-video-text";
      text.append(...quote.childNodes);
      quote.append(badge, text);
      for (const a of text.querySelectorAll("a")) {
        const icon = document.createElement("span");
        icon.className = "video-link-icon";
        icon.setAttribute("aria-hidden", "true");
        icon.innerHTML = PLAY_ICON;
        a.prepend(icon);
      }
    } else {
      quote.classList.add(/^(tip|our take|note)\b/i.test(label) ? "callout-tip" : "callout-warn");
    }
  }
}

const PLAY_ICON = '<svg viewBox="0 0 20 20" width="1em" height="1em"><path d="M6.5 4.2 L15.5 10 L6.5 15.8 Z" fill="currentColor" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/></svg>';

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
  rewriteLinks(tpl.content);
  styleCallouts(tpl.content);
  for (const table of tpl.content.querySelectorAll("table")) {
    const wrap = document.createElement("div");
    wrap.className = "table-wrap";
    table.replaceWith(wrap);
    wrap.append(table);
  }
  addCopyButtons(tpl.content);
  embedLoomVideos(tpl.content);
  return tpl.content;
}

// A paragraph that's only a Loom share link becomes an embedded player, with
// the link kept underneath. On GitHub it stays a plain link.
const LOOM = /^https:\/\/(?:www\.)?loom\.com\/share\/([a-f0-9]{16,})/i;

function embedLoomVideos(root) {
  for (const p of root.querySelectorAll("p")) {
    const links = p.querySelectorAll("a");
    if (links.length !== 1 || p.textContent.trim() !== links[0].textContent.trim()) continue;
    const m = links[0].getAttribute("href").match(LOOM);
    if (!m) continue;
    // Title the player after the nearest heading above it.
    let prev = p.previousElementSibling;
    while (prev && !/^H[23]$/.test(prev.tagName)) prev = prev.previousElementSibling;
    const title = prev?.textContent ?? "Loom video";
    const figure = document.createElement("figure");
    figure.className = "video";
    const frame = document.createElement("div");
    frame.className = "video-frame";
    const iframe = Object.assign(document.createElement("iframe"), {
      // Hide Loom's top bar (title, views, copy-link and open-in-new-tab icons).
      src: `https://www.loom.com/embed/${m[1]}?hideEmbedTopBar=true&hide_title=true&hide_owner=true&hide_share=true`,
      title: title.trim(),
      loading: "lazy",
      allowFullscreen: true,
    });
    iframe.setAttribute("allow", "fullscreen; picture-in-picture");
    frame.append(iframe);
    // The button sits in a row above the player, next to the line just above
    // the link (like "Goes with ..."), lined up with the video's right edge.
    const bar = document.createElement("div");
    bar.className = "video-bar";
    const lead = p.previousElementSibling;
    if (lead?.tagName === "P") bar.append(lead);
    const open = Object.assign(document.createElement("a"), { href: links[0].href, className: "btn-secondary", textContent: "Open in Loom ", target: "_blank", rel: "noopener" });
    open.append(Object.assign(document.createElement("span"), { className: "arrow", textContent: "↗" }));
    open.lastChild.setAttribute("aria-hidden", "true");
    open.setAttribute("aria-label", `Open ${title.trim()} in Loom (new tab)`);
    bar.append(open);
    figure.append(bar, frame);
    p.replaceWith(figure);
  }
}

// Copy and done icons for the code-block button (drawn in currentColor).
const COPY_ICON =
  '<svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true"><rect x="7" y="7" width="10" height="10" rx="2.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M13 4.5 C 13 3.7 12.3 3 11.5 3 H 5 C 3.9 3 3 3.9 3 5 V 11.5 C 3 12.3 3.7 13 4.5 13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
const DONE_ICON =
  '<svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true"><path d="M4 10.5 L 8.2 14.5 L 16 5.5" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';

// A copy button on every code block (records, commands), not on diagrams.
function addCopyButtons(root) {
  for (const pre of root.querySelectorAll("pre:not(.mermaid-source)")) {
    const wrap = document.createElement("div");
    wrap.className = "code-block";
    const button = Object.assign(document.createElement("button"), { type: "button", className: "copy-btn", title: "Copy" });
    button.innerHTML = COPY_ICON;
    button.setAttribute("aria-label", "Copy code");
    const status = Object.assign(document.createElement("span"), { className: "visually-hidden" });
    status.setAttribute("aria-live", "polite");
    let timer;
    button.addEventListener("click", async () => {
      const ok = await copyText(pre.textContent.replace(/\n$/, ""));
      if (ok) button.innerHTML = DONE_ICON;
      button.classList.toggle("is-done", ok);
      button.title = ok ? "Copied" : "Press Cmd+C to copy";
      status.textContent = ok ? "Copied to clipboard" : "Selected. Press Cmd+C to copy.";
      if (!ok) selectText(pre);
      clearTimeout(timer);
      timer = setTimeout(() => {
        button.innerHTML = COPY_ICON;
        button.title = "Copy";
        button.classList.remove("is-done");
        status.textContent = "";
      }, 1800);
    });
    pre.replaceWith(wrap);
    wrap.append(pre, button, status);
  }
}

async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // Older browsers, or pages not served over https: fall back to a hidden textarea.
    const area = Object.assign(document.createElement("textarea"), { value: text });
    area.setAttribute("readonly", "");
    area.style.cssText = "position:fixed;opacity:0;pointer-events:none";
    document.body.append(area);
    area.select();
    const ok = document.execCommand?.("copy") ?? false;
    area.remove();
    return ok;
  }
}

function selectText(node) {
  const range = document.createRange();
  range.selectNodeContents(node);
  const sel = window.getSelection();
  sel.removeAllRanges();
  sel.addRange(range);
}

/**
 * Inline Markdown to a DOM fragment. Links are unwrapped (text kept) because
 * summaries and analogies sit inside the row's toggle button.
 */
export function renderInline(text, { unlink = false } = {}) {
  const tpl = document.createElement("template");
  tpl.innerHTML = md.parseInline(text);
  if (unlink) for (const a of tpl.content.querySelectorAll("a")) a.replaceWith(...a.childNodes);
  else rewriteLinks(tpl.content);
  return tpl.content;
}

export function plainText(inlineMarkdown) {
  return renderInline(inlineMarkdown).textContent.trim();
}

const ANALOGY = /^\*\*think of it as:?\*\*\s*/i;
const isAnalogy = (t) => t.type === "paragraph" && ANALOGY.test(t.text);

// Reading time at 200 words a minute (slower than prose, since these are steps
// to follow). Code blocks, diagrams, link targets and Markdown symbols don't count.
const WORDS_PER_MINUTE = 200;
export function readMinutes(source) {
  const text = source
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/\]\([^)]*\)/g, "]")
    .replace(/https?:\/\/\S+/g, " ")
    .replace(/[#>*_`|\-\[\]]+/g, " ");
  const words = text.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;
  return Math.max(1, Math.round(words / WORDS_PER_MINUTE));
}

/** First heading and first paragraph, for the home page list. */
export function docSummary(source) {
  const tokens = md.lexer(source);
  const h1 = tokens.find((t) => t.type === "heading" && t.depth === 1);
  const intro = tokens.find((t) => t.type === "paragraph");
  // A "> **Unverified:** ..." callout marks a guide nobody has run end to end yet.
  const unverified = tokens.some((t) => t.type === "blockquote" && /^\*\*unverified:?\*\*/i.test(t.text.trim()));
  // A "> **Video:** ..." callout (anywhere, even inside a list) means the guide has a walkthrough.
  const hasVideo = /^>\s*\*\*video:?\*\*/im.test(source);
  return { title: h1 ? plainText(h1.text) : "", intro: intro ? plainText(intro.text) : "", unverified, hasVideo, minutes: readMinutes(source) };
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

/**
 * A step-by-step guide: # title (an *italic* phrase gets the hand mark),
 * the paragraph under it as the intro, the rest as the body, and anything
 * after a --- line as the footer.
 */
// "**Previous:** [Page](page.md)" and "**Next:** [Page](page.md)" paragraphs become
// the Previous/Next cards at the bottom of a guide.
const NAV = /^\*{0,2}(previous|next):\*{0,2}\s*/i;

export function parseDoc(source) {
  const tokens = md.lexer(source);
  const doc = { title: "", intro: "", body: [], footer: [], nav: [] };
  let inFooter = false;
  for (const token of tokens) {
    if (inFooter) doc.footer.push(token);
    else if (token.type === "hr") inFooter = true;
    else if (token.type === "heading" && token.depth === 1 && !doc.title) doc.title = token.text;
    else if (doc.title && !doc.intro && !doc.body.length && token.type === "paragraph") doc.intro = token.text;
    else if (token.type === "paragraph" && NAV.test(token.text)) {
      doc.nav.push({ dir: token.text.match(NAV)[1].toLowerCase(), text: token.text.replace(NAV, "") });
    }
    else if (token.type !== "space") doc.body.push(token);
  }
  return doc;
}

/** Gives h2/h3 elements GitHub-style ids (the h1 is counted first, as on GitHub). */
export function addHeadingIds(root, title) {
  const slug = createSlugger();
  if (title) slug(plainText(title));
  for (const h of root.querySelectorAll("h2, h3")) h.id = slug(h.textContent);
}
