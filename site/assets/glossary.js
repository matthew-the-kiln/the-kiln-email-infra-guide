// /glossary page: reads docs/glossary.md and builds the accordion from it.
import "./search.js";
import { createAccordion } from "./accordion.js";
import { docUrl, fetchDoc, parseGlossary, renderBlocks, renderInline } from "./docs.js";
import { SIMULATOR_SUMMARY, createEmailCheckSimulator } from "./email-check-simulator.js";
import { mountDiagrams } from "./mermaid.js";

const status = document.getElementById("status");

try {
  const doc = parseGlossary(await fetchDoc("glossary"));

  document.getElementById("title").textContent = doc.title;
  document.getElementById("intro").textContent = doc.intro;

  const groups = doc.groups.map((group, i) => ({
    id: group.id,
    name: group.name,
    rows: [
      // Site-only extra, not part of glossary.md.
      ...(i === 0
        ? [{ id: "try-it", name: "Try it", searchText: `Try it ${SIMULATOR_SUMMARY}`, summary: SIMULATOR_SUMMARY, analogy: null, badge: "Simulator", body: createEmailCheckSimulator() }]
        : []),
      ...group.terms.map((t) => ({
        id: t.id,
        name: t.name,
        searchText: `${t.name} ${t.summaryText}`,
        summary: renderInline(t.summary, { unlink: true }),
        analogy: t.analogy ? renderInline(t.analogy, { unlink: true }) : null,
        body: t.body.length ? renderBlocks(t.body) : null,
      })),
    ],
  }));

  const accordion = createAccordion(groups);
  status.replaceWith(accordion.root);
  mountDiagrams(accordion.root);

  if (doc.footer.length) document.getElementById("foot-note").append(renderBlocks(doc.footer));
  accordion.openFromHash();
} catch (err) {
  status.textContent = `${err.message}. `;
  const link = Object.assign(document.createElement("a"), { href: docUrl("glossary"), textContent: "Read docs/glossary.md directly" });
  status.append(link, ".");
}
