"use client";

import { useEffect, useId, useRef, useState, type ElementType } from "react";
import { addToCart, openCart, useCart } from "@/lib/shop/cart";
import { formatPrice } from "@/lib/shop/types";
import { cx } from "./shared";
import btn from "./actions.module.css";
import styles from "./shop.module.css";

// The interactive half of the shop blocks: the
// "Add to cart" button and the item details modal. The blocks themselves
// (shop.tsx) stay server components and call these, the same split as
// carousel.tsx / CarouselClient.tsx.
//
// In the editor both are inert, so clicking an item selects the block
// instead of opening a modal or filling the cart.

export type ModalItem = {
  id: string;
  name: string;
  priceCents: number;
  /** Already resolved to a URL by the server (imageSrc). */
  imageUrl: string | null;
  description: string;
  details: string;
  soldOut: boolean;
  category: string;
};

const PlusIcon = () => (
  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" aria-hidden="true">
    <path d="M12 5v14M5 12h14" />
  </svg>
);

const CheckIcon = () => (
  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M5 12.5l4.5 4.5L19 7.5" />
  </svg>
);

export function AddToCartButton({
  item,
  label,
  qty = 1,
  size = "s",
  look = "outline",
  editing,
  fullWidth,
}: {
  item: Pick<ModalItem, "id" | "name" | "priceCents" | "imageUrl">;
  label: string;
  qty?: number;
  size?: "s" | "m";
  look?: "outline" | "solid";
  editing: boolean;
  fullWidth?: boolean;
}) {
  const [added, setAdded] = useState(false);
  useEffect(() => {
    if (!added) return;
    const t = setTimeout(() => setAdded(false), 1600);
    return () => clearTimeout(t);
  }, [added]);

  return (
    <button
      type="button"
      className={cx(btn.button, btn[`btn_${look}`], btn[`btnSize_${size}`], fullWidth && btn.btnFull, styles.addButton, added && styles.addButtonDone)}
      onClick={() => {
        if (editing) return;
        addToCart({ id: item.id, name: item.name, priceCents: item.priceCents, image: item.imageUrl }, qty);
        setAdded(true);
      }}
    >
      <span aria-live="polite">{added ? "Added" : label}</span>
      {added ? <CheckIcon /> : <PlusIcon />}
    </button>
  );
}

/** "Sold out" in place of the button. */
export function SoldOut() {
  return <span className={styles.soldOutButton}>Sold out</span>;
}

/**
 * The item's name as a button that opens its details. Its ::after covers
 * the whole card (the card is position: relative), so a click anywhere on
 * the card opens it; the Add to cart button sits above that layer.
 */
export function ItemDetails({
  item,
  as: Heading = "h3",
  headingClass,
  buttonLabel,
  showPrice,
  editing,
}: {
  item: ModalItem;
  as?: ElementType;
  headingClass: string;
  buttonLabel: string;
  showPrice: boolean;
  editing: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const [open, setOpen] = useState(false);
  const [qty, setQty] = useState(1);
  const { lines } = useCart();
  const inCart = lines.find((l) => l.id === item.id)?.qty ?? 0;

  // Page behind stays put while the modal is open.
  useEffect(() => {
    if (!open) return;
    const html = document.documentElement;
    const before = html.style.overflow;
    html.style.overflow = "hidden";
    return () => {
      html.style.overflow = before;
    };
  }, [open]);

  if (editing) return <Heading className={headingClass}>{item.name}</Heading>;

  const show = () => {
    setQty(1);
    ref.current?.showModal();
    setOpen(true);
  };
  const close = () => ref.current?.close();
  const paragraphs = (item.details || "").split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);

  return (
    <>
      <Heading className={headingClass}>
        <button type="button" className={styles.openItem} onClick={show} aria-haspopup="dialog">
          {item.name}
        </button>
      </Heading>

      <dialog
        ref={ref}
        className={styles.modal}
        aria-labelledby={titleId}
        onClose={() => setOpen(false)}
        // A click on the dimmed backdrop lands on the <dialog> itself.
        onClick={(e) => e.target === e.currentTarget && close()}
      >
        {open && (
          <div className={styles.modalInner}>
            <div className={styles.modalPhoto}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {item.imageUrl ? <img src={item.imageUrl} alt="" className={styles.photoImg} /> : <span className={styles.photoEmpty} />}
              {item.soldOut && <span className={styles.badge}>Sold out</span>}
            </div>

            <div className={styles.modalBody}>
              <button type="button" className={styles.modalClose} onClick={close} aria-label="Close">
                ×
              </button>
              {item.category && <span className={styles.cat}>{item.category}</span>}
              <h2 id={titleId} className={styles.modalName}>
                {item.name}
              </h2>
              {showPrice && <p className={styles.modalPrice}>{formatPrice(item.priceCents)}</p>}
              {item.description && <p className={styles.modalLead}>{item.description}</p>}
              {paragraphs.length > 0 && (
                <div className={styles.modalDetails}>
                  {paragraphs.map((p, i) => (
                    <p key={i}>{p}</p>
                  ))}
                </div>
              )}

              <div className={styles.modalBuy}>
                {item.soldOut ? (
                  <p className={styles.modalSoldOut}>Sold out for now.</p>
                ) : (
                  buttonLabel && (
                    <>
                      <div className={styles.stepper} role="group" aria-label="Quantity">
                        <button type="button" onClick={() => setQty((q) => Math.max(1, q - 1))} disabled={qty <= 1} aria-label="One fewer">
                          −
                        </button>
                        <span aria-live="polite">{qty}</span>
                        <button type="button" onClick={() => setQty((q) => Math.min(99, q + 1))} aria-label="One more">
                          +
                        </button>
                      </div>
                      <AddToCartButton item={item} label={buttonLabel} qty={qty} size="m" look="solid" editing={false} fullWidth />
                    </>
                  )
                )}
              </div>
              {inCart > 0 && (
                <p className={styles.modalInCart}>
                  {inCart} in your cart ·{" "}
                  <button
                    type="button"
                    onClick={() => {
                      close();
                      openCart();
                    }}
                  >
                    View cart
                  </button>
                </p>
              )}
            </div>
          </div>
        )}
      </dialog>
    </>
  );
}
