// The glossary accordion: expand and collapse, search, expand/collapse all and
// deep links (#spf opens that row). The rows are in the built HTML; this only
// adds the behaviour.
import { ARROW_LEFT, ARROW_RIGHT } from "./arrows.js";
import { wireCopyButtons } from "./copy.js";
import { createEmailCheckSimulator } from "./email-check-simulator.js";
import { mountDiagrams } from "./mermaid.js";

const root = document.querySelector(".glossary");
const search = document.getElementById("glossary-search");
const count = root.querySelector(".result-count");
const open = new Set();
const rows = new Map();
const sections = [...root.querySelectorAll("section.group")].map((section) => ({
  section,
  rowIds: [...section.querySelectorAll("article.row")].map((a) => a.id),
}));

for (const article of root.querySelectorAll("article.row")) {
  const button = article.querySelector("button.row-head");
  const r = {
    article,
    button,
    panel: article.querySelector(".row-body"),
    marker: article.querySelector(".row-marker"),
    searchText: article.dataset.search ?? "",
  };
  rows.set(article.id, r);
  button?.addEventListener("click", () => setOpen(article.id, !open.has(article.id), { updateHash: true }));
}
const total = rows.size;

// The "Try it" simulator is built in the page, not from essentials.md.
root.querySelector(".sim-mount")?.replaceWith(createEmailCheckSimulator());

function setOpen(id, isOpen, { updateHash = false } = {}) {
  const r = rows.get(id);
  if (!r?.button) return;
  if (isOpen) open.add(id);
  else open.delete(id);
  r.button.setAttribute("aria-expanded", String(isOpen));
  r.panel.hidden = !isOpen;
  r.marker.textContent = isOpen ? "−" : "+";
  r.article.classList.toggle("is-open", isOpen);
  if (isOpen && updateHash) history.replaceState(null, "", `#${id}`);
}

function applySearch() {
  const q = search.value.trim().toLowerCase();
  let shown = 0;
  for (const r of rows.values()) {
    const match = !q || r.searchText.toLowerCase().includes(q);
    r.article.hidden = !match;
    if (match) shown++;
  }
  for (const { section, rowIds } of sections) section.hidden = rowIds.every((id) => rows.get(id).article.hidden);
  count.textContent = q ? (shown ? `${shown} of ${total} rows match "${search.value.trim()}"` : `Nothing matches "${search.value.trim()}"`) : "";
}

search.addEventListener("input", applySearch);
root.querySelector("[data-action=expand]").addEventListener("click", () => {
  for (const [id, r] of rows) if (!r.article.hidden) setOpen(id, true);
});
root.querySelector("[data-action=collapse]").addEventListener("click", () => {
  for (const id of rows.keys()) setOpen(id, false);
});
root.querySelector(".toolbar").hidden = false;

wireCopyButtons(root);
mountDiagrams(root);

// Deep links: #spf opens that row and scrolls to it, on load and on every
// hash change (including in-page links like [SPF](#spf)).
function openFromHash() {
  const id = decodeURIComponent(location.hash.slice(1));
  const r = rows.get(id);
  if (!r) return;
  if (search.value) {
    search.value = "";
    applySearch();
  }
  setOpen(id, true);
  flash(r.article);
  r.article.scrollIntoView({ block: "start" });
}

// A short highlight plus a hand-drawn "Here it is" arrow, both fading out,
// so the row you were sent to is easy to spot. The arrow sits in the page
// margin left of the card when there's room (desktop), otherwise beside the
// term's name inside the card.
function flash(article) {
  document.querySelectorAll(".row-pointer").forEach((p) => p.remove());
  article.classList.remove("is-flash");
  void article.offsetWidth; // restart the animation if the same row is linked twice
  article.classList.add("is-flash");
  article.addEventListener("animationend", (e) => { if (e.target === article) article.classList.remove("is-flash"); });

  const margin = article.getBoundingClientRect().left;
  const outside = margin >= 64; // room for the arrow in the margin
  const pointer = document.createElement("span");
  pointer.className = `row-pointer ${outside ? "is-outside" : "is-inside"}`;
  pointer.setAttribute("aria-hidden", "true");
  pointer.innerHTML = outside ? ARROW_RIGHT : ARROW_LEFT;
  const label = Object.assign(document.createElement("span"), { className: "row-pointer-label", textContent: "Here it is" });
  if (outside) pointer.prepend(label);
  else pointer.append(label);
  pointer.addEventListener("animationend", () => pointer.remove(), { once: true });
  (outside ? article : article.querySelector(".row-name")).append(pointer);
  // Keep the arrow, drop the label, if the label would run off screen or into
  // the card's +/- button.
  if (outside) {
    if (label.offsetWidth + 6 + 10 > margin - 4) label.remove();
  } else {
    const name = article.querySelector(".row-name");
    const marker = article.querySelector(".row-marker");
    const room = (marker?.offsetLeft ?? article.clientWidth) - (name.offsetLeft + name.offsetWidth);
    if (10 + pointer.offsetWidth > room - 8) label.remove();
  }
}

openFromHash();
window.addEventListener("hashchange", openFromHash);
