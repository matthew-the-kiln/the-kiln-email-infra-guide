// Reads docs/*.md at build time and turns them into the HTML the pages lay out.
// The Markdown files are the only source of text and diagrams: nothing here
// adds to or rewrites the content, it only shapes it (steps, callouts, tabs,
// video players, the essentials rows).
//
// This is the same pipeline the old browser-side site ran (marked + DOM
// tweaks), run once at build time against a server-side DOM (linkedom), so
// heading ids, callouts and links come out exactly as before.
import { Marked } from "marked";
import { parseHTML } from "linkedom";

const { document } = parseHTML("<!doctype html><html><body></body></html>");
const COMMENT_NODE = 8;
const ELEMENT_NODE = 1;

// ---- Sources ----

const RAW = import.meta.glob("../../docs/*.md", { query: "?raw", import: "default", eager: true });
const SOURCES = Object.fromEntries(Object.entries(RAW).map(([path, text]) => [path.split("/").pop().replace(/\.md$/, ""), text]));

export function source(slug) {
  const text = SOURCES[slug];
  if (text == null) throw new Error(`docs/${slug}.md not found`);
  return text;
}

/**
 * How the home page groups the docs (file names in docs/, without .md).
 * In a numbered section each item is one step; a step with two names is an
 * either/or choice, shown side by side.
 */
export const HOME = [
  {
    id: "start-here",
    title: "Start here",
    items: [["essentials"]],
  },
  {
    id: "set-up",
    kicker: "Part 1 · Setting up",
    title: "Set it up, step by step",
    numbered: true,
    items: [["choosing-domains"], ["buying-domains", "adding-domains"], ["google-workspace"], ["redirects"], ["connecting-mailboxes"], ["forwarding-replies"], ["warming-up"]],
  },
  {
    // Not written yet: shown as a "coming soon" card. `terms` are Essentials ids
    // it builds on, shown as links (the build fails if one doesn't exist).
    id: "monitoring",
    kicker: "Part 2 · Monitoring",
    title: "Keep it healthy",
    comingSoon: {
      intro: "Guides for after launch: watching the domains and mailboxes you set up, and what to do when one starts to slip.",
      terms: ["sender-reputation", "inbox-placement", "spam-rate", "hard-bounce", "blacklist"],
    },
    items: [],
  },
  {
    id: "reference",
    title: "Watch it done",
    note: "Recorded walkthroughs of the setup.",
    items: [["videos"]],
  },
];

/** Every doc the site serves, in home page order. */
export const DOCS = HOME.flatMap((s) => s.items.flat());

/** The page that shows a doc: /<name>/. */
export function pageUrl(slug, hash = "") {
  return `/${slug}/` + hash;
}

// ---- Markdown ----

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

export const lexDoc = (text) => md.lexer(text);

function fragment(html) {
  const div = document.createElement("div");
  div.innerHTML = html;
  return div;
}

