// Guide pages: the sending-tool picker, copy buttons, diagrams, and the
// "Here it is" marker for links that land on a section.
import { ARROW_DOWN_LEFT, ARROW_LEFT } from "./arrows.js";
import { wireCopyButtons } from "./copy.js";
import { mountDiagrams } from "./mermaid.js";

const content = document.getElementById("content");

// ---- Sending-tool picker ----
// One picker switches every tabbed part of the guide. The choice is remembered
// (localStorage) and a link like #apollo selects that tool.
const TAB_KEY = "kiln-guide-tab";
const tabSlug = (name) => name.toLowerCase().trim().replace(/[^\p{L}\p{N}\s_-]/gu, "").replace(/\s/g, "-");
const picker = content.querySelector(".tab-picker");
const tabs = [...content.querySelectorAll(".tab-list [role=tab]")].map((tab) => ({
  name: tab.dataset.tool,
  tab,
  panels: [...content.querySelectorAll(".tab-panel")].filter((p) => p.dataset.tool === tab.dataset.tool),
}));

function selectTool(key, { save = true, focus = false } = {}) {
  const k = (key ?? "").toLowerCase();
  const chosen = tabs.find((t) => t.name.toLowerCase() === k || tabSlug(t.name) === k || t.panels.some((p) => p.id === k));
  if (!chosen) return null;
  for (const t of tabs) {
    const on = t === chosen;
    t.tab.setAttribute("aria-selected", String(on));
    t.tab.tabIndex = on ? 0 : -1;
    for (const p of t.panels) p.hidden = !on;
  }
  if (save) {
    try { localStorage.setItem(TAB_KEY, chosen.name); } catch {}
    history.replaceState(null, "", `#${tabSlug(chosen.name)}`);
  }
  if (focus) chosen.tab.focus();
  return chosen;
}

if (tabs.length) {
  const list = picker.querySelector(".tab-list");
  list.addEventListener("click", (e) => {
    const tab = e.target.closest("[role=tab]");
    if (tab) selectTool(tab.dataset.tool);
  });
  list.addEventListener("keydown", (e) => {
    const i = tabs.findIndex((t) => t.tab === document.activeElement);
    if (i < 0) return;
    const next = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: tabs.length - 1 }[e.key];
    if (next === undefined) return;
    e.preventDefault();
    selectTool(tabs[(next + tabs.length) % tabs.length].name, { focus: true });
  });
  let saved = null;
  try { saved = localStorage.getItem(TAB_KEY); } catch {}
  if (!selectTool(saved, { save: false })) selectTool(tabs[0].name, { save: false });
}

wireCopyButtons(content);
mountDiagrams(content);

// ---- Deep-link marker ----
// A link to #section (from search, another guide, a video callout or the table
// of contents) marks the whole section it lands on: a soft blue wash from the
// heading down to the next heading of the same level (videos included), then
// the essentials page's hand-drawn "Here it is" arrow pointing at the heading. Both fade.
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


// The browser tried to scroll to #anchor before the fonts settled. A hash
// naming a tool (like #apollo) also switches to that tool.
let landed = null;
const scrollToHash = () => {
  const id = decodeURIComponent(location.hash.slice(1));
  if (!id) return;
  const target = (selectTool(id, { save: false }) ? picker : null) ?? document.getElementById(id);
  if (!target) return;
  landed = target;
  target.scrollIntoView({ block: "start" });
  markHeading(target);
};
scrollToHash();
// Web fonts can arrive after the first scroll and shift the page; land again
// on the same target (the picker, for a tool link like #apollo).
document.fonts?.ready.then(() => {
  const t = landed;
  if (t && Math.abs(t.getBoundingClientRect().top - parseFloat(getComputedStyle(t).scrollMarginTop || 0)) > 4) t.scrollIntoView({ block: "start" });
});
window.addEventListener("hashchange", scrollToHash);
