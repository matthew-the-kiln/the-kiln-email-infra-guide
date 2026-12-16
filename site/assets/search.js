// Ctrl+K (Cmd+K on a Mac) search across every doc: titles, headings and the
// text under them. Loaded by every page; the index is built on first open.
import { DOCS, createSlugger, docSummary, fetchDoc, lexDoc, pageUrl, plainText } from "./docs.js";

const IS_MAC = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);
const SHORTCUT = IS_MAC ? "⌘K" : "Ctrl K";
const MAX_RESULTS = 12;

const el = (tag, className, text) => {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text != null) node.textContent = text;
  return node;
};

// Plain text of a block token, close enough for matching and snippets.
const tokenText = (t) =>
  (t.text ?? t.raw ?? "")
    .replace(/!?\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/[`*_>#|]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

// One entry per doc (title + intro) and per h2/h3 section. Ids are made the
// way the pages make them: every h1–h3 counted in order, as on GitHub.
async function buildIndex() {
  const entries = [];
  await Promise.all(
    DOCS.map(async (slug) => {
      const source = await fetchDoc(slug);
      const { title, intro } = docSummary(source);
      const slugger = createSlugger();
      entries.push({ slug, docTitle: title, heading: title, href: pageUrl(slug), text: intro, isDoc: true });
      let current = null;
      for (const token of lexDoc(source)) {
        if (token.type === "heading" && token.depth <= 3) {
          const name = plainText(token.text);
          const id = slugger(name);
          if (token.depth === 1) continue;
          current = { slug, docTitle: title, heading: name.replace(/^Step (\d+):\s*/, "Step $1: "), href: pageUrl(slug, `#${id}`), text: "" };
          entries.push(current);
        } else if (current && token.type !== "space" && token.type !== "hr") {
          if (current.text.length < 4000) current.text += ` ${tokenText(token)}`;
        }
      }
    }),
  );
  const order = new Map(DOCS.map((s, i) => [s, i]));
  return entries
    .sort((a, b) => order.get(a.slug) - order.get(b.slug))
    .map((e) => ({ ...e, hay: { heading: e.heading.toLowerCase(), doc: e.docTitle.toLowerCase(), text: e.text.toLowerCase() } }));
}

function search(index, query) {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  if (!words.length) return index.filter((e) => e.isDoc);
  const hits = [];
  for (const e of index) {
    let score = 0;
    for (const w of words) {
      const inHeading = e.hay.heading.indexOf(w);
      if (inHeading >= 0) score += inHeading === 0 || e.hay.heading[inHeading - 1] === " " ? 12 : 8;
      else if (e.hay.doc.includes(w)) score += 3;
      else if (e.hay.text.includes(w)) score += 1;
      else { score = 0; break; }
    }
    if (score) hits.push({ e, score: score + (e.isDoc ? 2 : 0) });
  }
  return hits.sort((a, b) => b.score - a.score).slice(0, MAX_RESULTS).map((h) => h.e);
}

// Text with the query words wrapped in <mark>, built without innerHTML.
function highlight(text, words) {
  const frag = document.createDocumentFragment();
  if (!words.length) { frag.append(text); return frag; }
  const re = new RegExp(`(${words.map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|")})`, "gi");
  text.split(re).forEach((part, i) => frag.append(i % 2 ? el("mark", null, part) : part));
  return frag;
}

function snippet(text, words) {
  if (!text) return "";
  const lower = text.toLowerCase();
  const at = Math.min(...words.map((w) => lower.indexOf(w)).filter((i) => i >= 0), Infinity);
  if (at === Infinity) return text.length > 110 ? `${text.slice(0, 110).trim()}…` : text;
  const start = Math.max(0, at - 40);
  const out = text.slice(start, start + 120).trim();
  return `${start ? "…" : ""}${out}${start + 120 < text.length ? "…" : ""}`;
}

// ---- UI ----
const dialog = el("dialog", "search-dialog");
dialog.setAttribute("aria-label", "Search the guides");
const form = el("div", "search-box");
const input = el("input", "search-input");
Object.assign(input, { type: "search", placeholder: "Search the guides and glossary", autocomplete: "off", spellcheck: false });
input.setAttribute("role", "combobox");
input.setAttribute("aria-expanded", "true");
input.setAttribute("aria-controls", "search-results");
const esc = el("kbd", "search-kbd", "Esc");
form.append(input, esc);
const list = el("ul", "search-results");
list.id = "search-results";
list.setAttribute("role", "listbox");
const note = el("p", "search-note");
note.setAttribute("aria-live", "polite");
dialog.append(form, list, note);