// Links between docs are written as relative .md links so they work on GitHub
// ([SPF](essentials.md#spf)). On the site they point at the matching page.
// Links to other sites open in a new tab, so the reader keeps their place.
const MD_LINK = /^(?:\.\/)?([a-z0-9-]+)\.md(#[\w-]*)?$/i;

function rewriteLinks(root) {
  for (const a of root.querySelectorAll("a[href]")) {
    const href = a.getAttribute("href");
    const m = href.match(MD_LINK);
    if (m) a.setAttribute("href", pageUrl(m[1], m[2] ?? ""));
    else if (/^https?:\/\//i.test(href)) {
      a.setAttribute("target", "_blank");
      a.setAttribute("rel", "noopener noreferrer");
    }
  }
}

const PLAY_ICON =
  '<svg viewBox="0 0 20 20" width="1em" height="1em"><path d="M6.5 4.2 L15.5 10 L6.5 15.8 Z" fill="currentColor" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/></svg>';

// "> **Tip:** ..." quotes get the calm style; "> **Watch out:**" and
// "> **Common mistake:**" get the warning style; "> **Video:**" gets its own
// boxed card with a play tile.
function styleCallouts(root) {
  for (const quote of root.querySelectorAll("blockquote")) {
    const label = quote.querySelector("p > strong:first-child")?.textContent ?? "";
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

// Copy and done icons for the code-block button (drawn in currentColor). The
// click handling lives in the page script.
const COPY_ICON =
  '<svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true"><rect x="7" y="7" width="10" height="10" rx="2.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M13 4.5 C 13 3.7 12.3 3 11.5 3 H 5 C 3.9 3 3 3.9 3 5 V 11.5 C 3 12.3 3.7 13 4.5 13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';

function addCopyButtons(root) {
  for (const pre of root.querySelectorAll("pre:not(.mermaid-source)")) {
    const wrap = document.createElement("div");
    wrap.className = "code-block";
    pre.replaceWith(wrap);
    wrap.innerHTML = `<button type="button" class="copy-btn" title="Copy" aria-label="Copy code">${COPY_ICON}</button><span class="visually-hidden" aria-live="polite"></span>`;
    wrap.prepend(pre);
  }
}

// A paragraph that's only a Loom share link becomes an embedded player, with
// the link kept as a button above it. On GitHub it stays a plain link.
const LOOM = /^https:\/\/(?:www\.)?loom\.com\/share\/([a-f0-9]{16,})/i;

function embedLoomVideos(root) {
  for (const p of [...root.querySelectorAll("p")]) {
    const links = p.querySelectorAll("a");
    if (links.length !== 1 || p.textContent.trim() !== links[0].textContent.trim()) continue;
    const href = links[0].getAttribute("href");
    const m = href.match(LOOM);
    if (!m) continue;
    // Title the player after the nearest heading above it.
    let prev = p.previousElementSibling;
    while (prev && !/^H[23]$/.test(prev.tagName)) prev = prev.previousElementSibling;
    const title = (prev?.textContent ?? "Loom video").trim();
    const figure = document.createElement("figure");
    figure.className = "video";
    const bar = document.createElement("div");
    bar.className = "video-bar";
    const lead = p.previousElementSibling;
    if (lead?.tagName === "P") bar.append(lead);
    const open = document.createElement("a");
    open.className = "btn-secondary";
    open.setAttribute("href", href);
    open.setAttribute("target", "_blank");
    open.setAttribute("rel", "noopener noreferrer");
    open.setAttribute("aria-label", `Open ${title} in Loom (new tab)`);
    open.innerHTML = 'Open in Loom <span class="arrow" aria-hidden="true">↗</span>';
    bar.append(open);
    const frame = document.createElement("div");
    frame.className = "video-frame";
    // Hide Loom's top bar (title, views, copy-link and open-in-new-tab icons).
    frame.innerHTML = `<iframe src="https://www.loom.com/embed/${m[1]}?hideEmbedTopBar=true&amp;hide_title=true&amp;hide_owner=true&amp;hide_share=true" title="${escapeHtml(title)}" loading="lazy" allow="fullscreen; picture-in-picture" allowfullscreen></iframe>`;
    figure.append(bar, frame);
    p.replaceWith(figure);
  }
}

/** Block tokens to a DOM node, with tables wrapped so they scroll on phones. */
export function renderBlocks(tokens) {
  const list = Object.assign([...tokens], { links: {} });
  const root = fragment(md.parser(list));
  rewriteLinks(root);
  styleCallouts(root);
  for (const table of root.querySelectorAll("table")) {
    const wrap = document.createElement("div");
    wrap.className = "table-wrap";
    table.replaceWith(wrap);
    wrap.append(table);
  }
  addCopyButtons(root);
  embedLoomVideos(root);
  return root;
}

/**
 * Inline Markdown to a DOM node. With unlink, links are unwrapped (text kept),
 * for text that sits inside a button.
 */
export function renderInline(text, { unlink = false } = {}) {
  const root = fragment(md.parseInline(text));
  if (unlink) for (const a of root.querySelectorAll("a")) a.replaceWith(...a.childNodes);
  else rewriteLinks(root);
  return root;
}

export const inlineHtml = (text, opts) => renderInline(text, opts).innerHTML;

export function plainText(inlineMarkdown) {
  return renderInline(inlineMarkdown).textContent.trim();
}

// Reading time at 200 words a minute (slower than prose, since these are steps
// to follow). Code blocks, diagrams, link targets and Markdown symbols don't count.
const WORDS_PER_MINUTE = 200;
export function readMinutes(text) {
  const clean = text
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/\]\([^)]*\)/g, "]")
    .replace(/https?:\/\/\S+/g, " ")
    .replace(/[#>*_`|\-\[\]]+/g, " ");
  const words = clean.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;
  return Math.max(1, Math.round(words / WORDS_PER_MINUTE));
}

const ANALOGY = /^\*\*think of it as:?\*\*\s*/i;
const isAnalogy = (t) => t.type === "paragraph" && ANALOGY.test(t.text);

/** First heading and first paragraph, for the home page cards. */
export function docSummary(slug) {
  const text = source(slug);
  const tokens = md.lexer(text);
  const h1 = tokens.find((t) => t.type === "heading" && t.depth === 1);
  const intro = tokens.find((t) => t.type === "paragraph");
  // A "> **Unverified:** ..." callout marks a guide nobody has run end to end yet.
  const unverified = tokens.some((t) => t.type === "blockquote" && /^\*\*unverified:?\*\*/i.test(t.text.trim()));
  // A "> **Video:** ..." callout (anywhere, even inside a list) means the guide has a walkthrough.
  const hasVideo = /^>\s*\*\*video:?\*\*/im.test(text);
  return { slug, title: h1 ? plainText(h1.text) : "", intro: intro ? plainText(intro.text) : "", unverified, hasVideo, minutes: readMinutes(text) };
}

// ---- Glossary ----

/**
 * Splits essentials.md by its headings:
 *   #   title (the paragraph under it is the intro)
 *   ##  group
 *   ### term: first paragraph = summary, "**Think of it as:**" paragraph = analogy, the rest = body
 *   --- everything after is the footer
 */
export function parseGlossary() {
  const slug = createSlugger();
  const tokens = md.lexer(source("essentials"));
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
        if (!group) throw new Error(`essentials.md: "${name}" sits outside any ## group`);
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
      if (!summary) throw new Error(`essentials.md: "${t.name}" has no one-line summary`);
      const analogy = t.tokens.find(isAnalogy);
      t.summaryHtml = inlineHtml(summary.text, { unlink: true });
      t.summaryText = plainText(summary.text);
      t.analogyHtml = analogy ? inlineHtml(analogy.text.replace(ANALOGY, ""), { unlink: true }) : null;
      const body = t.tokens.filter((x) => x !== summary && x !== analogy);
      t.bodyHtml = body.length ? renderBlocks(body).innerHTML : null;
      delete t.tokens;
    }
  }
  doc.footerHtml = doc.footer.length ? renderBlocks(doc.footer).innerHTML : "";
  return doc;
}

