// doc/?d=<name> page: shows any step-by-step guide from docs/<name>.md.
import "./search.js";
import { DOCS, addHeadingIds, docUrl, fetchDoc, parseDoc, plainText, readMinutes, renderBlocks, renderInline } from "./docs.js";
import { mountDiagrams } from "./mermaid.js";
import { buildTabs } from "./tabs.js";
import { ARROW_LEFT, ARROW_RIGHT } from "./accordion.js";

const MARK =
  '<svg viewBox="0 0 200 12" preserveAspectRatio="none" aria-hidden="true"><path d="M3 8 C 40 3, 92 10, 132 6 S 186 4, 197 7" fill="none" stroke="var(--kiln-accent)" stroke-width="4" stroke-linecap="round"/></svg>';

const content = document.getElementById("content");
const status = document.getElementById("status");
const slug = new URLSearchParams(location.search).get("d") ?? "";

// The title's *italic* phrase gets the hand-drawn underline. With no italic,
// the whole title gets it.
function renderTitle(h1, title) {
  h1.append(renderInline(title, { unlink: true }));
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
}

// "## Step 2: Pick the domain" shows as a numbered step on the site.
function styleSteps(root) {
  for (const h2 of root.querySelectorAll("h2")) {
    const m = h2.textContent.match(/^Step (\d+):\s*(.+)$/);
    if (!m) continue;
    h2.classList.add("step");
    h2.replaceChildren(
      Object.assign(document.createElement("span"), { className: "step-num", textContent: m[1] }),
      Object.assign(document.createElement("span"), { className: "step-title", textContent: m[2] }),
    );
    h2.setAttribute("aria-label", `Step ${m[1]}: ${m[2]}`);
  }
}

function buildToc(root) {
  const list = document.getElementById("toc-list");
  // List the ## sections; a page with fewer than two lists its ### parts instead.
  const h2s = root.querySelectorAll("h2");
  const headings = h2s.length >= 2 ? h2s : root.querySelectorAll("h3");
  for (const h2 of headings) {
    const a = Object.assign(document.createElement("a"), { href: `#${h2.id}` });
    const num = h2.querySelector(".step-num");
    if (num) a.append(Object.assign(document.createElement("span"), { className: "toc-num", textContent: num.textContent }));
    a.append(h2.querySelector(".step-title")?.textContent ?? h2.textContent);
    const li = document.createElement("li");
    li.append(a);
    list.append(li);
  }
  if (list.children.length > 1) document.getElementById("toc").hidden = false;
}

// Previous/Next cards. A link becomes a clickable card; plain text (like
// "Setting up DNS records (coming soon)") becomes a quiet, unlinked one.
function buildPager(nav) {
  if (!nav.length) return null;
  const pager = document.createElement("nav");
  pager.className = "pager";
  pager.setAttribute("aria-label", "Guides");
  for (const dir of ["previous", "next"]) {
    const item = nav.find((n) => n.dir === dir);
    if (!item) continue;
    const frag = renderInline(item.text);
    const link = frag.querySelector("a");
    const card = document.createElement(link ? "a" : "div");
    card.className = `pager-card pager-${dir}${link ? "" : " is-soon"}`;
    if (link) card.href = link.href;
    const soon = /\s*\(coming soon\)\s*$/i;
    const name = (link ?? frag).textContent.trim();
    const kicker = (dir === "previous" ? "Previous" : "Next") + (!link && soon.test(name) ? ", coming soon" : "");
    const label = Object.assign(document.createElement("span"), { className: "kiln-kicker", textContent: kicker });
    const title = Object.assign(document.createElement("span"), { className: "pager-title", textContent: name.replace(soon, "") });
    const text = document.createElement("span");
    text.className = "pager-text";
    text.append(label, title);
    card.append(text);
    if (link) {
      const arrow = Object.assign(document.createElement("span"), { className: "pager-arrow", textContent: dir === "previous" ? "←" : "→" });
      arrow.setAttribute("aria-hidden", "true");
      if (dir === "previous") card.prepend(arrow);
      else card.append(arrow);
    }
    pager.append(card);
  }
  return pager;
}

// ---- Deep-link marker ----
// A link to #section (from search, another guide, a video callout or the table
// of contents) marks the whole section it lands on: a soft blue wash from the
// heading down to the next heading of the same level (videos included), then
// the glossary's hand-drawn "Here it is" arrow pointing at the heading. Both fade.
const MARK_MS = 4600;
// How far the wash reaches past the text column on each side (matches .jump-wash in kiln.css).
const WASH_BLEED = matchMedia("(max-width: 720px)").matches ? 10 : 18;
let markFrame = 0;

// The heading and everything under it, up to the next heading of the same or a higher level.
function sectionOf(target) {
  const level = /^H([2-6])$/.exec(target.tagName)?.[1];
  if (!level) return [target];
  const nodes = [target];
  for (let n = target.nextElementSibling; n; n = n.nextElementSibling) {
    const m = /^H([1-6])$/.exec(n.tagName);
    if ((m && m[1] <= level) || n.matches(".pager, .jump-mark")) break;
    nodes.push(n);
  }
  return nodes;
}

// The heading's text, line by line (the step number circle left out), so the
// arrow can point at the end of its last line.
function lineRects(heading) {
  const range = document.createRange();
  range.selectNodeContents(heading.querySelector(".step-title") ?? heading);
  const lines = [];
  for (const r of range.getClientRects()) {
    if (!r.width) continue;
    const line = lines.find((l) => Math.abs(l.top - r.top) < r.height / 2);
    if (line) {
      line.left = Math.min(line.left, r.left);
      line.right = Math.max(line.right, r.right);
    } else lines.push({ top: r.top, bottom: r.bottom, left: r.left, right: r.right, height: r.height });
  }
  return lines;
}

