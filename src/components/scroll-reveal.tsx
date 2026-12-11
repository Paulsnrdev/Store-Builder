"use client";

import { useEffect } from "react";

const STAGGER_MS = 70;
const MAX_STAGGER_STEPS = 5;
const UNREVEALED = `:not([data-reveal="shown"], [data-reveal="in"])`;
const TARGETS = `.reveal${UNREVEALED}, .reveal-children > ${UNREVEALED}`;

/**
 * Fades `.reveal` elements, and each child of `.reveal-children`, in as they
 * scroll into view.
 *
 * Content is only hidden once this has run (via `data-reveal` on <html>), so
 * pages stay fully visible without JavaScript or with reduced motion. State is
 * kept in data attributes rather than classes because React rewrites
 * `className` on re-render but leaves attributes it doesn't own alone.
 */
export function ScrollReveal() {
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const io = new IntersectionObserver(
      (entries) => {
        const entering = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top || a.boundingClientRect.left - b.boundingClientRect.left);

        // Elements that enter together (a row of cards) arrive one after another.
        entering.forEach((entry, i) => {
          const el = entry.target as HTMLElement;
          if (!el.style.getPropertyValue("--reveal-delay")) {
            el.style.setProperty("--reveal-delay", `${Math.min(i, MAX_STAGGER_STEPS) * STAGGER_MS}ms`);
          }
          el.dataset.reveal = "in";
          io.unobserve(el);
        });
      },
      { rootMargin: "0px 0px -8% 0px" }
    );

    function scan() {
      const fold = window.innerHeight;
      // Pending elements are included so a remount re-observes them; observing twice is a no-op.
      document.querySelectorAll<HTMLElement>(TARGETS).forEach((el) => {
        // Anything already on screen stays put; animating it would look like a flicker.
        if (!document.documentElement.dataset.reveal && el.getBoundingClientRect().top < fold) {
          el.dataset.reveal = "shown";
        } else {
          if (el.dataset.reveal !== "pending") el.dataset.reveal = "pending";
          io.observe(el);
        }
      });
    }

    scan();
    document.documentElement.dataset.reveal = "ready";

    // Client-side navigation and filtered lists mount new elements to reveal.
    let frame = 0;
    const mo = new MutationObserver(() => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(scan);
    });
    mo.observe(document.body, { childList: true, subtree: true });

    return () => {
      cancelAnimationFrame(frame);
      mo.disconnect();
      io.disconnect();
      delete document.documentElement.dataset.reveal;
    };
  }, []);

  return null;
}
