// Home page: one card per doc in docs/, with its title and first paragraph.
import { DOCS, docSummary, fetchDoc, pageUrl } from "./docs.js";

const list = document.getElementById("doc-list");
const status = document.getElementById("status");

try {
  const docs = await Promise.all(DOCS.map(async (slug) => ({ slug, ...docSummary(await fetchDoc(slug)) })));
  for (const doc of docs) {
    const card = Object.assign(document.createElement("article"), { className: "doc-card kiln-card" });
    const parts = [
      ["kiln-kicker", `docs/${doc.slug}.md`],
      ["doc-title", doc.title],
      ["doc-intro", doc.intro],
    ];
    for (const [className, text] of parts) card.append(Object.assign(document.createElement("span"), { className, textContent: text }));
    if (doc.unverified) {
      const badge = Object.assign(document.createElement("span"), { className: "status status-fail doc-badge", textContent: "Unverified" });
      badge.title = "Steps not yet run end to end by the team";
      card.querySelector(".kiln-kicker").after(badge);
    }
    const button = Object.assign(document.createElement("a"), {
      href: pageUrl(doc.slug),
      className: "btn-primary",
      textContent: { glossary: "Open the glossary ", videos: "Watch the videos " }[doc.slug] ?? "Read the guide ",
    });
    button.setAttribute("aria-label", `${{ glossary: "Open", videos: "Watch" }[doc.slug] ?? "Read"} ${doc.title}`);
    button.append(Object.assign(document.createElement("span"), { className: "arrow", textContent: "→" }));
    button.lastChild.setAttribute("aria-hidden", "true");
    card.append(button);
    list.append(card);
  }
  status.remove();
} catch (err) {
  status.textContent = err.message;
}
