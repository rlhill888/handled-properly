import ArrowIcon from "@/components/icons/ArrowIcon";
import Sparkles from "@/components/Sparkles";
import { imageSrc, WaveTexture } from "@/lib/puck/sections/shared";
import { cx, editorSafe, Eyebrow, frame, theme, type Align, type Common, type WithPuck } from "./shared";
import styles from "./actions.module.css";

// Buttons and calls to action, in the site's button
// language: uppercase 12px/700 with 0.06-0.08em tracking, 2px corners,
// and the optional looping sheen from ClosingCta.

export type ButtonStyle = "solid" | "outline" | "link";
type Icon = "up-right" | "right" | "none";

type ButtonLookProps = {
  label: string;
  href: string;
  style: ButtonStyle | "dark" | "light";
  size?: "s" | "m" | "l";
  icon?: Icon;
  sheen?: "on" | "off";
  fullWidth?: "on" | "off";
  newTab?: "on" | "off";
  editing: boolean;
};

// "dark" / "light" are older names for "solid" / "outline", still accepted
// so a document that uses them renders.
const normalise = (s: ButtonLookProps["style"]): ButtonStyle => (s === "dark" ? "solid" : s === "light" ? "outline" : s);

export function ButtonLink({ label, href, style, size = "m", icon = "up-right", sheen = "off", fullWidth, newTab, editing }: ButtonLookProps) {
  const look = normalise(style);
  return (
    <a
      href={href || "#"}
      className={cx(styles.button, styles[`btn_${look}`], styles[`btnSize_${size}`], fullWidth === "on" && styles.btnFull)}
      onClick={editorSafe(editing)}
      target={newTab === "on" ? "_blank" : undefined}
      rel={newTab === "on" ? "noopener noreferrer" : undefined}
    >
      {sheen === "on" && look === "solid" && <span className={theme.sheen} aria-hidden="true" />}
      <span>{label}</span>
      {icon !== "none" && <ArrowIcon direction={icon} />}
    </a>
  );
}

// =============================================================== Button

export type ButtonFields = {
  label: string;
  href: string;
  variant: ButtonStyle | "dark" | "light";
  size: "s" | "m" | "l";
  icon: Icon;
  sheen: "on" | "off";
  align: Align;
  fullWidth: "on" | "off";
  newTab: "on" | "off";
} & Common;

export function ButtonBlock(props: WithPuck<ButtonFields>) {
  const { label, href, variant, size, icon, sheen, align, fullWidth, newTab, puck } = props;
  return (
    <div {...frame(props, styles[`align_${align ?? "left"}`])}>
      <ButtonLink
        label={label}
        href={href}
        style={variant}
        size={size}
        icon={icon}
        sheen={sheen}
        fullWidth={fullWidth}
        newTab={newTab}
        editing={puck.isEditing}
      />
    </div>
  );
}

// ========================================================= Button group

export type ButtonGroupFields = {
  buttons: { label: string; href: string; style: ButtonStyle }[];
  size: "s" | "m" | "l";
  align: Align;
  sheen: "on" | "off";
  stackOnMobile: "on" | "off";
} & Common;

export function ButtonGroup(props: WithPuck<ButtonGroupFields>) {
  const { buttons, size, align, sheen, stackOnMobile, puck } = props;
  return (
    <div {...frame(props)}>
      <div className={cx(styles.group, styles[`justify_${align}`], stackOnMobile === "on" && styles.groupStack)}>
        {(buttons ?? []).map((b, i) => (
          <ButtonLink key={i} {...b} size={size} sheen={i === 0 ? sheen : "off"} editing={puck.isEditing} />
        ))}
      </div>
    </div>
  );
}

// =========================================================== CTA banner

export type CtaBannerFields = {
  eyebrow: string;
  heading: string;
  text: string;
  buttons: { label: string; href: string; style: ButtonStyle }[];
  background: "black" | "wave" | "sparkles" | "image" | "wash" | "outline";
  image: string | null;
  layout: "stacked" | "inline";
  align: "left" | "center";
  size: "m" | "l";
} & Common;

