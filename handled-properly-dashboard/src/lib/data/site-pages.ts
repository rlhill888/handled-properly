import "server-only";
import { cache } from "react";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient as createSupabaseServerClient } from "@/lib/supabase/server";
import type { PageData } from "@/lib/puck/config";
import type { PostData, PostRootProps } from "@/lib/puck/post-config";
import { legacyPostToPuck } from "@/lib/puck/legacy-blocks";
import { cleanPostData } from "@/lib/puck/validate";
import { stableStringify } from "@/lib/puck/stable-json";

// Reads for Site Pages (site_pages) and Events Blog posts (site_blog_posts)
// as Puck documents. See docs/adr/0036-site-pages-built-with-puck.md.
//
// Public reads (getPublishedPage, getPublishedPost) go through the
// service-role client like every other site_* read (site-content.ts):
// anon has no grants. Admin reads go through the signed-in session, so RLS
// (admin_all, is_admin()) applies on top of the admin layout's role check.

export type PublishStatus = "published" | "changes" | "unpublished";

export function sameDocument(a: unknown, b: unknown) {
  return stableStringify(a) === stableStringify(b);
}

function statusOf(draft: unknown, published: unknown | null): PublishStatus {
  if (!published) return "unpublished";
  return sameDocument(draft, published) ? "published" : "changes";
}

// ------------------------------------------------------------ Site Pages

export type SitePageSummary = {
  slug: string;
  title: string;
  kind: "system" | "custom";
  status: PublishStatus;
  updatedAt: string;
};

export type SitePage = SitePageSummary & { draft: PageData; published: PageData | null };

const asPage = (row: {
  slug: string;
  title: string;
  kind: string;
  draft_data: unknown;
  published_data: unknown;
  updated_at: string;
}): SitePage => ({
  slug: row.slug,
  title: row.title,
  kind: row.kind === "system" ? "system" : "custom",
  draft: row.draft_data as PageData,
  published: (row.published_data as PageData | null) ?? null,
  status: statusOf(row.draft_data, row.published_data),
  updatedAt: row.updated_at,
});

/** Admin: every page, About (and any other system page) first. */
export async function listPages(): Promise<SitePageSummary[]> {
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase
    .from("site_pages")
    .select("slug, title, kind, draft_data, published_data, updated_at")
    .order("kind", { ascending: false })
    .order("title", { ascending: true });
  return (data ?? []).map((row) => {
    const { slug, title, kind, status, updatedAt } = asPage(row);
    return { slug, title, kind, status, updatedAt };
  });
}

/** Admin: one page with its draft, for the editor. */
export async function getPageForEditor(slug: string): Promise<SitePage | null> {
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase
    .from("site_pages")
    .select("slug, title, kind, draft_data, published_data, updated_at")
    .eq("slug", slug)
    .maybeSingle();
  return data ? asPage(data) : null;
}

/** Public: a page's published document, or null (never published / no such page). */
export const getPublishedPage = cache(async (slug: string): Promise<{ title: string; data: PageData } | null> => {
  const { data } = await createAdminClient()
    .from("site_pages")
    .select("title, published_data")
    .eq("slug", slug)
    .not("published_data", "is", null)
    .maybeSingle();
  if (!data?.published_data) return null;
  return { title: data.title, data: data.published_data as PageData };
});

// ------------------------------------------------------------ Events Blog posts

const POST_COLUMNS =
  "id, slug, title, category, event_date, excerpt, cover_image_path, is_featured, is_published, blocks, draft_data, published_data, updated_at, created_at";

type PostRow = {
  id: string;
  slug: string;
  title: string;
  category: string | null;
  event_date: string | null;
  excerpt: string | null;
  cover_image_path: string | null;
  is_featured: boolean;
  is_published: boolean;
  blocks: unknown;
  draft_data: unknown;
  published_data: unknown;
  updated_at: string;
  created_at: string;
};

/** What visitors see: the published document, or (for a post written
 *  before the page editor) its Content Blocks converted on the fly. */
function publishedDocOf(row: PostRow): PostData | null {
  if (!row.is_published) return null;
  if (row.published_data) return row.published_data as PostData;
  const converted = cleanPostData(legacyPostToPuck(row));
  return "data" in converted ? converted.data : null;
}

/** What the editor opens: the saved draft, or the converted Content Blocks. */
function draftDocOf(row: PostRow): PostData {
  if (row.draft_data) return row.draft_data as PostData;
  const converted = cleanPostData(legacyPostToPuck(row));
  return "data" in converted ? converted.data : legacyPostToPuck(row);
}

export type SitePostSummary = {
  id: string;
  slug: string;
  title: string;
  category: string;
  eventDate: string;
  summary: string;
  cover: string | null;
  featured: boolean;
  status: PublishStatus;
  updatedAt: string;
};

export type SitePost = SitePostSummary & { draft: PostData; published: PostData | null };

function asPost(row: PostRow): SitePost {
  const draft = draftDocOf(row);
  const published = publishedDocOf(row);
  const p: Partial<PostRootProps> = draft.root.props ?? {};
  return {
    id: row.id,
    slug: row.slug,
    title: p.title || row.title,
    category: p.category ?? "",
    eventDate: p.eventDate ?? "",
    summary: p.summary ?? "",
    cover: p.cover ?? null,
    featured: !!p.featured,
    status: statusOf(draft, published),
    updatedAt: row.updated_at,
    draft,
    published,
  };
}

/** Admin: every post, as the editor would show it (draft values). Newest
 *  event first; posts without a date last, newest edit first. */
export async function listPosts(): Promise<SitePostSummary[]> {
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase.from("site_blog_posts").select(POST_COLUMNS);
  return (data ?? [])
    .map((row): SitePostSummary => {
      const { id, slug, title, category, eventDate, summary, cover, featured, status, updatedAt } = asPost(row);
      return { id, slug, title, category, eventDate, summary, cover, featured, status, updatedAt };
    })
    .sort((a, b) => {
      if (a.eventDate !== b.eventDate) return b.eventDate.localeCompare(a.eventDate);
      return b.updatedAt.localeCompare(a.updatedAt);
    });
}

/** Admin: one post with its draft, for the editor. */
export async function getPostForEditor(slug: string): Promise<SitePost | null> {
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase.from("site_blog_posts").select(POST_COLUMNS).eq("slug", slug).maybeSingle();
  return data ? asPost(data) : null;
}

/** Public: a published post's document, or null. */
export const getPublishedPost = cache(async (slug: string): Promise<PostData | null> => {
  const { data } = await createAdminClient()
    .from("site_blog_posts")
    .select(POST_COLUMNS)
    .eq("slug", slug)
    .eq("is_published", true)
    .maybeSingle();
  return data ? publishedDocOf(data) : null;
});
