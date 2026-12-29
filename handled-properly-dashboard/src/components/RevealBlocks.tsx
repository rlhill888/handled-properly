"use client";

import { useEffect, useRef } from "react";
import { registerReveal } from "./ScrollReveal";

// "Fade in on scroll" for blocks placed directly on a Puck page or post.
//
// Rendered once inside the page's <main> (the root render in
// lib/puck/config.tsx and post-config.tsx), never in the editor. It finds
// the blocks next to it that frame() marked with data-pk-reveal (those
// with the setting on) and hands them to the same scroll engine as
// ScrollReveal, so they move exactly like /about's sections and the
// homepage. Blocks inside a Section, Grid, Row, Two columns or Card aren't
// touched: they move with their container.
//
// The hidden starting state is plain CSS (root.module.css), so it applies
// from the first paint and nothing flashes before this script runs.
export default function RevealBlocks() {
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const main = ref.current?.parentElement;
    if (!main) return;
    const cleanups = [...main.querySelectorAll<HTMLElement>(":scope > [data-pk-reveal]")].map(registerReveal);
    return () => cleanups.forEach((cleanup) => cleanup());
  }, []);

  return <span ref={ref} hidden />;
}
