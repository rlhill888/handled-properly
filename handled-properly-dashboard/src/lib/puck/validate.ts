import "server-only";
import sanitizeHtml from "sanitize-html";
import { COMPONENT_TYPES, type PageData } from "./config";
import type { PostData } from "./post-config";

// Every Puck document a server action receives is checked and cleaned here
// before it's stored. The editor runs in the admin's browser, so whatever it
// sends is untrusted input, however it was produced (ADR-0019 still applies:
// Puck's own rich-text filtering is defence in depth, not a replacement for
// ours).
//
//   * the shape must be { root: { props }, content: [...] }, every node a
//     block type the config knows, with a string id;
//   * rich text is run through sanitize-html with an allowlist that matches
//     what Puck's rich-text toolbar can produce;
//   * every link prop (href, buttonHref, ...) must be a relative path, #, or
//     http(s)/mailto/tel: anything else (javascript:, data:, ...) is cleared;
//   * every image prop must be a site-images storage path or a bundled
//     /public file, never a URL;
//   * the side-panel ("Page" / "Post") fields are rebuilt field by field,
//     so nothing unknown gets through at the root.

const MAX_BYTES = 1_500_000;
const MAX_DEPTH = 12;
const MAX_NODES = 2000;
const MAX_STRING = 50_000;

const KNOWN_TYPES = new Set<string>(COMPONENT_TYPES as string[]);

// Matches Puck's own rich-text allowlist (its sanitize-fallback-html.ts):
// paragraphs, headings, bold/italic/underline/strike, code, quotes, lists,
// links, line breaks and rules, plus text-align on paragraphs and headings.
const RICH_TEXT_OPTIONS: sanitizeHtml.IOptions = {
  allowedTags: [
    "p", "h1", "h2", "h3", "h4", "h5", "h6",
    "strong", "b", "em", "i", "u", "s", "del", "strike",
    "code", "pre", "blockquote", "br", "hr",
    "a", "ul", "ol", "li",
  ],
  allowedAttributes: {
    a: ["href", "target", "rel"],
    ol: ["start"],
    p: ["style"], h1: ["style"], h2: ["style"], h3: ["style"], h4: ["style"], h5: ["style"], h6: ["style"],
  },
  allowedStyles: {
    "*": { "text-align": [/^(left|right|center|justify)$/] },
  },
  allowedSchemes: ["http", "https", "mailto", "tel"],
  allowProtocolRelative: false,
  transformTags: {
    // A link that opens a new tab can't reach back into this one.
    a: (tagName, attribs) => {
      const out: Record<string, string> = { href: attribs.href ?? "" };
      if (attribs.target === "_blank") {
        out.target = "_blank";
        out.rel = "noopener noreferrer";
      }
      return { tagName, attribs: out };
    },
  },
};

export function sanitizeRichText(value: unknown): string {
  return typeof value === "string" ? sanitizeHtml(value, RICH_TEXT_OPTIONS) : "";
}

/** A link an admin can put on a button, card, image, slide or logo. */
export function safeHref(value: unknown): string {
  if (typeof value !== "string") return "";
  const href = value.trim();
  if (!href) return "";
  // Browsers ignore tabs, newlines and other control characters inside a
  // URL, so "java\nscript:" is still javascript:. Check the scheme on a copy
  // with them taken out.
  const squashed = href.replace(/[\u0000- \u007f]+/g, "");
  if (squashed.startsWith("//") || squashed.startsWith("\\\\") || squashed.startsWith("/\\")) return "";
  const scheme = squashed.match(/^([a-z][a-z0-9+.-]*):/i)?.[1]?.toLowerCase();
  if (scheme && !["http", "https", "mailto", "tel"].includes(scheme)) return "";
  return href.slice(0, 2000);
}

/** A site-images storage path ("blocks/<uuid>-name.jpg") or a bundled file ("/about/hero.png"). */
export function safeImagePath(value: unknown): string | null {
  if (typeof value !== "string" || !value) return null;
  if (value.length > 500 || value.includes("..") || value.includes("//")) return null;
  if (!/^\/?[A-Za-z0-9._\-/]+$/.test(value)) return null;
  return value;
}

const isPlainObject = (v: unknown): v is Record<string, unknown> =>
  !!v && typeof v === "object" && !Array.isArray(v);

const looksLikeNode = (v: unknown) => isPlainObject(v) && typeof v.type === "string" && isPlainObject(v.props);

class Invalid extends Error {}

type Walk = { nodes: number };

