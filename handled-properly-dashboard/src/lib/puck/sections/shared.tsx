import ScrollReveal from "@/components/ScrollReveal";
import styles from "./about.module.css";

// Helpers shared by the About sections (and imageSrc by every block).

export function paragraphs(body: string): string[] {
  return (body ?? "")
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean);
}

// Image props hold a `site-images` storage path, not a URL (same
// convention as hero_image_path and cover_image_path). The bucket is
// public, so the URL is a pure function of the path and the public
// Supabase URL -- the same URL storage.getPublicUrl() builds. It needs no
// Supabase client, so the editor (a Client Component) and the public page
// (a Server Component) both call this one helper. A path that starts with
// "/" is a file bundled in /public and is used as it is.
const PUBLIC_BUCKET_URL = `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/site-images/`;

export function imageSrc(path: string | null | undefined): string | null {
  if (!path || typeof path !== "string") return null;
  if (path.startsWith("/") && !path.startsWith("//")) return path;
  return PUBLIC_BUCKET_URL + path.split("/").map(encodeURIComponent).join("/");
}

// ScrollReveal drives opacity from the *host window's* scroll position.
// Inside Puck's editor the page is in an iframe, so that maths is wrong and
// sections can sit stuck at opacity 0. Every section uses this wrapper,
// which turns the scroll animation off while editing and leaves the public
// page exactly as it is today.
export function Reveal({
  editing,
  className,
  children,
}: {
  editing: boolean;
  className: string;
  children: React.ReactNode;
}) {
  if (editing) return <section className={className}>{children}</section>;
  return (
    <ScrollReveal as="section" className={className}>
      {children}
    </ScrollReveal>
  );
}

// The site's drifting wave/grid line-art motif, copied unchanged from
// src/app/about/page.tsx.
export function WaveTexture() {
  return (
    <svg className={styles.whatArt} viewBox="0 0 800 500" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <path
        className={`${styles.whatWave} ${styles.whatWave1}`}
        d="M -50 340 C 150 260, 300 420, 500 300 C 650 220, 750 280, 850 240"
        stroke="rgba(255,255,255,0.16)"
        strokeWidth="2"
        fill="none"
      />
      <path
        className={`${styles.whatWave} ${styles.whatWave2}`}
        d="M -50 380 C 150 300, 300 460, 500 340 C 650 260, 750 320, 850 280"
        stroke="rgba(255,255,255,0.09)"
        strokeWidth="2"
        fill="none"
      />
      <g stroke="rgba(255,255,255,0.07)" strokeWidth="1">
        {Array.from({ length: 9 }).map((_, i) => (
          <line key={`v-${i}`} x1={i * 100} y1="0" x2={i * 100} y2="500" />
        ))}
        {Array.from({ length: 6 }).map((_, i) => (
          <line key={`h-${i}`} x1="0" y1={i * 100} x2="800" y2={i * 100} />
        ))}
      </g>
    </svg>
  );
}
