import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Render } from "@puckeditor/core/rsc";
import { postConfig } from "@/lib/puck/post-config";
import { getPublishedPost } from "@/lib/data/site-pages";

// An Events Blog post, rendered from its published Puck document the same
// way /[slug] renders pages (server HTML, none of the editor's JavaScript).
// The header (← All events, category, title, date, cover) is the post
// config's root render; the write-up below it is the admin's blocks. A post
// written before the page editor renders its Content Blocks converted to
// blocks (lib/puck/legacy-blocks.ts).
//
// Admin edits must show on the next page load, not the next deploy -- see
// the matching note in src/app/page.tsx.
export const dynamic = "force-dynamic";

type Params = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { slug } = await params;
  const props = (await getPublishedPost(slug))?.root.props;
  if (!props) return { title: "Event — Handled Properly" };
  return { title: `${props.title} — Handled Properly`, description: props.summary || undefined };
}

export default async function EventDetailPage({ params }: Params) {
  const { slug } = await params;
  const post = await getPublishedPost(slug);
  if (!post) notFound();
  return <Render config={postConfig} data={post} />;
}
