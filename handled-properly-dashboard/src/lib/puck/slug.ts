// Web addresses for Site Pages (/<slug>) and Events Blog posts
// (/events/<slug>): lower-case letters, numbers and single dashes, the same
// rule the site_pages.slug check constraint enforces.

export const SLUG_PATTERN = /^[a-z0-9]+(-[a-z0-9]+)*$/;

export function normaliseSlug(raw: string) {
  return raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/-{2,}/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80)
    .replace(/-+$/, "");
}