// Hand-drawn arrow curving down and left, for the spot above a heading.
const ARROW_DOWN_LEFT =
  '<svg viewBox="0 0 44 34" width="44" height="34"><path d="M40 3 C 39 17, 29 26, 10 28" fill="none" stroke="currentColor" stroke-width="3.5" stroke-linecap="round"/><path d="M17 21 L 8 28.2 L 16.5 33" fill="none" stroke="currentColor" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/></svg>';

function markHeading(target) {
  content.querySelectorAll(".jump-mark").forEach((n) => n.remove());
  cancelAnimationFrame(markFrame);
  const isHeading = /^H[2-6]$/.test(target.tagName);
  const nodes = sectionOf(target);

  const wash = document.createElement("div");
  wash.className = "jump-mark jump-wash";
  wash.setAttribute("aria-hidden", "true");
  const pointer = document.createElement("span");
  pointer.setAttribute("aria-hidden", "true");
  const label = Object.assign(document.createElement("span"), { className: "jump-pointer-label", textContent: "Here it is" });
  content.append(wash, pointer);

  // The arrow always sits outside the wash: in the page margin right of it,
  // pointing back at the heading, when the window has room; otherwise in the
  // gap above the wash, curving down into it at the heading's end. Chosen every
  // frame, since fonts arriving late change the heading's width.
  let mode = "";
  const setMode = (next) => {
    if (next === mode) return;
    mode = next;
    pointer.className = `jump-mark jump-pointer is-${mode}`;
    pointer.innerHTML = mode === "right" ? ARROW_LEFT : ARROW_DOWN_LEFT;
    if (mode === "right") pointer.append(label);
    else pointer.prepend(label);
  };

  // Re-measure every frame while it shows: diagrams, videos and fonts can still
  // be loading and move or resize the section.
  const start = performance.now();
  const place = () => {
    const base = content.getBoundingClientRect();
    // Skip nodes that aren't drawn (like <noscript>), which measure as 0×0.
    const rects = nodes.filter((n) => n.getClientRects().length).map((n) => n.getBoundingClientRect());
    if (rects.length) {
      const top = Math.min(...rects.map((r) => r.top));
      const bottom = Math.max(...rects.map((r) => r.bottom));
      wash.style.top = `${top - base.top - 18}px`;
      wash.style.height = `${bottom - top + 36}px`;
    }
    const washTop = parseFloat(wash.style.top) || 0;
    const lines = isHeading ? lineRects(target) : [];
    const first = lines[0] ?? target.getBoundingClientRect();
    const washRight = base.right + WASH_BLEED;
    setMode(document.documentElement.clientWidth - washRight >= 180 ? "right" : "above");
    if (mode === "right") {
      pointer.style.left = `${washRight - base.left + 12}px`;
      pointer.style.right = "auto";
      pointer.style.top = `${first.top - base.top + first.height / 2}px`;
    } else {
      pointer.style.left = "auto";
      pointer.style.right = `${Math.max(0, base.right - first.right) - 8}px`;
      pointer.style.top = `${washTop - 12}px`;
    }
    if (performance.now() - start < MARK_MS) markFrame = requestAnimationFrame(place);
    else {
      wash.remove();
      pointer.remove();
    }
  };
  place();
}

try {
  if (!DOCS.includes(slug) || slug === "glossary") throw new Error(`There's no guide called "${slug}"`);
  const source = await fetchDoc(slug);
  const doc = parseDoc(source);

  renderTitle(document.getElementById("title"), doc.title);
  document.title = `${plainText(doc.title)} · Email infrastructure guide · The Kiln`;
  if (doc.intro) document.getElementById("intro").append(renderInline(doc.intro));
  if (slug !== "videos") {
    const meta = Object.assign(document.createElement("p"), { className: "read-time read-time-page", textContent: `${readMinutes(source)} min read` });
    document.getElementById("intro").after(meta);
  }

  const body = renderBlocks(doc.body);
  addHeadingIds(body, doc.title);
  styleSteps(body);
  // Checklists are tickable on the site (nothing is saved).
  for (const box of body.querySelectorAll('input[type=checkbox]')) box.disabled = false;
  const tabs = buildTabs(body);
  status.replaceWith(body);
  const pager = buildPager(doc.nav);
  if (pager) content.append(pager);
  buildToc(content);
  mountDiagrams(content);
  if (doc.footer.length) document.getElementById("foot-note").append(renderBlocks(doc.footer));

  // The browser tried to scroll to #anchor before the content existed. A hash
  // naming a tab (like #apollo) also switches to that tab.
  const scrollToHash = () => {
    const id = decodeURIComponent(location.hash.slice(1));
    if (!id) return;
    const target = tabs.selectFromHash(id) ?? document.getElementById(id);
    if (!target) return;
    target.scrollIntoView({ block: "start" });
    markHeading(target);
  };
  scrollToHash();
  // Web fonts can arrive after the first scroll and shift the page; land again.
  document.fonts?.ready.then(() => {
    const t = document.getElementById(decodeURIComponent(location.hash.slice(1)));
    if (t && Math.abs(t.getBoundingClientRect().top - parseFloat(getComputedStyle(t).scrollMarginTop || 0)) > 4) t.scrollIntoView({ block: "start" });
  });
  window.addEventListener("hashchange", scrollToHash);
} catch (err) {
  status.textContent = `${err.message}. `;
  if (DOCS.includes(slug)) status.append(Object.assign(document.createElement("a"), { href: docUrl(slug), textContent: `Read docs/${slug}.md directly` }), ".");
}
