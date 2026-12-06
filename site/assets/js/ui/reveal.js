/** Hace que los bloques de código entren línea a línea al hacerse visibles. */

const REVEAL_SELECTOR = ".rev";
const LINE_SELECTOR = ".ln";
const VISIBLE_CLASS = "in";
const VISIBLE_RATIO = 0.3;

/** Numera las líneas de cada bloque (--i) para escalonar la animación desde CSS. */
function indexLines(block) {
  block.querySelectorAll(LINE_SELECTOR).forEach((line, index) => {
    line.style.setProperty("--i", index);
  });
}

const show = (block) => block.classList.add(VISIBLE_CLASS);

export function initReveal(root = document) {
  const blocks = root.querySelectorAll(REVEAL_SELECTOR);
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;

  if (reduceMotion || !("IntersectionObserver" in window)) {
    blocks.forEach(show);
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
    { threshold: VISIBLE_RATIO },
  );

  blocks.forEach((block) => {
    indexLines(block);
    observer.observe(block);
  });
}