// ClosingCta's composition (eyebrow with a rule, big heading, white
// button with a sheen over a shaded photo), with the parts made optional
// and a few more backgrounds.
export function CtaBanner(props: WithPuck<CtaBannerFields>) {
  const { eyebrow, heading, text, buttons, background, image, layout, align, size, puck } = props;
  const dark = background !== "wash" && background !== "outline";
  const src = background === "image" ? imageSrc(image) : null;
  return (
    <div {...frame(props)}>
      <div
        className={cx(
          styles.cta,
          styles[`ctaBg_${background}`],
          styles[`ctaSize_${size}`],
          layout === "inline" ? styles.ctaInline : styles.ctaStacked,
          align === "center" && layout === "stacked" && styles.ctaCenter,
          dark ? theme.dark : theme.light,
        )}
      >
        {src && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={src} alt="" className={styles.ctaImage} />
        )}
        {background === "image" && <div className={styles.ctaShade} />}
        {background === "sparkles" && <Sparkles />}
        {background === "wave" && (
          <div className={styles.ctaWave}>
            <WaveTexture />
          </div>
        )}
        <div className={styles.ctaText}>
          <Eyebrow text={eyebrow} />
          {heading && <h2 className={styles.ctaHeading}>{heading}</h2>}
          {text && <p className={styles.ctaBody}>{text}</p>}
        </div>
        {(buttons ?? []).length > 0 && (
          <div className={styles.ctaButtons}>
            {buttons.map((b, i) => (
              <ButtonLink key={i} {...b} size="l" sheen={i === 0 ? "on" : "off"} editing={puck.isEditing} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

// ================================================================= Link

export type LinkFields = {
  label: string;
  href: string;
  look: "underline" | "slide" | "arrow" | "nav" | "circle";
  caps: "on" | "off";
  size: "s" | "m" | "l";
  tone: "default" | "muted";
  icon: Icon;
  align: Align;
  newTab: "on" | "off";
} & Common;

// A plain text link, in the site's link styles: Services' underline
// (3px offset), the Navbar's muted uppercase link with a dot on hover,
// the "Learn more ↗" arrow link, and Featured Events' circled arrow.
export function LinkBlock(props: WithPuck<LinkFields>) {
  const { label, href, look, caps, size, tone, icon, align, newTab, puck } = props;
  const arrow = icon !== "none" && <ArrowIcon direction={icon} size={size === "l" ? 16 : 12} />;
  return (
    <div {...frame(props, styles[`align_${align}`])}>
      <a
        href={href || "#"}
        onClick={editorSafe(puck.isEditing)}
        target={newTab === "on" ? "_blank" : undefined}
        rel={newTab === "on" ? "noopener noreferrer" : undefined}
        className={cx(
          styles.textLink,
          styles[`link_${look}`],
          styles[`linkSize_${size}`],
          (caps === "on" || look === "nav") && styles.linkCaps,
          tone === "muted" && styles.linkMuted,
        )}
      >
        <span className={styles.linkWords}>{label}</span>
        {look === "circle" ? <span className={styles.linkCircle}>{arrow || <ArrowIcon size={12} />}</span> : arrow}
        {look === "nav" && <span className={styles.linkDot} aria-hidden="true" />}
      </a>
    </div>
  );
}

// ============================================================ Link list

export type LinkListFields = {
  links: { label: string; detail: string; href: string }[];
  style: "rows" | "cards" | "pills";
  align: Align;
  newTab: "on" | "off";
} & Common;

// The /about-and-connect "link in bio" pattern, as a block: full-width
// rows with an arrow, or pills.
export function LinkList(props: WithPuck<LinkListFields>) {
  const { links, style, align, newTab, puck } = props;
  return (
    <div {...frame(props)}>
      <ul className={cx(styles.links, styles[`links_${style}`], styles[`justify_${align}`])}>
        {(links ?? []).map((l, i) => (
          <li key={i}>
            <a
              href={l.href || "#"}
              className={styles.linkItem}
              onClick={editorSafe(puck.isEditing)}
              target={newTab === "on" ? "_blank" : undefined}
              rel={newTab === "on" ? "noopener noreferrer" : undefined}
            >
              <span className={styles.linkText}>
                <span className={styles.linkLabel}>{l.label}</span>
                {l.detail && style !== "pills" && <span className={styles.linkDetail}>{l.detail}</span>}
              </span>
              <ArrowIcon direction="up-right" className={styles.linkArrow} />
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}
