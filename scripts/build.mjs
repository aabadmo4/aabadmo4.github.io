/**
 * Genera las secciones «Proyectos» (con «Más repositorios») y «Publicaciones» de site/index.html desde archivos Markdown.
 *
 * También versiona las hojas de estilo (?v=…) para que el navegador no use copias antiguas.
 *
 *   npm run build     actualiza site/index.html y site/sitemap.xml
 *
 * Todo site/ se publica tal cual; projects/, posts/ y scripts/ no salen del repositorio.
 * Cada proyecto es projects/<nombre>.md y cada post posts/AAAA-MM-DD-<nombre>.md, con cabecera YAML
 * (ver las _plantilla.md). Los archivos que empiezan por «_» y los posts con `borrador: true` no se publican.
 */

import { readFile, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { injectPosts, readPosts, touchSitemap } from "./lib/posts.mjs";
import { injectProjects, injectRepos, latestPressDate, readProjects, readRepos } from "./lib/projects.mjs";
import { versionStyles } from "./lib/shared.mjs";

const ROOT = resolve(fileURLToPath(import.meta.url), "../..");
const INDEX = join(ROOT, "site", "index.html");
const SITEMAP = join(ROOT, "site", "sitemap.xml");

async function main() {
  const [posts, projects, repos] = await Promise.all([
    readPosts(join(ROOT, "posts")),
    readProjects(join(ROOT, "projects")),
    readRepos(join(ROOT, "projects")),
  ]);

  const html = injectPosts(injectRepos(injectProjects(await readFile(INDEX, "utf8"), projects), repos), posts);
  await writeFile(INDEX, await versionStyles(html, (path) => readFile(join(ROOT, "site", path))));

  const latest = [posts[0]?.date, latestPressDate(projects)].filter(Boolean).sort().at(-1);
  if (latest) await writeFile(SITEMAP, touchSitemap(await readFile(SITEMAP, "utf8"), latest));

  console.log(`Proyectos: ${projects.length} · Repositorios: ${repos.length} · Publicaciones: ${posts.length} → site/index.html`);
}

main().catch((error) => {
  console.error(`✖ ${error.message}`);
  process.exit(1);
});