// ---- Guides ----

// "**Previous:** [Page](page.md)" and "**Next:** [Page](page.md)" paragraphs become
// the Previous/Next cards at the bottom of a guide.
const NAV = /^\*{0,2}(previous|next):\*{0,2}\s*/i;

function parseDoc(text) {
  const tokens = md.lexer(text);
  const doc = { title: "", intro: "", body: [], footer: [], nav: [] };
  let inFooter = false;
  for (const token of tokens) {
    if (inFooter) doc.footer.push(token);
    else if (token.type === "hr") inFooter = true;
    else if (token.type === "heading" && token.depth === 1 && !doc.title) doc.title = token.text;
    else if (doc.title && !doc.intro && !doc.body.length && token.type === "paragraph") doc.intro = token.text;
    else if (token.type === "paragraph" && NAV.test(token.text)) {
      doc.nav.push({ dir: token.text.match(NAV)[1].toLowerCase(), text: token.text.replace(NAV, "") });
    } else if (token.type !== "space") doc.body.push(token);
  }
  return doc;
}

/** Gives h2/h3 elements GitHub-style ids (the h1 is counted first, as on GitHub). */
function addHeadingIds(root, title) {
  const slug = createSlugger();
  if (title) slug(plainText(title));
  for (const h of root.querySelectorAll("h2, h3")) h.id = slug(h.textContent);
}

const MARK =
  '<svg viewBox="0 0 200 12" preserveAspectRatio="none" aria-hidden="true"><path d="M3 8 C 40 3, 92 10, 132 6 S 186 4, 197 7" fill="none" stroke="var(--kiln-accent)" stroke-width="4" stroke-linecap="round"/></svg>';

