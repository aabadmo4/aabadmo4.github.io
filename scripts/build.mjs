/**
 * Genera la sección «Publicaciones» de site/index.html a partir de posts/*.md.
 *
 *   npm run build     actualiza site/index.html y site/sitemap.xml
 *
 * Todo site/ se publica tal cual; posts/ y scripts/ no salen del repositorio.
 * Cada post es un .md con cabecera YAML (ver posts/_plantilla.md). Los archivos que
 * empiezan por «_» y los que llevan `borrador: true` no se publican.
 */

import { readFile, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { injectPosts, readPosts, touchSitemap } from "./lib/posts.mjs";

const ROOT = resolve(fileURLToPath(import.meta.url), "../..");
const POSTS_DIR = join(ROOT, "posts");
const INDEX = join(ROOT, "site", "index.html");
const SITEMAP = join(ROOT, "site", "sitemap.xml");

async function main() {
  const posts = await readPosts(POSTS_DIR);
  await writeFile(INDEX, injectPosts(await readFile(INDEX, "utf8"), posts));
  if (posts.length) await writeFile(SITEMAP, touchSitemap(await readFile(SITEMAP, "utf8"), posts[0].date));
  console.log(`Publicaciones: ${posts.length} post(s) → site/index.html`);
}

main().catch((error) => {
  console.error(`✖ ${error.message}`);
  process.exit(1);
});
