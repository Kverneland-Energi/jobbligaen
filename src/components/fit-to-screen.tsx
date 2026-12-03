"use client";

import { useEffect } from "react";

/** Phones: portrait, or held sideways (also when mirrored to a TV). */
const PHONE_QUERY = "(max-width: 640px), (orientation: landscape) and (max-height: 600px)";

/**
 * On a phone, scales the page (via the root font size, which every rem-based size follows) so the
 * whole standings table fits on one screen without scrolling. Also adds `fit-mode` to <html>, which
 * switches on the compact one-line layout in globals.css. Does nothing on larger screens.
 */
export function FitToScreen() {
  useEffect(() => {
    const html = document.documentElement;
    const media = window.matchMedia(PHONE_QUERY);
    let frame = 0;

    const chipsOverflow = () =>
      Array.from(document.querySelectorAll<HTMLElement>(".lb-chips")).some((c) => c.scrollWidth > c.clientWidth + 1);

    const fits = () =>
      html.scrollHeight <= window.innerHeight && html.scrollWidth <= window.innerWidth && !chipsOverflow();

    const fit = () => {
      if (!media.matches) {
        html.classList.remove("fit-mode");
        html.style.fontSize = "";
        return;
      }
      html.classList.add("fit-mode");
      let lo = 6;
      let hi = 26;
      for (let i = 0; i < 14; i++) {
        const mid = (lo + hi) / 2;
        html.style.fontSize = `${mid}px`;
        if (fits()) lo = mid;
        else hi = mid;
      }
      html.style.fontSize = `${lo}px`;
    };

    const schedule = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(fit);
    };

    fit();
    window.addEventListener("resize", schedule);
    media.addEventListener("change", schedule);
    // Re-fit when the standings change (the page refreshes itself).
    const main = document.querySelector("main");
    const observer = new MutationObserver(schedule);
    if (main) observer.observe(main, { childList: true, subtree: true, characterData: true });
    document.fonts?.ready.then(schedule);

    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", schedule);
      media.removeEventListener("change", schedule);
      observer.disconnect();
      html.classList.remove("fit-mode");
      html.style.fontSize = "";
    };
  }, []);
  return null;
}
