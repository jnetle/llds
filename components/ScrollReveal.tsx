'use client';

import { usePathname } from 'next/navigation';
import { useEffect } from 'react';

// Every block of every page section fades in as it scrolls into view, with no per-page markup. Each child of a
// `<section>`/`<article>` that starts fully below the fold gets `.reveal` (globals.css) and is shown once its top crosses
// 90% of the viewport. Content already on screen is never hidden, so there is no flash and nothing to wait for.
// Opt a subtree out with `data-no-reveal` (scroll-scrubbed stages, fixed overlays, the inquiry form). Blocks using the
// `.reveal` class are skipped automatically; a `useReveal` with inline styles is not detected and needs `data-no-reveal`.
const CANDIDATES = 'main section > *, main article > *';
const SKIP = '.reveal, [data-no-reveal]';

export function ScrollReveal() {
  const pathname = usePathname();

  useEffect(() => {
    const vh = window.innerHeight;
    // Blocks marked by an earlier run that are still hidden (React re-runs effects in dev; layouts survive navigation).
    let pending = [...document.querySelectorAll<HTMLElement>('[data-auto-reveal]:not(.is-in)')];

    for (const el of document.querySelectorAll<HTMLElement>(CANDIDATES)) {
      // Document order visits parents first, so `closest` also skips children of a block already marked here.
      if (el.closest(SKIP) || el.querySelector(SKIP)) continue;
      if (el.getBoundingClientRect().top < vh) continue;
      el.classList.add('reveal');
      el.dataset.autoReveal = '';
      pending.push(el);
    }

    // A rect check on scroll, not an IntersectionObserver: a jump past an element (scroll restoration, an anchor link)
    // never intersects it, and IO would leave it at opacity 0. Anything at or above the line is shown.
    let raf: number | null = null;
    const check = () => {
      raf = null;
      const line = window.innerHeight * 0.9;
      const shown = pending.filter(el => el.getBoundingClientRect().top < line);
      // Stagger only the blocks that arrive together, so one scrolling in alone never waits.
      shown.forEach((el, i) => {
        el.style.setProperty('--reveal-delay', `${Math.min(i, 3) * 0.1}s`);
        el.classList.add('is-in');
      });
      pending = pending.filter(el => !shown.includes(el));
      if (!pending.length) window.removeEventListener('scroll', onScroll);
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(check);
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    onScroll();
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      if (raf) cancelAnimationFrame(raf);
    };
  }, [pathname]);

  return null;
}