function cleanValue(key: string, value: unknown, nodeType: string, depth: number, walk: Walk): unknown {
  if (depth > MAX_DEPTH) throw new Invalid("The page is nested too deeply.");
  // Rich text is stored only as sanitized HTML: anything else (such as a
  // Tiptap JSON object, which Puck would also render) becomes empty.
  if (nodeType === "RichText" && key === "body") {
    if (typeof value === "string" && value.length > MAX_STRING) throw new Invalid("One of the text fields is too long.");
    return sanitizeRichText(value);
  }
  if (typeof value === "string") {
    if (value.length > MAX_STRING) throw new Invalid("One of the text fields is too long.");
    if (/href$/i.test(key)) return safeHref(value);
    if (key === "image" || key === "cover") return safeImagePath(value);
    return value;
  }
  if (key === "image" || key === "cover") return value == null ? null : safeImagePath(value);
  if (Array.isArray(value)) {
    // A slot (a container's blocks) is an array of { type, props } nodes. No
    // list field's items have that shape, so an array with even one is a slot
    // and goes through the strict check, which refuses anything else mixed in
    // (otherwise one stray item would let the blocks beside it skip it).
    if (value.some(looksLikeNode)) return cleanContent(value, depth + 1, walk);
    return value.map((item) => cleanValue(key, item, nodeType, depth + 1, walk));
  }
  if (isPlainObject(value)) {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value)) out[k] = cleanValue(k, v, nodeType, depth + 1, walk);
    return out;
  }
  if (value === null || typeof value === "number" || typeof value === "boolean") return value;
  return undefined;
}

function cleanContent(content: unknown, depth: number, walk: Walk): unknown[] {
  if (!Array.isArray(content)) throw new Invalid("Malformed page data.");
  return content.map((node) => {
    if (!looksLikeNode(node)) throw new Invalid("Malformed page data.");
    const { type, props } = node as { type: string; props: Record<string, unknown> };
    if (!KNOWN_TYPES.has(type)) throw new Invalid(`Unknown block type "${type}".`);
    if (typeof props.id !== "string" || !props.id || props.id.length > 100) throw new Invalid("Block without an id.");
    if (++walk.nodes > MAX_NODES) throw new Invalid("The page has too many blocks.");
    const clean: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(props)) clean[k] = cleanValue(k, v, type, depth + 1, walk);
    return { type, props: clean };
  });
}

const str = (v: unknown, max: number) => (typeof v === "string" ? v.slice(0, max) : "");
const bool = (v: unknown, fallback: boolean) => (typeof v === "boolean" ? v : fallback);
const oneOf = <T extends string>(v: unknown, options: readonly T[], fallback: T): T =>
  options.includes(v as T) ? (v as T) : fallback;

function cleanLook(p: Record<string, unknown>) {
  return {
    background: oneOf(p.background, ["white", "wash", "black"] as const, "white"),
    texture: oneOf(p.texture, ["none", "dots"] as const, "none"),
    corners: oneOf(p.corners, ["site", "soft", "round"] as const, "site"),
  };
}

function cleanBody(data: unknown): { rootProps: Record<string, unknown>; content: unknown[] } {
  if (!isPlainObject(data) || !isPlainObject(data.root) || !Array.isArray(data.content)) {
    throw new Invalid("Malformed page data.");
  }
  if (JSON.stringify(data).length > MAX_BYTES) throw new Invalid("The page is too large to save. Remove some blocks and try again.");
  const rootProps = isPlainObject(data.root.props) ? data.root.props : {};
  return { rootProps, content: cleanContent(data.content, 0, { nodes: 0 }) };
}

export type Cleaned<T> = { data: T } | { error: string };

export function cleanPageData(data: unknown): Cleaned<PageData> {
  try {
    const { rootProps: p, content } = cleanBody(data);
    const root = {
      title: str(p.title, 200),
      description: str(p.description, 500),
      showNavbar: bool(p.showNavbar, true),
      showFooter: bool(p.showFooter, true),
      ...cleanLook(p),
    };
    return { data: { root: { props: root }, content } as PageData };
  } catch (e) {
    if (e instanceof Invalid) return { error: e.message };
    throw e;
  }
}

export function cleanPostData(data: unknown): Cleaned<PostData> {
  try {
    const { rootProps: p, content } = cleanBody(data);
    const eventDate = str(p.eventDate, 10);
    const root = {
      title: str(p.title, 200),
      category: str(p.category, 80),
      eventDate: /^\d{4}-\d{2}-\d{2}$/.test(eventDate) && !Number.isNaN(Date.parse(eventDate)) ? eventDate : "",
      summary: str(p.summary, 1000),
      cover: safeImagePath(p.cover),
      featured: bool(p.featured, false),
      bodyWidth: oneOf(p.bodyWidth, ["full", "column"] as const, "full"),
      ...cleanLook(p),
    };
    return { data: { root: { props: root }, content } as PostData };
  } catch (e) {
    if (e instanceof Invalid) return { error: e.message };
    throw e;
  }
}

/** Every site-images storage path a document uses (bundled /public files excluded). */
export function imagePathsIn(doc: unknown): Set<string> {
  const paths = new Set<string>();
  const visit = (key: string, v: unknown, depth: number) => {
    if (depth > MAX_DEPTH * 3) return;
    if (typeof v === "string") {
      if ((key === "image" || key === "cover") && v && !v.startsWith("/")) paths.add(v);
      return;
    }
    if (Array.isArray(v)) v.forEach((item) => visit(key, item, depth + 1));
    else if (isPlainObject(v)) for (const [k, item] of Object.entries(v)) visit(k, item, depth + 1);
  };
  visit("", doc, 0);
  return paths;
}
