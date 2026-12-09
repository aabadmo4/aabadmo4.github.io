/**
 * Lógica de las publicaciones: leer y validar posts/*.md y generar su HTML. No escribe nada.
 * scripts/build.mjs la usa para escribir los archivos y tests/posts.test.mjs para probarla.
 */

import { readFile, readdir } from "node:fs/promises";
import { join } from "node:path";
import matter from "gray-matter";
import { marked } from "marked";
import {
  FRONT_MATTER,
  SLUG,
  displayDate,
  escapeHtml,
  indent,
  injectBetween,
  toIsoDate,
  toList,
  toUrl,
} from "./shared.mjs";

export { escapeHtml, toIsoDate };

/* ---------- lectura y validación ---------- */

export function parsePost(file, source) {
  const { data, content } = matter(source, FRONT_MATTER);
  for (const field of ["titulo", "fecha", "resumen"]) {
    if (!data[field]) throw new Error(`${file}: falta «${field}» en la cabecera`);
  }
  const slug = file.replace(/\.md$/, "").replace(/^\d{4}-\d{2}-\d{2}-/, "");
  if (!SLUG.test(slug)) {
    throw new Error(`${file}: el nombre del archivo solo puede llevar minúsculas, números y guiones (AAAA-MM-DD-nombre-corto.md)`);
  }
  return {
    file,
    slug,
    title: data.titulo,
    date: toIsoDate(data.fecha, file),
    platform: data.plataforma || undefined,
    url: toUrl(data.enlace, file, "enlace"),
    summary: data.resumen,
    tags: toList(data.etiquetas),
    draft: data.borrador === true,
    body: content.trim(),
  };
}

/** Lee y valida los posts de una carpeta; devuelve los publicables, del más reciente al más antiguo. */
export async function readPosts(dir) {
  const files = (await readdir(dir)).filter((f) => f.endsWith(".md") && !f.startsWith("_"));
  const posts = await Promise.all(
    files.map(async (file) => parsePost(file, await readFile(join(dir, file), "utf8"))),
  );

  const slugs = new Set();
  for (const { slug, file } of posts) {
    if (slugs.has(slug)) throw new Error(`${file}: ya hay otro post con el nombre «${slug}»`);
    slugs.add(slug);
  }
  return posts.filter((post) => !post.draft).sort((a, b) => b.date.localeCompare(a.date));
}

/* ---------- HTML ---------- */

export function renderPost(post) {
  const id = `h-post-${post.slug}`;
  const platformTag = post.platform ? `<span>${escapeHtml(post.platform)}</span>` : "";
  const lines = [
    `<article class="post" aria-labelledby="${id}">`,
    `  <p class="pm"><time datetime="${post.date}">${displayDate(post.date)}</time>${platformTag}</p>`,
    `  <div>`,
    `    <h3 id="${id}">${escapeHtml(post.title)}</h3>`,
    `    <p class="res">${escapeHtml(post.summary)}</p>`,
  ];
  if (post.body) {
    lines.push(
      `    <details>`,
      `      <summary>Leer el texto completo</summary>`,
      `      <div class="txt">`,
      indent(marked.parse(post.body), 8),
      `      </div>`,
      `    </details>`,
    );
  }
  if (post.url) {
    const label = post.platform ? `leer en ${escapeHtml(post.platform)} ↗` : "leer el original ↗";
    lines.push(`    <div class="links"><a href="${escapeHtml(post.url)}">${label}</a></div>`);
  }
  if (post.tags.length) {
    const items = post.tags.map((tag) => `<li>#${escapeHtml(String(tag).replace(/^#/, ""))}</li>`).join("");
    lines.push(`    <ul class="tags" aria-label="Etiquetas">${items}</ul>`);
  }
  lines.push(`  </div>`, `</article>`);
  return lines.join("\n");
}

export function injectPosts(html, posts) {
  return injectBetween(html, "posts", (pad) => posts.map((post) => indent(renderPost(post), pad)).join("\n\n"));
}

/** Si el post más reciente es posterior al <lastmod> de la portada, lo actualiza. */
export function touchSitemap(xml, latestDate) {
  return xml.replace(
    /(<loc>https:\/\/aabadmo4\.github\.io\/<\/loc><lastmod>)(\d{4}-\d{2}-\d{2})(<\/lastmod>)/,
    (match, open, current, close) => (latestDate > current ? open + latestDate + close : match),
  );
}
