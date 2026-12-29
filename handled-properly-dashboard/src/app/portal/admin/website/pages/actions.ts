"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient as createSupabaseServerClient } from "@/lib/supabase/server";
import { getCurrentActor } from "@/lib/auth/get-current-actor";
import { blankPageData } from "@/lib/puck/blank";
import type { Json } from "@/lib/supabase/database.types";
import { cleanPageData, imagePathsIn } from "@/lib/puck/validate";
import { removeImagesNoLongerUsed } from "@/lib/puck/image-cleanup";
import { normaliseSlug, SLUG_PATTERN } from "@/lib/puck/slug";

// Server actions for Site Pages (docs/adr/0036-site-pages-built-with-puck.md).
// Puck's own Next.js recipe saves through a public route handler with no
// auth; this app saves through server actions instead, and every one checks
// the admin role itself before touching anything (the editor's layout check
// only guards the page, not a direct POST to an action). Writes go through
// the signed-in session, so RLS (is_admin()) applies as well.

export type ActionState = { error: string } | null;

// A Puck document is plain JSON; its TypeScript type just doesn't say so.
const toJson = (doc: object) => doc as unknown as Json;

async function requireAdmin() {
  const actor = await getCurrentActor();
  return actor?.role === "admin";
}

// Addresses a page can't take: every route the site already has, plus a few
// kept back for later. Static routes win over /[slug] anyway; rejecting them
// up front stops the admin creating a page nobody could ever reach.
const RESERVED_SLUGS = new Set([
  "about", "about-and-connect", "auth", "contact", "events", "forms", "get-started", "portal",
  "save-error-preview", "api", "admin", "edit", "page-editor", "signin", "login", "new", "linktree",
]);

function revalidatePage(slug: string) {
  revalidatePath(`/${slug}`);
  revalidatePath("/portal/admin/website/pages");
  revalidatePath("/portal/admin/website");
}

export async function createPage(_prev: ActionState, formData: FormData): Promise<ActionState> {
  if (!(await requireAdmin())) return { error: "Not authorized." };
  const title = String(formData.get("title") ?? "").trim().slice(0, 200);
  const slug = normaliseSlug(String(formData.get("slug") ?? ""));

  if (!title) return { error: "Give the page a title." };
  if (!slug || !SLUG_PATTERN.test(slug)) return { error: "Give the page a web address (letters, numbers and dashes)." };
  if (RESERVED_SLUGS.has(slug)) return { error: `/${slug} is already used by the site. Choose another address.` };

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase
    .from("site_pages")
    .insert({ slug, title, kind: "custom", draft_data: toJson(blankPageData(title)) });
  if (error) {
    if (error.code === "23505") return { error: `A page at /${slug} already exists.` };
    return { error: "Could not create the page. Try again." };
  }

  revalidatePage(slug);
  redirect(`/portal/page-editor/${slug}`);
}

export async function savePageDraft(slug: string, data: unknown): Promise<{ error: string } | { savedAt: string }> {
  if (!(await requireAdmin())) return { error: "Not authorized." };
  const cleaned = cleanPageData(data);
  if ("error" in cleaned) return cleaned;

  const now = new Date().toISOString();
  const supabase = await createSupabaseServerClient();
  const { data: row, error } = await supabase
    .from("site_pages")
    .update({ draft_data: toJson(cleaned.data), updated_at: now })
    .eq("slug", slug)
    .select("slug")
    .maybeSingle();
  if (error) return { error: "Could not save. Try again." };
  if (!row) return { error: "Page not found." };
  return { savedAt: now };
}

export async function publishPage(slug: string, data: unknown): Promise<{ error: string } | { publishedAt: string }> {
  if (!(await requireAdmin())) return { error: "Not authorized." };
  const cleaned = cleanPageData(data);
  if ("error" in cleaned) return cleaned;

  const now = new Date().toISOString();
  const supabase = await createSupabaseServerClient();
  const { data: row, error } = await supabase
    .from("site_pages")
    .update({ draft_data: toJson(cleaned.data), published_data: toJson(cleaned.data), published_at: now, updated_at: now })
    .eq("slug", slug)
    .select("slug")
    .maybeSingle();
  if (error) return { error: "Could not publish. Try again." };
  if (!row) return { error: "Page not found." };

  revalidatePage(slug);
  return { publishedAt: now };
}

export async function removePage(slug: string) {
  if (!(await requireAdmin())) return;
  const supabase = await createSupabaseServerClient();
  // System pages (About) can't be deleted: the kind filter is part of the
  // delete itself, not just a check before it.
  const { data: removed } = await supabase
    .from("site_pages")
    .delete()
    .eq("slug", slug)
    .eq("kind", "custom")
    .select("draft_data, published_data");

  const paths = (removed ?? []).flatMap((row) => [...imagePathsIn(row.draft_data), ...imagePathsIn(row.published_data)]);
  await removeImagesNoLongerUsed(paths);
  revalidatePage(slug);
}
