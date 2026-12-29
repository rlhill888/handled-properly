import type { PageData } from "./config";
import type { PostData } from "./post-config";
import * as d from "./registry/defaults";

// What a new page or post starts as. Always blank: its title and one line
// of example text to start writing in, nothing that has to be found and
// deleted first.

export function blankPageData(title: string): PageData {
  return {
    root: {
      props: { title, description: "", showNavbar: true, showFooter: true, background: "white", texture: "none", corners: "site" },
    },
    content: [
      { type: "Heading", props: { ...d.HEADING, id: "h-1", text: title, size: "xl", level: "h1" } },
      { type: "RichText", props: { ...d.RICHTEXT, id: "rt-1" } },
    ],
  } as PageData;
}

/** A post's header (title, date, cover) comes from its own side-panel
 *  fields, so it needs no Heading block. */
export function blankPostData(title: string): PostData {
  return {
    root: {
      props: {
        title,
        category: "",
        eventDate: "",
        summary: "",
        cover: null,
        featured: false,
        background: "white",
        texture: "none",
        corners: "site",
      },
    },
    content: [{ type: "RichText", props: { ...d.RICHTEXT, id: "rt-1" } }],
  } as PostData;
}
