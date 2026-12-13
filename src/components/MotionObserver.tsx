"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

type MotionWindow = Window & { __motionReady?: boolean };

const MAX_STAGGER = 8;

/**
 * Reveals elements marked with data-reveal as they scroll into view.
 * The page works without this: the hidden starting state in motion.css only applies
 * once the page script has run, and it is lifted again if this component never starts.
 */
export function MotionObserver() {
  const pathname = usePathname();

  useEffect(() => {
    const root = document.documentElement;
    (window as MotionWindow).__motionReady = true;
    root.removeAttribute("data-motion");

    const show = (element: Element) => element.classList.add("is-in");

    if (typeof IntersectionObserver === "undefined") {
      document.querySelectorAll("[data-reveal]").forEach(show);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          show(entry.target);
          observer.unobserve(entry.target);
        }
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.12 },
    );

    const watch = () => {
      document.querySelectorAll<HTMLElement>("[data-reveal]:not(.is-in)").forEach((element) => {
        Array.from(element.children).forEach((child, index) => {
          (child as HTMLElement).style.setProperty("--i", String(Math.min(index, MAX_STAGGER)));
        });
        observer.observe(element);
      });
    };

    watch();

    // Content that streams in after the first paint is picked up here.
    let frame = 0;
    const mutations = new MutationObserver(() => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(watch);
    });
    const main = document.querySelector("main");
    if (main) mutations.observe(main, { childList: true, subtree: true });

    return () => {
      cancelAnimationFrame(frame);
      mutations.disconnect();
      observer.disconnect();
    };
  }, [pathname]);

  return null;
}
