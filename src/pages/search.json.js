// The Ctrl K search index, built from docs/*.md at build time.
import { searchIndex } from "../lib/content.mjs";

export function GET() {
  return new Response(JSON.stringify(searchIndex()), { headers: { "Content-Type": "application/json" } });
}
