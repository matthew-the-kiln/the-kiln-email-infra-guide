// Checks the built site (dist/) for broken internal links: every href in every
// page, and every result in the search index, must point at a page that exists
// and an #anchor that's on it. Run after `npm run build`, or use `npm run check`.
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

const dist = process.argv[2] ?? "dist";
const pages = new Map(); // "/buying-domains/" -> Set of ids on that page

(function walk(dir) {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) walk(path);
    else if (name.endsWith(".html")) {
      const url = "/" + path.slice(dist.length + 1).replace(/index\.html$/, "");
      const html = readFileSync(path, "utf8");
      pages.set(url, { html, ids: new Set([...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1])) });
    }
  }
})(dist);

let checked = 0;
const broken = [];

function check(from, href) {
  if (/^(https?:|mailto:|data:)/.test(href) || /^\/(_astro|brand)\//.test(href)) return;
  checked++;
  const [path, frag] = href.split("#");
  const url = path === "" ? from : path.endsWith("/") ? path : `${path}/`;
  const target = pages.get(url);
  if (!target) {
    if (!existsSync(join(dist, path))) broken.push(`${from} -> ${href} (no such page)`);
    return;
  }
  const id = frag && decodeURIComponent(frag);
  // A tool name (#apollo) selects that tool's tab rather than naming an element.
  if (id && !target.ids.has(id) && !target.ids.has(`tab-${id}`)) broken.push(`${from} -> ${href} (no #${id} on that page)`);
}

for (const [url, { html }] of pages) {
  for (const m of html.matchAll(/\shref="([^"]+)"/g)) check(url, m[1].replace(/&amp;/g, "&"));
}
const index = join(dist, "search.json");
if (existsSync(index)) for (const entry of JSON.parse(readFileSync(index, "utf8"))) check("search.json", entry.href);

for (const line of broken) console.log(`Broken link: ${line}`);
console.log(`${pages.size} pages, ${checked} internal links checked, ${broken.length} broken`);
process.exit(broken.length ? 1 : 0);
