// Home page: one card per doc in docs/, with its title and first paragraph.
import { DOCS, docSummary, fetchDoc, pageUrl } from "./docs.js";

const list = document.getElementById("doc-list");
const status = document.getElementById("status");

try {
  const docs = await Promise.all(DOCS.map(async (slug) => ({ slug, ...docSummary(await fetchDoc(slug)) })));
  for (const doc of docs) {
    const card = Object.assign(document.createElement("a"), { href: pageUrl(doc.slug), className: "doc-card kiln-card" });
    const parts = [
      ["kiln-kicker", `docs/${doc.slug}.md`],
      ["doc-title", doc.title],
      ["doc-intro", doc.intro],
    ];
    for (const [className, text] of parts) card.append(Object.assign(document.createElement("span"), { className, textContent: text }));
    list.append(card);
  }
  status.remove();
} catch (err) {
  status.textContent = err.message;
}
