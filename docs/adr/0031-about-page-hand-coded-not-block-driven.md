---
status: superseded by ADR-0036
---

> **Superseded by [`0036`](./0036-site-pages-built-with-puck.md)**: `/about` is no longer hand-coded JSX with fixed fields. It's a Site Page built in the page editor (Puck) from these same sections, with its content copied over from the tables described here. The reasoning below is kept for history.

> **Note**: `/about` briefly became an admin-editable landing page itself (see [`0032`](./0032-about-page-editable-landing-page.md)), then that editable content moved to its own separate route (`/about-and-connect`) rather than staying on `/about` — see [`0033`](./0033-about-and-connect-is-a-separate-page.md). `/about` is still hand-coded, but its *structure* below is outdated: [`0035`](./0035-about-page-seven-sections.md) replaced it with seven sections plus a CTA and dropped the testimonial placeholder. `/about`'s own text/images are admin-editable again via a new table and admin route, see [`0034`](./0034-about-page-editable-fields-not-blocks.md). That also means the "Content Block system itself is untouched" paragraph below (the Content Block system being dormant-but-connectable for `/about`) no longer holds: that table/editor were repurposed for `/about-and-connect` instead, not left waiting for `/about`.

# The /about page is hand-coded again, not Content-Block-driven

`/about` was rebuilt on the Content Block system (`docs/adr/0018` onward) so the admin could compose the whole page from stacked blocks. The admin asked for something more specific instead: a real About page following a deliberate content structure (headline+photo → introduction/story → what makes the business different → a testimonial → a "Plan Your Event" CTA), and wanted it hand-coded for full design control rather than assembled from the generic block set.

`/about/page.tsx` now renders bespoke JSX + `about.module.css`, the same way `Hero.tsx`/`Services.tsx` are hand-coded homepage sections — not `BlockRenderer`, and it no longer reads `site_about_content` at all.

**The Content Block system itself is untouched.** `src/lib/blocks.ts`, `BlockRenderer`, `BlockEditor`, the `site_about_content` table, and the admin's `/portal/admin/website/about` editor all still exist and still work exactly as before — Blog Posts still use all of it. The admin's About editor is currently "live but disconnected": editing it no longer changes anything on the public `/about` page, since nothing reads that table anymore. This was left in place deliberately (per the admin's "for now, keep the logic" framing) rather than removed, in case `/about` moves back to being block-driven later.

**No fabricated content.** The reference content spec asked for a team section (names/photos/bios) and a testimonial (social proof). Both risk fabricating fake identities or a fake customer quote for a real business's public page if invented outright. The team section was dropped from this version entirely (admin's choice); the testimonial is a clearly-marked placeholder (dashed border, an explicit "add a real client quote here" tag, and placeholder attribution) rather than a made-up quote attributed to an invented client.

Images (`public/about/hero.png`, `public/about/story.png`) are generated abstract placeholders in this site's own existing line-art style (same technique as the earlier Content-Block-era About images) — not real event photography, for the same reason: no real photos were available to use honestly.
