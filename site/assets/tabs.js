// One picker per page that switches every tabbed part of a guide.
//
//   <!-- tab-picker -->        where the picker goes (optional; defaults to
//                              just before the first tabbed part)
//   ...
//   <!-- tabs -->
//   ### Instantly
//   ...
//   ### Apollo
//   ...
//   <!-- /tabs -->
//
// Every <!-- tabs --> block becomes a set of panels with no buttons of its
// own; the single picker shows the chosen tool's panel in all of them. The
// comments are invisible on GitHub, so there the sections simply read one
// after another. The choice is remembered (localStorage) and a link like
// #apollo selects that tool.

const STORAGE_KEY = "kiln-guide-tab";

const CHECK =
  '<svg class="tab-check" viewBox="0 0 20 20" width="16" height="16" aria-hidden="true"><path d="M4 10.5 L 8.2 14.5 L 16 5.5" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';

const isMarker = (node, text) => node.nodeType === Node.COMMENT_NODE && node.textContent.trim().toLowerCase() === text;

const slug = (name) => name.toLowerCase().trim().replace(/[^\p{L}\p{N}\s_-]/gu, "").replace(/\s/g, "-");

export function buildTabs(root) {
  // 1. Turn each <!-- tabs --> block into panels, keyed by section name.
  const panels = []; // { name, panel }
  for (const start of [...root.childNodes].filter((n) => isMarker(n, "tabs"))) {
    const nodes = [];
    let node = start.nextSibling;
    while (node && !isMarker(node, "/tabs")) {
      nodes.push(node);
      node = node.nextSibling;
    }
    panels.push(...makePanels(start, nodes, node));
  }
  const names = [...new Set(panels.map((p) => p.name))];
  if (!names.length) return { selectFromHash: () => null };

  // 2. One picker, at <!-- tab-picker --> or before the first tabbed part.
  const picker = document.createElement("div");
  picker.className = "tab-picker kiln-card";
  const label = Object.assign(document.createElement("span"), { className: "tab-picker-title", id: "tab-picker-label", textContent: "Pick your sending tool" });
  const hint = Object.assign(document.createElement("p"), { className: "tab-picker-hint", textContent: "Every step below changes to match your pick." });
  const list = document.createElement("div");
  list.className = "tab-list";
  list.setAttribute("role", "tablist");
  list.setAttribute("aria-labelledby", label.id);
  picker.append(label, hint, list);

  const tabs = names.map((name) => {
    const tab = Object.assign(document.createElement("button"), { type: "button", className: "tab", id: `tab-${slug(name)}` });
    tab.innerHTML = CHECK;
    tab.append(Object.assign(document.createElement("span"), { textContent: name }));
    tab.setAttribute("role", "tab");
    const mine = panels.filter((p) => p.name === name);
    tab.setAttribute("aria-controls", mine.map((p) => p.panel.id).join(" "));
    for (const p of mine) {
      p.panel.setAttribute("aria-labelledby", tab.id);
      // A small label at the top of each tool-specific part, so it's clear whose steps these are.
      p.panel.prepend(Object.assign(document.createElement("span"), { className: "panel-tool", textContent: `For ${name}` }));
    }
    list.append(tab);
    return { name, tab, panels: mine.map((p) => p.panel) };
  });

  const spot = [...root.childNodes].find((n) => isMarker(n, "tab-picker"));
  if (spot) spot.replaceWith(picker);
  else panels[0].panel.closest(".tabs").before(picker);

  // 3. Selecting a tool shows its panel in every tabbed part.
  function select(key, { save = true, focus = false } = {}) {
    const k = (key ?? "").toLowerCase();
    const chosen = tabs.find((t) => t.name.toLowerCase() === k || slug(t.name) === k || t.panels.some((p) => p.id === k));
    if (!chosen) return null;
    for (const t of tabs) {
      const on = t === chosen;
      t.tab.setAttribute("aria-selected", String(on));
      t.tab.tabIndex = on ? 0 : -1;
      for (const p of t.panels) p.hidden = !on;
    }
    if (save) {
      try { localStorage.setItem(STORAGE_KEY, chosen.name); } catch {}
      history.replaceState(null, "", `#${slug(chosen.name)}`);
    }
    if (focus) chosen.tab.focus();
    return chosen;
  }

  list.addEventListener("click", (e) => {
    const tab = e.target.closest("[role=tab]");
    if (tab) select(tab.textContent.trim());
  });
  list.addEventListener("keydown", (e) => {
    const i = tabs.findIndex((t) => t.tab === document.activeElement);
    if (i < 0) return;
    const next = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: tabs.length - 1 }[e.key];
    if (next === undefined) return;
    e.preventDefault();
    select(tabs[(next + tabs.length) % tabs.length].name, { focus: true });
  });

  let saved = null;
  try { saved = localStorage.getItem(STORAGE_KEY); } catch {}
  if (!select(saved, { save: false })) select(tabs[0].name, { save: false });

  return {
    // A hash naming a tool (#apollo) selects it. Returns the picker to scroll to.
    selectFromHash(hash) {
      return select(hash, { save: false }) ? picker : null;
    },
  };
}

// Splits the nodes between the markers into one panel per ### section.
function makePanels(start, nodes, end) {
  const wrap = document.createElement("div");
  wrap.className = "tabs";
  const out = [];
  let current = null;
  for (const node of nodes) {
    if (node.nodeType === Node.ELEMENT_NODE && node.tagName === "H3") {
      const panel = document.createElement("div");
      panel.className = "tab-panel";
      panel.id = node.id; // GitHub-style id of the ### heading
      panel.setAttribute("role", "tabpanel");
      panel.tabIndex = 0;
      wrap.append(panel);
      current = panel;
      out.push({ name: node.textContent.trim(), panel });
    } else if (current) {
      current.append(node);
    }
  }
  // Remove what's left between the markers: the start marker, the ### headings
  // and stray whitespace. Section content has already moved into the panels.
  start.remove();
  for (const node of nodes) if (!wrap.contains(node)) node.remove();
  end?.replaceWith(wrap);
  return out;
}
