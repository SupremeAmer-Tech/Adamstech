"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { playDrop, playRush } from "@/lib/sound";

// Things that appear on the page after something happens: a form result, a new message, a new unread count.
const EVENTS = ".form-ok, .form-error, .bubble, .bell-count";
// Things that make a drop when pressed.
const PRESSED = ".theme-toggle, .faq summary, .bottom-nav a";
// Pages opening fill the screen with new elements at once. Anything this soon after is not a new event.
const SETTLE_MS = 700;

/**
 * Plays the water sounds. It listens to the page as a whole, so no component needs to know about sound.
 * Elements opt in to the rushing water with data-sound="rush".
 */
export function SoundEffects() {
  const pathname = usePathname();
  const openedAt = useRef(0);

  // Remember when a page opened, so its first elements do not each make a sound.
  useEffect(() => {
    openedAt.current = performance.now();
  }, [pathname]);

  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      const target = event.target;
      if (!(target instanceof Element)) return;
      if (target.closest(".sound-toggle")) return;
      if (target.closest(PRESSED)) {
        playDrop(1.1);
        return;
      }
      const button = target.closest(".btn");
      if (!button) return;
      const disabled = button instanceof HTMLButtonElement && button.disabled;
      // A submit button is silent when pressed. The result of the form makes the sound.
      const submits = button instanceof HTMLButtonElement && button.type === "submit";
      if (!disabled && !submits) playDrop(0.95);
    };
    document.addEventListener("click", onClick);

    const changes = new MutationObserver((records) => {
      if (performance.now() - openedAt.current < SETTLE_MS) return;

      const found: Element[] = [];
      for (const record of records) {
        for (const node of Array.from(record.addedNodes)) {
          if (!(node instanceof Element)) continue;
          if (node.matches(EVENTS)) found.push(node);
          node.querySelectorAll(EVENTS).forEach((inner) => found.push(inner));
        }
      }
      // Several at once means a list was drawn, not that something just happened.
      if (found.length === 0 || found.length > 2) return;

      const first = found[0];
      if (!first) return;
      if (first.classList.contains("form-ok")) {
        playDrop(1.25);
        window.setTimeout(() => playDrop(1.6, false), 140);
      } else if (first.classList.contains("form-error")) {
        playDrop(0.65, false);
      } else if (first.classList.contains("bell-count")) {
        playDrop(1.35);
      } else if (first.classList.contains("bubble-mine")) {
        playDrop(0.85, false);
      } else {
        playDrop(1.15);
      }
    });
    changes.observe(document.body, { childList: true, subtree: true });

    return () => {
      document.removeEventListener("click", onClick);
      changes.disconnect();
    };
  }, []);

  // Rushing water, once, when a marked drawing scrolls into view.
  useEffect(() => {
    if (typeof IntersectionObserver === "undefined") return;

    const seen = new WeakSet<Element>();
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting || seen.has(entry.target)) continue;
          seen.add(entry.target);
          observer.unobserve(entry.target);
          const element = entry.target as HTMLElement;
          const seconds = Number(element.dataset.soundLength) || 2.4;
          const delay = Number(element.dataset.soundDelay) || 0;
          playRush(seconds, 1, delay);
        }
      },
      { threshold: 0.35 },
    );

    const watch = () => document.querySelectorAll('[data-sound="rush"]').forEach((element) => {
      if (!seen.has(element)) observer.observe(element);
    });
    watch();

    let frame = 0;
    const main = document.querySelector("main");
    const changes = new MutationObserver(() => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(watch);
    });
    if (main) changes.observe(main, { childList: true, subtree: true });

    return () => {
      cancelAnimationFrame(frame);
      changes.disconnect();
      observer.disconnect();
    };
  }, [pathname]);

  return null;
}
