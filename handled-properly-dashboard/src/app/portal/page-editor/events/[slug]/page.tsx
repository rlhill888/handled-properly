import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getPostForEditor } from "@/lib/data/site-pages";
import Editor from "../../[slug]/Editor";

// An Events Blog post in the page editor. The URL mirrors the public one
// (/events/[slug]). No clash with pages: "events" is a reserved page address.
// A post written before the page editor opens with its Content Blocks
// converted to blocks (lib/puck/legacy-blocks.ts).
export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "Post editor — Handled Properly", robots: { index: false } };

export default async function PostEditorRoute({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const post = await getPostForEditor(slug);
  if (!post) notFound();

  return <Editor kind="post" slug={post.slug} initialData={post.draft} hasUnpublishedChanges={post.status !== "published"} />;
}
