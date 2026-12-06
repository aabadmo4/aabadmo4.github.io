/**
 * Lógica de las publicaciones: leer y validar posts/*.md y generar su HTML. No escribe nada.
 * scripts/build.mjs la usa para escribir los archivos y tests/posts.test.mjs para probarla.
 */

import { readFile, readdir } from "node:fs/promises";
import { join } from "node:path";
import matter from "gray-matter";
import { JSON_SCHEMA, load } from "js-yaml";
import { marked } from "marked";

/**
 * YAML con el esquema JSON: las fechas llegan como texto. Con el esquema por defecto,
 * «2026-02-30» se convertiría sin avisar en el 2 de marzo.
 */
const FRONT_MATTER = { engines: { yaml: (text) => load(text, { schema: JSON_SCHEMA }) } };

const START = /( *)<!-- posts:start[^>]*-->\n/;
const END = /\n *<!-- posts:end -->/;

export const escapeHtml = (text) =>
  String(text).replace(
    /[&<>"']/g,
    (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char],
  );

const indent = (html, spaces) =>
  html
    .trim()
    .split("\n")
    .map((line) => (line ? " ".repeat(spaces) + line : line))
    .join("\n");

/* ---------- lectura y validación ---------- */

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;
const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

/** Solo admite AAAA-MM-DD: «6/12/2026» se leería como 12 de junio. */
export function toIsoDate(value, file) {
  const iso = value instanceof Date ? value.toISOString().slice(0, 10) : String(value).trim();
  const date = new Date(`${iso}T00:00:00Z`);
  if (!ISO_DATE.test(iso) || Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== iso) {
    throw new Error(`${file}: «fecha» no es válida (usa AAAA-MM-DD)`);
  }
  return iso;
}

/** Acepta `etiquetas: Redes` y `etiquetas: [Redes, IoT]`. */
const toList = (value) => (value == null ? [] : Array.isArray(value) ? value : [value]);

function toUrl(value, file) {
  if (value == null || value === "") return undefined;
  if (!/^https?:\/\/\S+$/.test(String(value))) {
    throw new Error(`${file}: «enlace» tiene que empezar por https://`);
  }
  return String(value);
}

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
    url: toUrl(data.enlace, file),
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

const displayDate = (iso) => iso.split("-").reverse().join(".");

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
  const start = html.match(START);
  const end = html.match(END);
  if (!start || !end) throw new Error("index.html: no encuentro las marcas <!-- posts:start --> / <!-- posts:end -->");
  const pad = start[1].length;
  const body = posts.map((post) => indent(renderPost(post), pad)).join("\n\n");
  return html.slice(0, start.index + start[0].length) + body + html.slice(end.index);
}

/** Si el post más reciente es posterior al <lastmod> de la portada, lo actualiza. */
export function touchSitemap(xml, latestDate) {
  return xml.replace(
    /(<loc>https:\/\/aabadmo4\.github\.io\/<\/loc><lastmod>)(\d{4}-\d{2}-\d{2})(<\/lastmod>)/,
    (match, open, current, close) => (latestDate > current ? open + latestDate + close : match),
  );
}
