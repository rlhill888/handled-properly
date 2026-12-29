import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import { allImagePaths, BlocksSchema } from "@/lib/blocks";
import { imagePathsIn } from "./validate";

// When a page or post is deleted, its uploaded images go with it, as
// deleting a post always did. An image is only removed if no other page or
// post still uses it, and only from the folders the page editor and the old
// blog form upload to, so nothing else in the site-images bucket (Trusted
// By logos, About & Connect photos, ...) can be touched from here.
const OWNED_PREFIXES = ["blocks/", "blog-posts/"];

export async function removeImagesNoLongerUsed(candidates: Iterable<string>) {
  const paths = [...new Set(candidates)].filter((p) => OWNED_PREFIXES.some((prefix) => p.startsWith(prefix)));
  if (paths.length === 0) return;

  const db = createAdminClient();
  const [{ data: pages }, { data: posts }] = await Promise.all([
    db.from("site_pages").select("draft_data, published_data"),
    db.from("site_blog_posts").select("draft_data, published_data, blocks, cover_image_path"),
  ]);
  // If either read failed, keep everything rather than guess.
  if (!pages || !posts) return;

  const stillUsed = new Set<string>();
  for (const row of pages) {
    for (const p of imagePathsIn(row.draft_data)) stillUsed.add(p);
    for (const p of imagePathsIn(row.published_data)) stillUsed.add(p);
  }
  for (const row of posts) {
    for (const p of imagePathsIn(row.draft_data)) stillUsed.add(p);
    for (const p of imagePathsIn(row.published_data)) stillUsed.add(p);
    for (const p of allImagePaths(BlocksSchema.safeParse(row.blocks).data ?? [])) stillUsed.add(p);
    if (row.cover_image_path) stillUsed.add(row.cover_image_path);
  }

  const unused = paths.filter((p) => !stillUsed.has(p));
  if (unused.length > 0) await db.storage.from("site-images").remove(unused);
}