let index = null;
let indexing = null;
let results = [];
let active = 0;

function render() {
  const words = input.value.toLowerCase().split(/\s+/).filter(Boolean);
  results = index ? search(index, input.value) : [];
  active = 0;
  list.replaceChildren();
  results.forEach((e, i) => {
    const li = el("li", "search-result");
    li.id = `search-opt-${i}`;
    li.setAttribute("role", "option");
    const a = el("a");
    a.href = e.href;
    a.tabIndex = -1;
    const top = el("span", "search-result-title");
    top.append(highlight(e.heading, words));
    const where = el("span", "search-result-doc", e.isDoc ? "Guide" : e.docTitle);
    if (e.slug === "glossary" && e.isDoc) where.textContent = "Glossary";
    a.append(where, top);
    const snip = snippet(e.text, words);
    if (snip) {
      const p = el("span", "search-result-text");
      p.append(highlight(snip, words));
      a.append(p);
    }
    li.append(a);
    li.addEventListener("mousemove", () => setActive(i));
    list.append(li);
  });
  setActive(0);
  note.textContent = !index ? "Loading the docs…" : results.length ? (words.length ? `${results.length} result${results.length > 1 ? "s" : ""}` : "Type to search") : `No results for “${input.value.trim()}”`;
}

function setActive(i) {
  active = i;
  [...list.children].forEach((li, j) => li.setAttribute("aria-selected", String(j === i)));
  const li = list.children[i];
  if (li) {
    input.setAttribute("aria-activedescendant", li.id);
    li.scrollIntoView({ block: "nearest" });
  } else input.removeAttribute("aria-activedescendant");
}

function go(entry) {
  if (!entry) return;
  dialog.close();
  location.href = entry.href;
}

export async function openSearch() {
  if (!dialog.isConnected) document.body.append(dialog);
  if (!dialog.open) dialog.showModal();
  input.select();
  if (!index) {
    render();
    indexing ??= buildIndex().catch((err) => { indexing = null; throw err; });
    try { index = await indexing; } catch (err) { note.textContent = `Couldn't load the docs: ${err.message}`; return; }
  }
  render();
}

input.addEventListener("input", render);
input.addEventListener("keydown", (e) => {
  if (e.key === "ArrowDown" || e.key === "ArrowUp") {
    e.preventDefault();
    if (results.length) setActive((active + (e.key === "ArrowDown" ? 1 : -1) + results.length) % results.length);
  } else if (e.key === "Enter") {
    e.preventDefault();
    go(results[active]);
  }
});
list.addEventListener("click", (e) => {
  const li = e.target.closest(".search-result");
  if (!li) return;
  e.preventDefault();
  go(results[[...list.children].indexOf(li)]);
});
// Click on the backdrop closes it.
dialog.addEventListener("click", (e) => { if (e.target === dialog) dialog.close(); });

document.addEventListener("keydown", (e) => {
  if ((e.ctrlKey || e.metaKey) && !e.altKey && !e.shiftKey && e.key.toLowerCase() === "k") {
    e.preventDefault();
    if (dialog.open) dialog.close();
    else openSearch();
  }
});

// A search button in the page header, so the shortcut is discoverable.
const chrome = document.querySelector(".chrome");
if (chrome) {
  const button = el("button", "search-trigger");
  button.type = "button";
  button.setAttribute("aria-label", `Search (${SHORTCUT})`);
  button.setAttribute("aria-keyshortcuts", IS_MAC ? "Meta+K" : "Control+K");
  button.innerHTML = '<svg viewBox="0 0 20 20" width="16" height="16" aria-hidden="true"><circle cx="8.5" cy="8.5" r="5.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M13 13 L17 17" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
  button.append(el("span", "search-trigger-label", "Search"), el("kbd", "search-kbd", SHORTCUT));
  button.addEventListener("click", openSearch);
  chrome.append(button);
}
