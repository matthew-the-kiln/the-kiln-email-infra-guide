// Home page: the guides as cards or numbered steps (with either/or options), then the
// reference pages. Titles and summaries come from each doc's Markdown.
import "./search.js";
import { HOME, docSummary, fetchDoc, pageUrl } from "./docs.js";

const root = document.getElementById("doc-list");
const status = document.getElementById("status");

const el = (tag, className, text) => {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text != null) node.textContent = text;
  return node;
};

const VERB = { glossary: ["Open", "Open the glossary"], videos: ["Watch", "Watch the videos"] };

function card(doc) {
  const article = el("article", "doc-card kiln-card");
  const tags = el("div", "doc-tags");
  if (doc.unverified) {
    const t = el("span", "status status-fail", "Unverified");
    t.title = "Steps not yet run end to end by the team";
    tags.append(t);
  }
  if (doc.hasVideo) tags.append(el("span", "status status-pass", "Video"));
  // Reading time for the guides (the glossary and videos pages aren't read start to finish).
  if (!VERB[doc.slug]) tags.append(el("span", "read-time", `${doc.minutes} min read`));
  if (tags.children.length) article.append(tags);
  // The cards already sit under "step by step", so drop that opener from summaries.
  const intro = doc.intro.replace(/^step by step:\s*/i, "");
  article.append(el("h3", "doc-title", doc.title), el("p", "doc-intro", intro.charAt(0).toUpperCase() + intro.slice(1)));

  const [verb, label] = VERB[doc.slug] ?? ["Read", "Read the guide"];
  const button = Object.assign(el("a", "btn-primary", `${label} `), { href: pageUrl(doc.slug) });
  button.setAttribute("aria-label", `${verb} ${doc.title}`);
  const arrow = el("span", "arrow", "→");
  arrow.setAttribute("aria-hidden", "true");
  button.append(arrow);
  article.append(button);
  return article;
}

try {
  const slugs = HOME.flatMap((s) => s.items.flat());
  const docs = new Map(await Promise.all(slugs.map(async (slug) => [slug, { slug, ...docSummary(await fetchDoc(slug)) }])));

  for (const section of HOME) {
    const sec = el("section", "home-section");
    const head = el("div", "home-section-head");
    const h2 = el("h2", null, section.title);
    h2.id = section.id;
    sec.setAttribute("aria-labelledby", section.id);
    head.append(h2);
    if (section.note) head.append(el("p", "home-section-note", section.note));
    sec.append(head);

    if (section.numbered) {
      // Two views of the same guides: a numbered timeline and a flat card grid.
      const VIEW_KEY = "kiln-home-view";
      const views = [["cards", "Cards"], ["steps", "Step by step"]];
      let saved = null;
      try { saved = localStorage.getItem(VIEW_KEY); } catch {}
      const toggle = el("div", "view-toggle");
      toggle.setAttribute("role", "group");
      toggle.setAttribute("aria-label", "How to show the guides");

      const list = el("ol", "steps");
      section.items.forEach((options, i) => {
        const row = el("li", "step-row");
        const num = el("span", "step-badge", String(i + 1));
        num.setAttribute("aria-hidden", "true");
        const opts = el("div", `step-options${options.length > 1 ? " is-choice" : ""}`);
        options.forEach((slug, j) => {
          if (j > 0) {
            const or = el("span", "step-or", "or");
            or.setAttribute("aria-hidden", "true");
            opts.append(or);
          }
          opts.append(card(docs.get(slug)));
        });
        row.append(num, opts);
        list.append(row);
      });

      const grid = el("div", "doc-grid");
      for (const slug of section.items.flat()) grid.append(card(docs.get(slug)));

      const panels = { steps: list, cards: grid };
      const buttons = {};
      const setView = (view, persist) => {
        for (const [key] of views) {
          panels[key].hidden = key !== view;
          buttons[key].setAttribute("aria-pressed", String(key === view));
        }
        if (persist) try { localStorage.setItem(VIEW_KEY, view); } catch {}
      };
      for (const [key, label] of views) {
        const b = el("button", "view-btn", label);
        b.type = "button";
        b.addEventListener("click", () => setView(key, true));
        buttons[key] = b;
        toggle.append(b);
      }
      head.append(toggle);
      sec.append(list, grid);
      setView(views.some(([k]) => k === saved) ? saved : "cards", false);
    } else {
      const grid = el("div", "doc-grid");
      for (const slug of section.items.flat()) grid.append(card(docs.get(slug)));
      sec.append(grid);
    }
    root.append(sec);
  }
  status.remove();
} catch (err) {
  status.textContent = err.message;
}
