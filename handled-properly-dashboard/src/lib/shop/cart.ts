"use client";

import { useSyncExternalStore } from "react";

// The visitor's cart: a small external store kept in localStorage, so it
// survives reloads and is shared by the navbar's cart icon, the cart drawer
// (CartButton.tsx) and every "Add to cart" button. The server never sees it
// (server snapshot = empty), so the cart icon only appears after hydration,
// once something is in the cart.
//
// Lines keep a copy of the name, price and photo from when the item was
// added, for showing the cart. They're not to be trusted: when checkout is
// built, it must re-read every price (and whether the item is still for
// sale) on the server.

export type CartLine = { id: string; name: string; priceCents: number; image: string | null; qty: number };
type CartState = {
  lines: CartLine[];
  /** Bumps on every add, for the navbar's "just added" cue. */
  added: number;
  /** The cart drawer, so an item's modal can open it. */
  open: boolean;
};

const KEY = "hp-shop-cart";
const MAX_QTY = 99;
const MAX_LINES = 100;
const EMPTY: CartState = { lines: [], added: 0, open: false };
let state: CartState = EMPTY;
let loaded = false;
const listeners = new Set<() => void>();

const emit = () => listeners.forEach((l) => l());

/** A stored line, if it still has the right shape (storage can hold
 *  anything: an older format, or a hand edit). */
function asLine(v: unknown): CartLine | null {
  if (!v || typeof v !== "object") return null;
  const o = v as Record<string, unknown>;
  if (typeof o.id !== "string" || typeof o.name !== "string") return null;
  if (typeof o.priceCents !== "number" || !Number.isInteger(o.priceCents) || o.priceCents < 0) return null;
  if (typeof o.qty !== "number" || !Number.isInteger(o.qty) || o.qty < 1) return null;
  const image = typeof o.image === "string" ? o.image : null;
  return { id: o.id, name: o.name, priceCents: o.priceCents, image, qty: Math.min(MAX_QTY, o.qty) };
}

function read(): CartLine[] {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    if (!Array.isArray(parsed)) return [];
    return parsed
      .map(asLine)
      .filter((l): l is CartLine => l !== null)
      .slice(0, MAX_LINES);
  } catch {
    return [];
  }
}

function load() {
  if (loaded || typeof window === "undefined") return;
  loaded = true;
  state = { lines: read(), added: 0, open: false };
  // Another tab changed the cart.
  window.addEventListener("storage", (e) => {
    if (e.key !== KEY) return;
    state = { ...state, lines: read() };
    emit();
  });
}

function set(lines: CartLine[], added = state.added) {
  state = { ...state, lines, added };
  try {
    localStorage.setItem(KEY, JSON.stringify(lines));
  } catch {
    // Private mode or full storage: the cart still works for this visit.
  }
  emit();
}

function subscribe(l: () => void) {
  load();
  listeners.add(l);
  return () => listeners.delete(l);
}

const snapshot = () => {
  load();
  return state;
};
const serverSnapshot = () => EMPTY;

export function addToCart(item: Omit<CartLine, "qty">, qty = 1) {
  load();
  const found = state.lines.find((l) => l.id === item.id);
  const lines = found
    ? state.lines.map((l) => (l.id === item.id ? { ...l, ...item, qty: Math.min(MAX_QTY, l.qty + qty) } : l))
    : [...state.lines, { ...item, qty: Math.min(MAX_QTY, qty) }].slice(0, MAX_LINES);
  set(lines, state.added + 1);
}

export function setQty(id: string, qty: number) {
  set(
    qty <= 0
      ? state.lines.filter((l) => l.id !== id)
      : state.lines.map((l) => (l.id === id ? { ...l, qty: Math.min(MAX_QTY, qty) } : l)),
  );
}

export function removeLine(id: string) {
  set(state.lines.filter((l) => l.id !== id));
}

export function openCart() {
  load();
  state = { ...state, open: true };
  emit();
}

export function closeCart() {
  state = { ...state, open: false };
  emit();
}

export function useCart() {
  const s = useSyncExternalStore(subscribe, snapshot, serverSnapshot);
  const count = s.lines.reduce((n, l) => n + l.qty, 0);
  const subtotalCents = s.lines.reduce((n, l) => n + l.qty * l.priceCents, 0);
  return { lines: s.lines, added: s.added, open: s.open, count, subtotalCents };
}
