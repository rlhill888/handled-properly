"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient as createSupabaseServerClient } from "@/lib/supabase/server";
import { getCurrentActor } from "@/lib/auth/get-current-actor";
import { allImagePaths, BlocksSchema } from "@/lib/blocks";
import { blankPostData } from "@/lib/puck/blank";
import type { PostRootProps } from "@/lib/puck/post-config";
import type { Json } from "@/lib/supabase/database.types";
import { cleanPostData, imagePathsIn } from "@/lib/puck/validate";
import { removeImagesNoLongerUsed } from "@/lib/puck/image-cleanup";
import { normaliseSlug, SLUG_PATTERN } from "@/lib/puck/slug";

// Server actions for Events Blog posts, which are built in the page editor
// (docs/adr/0036-site-pages-built-with-puck.md). Every action checks the
// admin role itself, and writes go through the signed-in session so RLS
// (is_admin()) applies too.
//
// A post's side-panel fields (title, category, event date, summary, cover,
// featured) live in its Puck document. Publish also copies them into the
// row's own columns, which is what /events and the homepage's Featured
// Events read, so those lists only change when the admin publishes.

export type ActionState = { error: string } | null;

// A Puck document is plain JSON; its TypeScript type just doesn't say so.
const toJson = (doc: object) => doc as unknown as Json;

async function requireAdmin() {
  const actor = await getCurrentActor();
  return actor?.role === "admin";
}

function revalidatePost(slug?: string) {
  revalidatePath("/portal/admin/website/blog");
  revalidatePath("/portal/admin/website");
  revalidatePath("/events");
  revalidatePath("/");
  if (slug) revalidatePath(`/events/${slug}`);
}

export async function createPost(_prev: ActionState, formData: FormData): Promise<ActionState> {
  if (!(await requireAdmin())) return { error: "Not authorized." };
  const title = String(formData.get("title") ?? "").trim().slice(0, 200);
  const slug = normaliseSlug(String(formData.get("slug") ?? ""));

  if (!title) return { error: "Give the post a title." };
  if (!slug || !SLUG_PATTERN.test(slug)) return { error: "Give the post a web address (letters, numbers and dashes)." };

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.from("site_blog_posts").insert({
    title,
    slug,
    // Not on /events, the homepage or its own URL until the admin publishes.
    is_published: false,
    draft_data: toJson(blankPostData(title)),
  });
  if (error) {
    if (error.code === "23505") return { error: `A post at /events/${slug} already exists.` };
    return { error: "Could not create the post. Try again." };
  }

  revalidatePost();
  redirect(`/portal/page-editor/events/${slug}`);
}

export async function savePostDraft(slug: string, data: unknown): Promise<{ error: string } | { savedAt: string }> {
  if (!(await requireAdmin())) return { error: "Not authorized." };
  const cleaned = cleanPostData(data);
  if ("error" in cleaned) return cleaned;

  const now = new Date().toISOString();
  const supabase = await createSupabaseServerClient();
  const { data: row, error } = await supabase
    .from("site_blog_posts")
    .update({ draft_data: toJson(cleaned.data), updated_at: now })
    .eq("slug", slug)
    .select("slug")
    .maybeSingle();
  if (error) return { error: "Could not save. Try again." };
  if (!row) return { error: "Post not found." };
  revalidatePath("/portal/admin/website/blog");
  return { savedAt: now };
}

export async function publishPost(slug: string, data: unknown): Promise<{ error: string } | { publishedAt: string }> {
  if (!(await requireAdmin())) return { error: "Not authorized." };
  const cleaned = cleanPostData(data);
  if ("error" in cleaned) return cleaned;
  const p = cleaned.data.root.props as PostRootProps;
  if (!p.title.trim()) return { error: "Give the post a title before publishing." };

  const now = new Date().toISOString();
  const supabase = await createSupabaseServerClient();
  const { data: row, error } = await supabase
    .from("site_blog_posts")
    .update({
      draft_data: toJson(cleaned.data),
      published_data: toJson(cleaned.data),
      published_at: now,
      updated_at: now,
      is_published: true,
      title: p.title.trim(),
      category: p.category.trim() || null,
      event_date: p.eventDate || null,
      excerpt: p.summary.trim() || null,
      cover_image_path: p.cover,
      is_featured: p.featured,
    })
    .eq("slug", slug)
    .select("slug")
    .maybeSingle();
  if (error) return { error: "Could not publish. Try again." };
  if (!row) return { error: "Post not found." };

  revalidatePost(slug);
  return { publishedAt: now };
}

export async function removePost(slug: string) {
  if (!(await requireAdmin())) return;
  const supabase = await createSupabaseServerClient();
  const { data: removed } = await supabase
    .from("site_blog_posts")
    .delete()
    .eq("slug", slug)
    .select("draft_data, published_data, blocks, cover_image_path");

  const paths = (removed ?? []).flatMap((row) => [
    ...imagePathsIn(row.draft_data),
    ...imagePathsIn(row.published_data),
    ...allImagePaths(BlocksSchema.safeParse(row.blocks).data ?? []),
    ...(row.cover_image_path ? [row.cover_image_path] : []),
  ]);
  await removeImagesNoLongerUsed(paths);
  revalidatePost(slug);
}
