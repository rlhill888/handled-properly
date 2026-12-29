import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";

// Public marketing-site reads go through the service-role client, same as
// client_applications writes in get-started/actions.ts — anon has no table
// grants in this schema (see the initial-schema migration's RLS comment),
// so there's no per-session client that could read these rows for a
// signed-out visitor.

function publicImageUrl(path: string | null): string | null {
  if (!path) return null;
  return createAdminClient().storage.from("site-images").getPublicUrl(path).data.publicUrl;
}


export type TrustedPartner = {
  id: string;
  name: string;
  logoUrl: string | null;
};

export async function getTrustedPartners(): Promise<TrustedPartner[]> {
  const { data } = await createAdminClient()
    .from("site_trusted_partners")
    .select("id, name, logo_path")
    .order("created_at", { ascending: true });

  return (data ?? []).map((row) => ({
    id: row.id,
    name: row.name,
    logoUrl: publicImageUrl(row.logo_path),
  }));
}

export type BlogPostSummary = {
  id: string;
  title: string;
  slug: string;
  category: string | null;
  eventDate: string | null;
  excerpt: string | null;
  coverImageUrl: string | null;
  isFeatured: boolean;
};

const SUMMARY_COLUMNS = "id, title, slug, category, event_date, excerpt, cover_image_path, is_featured";

function toSummary(row: {
  id: string;
  title: string;
  slug: string;
  category: string | null;
  event_date: string | null;
  excerpt: string | null;
  cover_image_path: string | null;
  is_featured: boolean;
}): BlogPostSummary {
  return {
    id: row.id,
    title: row.title,
    slug: row.slug,
    category: row.category,
    eventDate: row.event_date,
    excerpt: row.excerpt,
    coverImageUrl: publicImageUrl(row.cover_image_path),
    isFeatured: row.is_featured,
  };
}

export async function getFeaturedBlogPosts(limit: number): Promise<BlogPostSummary[]> {
  const { data } = await createAdminClient()
    .from("site_blog_posts")
    .select(SUMMARY_COLUMNS)
    // A post made in the page editor stays off the site until it's published.
    .eq("is_published", true)
    .eq("is_featured", true)
    .order("created_at", { ascending: false })
    .limit(limit);

  return (data ?? []).map(toSummary);
}

export async function getAllBlogPosts(): Promise<BlogPostSummary[]> {
  const { data } = await createAdminClient()
    .from("site_blog_posts")
    .select(SUMMARY_COLUMNS)
    .eq("is_published", true)
    .order("created_at", { ascending: false });

  return (data ?? []).map(toSummary);
}

// A single post (/events/[slug]) and the admin's Events Blog list read
// Puck documents: see getPublishedPost / listPosts in site-pages.ts.

// About Page Content: the singleton row's fixed fields (headshot + about
// text + optional page background) -- see
// docs/adr/0032-about-page-editable-landing-page.md. Distinct from Social
// Link and Featured Item, which are their own tables below.
export type AboutPageContent = {
  headshotUrl: string | null;
  aboutBody: string;
  backgroundColor: string | null;
  backgroundImageUrl: string | null;
  // What percentage of the profile photo's own height, measured up from
  // the bottom, fades away to transparent (0-100, see
  // about-and-connect.module.css's .profileImage mask) -- revealing
  // whatever's actually behind the card. Not tied to
  // backgroundColor/backgroundImageUrl above, which are the page's own
  // background rather than this fade on the photo itself (though the
  // fade is what makes that background visible through the photo).
  profileFadeIntensity: number;
};

export async function getAboutPageContent(): Promise<AboutPageContent> {
  const { data } = await createAdminClient()
    .from("site_about_content")
    .select("headshot_path, about_body, background_color, background_image_path, profile_fade_intensity")
    .eq("id", 1)
    .maybeSingle();

  return {
    headshotUrl: publicImageUrl(data?.headshot_path ?? null),
    aboutBody: data?.about_body ?? "",
    backgroundColor: data?.background_color ?? null,
    backgroundImageUrl: publicImageUrl(data?.background_image_path ?? null),
    profileFadeIntensity: data?.profile_fade_intensity ?? 40,
  };
}

export type SocialLink = { id: string; iconUrl: string; url: string };

export async function getSocialLinks(): Promise<SocialLink[]> {
  const { data } = await createAdminClient()
    .from("site_social_links")
    .select("id, icon_path, url")
    .order("sort_order", { ascending: true });

  return (data ?? []).map((row) => ({
    id: row.id,
    iconUrl: publicImageUrl(row.icon_path) ?? "",
    url: row.url,
  }));
}

export type FeaturedItem = {
  id: string;
  title: string;
  description: string;
  imageUrl: string | null;
  linkUrl: string | null;
};

export async function getFeaturedItems(): Promise<FeaturedItem[]> {
  const { data } = await createAdminClient()
    .from("site_featured_items")
    .select("id, title, description, image_path, link_url")
    .order("sort_order", { ascending: true });

  return (data ?? []).map((row) => ({
    id: row.id,
    title: row.title,
    description: row.description,
    imageUrl: publicImageUrl(row.image_path),
    linkUrl: row.link_url,
  }));
}
