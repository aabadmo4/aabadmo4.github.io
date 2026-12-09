/** Los posts reales del repositorio son válidos: un error en un .md se detecta antes de publicar. */

import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { test } from "node:test";
import { injectPosts, parsePost, readPosts } from "../scripts/lib/posts.mjs";
import { injectProjects, injectRepos, parseProject, readProjects, readRepos } from "../scripts/lib/projects.mjs";

const POSTS_DIR = fileURLToPath(new URL("../posts/", import.meta.url));
const PROJECTS_DIR = fileURLToPath(new URL("../projects/", import.meta.url));

test("todos los posts de posts/ son válidos", async () => {
  const posts = await readPosts(POSTS_DIR);
  assert.ok(posts.length > 0, "no hay ningún post publicado");
});

test("la plantilla es un post válido (si alguien la copia, funciona)", async () => {
  const source = await readFile(`${POSTS_DIR}_plantilla.md`, "utf8");
  assert.doesNotThrow(() => parsePost("2026-01-01-plantilla.md", source.replace("https://…", "https://example.com")));
});

test("index.html tiene las marcas y recibe un artículo por post", async () => {
  const html = await readFile(new URL("../site/index.html", import.meta.url), "utf8");
  const posts = await readPosts(POSTS_DIR);
  const built = injectPosts(html, posts);
  assert.equal(built.match(/<article class="post"/g).length, posts.length);
});

test("todos los proyectos de projects/ son válidos", async () => {
  const projects = await readProjects(PROJECTS_DIR);
  assert.ok(projects.length > 0, "no hay ningún proyecto");
});

test("la plantilla de proyectos es válida (si alguien la copia, funciona)", async () => {
  const source = await readFile(`${PROJECTS_DIR}_plantilla.md`, "utf8");
  const project = parseProject("plantilla.md", source.replace('url: "https://…"', 'url: "https://example.com"'));
  assert.ok(project.title);
});

test("index.html está al día: «npm run build» no cambiaría nada", async () => {
  const html = await readFile(new URL("../site/index.html", import.meta.url), "utf8");
  const withProjects = injectProjects(html, await readProjects(PROJECTS_DIR));
  const built = injectPosts(injectRepos(withProjects, await readRepos(PROJECTS_DIR)), await readPosts(POSTS_DIR));
  assert.equal(built, html, "index.html no coincide con projects/ y posts/: ejecuta «npm run build»");
});

test("projects/repositorios.yml es válido y no está vacío", async () => {
  assert.ok((await readRepos(PROJECTS_DIR)).length > 0);
});
