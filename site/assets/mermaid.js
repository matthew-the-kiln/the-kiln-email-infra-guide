// Renders the mermaid fences from the Markdown with brand colors.
// - Loads mermaid only when the first diagram is actually shown.
// - Waits until a diagram is visible (a collapsed row has zero width, which garbles labels).
// - Re-renders when the viewer switches light/dark.
// - On narrow screens, tightens spacing and turns left-to-right flowcharts top-to-bottom.
const MERMAID_URL = "https://cdn.jsdelivr.net/npm/mermaid@12.4.1/dist/mermaid.esm.min.mjs";

let mermaidPromise = null;
const loadMermaid = () => (mermaidPromise ??= import(MERMAID_URL).then((m) => m.default));

// Mermaid needs real color values, not CSS variables, so these mirror kiln.css.
const FONT = '"Inter", system-ui, -apple-system, "Segoe UI", sans-serif';
const THEMES = {
  light: {
    darkMode: false, background: "#FBF8F1", fontFamily: FONT,
    primaryColor: "#F5EFE2", primaryTextColor: "#231F20", primaryBorderColor: "#231F20",
    secondaryColor: "#F5EFE2", tertiaryColor: "#FBF8F1",
    lineColor: "#6B645A", textColor: "#231F20", edgeLabelBackground: "#FBF8F1",
    actorBkg: "#F5EFE2", actorBorder: "#231F20", actorTextColor: "#231F20", actorLineColor: "#6B645A",
    signalColor: "#231F20", signalTextColor: "#231F20",
    noteBkgColor: "#D5EBE6", noteTextColor: "#0B5A54", noteBorderColor: "#0F766E",
    activationBkgColor: "#D5EBE6", activationBorderColor: "#0F766E",
  },
  dark: {
    darkMode: true, background: "#23201C", fontFamily: FONT,
    primaryColor: "#1B1916", primaryTextColor: "#EFE8DA", primaryBorderColor: "#A89F90",
    secondaryColor: "#1B1916", tertiaryColor: "#23201C",
    lineColor: "#A89F90", textColor: "#EFE8DA", edgeLabelBackground: "#23201C",
    actorBkg: "#1B1916", actorBorder: "#A89F90", actorTextColor: "#EFE8DA", actorLineColor: "#A89F90",
    signalColor: "#EFE8DA", signalTextColor: "#EFE8DA",
    noteBkgColor: "#16322E", noteTextColor: "#BFE7E1", noteBorderColor: "#3FB5A8",
    activationBkgColor: "#16322E", activationBorderColor: "#3FB5A8",
  },
};

const NARROW = 560;
const darkQuery = window.matchMedia("(prefers-color-scheme: dark)");
const diagrams = new Set();
let renderCount = 0;
let queue = Promise.resolve(); // mermaid.initialize is global, so render one at a time

function configFor(narrow, dark) {
  return {
    startOnLoad: false,
    securityLevel: "strict",
    theme: "base",
    themeVariables: { ...(dark ? THEMES.dark : THEMES.light), fontSize: narrow ? "14px" : "15px" },
    flowchart: narrow
      ? { useMaxWidth: true, padding: 6, nodeSpacing: 12, rankSpacing: 36, wrappingWidth: 90, minNodeWidth: 60, diagramPadding: 4 }
      : { useMaxWidth: true, padding: 12 },
    sequence: narrow
      ? { useMaxWidth: true, mirrorActors: false, wrap: true, width: 100, actorMargin: 12, boxMargin: 6, noteMargin: 6, messageMargin: 32, diagramMarginX: 4 }
      : { useMaxWidth: true, mirrorActors: false, wrap: true, width: 150, messageMargin: 40 },
  };
}

async function render(d, narrow, dark) {
  const mermaid = await loadMermaid();
  const code = narrow ? d.source.replace(/^(\s*flowchart\s+)LR\b/, "$1TD") : d.source;
  try {
    mermaid.initialize(configFor(narrow, dark));
    const { svg } = await mermaid.render(`mermaid-${++renderCount}`, code);
    d.el.innerHTML = `<div class="diagram-svg">${svg}</div>`;
  } catch {
    const pre = document.createElement("pre");
    const codeEl = document.createElement("code");
    codeEl.textContent = d.source;
    pre.append(codeEl);
    d.el.replaceChildren(pre);
  }
}

function update(d) {
  const width = d.el.clientWidth;
  if (width === 0) {
    d.key = null; // hidden: render fresh next time it's shown
    return;
  }
  const narrow = width < NARROW;
  const dark = darkQuery.matches;
  const key = `${narrow}-${dark}`;
  if (d.key === key) return;
  d.key = key;
  queue = queue.then(() => render(d, narrow, dark)).catch(() => {});
}

darkQuery.addEventListener("change", () => diagrams.forEach(update));

/** Turns every <pre class="mermaid-source"> inside root into a live diagram. */
export function mountDiagrams(root) {
  for (const pre of root.querySelectorAll("pre.mermaid-source")) {
    const el = document.createElement("figure");
    el.className = "diagram";
    el.innerHTML = '<div class="diagram-loading" aria-hidden="true"></div>';
    const d = { el, source: pre.textContent.trim(), key: null };
    pre.replaceWith(el);
    diagrams.add(d);
    new ResizeObserver(() => update(d)).observe(el);
  }
}
