// doc/?d=<name> page: shows any step-by-step guide from docs/<name>.md.
import { DOCS, addHeadingIds, docUrl, fetchDoc, parseDoc, plainText, renderBlocks, renderInline } from "./docs.js";
import { mountDiagrams } from "./mermaid.js";
import { buildTabs } from "./tabs.js";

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

try {
  if (!DOCS.includes(slug) || slug === "glossary") throw new Error(`There's no guide called "${slug}"`);
  const doc = parseDoc(await fetchDoc(slug));

  renderTitle(document.getElementById("title"), doc.title);
  document.title = `${plainText(doc.title)} · Email infrastructure guide · The Kiln`;
  if (doc.intro) document.getElementById("intro").append(renderInline(doc.intro));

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
    target?.scrollIntoView({ block: "start" });
  };
  scrollToHash();
  window.addEventListener("hashchange", scrollToHash);
} catch (err) {
  status.textContent = `${err.message}. `;
  if (DOCS.includes(slug)) status.append(Object.assign(document.createElement("a"), { href: docUrl(slug), textContent: `Read docs/${slug}.md directly` }), ".");
}
