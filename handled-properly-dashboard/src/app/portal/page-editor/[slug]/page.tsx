import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getPageForEditor } from "@/lib/data/site-pages";
import { editorShopMetadata } from "@/lib/shop/metadata";
import Editor from "./Editor";

// A Site Page in the page editor. The URL mirrors the public one (/[slug]).
export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "Page editor — Handled Properly", robots: { index: false } };

export default async function PageEditorRoute({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const page = await getPageForEditor(slug);
  if (!page) notFound();
  // Every page can take a shop block, so the editor always has the catalog.
  const metadata = await editorShopMetadata(`/${page.slug}`);

  return (
    <Editor
      slug={page.slug}
      title={page.title}
      initialData={page.draft}
      hasUnpublishedChanges={page.status !== "published"}
      metadata={metadata}
    />
  );
}
