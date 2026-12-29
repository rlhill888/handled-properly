"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { closeCart, openCart, removeLine, setQty, useCart } from "@/lib/shop/cart";
import { formatPrice } from "@/lib/shop/types";
import styles from "./CartButton.module.css";

// The navbar's cart icon and the cart drawer it opens. The icon only
// exists once the visitor has put something in the cart (and stays while
// the drawer is open, so emptying the cart there doesn't yank the drawer
// away). Rendered by Navbar.tsx, so it shows on every page that has the
// site navbar.
//
// Checkout isn't built yet: the button says so and points to the contact
// page. Taking payment needs a payment provider (see ADR-0037).

export function CartIcon({ size = 20 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M2.5 3.5h2.2l2.5 11a1.5 1.5 0 0 0 1.5 1.2h8.2a1.5 1.5 0 0 0 1.4-1.1l1.9-7.1H6" />
      <circle cx="9.5" cy="20" r="1.3" />
      <circle cx="17.5" cy="20" r="1.3" />
    </svg>
  );
}

export default function CartButton() {
  const { lines, added, open, count, subtotalCents } = useCart();
  const ref = useRef<HTMLDialogElement>(null);
  const [checkoutNote, setCheckoutNote] = useState(false);

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);

  const close = () => {
    setCheckoutNote(false);
    closeCart();
  };

  useEffect(() => {
    if (!open) return;
    const html = document.documentElement;
    const before = html.style.overflow;
    html.style.overflow = "hidden";
    return () => {
      html.style.overflow = before;
    };
  }, [open]);

  if (count === 0 && !open) return null;

  return (
    <>
      <button type="button" className={styles.button} onClick={openCart} aria-label={`Cart, ${count} ${count === 1 ? "item" : "items"}`}>
        {/* Re-keyed on every add so the bump replays. */}
        <span key={added} className={added ? styles.bump : undefined}>
          <CartIcon />
        </span>
        {count > 0 && <span className={styles.count}>{count > 99 ? "99+" : count}</span>}
      </button>

      <dialog
        ref={ref}
        className={styles.drawer}
        aria-labelledby="cart-title"
        onClose={close}
        onClick={(e) => e.target === e.currentTarget && close()}
      >
        <div className={styles.panel}>
          <div className={styles.head}>
            <h2 id="cart-title" className={styles.title}>
              Your cart <span className={styles.titleCount}>{count}</span>
            </h2>
            <button type="button" className={styles.close} onClick={close} aria-label="Close cart">
              ×
            </button>
          </div>

          {lines.length === 0 ? (
            <div className={styles.empty}>
              <CartIcon size={32} />
              <p>Your cart is empty.</p>
              <button type="button" className={styles.secondary} onClick={close}>
                Keep shopping
              </button>
            </div>
          ) : (
            <>
              <ul className={styles.lines}>
                {lines.map((l) => (
                  <li key={l.id} className={styles.line}>
                    <span className={styles.thumb}>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      {l.image && <img src={l.image} alt="" />}
                    </span>
                    <div className={styles.lineText}>
                      <p className={styles.lineName}>{l.name}</p>
                      <p className={styles.linePrice}>{formatPrice(l.priceCents)} each</p>
                      <div className={styles.lineControls}>
                        <div className={styles.stepper} role="group" aria-label={`Quantity of ${l.name}`}>
                          <button type="button" onClick={() => setQty(l.id, l.qty - 1)} aria-label="One fewer">
                            −
                          </button>
                          <span aria-live="polite">{l.qty}</span>
                          <button type="button" onClick={() => setQty(l.id, l.qty + 1)} aria-label="One more">
                            +
                          </button>
                        </div>
                        <button type="button" className={styles.remove} onClick={() => removeLine(l.id)}>
                          Remove
                        </button>
                      </div>
                    </div>
                    <span className={styles.lineTotal}>{formatPrice(l.priceCents * l.qty)}</span>
                  </li>
                ))}
              </ul>

              <div className={styles.foot}>
                <div className={styles.subtotal}>
                  <span>Subtotal</span>
                  <span>{formatPrice(subtotalCents)}</span>
                </div>
                <p className={styles.note}>Shipping and tax are worked out at checkout.</p>
                <button type="button" className={styles.checkout} onClick={() => setCheckoutNote(true)}>
                  Checkout
                </button>
                {checkoutNote && (
                  <p className={styles.checkoutNote} role="status">
                    Online checkout isn&apos;t open yet. To order,{" "}
                    <Link href="/contact" onClick={close}>
                      get in touch
                    </Link>{" "}
                    and tell us what you&apos;d like.
                  </p>
                )}
                <button type="button" className={styles.secondary} onClick={close}>
                  Keep shopping
                </button>
              </div>
            </>
          )}
        </div>
      </dialog>
    </>
  );
}
