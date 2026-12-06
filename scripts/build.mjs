/**
 * Genera la sección «Publicaciones» de index.html a partir de posts/*.md.
 *
 *   npm run build              actualiza index.html y sitemap.xml en el sitio
 *   npm run build:site         además copia la web publicable a _site/ (lo usa GitHub Actions)
 *
 * Cada post es un .md con cabecera YAML (ver posts/_plantilla.md). Los archivos que
 * empiezan por «_» y los que llevan `borrador: true` no se publican.
 */

import { cp, mkdir, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import matter from "gray-matter";
import { marked } from "marked";

const ROOT = resolve(fileURLToPath(import.meta.url), "../..");
const POSTS_DIR = join(ROOT, "posts");
const INDEX = join(ROOT, "index.html");
const SITEMAP = join(ROOT, "sitemap.xml");
const START = /( *)<!-- posts:start[^>]*-->\n/;
const END = /\n *<!-- posts:end -->/;

/** Lo que se publica en GitHub Pages; el resto del repo (posts, scripts…) no sale. */
const PUBLIC_FILES = ["index.html", "404.html", "robots.txt", "sitemap.xml", "llms.txt", "assets"];
const PUBLIC_PATTERN = /^google[0-9a-f]+\.html$/;

const escapeHtml = (text) =>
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

function toIsoDate(value, file) {
  const date = value instanceof Date ? value : new Date(String(value));
  if (Number.isNaN(date.getTime())) throw new Error(`${file}: «fecha» no es válida (usa AAAA-MM-DD)`);
  return date.toISOString().slice(0, 10);
}

function parsePost(file, source) {
  const { data, content } = matter(source);
  for (const field of ["titulo", "fecha", "resumen"]) {
    if (!data[field]) throw new Error(`${file}: falta «${field}» en la cabecera`);
  }
  const slug = file.replace(/\.md$/, "").replace(/^\d{4}-\d{2}-\d{2}-/, "");
  return {
    file,
    slug,
    title: data.titulo,
    date: toIsoDate(data.fecha, file),
    platform: data.plataforma ?? "LinkedIn",
    url: data.enlace,
    summary: data.resumen,
    tags: data.etiquetas ?? [],
    draft: data.borrador === true,
    body: content.trim(),
  };
}

async function readPosts() {
  const files = (await readdir(POSTS_DIR)).filter((f) => f.endsWith(".md") && !f.startsWith("_"));
  const posts = await Promise.all(
    files.map(async (file) => parsePost(file, await readFile(join(POSTS_DIR, file), "utf8"))),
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

function renderPost(post) {
  const id = `h-post-${post.slug}`;
  const lines = [
    `<article class="post" aria-labelledby="${id}">`,
    `  <p class="pm"><time datetime="${post.date}">${displayDate(post.date)}</time><span>${escapeHtml(post.platform)}</span></p>`,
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
    const label = `leer en ${escapeHtml(post.platform)} ↗`;
    lines.push(`    <div class="links"><a href="${escapeHtml(post.url)}">${label}</a></div>`);
  }
  if (post.tags.length) {
    const items = post.tags.map((tag) => `<li>#${escapeHtml(String(tag).replace(/^#/, ""))}</li>`).join("");
    lines.push(`    <ul class="tags" aria-label="Etiquetas">${items}</ul>`);
  }
  lines.push(`  </div>`, `</article>`);
  return lines.join("\n");
}

function injectPosts(html, posts) {
  const start = html.match(START);
  const end = html.match(END);
  if (!start || !end) throw new Error("index.html: no encuentro las marcas <!-- posts:start --> / <!-- posts:end -->");
  const pad = start[1].length;
  const body = posts.map((post) => indent(renderPost(post), pad)).join("\n\n");
  return html.slice(0, start.index + start[0].length) + body + html.slice(end.index);
}

/** Si el post más reciente es posterior al <lastmod> de la portada, lo actualiza. */
function touchSitemap(xml, latestDate) {
  return xml.replace(
    /(<loc>https:\/\/aabadmo4\.github\.io\/<\/loc><lastmod>)(\d{4}-\d{2}-\d{2})(<\/lastmod>)/,
    (match, open, current, close) => (latestDate > current ? open + latestDate + close : match),
  );
}

/* ---------- salida ---------- */

async function copySite(outDir) {
  await rm(outDir, { recursive: true, force: true });
  await mkdir(outDir, { recursive: true });
  const extra = (await readdir(ROOT)).filter((f) => PUBLIC_PATTERN.test(f));
  for (const entry of [...PUBLIC_FILES, ...extra]) {
    await cp(join(ROOT, entry), join(outDir, entry), { recursive: true });
  }
}

async function main() {
  const posts = await readPosts();
  await writeFile(INDEX, injectPosts(await readFile(INDEX, "utf8"), posts));
  if (posts.length) await writeFile(SITEMAP, touchSitemap(await readFile(SITEMAP, "utf8"), posts[0].date));
  console.log(`Publicaciones: ${posts.length} post(s) → index.html`);

  const outFlag = process.argv.indexOf("--out");
  if (outFlag !== -1) {
    const outDir = resolve(ROOT, process.argv[outFlag + 1] ?? "_site");
    await copySite(outDir);
    console.log(`Web lista para publicar en ${outDir}`);
  }
}

main().catch((error) => {
  console.error(`✖ ${error.message}`);
  process.exit(1);
});
