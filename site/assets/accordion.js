// The glossary accordion: grouped rows, search, expand/collapse all and deep links.
// Each row is a <button aria-expanded> that controls a region, so it works with
// Tab, Enter and Space out of the box.

// Marker-style arrows (the brand's "look here" mark).
const arrow = (d, head) =>
  `<svg viewBox="0 0 52 28" width="52" height="28"><path d="${d}" fill="none" stroke="currentColor" stroke-width="3.5" stroke-linecap="round"/><path d="${head}" fill="none" stroke="currentColor" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
export const ARROW_RIGHT = arrow("M3 21 C 14 5, 32 3, 45 13", "M37 6.5 L 46.5 13.5 L 36.5 19");
export const ARROW_LEFT = arrow("M49 21 C 38 5, 20 3, 7 13", "M15 6.5 L 5.5 13.5 L 15.5 19");

const el = (tag, props = {}, ...children) => {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children.filter((c) => c != null));
  return node;
};

/**
 * groups: [{ id, name, rows: [{ id, name, searchText, summary, analogy, badge, body }] }]
 * summary/analogy/body are DOM nodes (body may be null for rows with nothing to expand).
 */
export function createAccordion(groups) {
  const open = new Set();
  const rows = new Map();
  const total = groups.reduce((n, g) => n + g.rows.length, 0);

  const search = el("input", { type: "search", id: "glossary-search", placeholder: "Try SPF, bounce or record", autocomplete: "off" });
  const count = el("p", { className: "result-count" });
  count.setAttribute("aria-live", "polite");
  const expandAll = el("button", { type: "button", className: "btn", textContent: "Expand all" });
  const collapseAll = el("button", { type: "button", className: "btn", textContent: "Collapse all" });

  const toolbar = el(
    "div",
    { className: "toolbar" },
    el("label", { className: "search", htmlFor: "glossary-search" }, el("span", { className: "kiln-kicker", textContent: "Search" }), search),
    el("div", { className: "toolbar-actions" }, expandAll, collapseAll),
  );

  const root = el("div", { className: "glossary" }, toolbar, count);
  const sections = [];

  for (const group of groups) {
    const label = el("h2", { id: `${group.id}-label`, className: "group-label kiln-kicker", textContent: group.name });
    const list = el("div", { className: "rows" });
    const section = el("section", { id: group.id, className: "group" }, label, list);
    section.setAttribute("aria-labelledby", label.id);
    sections.push({ section, rowIds: group.rows.map((r) => r.id) });

    for (const row of group.rows) {
      const node = buildRow(row);
      rows.set(row.id, { ...node, row });
      list.append(node.article);
      node.button?.addEventListener("click", () => setOpen(row.id, !open.has(row.id), { updateHash: true }));
    }
    root.append(section);
  }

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
    for (const { article, row } of rows.values()) {
      const match = !q || row.searchText.toLowerCase().includes(q);
      article.hidden = !match;
      if (match) shown++;
    }
    for (const { section, rowIds } of sections) section.hidden = rowIds.every((id) => rows.get(id).article.hidden);
    count.textContent = q ? (shown ? `${shown} of ${total} rows match "${search.value.trim()}"` : `Nothing matches "${search.value.trim()}"`) : "";
  }

  search.addEventListener("input", applySearch);
  expandAll.addEventListener("click", () => {
    for (const { article, row } of rows.values()) if (!article.hidden) setOpen(row.id, true);
  });
  collapseAll.addEventListener("click", () => {
    for (const id of rows.keys()) setOpen(id, false);
  });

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
  // term's name inside the card (phones).
  function flash(article) {
    document.querySelectorAll(".row-pointer").forEach((p) => p.remove());
    article.classList.remove("is-flash");
    void article.offsetWidth; // restart the animation if the same row is linked twice
    article.classList.add("is-flash");
    article.addEventListener("animationend", (e) => { if (e.target === article) article.classList.remove("is-flash"); });

    const margin = article.getBoundingClientRect().left;
    const outside = margin >= 64; // room for the arrow in the margin
    const pointer = el("span", { className: `row-pointer ${outside ? "is-outside" : "is-inside"}` });
    pointer.setAttribute("aria-hidden", "true");
    pointer.innerHTML = outside ? ARROW_RIGHT : ARROW_LEFT;
    const label = el("span", { className: "row-pointer-label", textContent: "Here it is" });
    if (outside) pointer.prepend(label);
    else pointer.append(label);
    pointer.addEventListener("animationend", () => pointer.remove(), { once: true });
    (outside ? article : article.querySelector(".row-name")).append(pointer);
    // Keep the arrow, drop the label, if the label would run off screen or into
    // the card's +/- button. (Measured with offset sizes, which ignore the slide-in.)
    if (outside) {
      if (label.offsetWidth + 6 + 10 > margin - 4) label.remove();
    } else {
      const name = article.querySelector(".row-name");
      const marker = article.querySelector(".row-marker");
      const room = (marker?.offsetLeft ?? article.clientWidth) - (name.offsetLeft + name.offsetWidth);
      if (10 + pointer.offsetWidth > room - 8) label.remove();
    }
  }
  window.addEventListener("hashchange", openFromHash);

  return { root, openFromHash };
}

function buildRow(row) {
  const text = el(
    "span",
    { className: "row-text" },
    el("span", { className: "row-name", textContent: row.name }),
    el("span", { className: "row-summary" }, row.summary),
  );
  if (row.analogy) {
    text.append(el("span", { className: "chip" }, el("span", { className: "chip-label", textContent: "Think of it as" }), " ", row.analogy));
  } else if (row.badge) {
    text.append(el("span", { className: "chip" }, el("span", { className: "chip-label", textContent: row.badge })));
  }

  const article = el("article", { id: row.id, className: "row kiln-card" });
  const heading = el("h3", { className: "row-heading" });
  article.append(heading);

  if (!row.body) {
    heading.append(el("span", { className: "row-head" }, text));
    return { article };
  }

  const marker = el("span", { className: "row-marker", textContent: "+" });
  marker.setAttribute("aria-hidden", "true");
  const button = el("button", { type: "button", id: `${row.id}-button`, className: "row-head" }, text, marker);
  button.setAttribute("aria-expanded", "false");
  button.setAttribute("aria-controls", `${row.id}-panel`);
  heading.append(button);

  const panel = el("div", { id: `${row.id}-panel`, className: "row-body prose", hidden: true }, row.body);
  panel.setAttribute("role", "region");
  panel.setAttribute("aria-labelledby", button.id);
  article.append(panel);

  return { article, button, panel, marker };
}
