/** Hace que los bloques de código entren línea a línea al hacerse visibles. */

const REVEAL_SELECTOR = ".rev";
const VISIBLE_CLASS = "in";
const VISIBLE_RATIO = 0.3;

export function initReveal() {
  const targets = document.querySelectorAll(REVEAL_SELECTOR);
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;

  if (reduceMotion || !("IntersectionObserver" in window)) {
    targets.forEach((el) => el.classList.add(VISIBLE_CLASS));
    return;
  }

  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.classList.add(VISIBLE_CLASS);
        observer.unobserve(entry.target);
      }
    },
    { threshold: VISIBLE_RATIO },
  );
  targets.forEach((el) => observer.observe(el));
}
