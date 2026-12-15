// Turns a marked part of a guide into tabs, one per ### section:
//
//   <!-- tabs -->
//   ### Instantly
//   ...
//   ### Apollo
//   ...
//   <!-- /tabs -->
//
// The comments are invisible on GitHub, so there the sections simply read one
// after another. On the site the reader picks a tab; the choice is remembered
// (localStorage) and a link like #apollo opens that tab.

const STORAGE_KEY = "kiln-guide-tab";

const isMarker = (node, text) => node.nodeType === Node.COMMENT_NODE && node.textContent.trim().toLowerCase() === text;

const slug = (name) => name.toLowerCase().trim().replace(/[^\p{L}\p{N}\s_-]/gu, "").replace(/\s/g, "-");

export function buildTabs(root) {
  const groups = [];
  // Several tab groups on one page stay in step: picking Apollo in one picks it in all.
  const syncAll = (name, source) => {
    for (const g of groups) if (g !== source) g.select(name, { save: false });
  };
  for (const start of [...root.childNodes].filter((n) => isMarker(n, "tabs"))) {
    const nodes = [];
    let node = start.nextSibling;
    while (node && !isMarker(node, "/tabs")) {
      nodes.push(node);
      node = node.nextSibling;
    }
    const end = node;
    groups.push(makeTabs(start, nodes, end, groups.length, syncAll));
  }
  return {
    // Selects the tab whose section id matches the hash. Returns its panel.
    selectFromHash(hash) {
      for (const g of groups) {
        const panel = g.select(hash, { save: false });
        if (panel) {
          syncAll(panel.dataset.tabName, g);
          return panel;
        }
      }
      return null;
    },
  };
}

function makeTabs(start, nodes, end, index, syncAll) {
  // Split the nodes into sections at each <h3>.
  const sections = [];
  for (const node of nodes) {
    if (node.nodeType === Node.ELEMENT_NODE && node.tagName === "H3") sections.push({ heading: node, content: [] });
    else if (sections.length) sections.at(-1).content.push(node);
  }

  const wrap = document.createElement("div");
  wrap.className = "tabs";
  const label = Object.assign(document.createElement("span"), { className: "kiln-kicker tabs-label", textContent: "Pick your sending tool" });
  label.id = `tabs-${index}-label`;
  const list = document.createElement("div");
  list.className = "tab-list";
  list.setAttribute("role", "tablist");
  list.setAttribute("aria-labelledby", label.id);
  wrap.append(label, list);

  const tabs = sections.map(({ heading, content }) => {
    const id = heading.id;
    const tab = Object.assign(document.createElement("button"), { type: "button", className: "tab", id: `${id}-tab`, textContent: heading.textContent });
    tab.setAttribute("role", "tab");
    tab.setAttribute("aria-controls", id);
    const panel = document.createElement("div");
    panel.className = "tab-panel";
    panel.id = id; // keeps #instantly-style links working
    panel.setAttribute("role", "tabpanel");
    panel.dataset.tabName = heading.textContent.trim();
    panel.setAttribute("aria-labelledby", tab.id);
    panel.tabIndex = 0;
    panel.append(...content);
    list.append(tab);
    wrap.append(panel);
    return { id, name: heading.textContent.trim(), tab, panel };
  });

  // Remove what's left between the markers (the start marker, the ### headings
  // and stray whitespace). Section content has already moved into the panels.
  start.remove();
  for (const node of nodes) if (!wrap.contains(node)) node.remove();
  end?.replaceWith(wrap);

  function select(idOrName, { save = true, focus = false } = {}) {
    const key = (idOrName ?? "").toLowerCase();
    const chosen = tabs.find((t) => t.id === key || t.name.toLowerCase() === key || slug(t.name) === key);
    if (!chosen) return null;
    for (const t of tabs) {
      const on = t === chosen;
      t.tab.setAttribute("aria-selected", String(on));
      t.tab.tabIndex = on ? 0 : -1;
      t.panel.hidden = !on;
    }
    if (save) {
      try { localStorage.setItem(STORAGE_KEY, chosen.name); } catch {}
      history.replaceState(null, "", `#${slug(chosen.name)}`);
      syncAll(chosen.name, api);
    }
    if (focus) chosen.tab.focus();
    return chosen.panel;
  }

  list.addEventListener("click", (e) => {
    const tab = e.target.closest("[role=tab]");
    if (tab) select(tab.getAttribute("aria-controls"));
  });
  list.addEventListener("keydown", (e) => {
    const i = tabs.findIndex((t) => t.tab === document.activeElement);
    if (i < 0) return;
    const next = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: tabs.length - 1 }[e.key];
    if (next === undefined) return;
    e.preventDefault();
    select(tabs[(next + tabs.length) % tabs.length].id, { focus: true });
  });

  const api = { select };
  let saved = null;
  try { saved = localStorage.getItem(STORAGE_KEY); } catch {}
  if (!select(saved, { save: false })) select(tabs[0]?.id, { save: false });

  return api;
}
