import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Render } from "@puckeditor/core/rsc";
import { config } from "@/lib/puck/config";
import { getPublishedPage } from "@/lib/data/site-pages";
import { publicShopMetadata } from "@/lib/shop/metadata";

// Every Site Page: /about and each page the admin creates in Website › Pages
// (docs/adr/0036-site-pages-built-with-puck.md). Static routes (/events,
// /contact, /portal, ...) still win over [slug] in Next's routing.
//
// Rendered with @puckeditor/core/rsc in a Server Component, so visitors get
// server HTML and none of the editor's JavaScript; only the client pieces
// inside blocks (Navbar, the scroll reveal, carousels) hydrate. A page that
// was never published 404s. Admin content, so it can't prerender.
//
// A page with a shop block (/shop) also gets the catalog, and the category
// a visitor picked (?category=), as Puck metadata (ADR-0037).
export const dynamic = "force-dynamic";

type Params = { params: Promise<{ slug: string }> };
type Search = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { slug } = await params;
  const page = await getPublishedPage(slug);
  if (!page) return {};
  const root = (page.data.root?.props ?? {}) as { title?: string; description?: string };
  return { title: root.title || `${page.title} — Handled Properly`, description: root.description || undefined };
}

export default async function SitePageRoute({ params, searchParams }: Params & Search) {
  const { slug } = await params;
  const page = await getPublishedPage(slug);
  if (!page) notFound();
  const metadata = await publicShopMetadata(page.data, `/${slug}`, (await searchParams).category);
  return <Render config={config} data={page.data} metadata={metadata} />;
}
