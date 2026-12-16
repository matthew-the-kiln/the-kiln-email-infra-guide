# Working in this repo

`docs/*.md` is the single source of truth: the site reads it as is. Several other files repeat
parts of it, so a change to one place usually means a change to another. Before finishing any
edit, go through the table below and update every file it names. Say in your reply which ones
you updated, or that none needed it.

## What to update when

| When you change | Also update |
| --- | --- |
| Any step, value or limit in a guide | The guide's footer (after the last `---`): the "checked on" date and the vendor pages, if you checked it against them. Don't change the date if you didn't check. |
| A guide's title or the paragraph under it | Its line in the README's reading list. Previous/Next links in the guides on either side use the title too. |
| Add, rename or remove a guide | `HOME` in `src/lib/content.mjs`, the README's reading list, and the **Previous**/**Next** links in the guides before and after it. If it's a new topic, also add it to the description of the `kiln-email-infra` skill (`~/.claude-work/skills/kiln-email-infra/SKILL.md`). |
| A heading in a guide | Links to it from other docs (`grep -rn "<old-anchor>" docs/`). Anchors are GitHub-style slugs of the heading. |
| Add or remove a term in Essentials (`docs/essentials.md`) | The term count in the README ("22 terms"). |
| A house rule (domains, mailboxes per domain, Workspace account choice, redirects, where replies are answered) | Every guide that states it (`grep -rn` for it), and the `kiln-email-infra` skill. |
| Something the site does with Markdown (a new callout, tag or convention) in `src/` | The "Writing a guide" table in `CONTRIBUTING.md`. |
| Files in `src/`, `public/` or the repo root (added, renamed, removed) | "Repo layout" in `CONTRIBUTING.md`. |
| How the site runs | `CONTRIBUTING.md` only. The README stays about the guide: nothing on running or editing it. |

## Writing rules

- Sentence case, no em-dashes or en-dashes, no buzzwords, real numbers.
- Keep the Markdown readable on GitHub as well as on the site: links between docs are relative
  `.md` links, like `[SPF](essentials.md#spf)`.
- Facts about vendors (record values, menu paths, limits) come from the vendor's current docs.
  If you can't confirm one, say so in the guide instead of guessing.

## Check before finishing

Run `npm run check`: it builds the site and fails if any internal link, `#anchor` or search
result points at something that doesn't exist (for example after renaming a heading). Then
`npm run dev` and open the pages you changed at http://localhost:4321. A guide is at
`/<name>/`, Essentials at `/essentials/`. Check the home page too if a title, summary or the
guide list changed.
