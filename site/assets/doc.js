// doc/?d=<name> page: shows any step-by-step guide from docs/<name>.md.
import { DOCS, addHeadingIds, docUrl, fetchDoc, parseDoc, plainText, renderBlocks, renderInline } from "./docs.js";
import { mountDiagrams } from "./mermaid.js";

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
  for (const h2 of root.querySelectorAll("h2")) {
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
  status.replaceWith(body);
  buildToc(content);
  mountDiagrams(content);
  if (doc.footer.length) document.getElementById("foot-note").append(renderBlocks(doc.footer));

  // The browser tried to scroll to #anchor before the content existed.
  if (location.hash) document.getElementById(decodeURIComponent(location.hash.slice(1)))?.scrollIntoView({ block: "start" });
} catch (err) {
  status.textContent = `${err.message}. `;
  if (DOCS.includes(slug)) status.append(Object.assign(document.createElement("a"), { href: docUrl(slug), textContent: `Read docs/${slug}.md directly` }), ".");
}