// The title's *italic* phrase gets the hand-drawn underline. With no italic,
// the whole title gets it.
function titleHtml(title) {
  const h1 = renderInline(title, { unlink: true });
  let em = h1.querySelector("em");
  if (!em) {
    em = document.createElement("em");
    em.append(...h1.childNodes);
    h1.append(em);
  }
  const marked = document.createElement("span");
  marked.className = "kiln-marked";
  em.replaceWith(marked);
  marked.append(em);
  marked.insertAdjacentHTML("beforeend", MARK);
  return h1.innerHTML;
}

// "## Step 2: Pick the domain" shows as a numbered step.
function styleSteps(root) {
  for (const h2 of root.querySelectorAll("h2")) {
    const m = h2.textContent.match(/^Step (\d+):\s*(.+)$/);
    if (!m) continue;
    h2.classList.add("step");
    h2.setAttribute("aria-label", `Step ${m[1]}: ${m[2]}`);
    h2.innerHTML = `<span class="step-num">${m[1]}</span><span class="step-title">${escapeHtml(m[2])}</span>`;
  }
}

// One picker per page that switches every tabbed part of a guide:
//   <!-- tab-picker -->  where the picker goes (optional; defaults to just
//                        before the first tabbed part)
//   <!-- tabs --> ### Instantly ... ### Apollo ... <!-- /tabs -->
// Here the panels and picker are built; choosing a tool happens in the page
// script. Without JavaScript every panel shows (a noscript style on the page),
// like on GitHub.
const isMarker = (node, text) => node.nodeType === COMMENT_NODE && node.textContent.trim().toLowerCase() === text;
export const tabSlug = (name) => name.toLowerCase().trim().replace(/[^\p{L}\p{N}\s_-]/gu, "").replace(/\s/g, "-");

const CHECK =
  '<svg class="tab-check" viewBox="0 0 20 20" width="16" height="16" aria-hidden="true"><path d="M4 10.5 L 8.2 14.5 L 16 5.5" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';

function buildTabs(root) {
  const panels = []; // { name, panel }
  for (const start of [...root.childNodes].filter((n) => isMarker(n, "tabs"))) {
    const nodes = [];
    let node = start.nextSibling;
    while (node && !isMarker(node, "/tabs")) {
      nodes.push(node);
      node = node.nextSibling;
    }
    const wrap = document.createElement("div");
    wrap.className = "tabs";
    let current = null;
    for (const n of nodes) {
      if (n.nodeType === ELEMENT_NODE && n.tagName === "H3") {
        const panel = document.createElement("div");
        panel.className = "tab-panel";
        panel.id = n.id; // GitHub-style id of the ### heading
        panel.setAttribute("role", "tabpanel");
        panel.setAttribute("tabindex", "0");
        wrap.append(panel);
        current = panel;
        panels.push({ name: n.textContent.trim(), panel });
      } else if (current) current.append(n);
    }
    start.remove();
    for (const n of nodes) if (!wrap.contains(n)) n.remove();
    node?.replaceWith(wrap);
  }
  const names = [...new Set(panels.map((p) => p.name))];
  if (!names.length) return;

  const picker = document.createElement("div");
  picker.className = "tab-picker kiln-card";
  picker.innerHTML =
    '<span class="tab-picker-title" id="tab-picker-label">Pick your sending tool</span>' +
    '<p class="tab-picker-hint">Every step below changes to match your pick.</p>' +
    '<div class="tab-list" role="tablist" aria-labelledby="tab-picker-label"></div>';
  const list = picker.querySelector(".tab-list");
  for (const name of names) {
    const mine = panels.filter((p) => p.name === name);
    const tab = document.createElement("button");
    tab.setAttribute("type", "button");
    tab.className = "tab";
    tab.id = `tab-${tabSlug(name)}`;
    tab.setAttribute("role", "tab");
    tab.setAttribute("data-tool", name);
    tab.setAttribute("aria-controls", mine.map((p) => p.panel.id).join(" "));
    tab.innerHTML = `${CHECK}<span>${escapeHtml(name)}</span>`;
    // The first tool starts selected, so the page doesn't flash every tool's
    // steps before the script runs (it then applies a remembered choice).
    const first = name === names[0];
    tab.setAttribute("aria-selected", String(first));
    tab.setAttribute("tabindex", first ? "0" : "-1");
    list.append(tab);
    for (const p of mine) {
      if (!first) p.panel.setAttribute("hidden", "");
      p.panel.setAttribute("aria-labelledby", tab.id);
      p.panel.setAttribute("data-tool", name);
      // A small label at the top of each tool-specific part, so it's clear whose steps these are.
      p.panel.insertAdjacentHTML("afterbegin", `<span class="panel-tool">For ${escapeHtml(name)}</span>`);
    }
  }
  const spot = [...root.childNodes].find((n) => isMarker(n, "tab-picker"));
  if (spot) spot.replaceWith(picker);
  else panels[0].panel.closest(".tabs").before(picker);
}

