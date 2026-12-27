import { useEffect } from "react";

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

const collectParallaxLayers = () => Array.from(document.querySelectorAll("[data-parallax]"), (element) => ({
  element,
  amount: Number.parseFloat(element.dataset.parallax) || 0,
}));

export function usePremiumMotion(path, ready) {
  useEffect(() => {
    if (!ready) return undefined;

    const root = document.documentElement;
    const reduceQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    let reduceMotion = reduceQuery.matches;
    let frame = 0;
    let disposed = false;

    let parallaxLayers = collectParallaxLayers();
    const progressBar = document.querySelector(".scroll-progress");
    const headers = Array.from(document.querySelectorAll(".home-header, .site-header"));
    const hero = document.querySelector("[data-hero]");
    const signalBand = document.querySelector("[data-signal]");

    let revealObserver;
    let mutationObserver;

    const setupReveals = () => {
      revealObserver?.disconnect();
      mutationObserver?.disconnect();
      revealObserver = undefined;
      mutationObserver = undefined;
      if (reduceMotion || !("IntersectionObserver" in window)) {
        root.classList.remove("motion-ready", "about-motion-ready", "contact-motion-ready");
        return;
      }

      root.classList.add("motion-ready", "about-motion-ready", "contact-motion-ready");
      revealObserver = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add("is-visible");
          revealObserver.unobserve(entry.target);
        });
      }, { threshold: 0.12, rootMargin: "0px 0px -8% 0px" });

      const observeReveals = (node) => {
        if (!(node instanceof Element)) return;
        if (node.matches("[data-reveal]")) revealObserver.observe(node);
        node.querySelectorAll("[data-reveal]").forEach((item) => revealObserver.observe(item));
      };

      document.querySelectorAll("[data-reveal]").forEach((item) => revealObserver.observe(item));
      mutationObserver = new MutationObserver((mutations) => {
        let changed = false;
        mutations.forEach((mutation) => {
          mutation.addedNodes.forEach((node) => {
            if (node instanceof Element) changed = true;
            observeReveals(node);
          });
          if (mutation.removedNodes.length) changed = true;
        });
        if (changed) {
          parallaxLayers = collectParallaxLayers();
          requestUpdate();
        }
      });
      mutationObserver.observe(document.body, { childList: true, subtree: true });
    };

    setupReveals();

    const update = () => {
      frame = 0;
      if (disposed) return;

      const viewportHeight = window.innerHeight;
      const scrollY = window.scrollY || window.pageYOffset || 0;

      const scrollable = document.documentElement.scrollHeight - viewportHeight;
      progressBar?.style.setProperty("--scroll-progress", clamp(scrollable > 0 ? scrollY / scrollable : 0, 0, 1).toFixed(4));

      const scrolled = scrollY > 6;
      headers.forEach((header) => header.classList.toggle("is-scrolled", scrolled));

      if (reduceMotion) return;

      if (hero) {
        const heroHeight = hero.offsetHeight || 1;
        hero.style.setProperty("--hero-progress", clamp(scrollY / heroHeight, 0, 1).toFixed(4));
        hero.style.setProperty("--hero-exit", clamp(scrollY / (heroHeight * 0.98), 0, 1).toFixed(4));
      }

      if (signalBand) {
        const rect = signalBand.getBoundingClientRect();
        const offset = rect.top + rect.height / 2 - viewportHeight / 2;
        signalBand.style.setProperty("--signal-shift", `${(-offset * 0.24).toFixed(1)}px`);
      }

      const density = window.innerWidth < 760 ? 0.45 : 1;
      const updates = [];
      for (const { element, amount } of parallaxLayers) {
        if (!amount) continue;
        const rect = element.getBoundingClientRect();
        if (rect.bottom < -140 || rect.top > viewportHeight + 140) continue;
        const travel = viewportHeight / 2 + rect.height / 2;
        const progress = clamp((viewportHeight / 2 - (rect.top + rect.height / 2)) / travel, -1, 1);
        updates.push([element, `${(progress * amount * density).toFixed(2)}px`]);
      }
      for (const [element, value] of updates) {
        element.style.setProperty("--parallax-y", value);
      }
    };

    function requestUpdate() {
      if (frame || disposed) return;
      frame = window.requestAnimationFrame(update);
    }

    const handleReduceChange = () => {
      reduceMotion = reduceQuery.matches;
      if (reduceMotion) {
        parallaxLayers.forEach(({ element }) => element.style.removeProperty("--parallax-y"));
      }
      setupReveals();
      requestUpdate();
    };

    update();
    window.addEventListener("scroll", requestUpdate, { passive: true });
    window.addEventListener("resize", requestUpdate);
    reduceQuery.addEventListener?.("change", handleReduceChange);

    return () => {
      disposed = true;
      if (frame) window.cancelAnimationFrame(frame);
      window.removeEventListener("scroll", requestUpdate);
      window.removeEventListener("resize", requestUpdate);
      reduceQuery.removeEventListener?.("change", handleReduceChange);
      revealObserver?.disconnect();
      mutationObserver?.disconnect();
      root.classList.remove("motion-ready", "about-motion-ready", "contact-motion-ready");
      parallaxLayers.forEach(({ element }) => element.style.removeProperty("--parallax-y"));
      headers.forEach((header) => header.classList.remove("is-scrolled"));
      progressBar?.style.removeProperty("--scroll-progress");
      hero?.style.removeProperty("--hero-progress");
      hero?.style.removeProperty("--hero-exit");
      signalBand?.style.removeProperty("--signal-shift");
    };
  }, [path, ready]);
}
