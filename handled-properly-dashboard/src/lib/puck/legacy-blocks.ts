import { BlocksSchema, type Block } from "@/lib/blocks";
import type { PostData } from "./post-config";
import * as d from "./registry/defaults";

// Events Blog posts written before the page editor keep their Content
// Blocks in site_blog_posts.blocks (see the 20261229000100 migration). This
// turns them into a Puck document when they're read, both for the public
// /events/[slug] page and as the editor's starting point. The first save in
// the editor stores the result in draft_data; `blocks` itself is never
// rewritten. One Content Block becomes one Puck block (or a small group):
//
//   title       -> Heading (with its supporting text in a second column)
//   paragraph   -> Rich text
//   image       -> Image
//   image_text  -> Columns: Image + Rich text, inside a black Section if dark
//   gallery     -> a Grid of captioned Images, or a Carousel
//   divider     -> Divider
//   features    -> Steps (numbered)
//   cta         -> Call to action banner

export type LegacyPostRow = {
  title: string;
  category: string | null;
  event_date: string | null;
  excerpt: string | null;
  cover_image_path: string | null;
  is_featured: boolean;
  blocks: unknown;
};

type Node = { type: string; props: Record<string, unknown> };

const escapeHtml = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

const paragraphsHtml = (text: string) =>
  text
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean)
    .map((p) => `<p>${escapeHtml(p).replace(/\n/g, "<br>")}</p>`)
    .join("");

function richText(id: string, html: string, extra: Record<string, unknown> = {}): Node {
  return { type: "RichText", props: { ...d.RICHTEXT, id, body: html, maxWidth: "full", ...extra } };
}

function image(id: string, path: string | null, extra: Record<string, unknown> = {}): Node {
  return { type: "Image", props: { ...d.IMAGE, id, image: path, ...extra } };
}

function convert(block: Block): Node[] {
  const id = `legacy-${block.id}`;
  switch (block.type) {
    case "title": {
      const heading: Node = {
        type: "Heading",
        props: { ...d.HEADING, id, text: block.text, mutedText: block.mutedText ?? "", level: "h2", size: "l" },
      };
      if (!block.supportingText) return [heading];
      return [
        {
          type: "Columns",
          props: {
            ...d.COLUMNS,
            id: `${id}-cols`,
            valign: "start",
            left: [heading],
            right: [richText(`${id}-support`, paragraphsHtml(block.supportingText), { tone: "muted", size: "s" })],
          },
        },
      ];
    }
    case "paragraph":
      // The old paragraph block wrapped at 800px.
      return [richText(id, block.html, { maxWidth: "medium" })];
    case "image":
      return [image(id, block.imagePath, { caption: block.caption ?? "", grayscale: block.grayscale ? "on" : "off" })];
    case "image_text": {
      const media = image(`${id}-image`, block.imagePath, { aspect: block.mediaHeight ? "4-3" : "auto" });
      const text = richText(`${id}-text`, block.html, { maxWidth: "full" });
      const columns: Node = {
        type: "Columns",
        props: {
          ...d.COLUMNS,
          id: `${id}-cols`,
          valign: "center",
          left: block.imagePosition === "left" ? [media] : [text],
          right: block.imagePosition === "left" ? [text] : [media],
        },
      };
      if (!block.dark) return [columns];
      return [{ type: "Section", props: { ...d.SECTION, id, background: "black", paddingY: "m", content: [columns] } }];
    }
    case "gallery": {
      if (block.displayMode === "carousel") {
        return [
          {
            type: "Carousel",
            props: {
              ...d.CAROUSEL,
              id,
              slides: block.items.map((item) => ({
                image: item.imagePath,
                alt: item.title ?? "",
                title: item.title ?? "",
                detail: item.caption ?? "",
                href: "",
              })),
              perView: 1,
              aspect: "16-9",
              autoplay: block.autoplay ? "on" : "off",
              expand: "off",
            },
          },
        ];
      }
      const columns = Math.min(Math.max(block.items.length, 1), 3);
      return [
        {
          type: "Grid",
          props: {
            ...d.GRID,
            id,
            columns,
            columnsTablet: Math.min(columns, 2),
            items: block.items.map((item, i) =>
              image(`${id}-${i}`, item.imagePath, {
                alt: item.title ?? "",
                caption: [item.title, item.caption].filter(Boolean).join(" · "),
                aspect: "4-3",
              }),
            ),
          },
        },
      ];
    }
    case "divider":
      return [{ type: "Divider", props: { ...d.DIVIDER, id } }];
    case "features":
      return [
        {
          type: "Steps",
          props: {
            ...d.STEPS,
            id,
            items: block.items.map((item) => ({ title: item.title, text: item.description })),
            label: "number",
            progress: "off",
          },
        },
      ];
    case "cta":
      return [
        {
          type: "CtaBanner",
          props: {
            ...d.CTA,
            id,
            eyebrow: "",
            heading: block.heading,
            text: "",
            buttons: block.buttonText ? [{ label: block.buttonText, href: block.buttonHref, style: "solid" }] : [],
            background: block.dark ? "black" : "outline",
            align: "left",
            size: "m",
          },
        },
      ];
  }
}

export function legacyPostToPuck(row: LegacyPostRow): PostData {
  const blocks = BlocksSchema.safeParse(row.blocks).data ?? [];
  return {
    root: {
      props: {
        title: row.title,
        category: row.category ?? "",
        eventDate: row.event_date ?? "",
        summary: row.excerpt ?? "",
        cover: row.cover_image_path,
        featured: row.is_featured,
        // The old post page kept everything in one column under the cover.
        bodyWidth: "column",
        background: "white",
        texture: "none",
        corners: "site",
      },
    },
    content: blocks.flatMap(convert),
  } as PostData;
}