function tocItems(root) {
  // List the ## sections; a page with fewer than two lists its ### parts instead.
  const h2s = root.querySelectorAll("h2");
  const headings = h2s.length >= 2 ? h2s : root.querySelectorAll("h3");
  return [...headings].map((h) => ({
    id: h.id,
    num: h.querySelector(".step-num")?.textContent ?? null,
    text: h.querySelector(".step-title")?.textContent ?? h.textContent,
  }));
}

// Previous/Next cards. A link becomes a clickable card; plain text (like
// "Warming up mailboxes (coming soon)") becomes a quiet, unlinked one.
function pagerItems(nav) {
  const soon = /\s*\(coming soon\)\s*$/i;
  return ["previous", "next"]
    .map((dir) => {
      const item = nav.find((n) => n.dir === dir);
      if (!item) return null;
      const frag = renderInline(item.text);
      const link = frag.querySelector("a");
      const name = (link ?? frag).textContent.trim();
      return {
        dir,
        href: link?.getAttribute("href") ?? null,
        title: name.replace(soon, ""),
        kicker: (dir === "previous" ? "Previous" : "Next") + (!link && soon.test(name) ? ", coming soon" : ""),
      };
    })
    .filter(Boolean);
}

/** Everything a guide page needs, as HTML strings and plain data. */
export function guide(slug) {
  const text = source(slug);
  const doc = parseDoc(text);
  const body = renderBlocks(doc.body);
  addHeadingIds(body, doc.title);
  styleSteps(body);
  // Checklists are tickable on the site (nothing is saved).
  for (const box of body.querySelectorAll("input[type=checkbox]")) box.removeAttribute("disabled");
  buildTabs(body);
  return {
    slug,
    title: plainText(doc.title),
    titleHtml: titleHtml(doc.title),
    introHtml: doc.intro ? inlineHtml(doc.intro) : "",
    minutes: readMinutes(text),
    bodyHtml: body.innerHTML,
    toc: tocItems(body),
    pager: pagerItems(doc.nav),
    footerHtml: doc.footer.length ? renderBlocks(doc.footer).innerHTML : "",
  };
}

// ---- Search index ----

// Plain text of a block token, close enough for matching and snippets.
const tokenText = (t) =>
  (t.text ?? t.raw ?? "")
    .replace(/!?\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/[`*_>#|]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

/**
 * One entry per doc (title + intro) and per h2/h3 section. Ids are made the
 * way the pages make them: every h1 to h3 counted in order, as on GitHub.
 */
export function searchIndex() {
  const entries = [];
  for (const slug of DOCS) {
    const text = source(slug);
    const { title, intro } = docSummary(slug);
    const slugger = createSlugger();
    entries.push({ slug, docTitle: title, heading: title, href: pageUrl(slug), text: intro, isDoc: true });
    let current = null;
    for (const token of md.lexer(text)) {
      if (token.type === "heading" && token.depth <= 3) {
        const name = plainText(token.text);
        const id = slugger(name);
        if (token.depth === 1) continue;
        current = { slug, docTitle: title, heading: name, href: pageUrl(slug, `#${id}`), text: "" };
        entries.push(current);
      } else if (current && !["space", "hr", "html"].includes(token.type)) {
        // "html" tokens are the hidden <!-- tabs --> markers: not text anyone reads.
        if (current.text.length < 4000) current.text += ` ${tokenText(token)}`;
      }
    }
  }
  return entries;
}
