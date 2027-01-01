/** Integridad de site/: lo que la web enlaza existe y el HTML mantiene las buenas prácticas. */

import assert from "node:assert/strict";
import { readFile, readdir, stat } from "node:fs/promises";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, test } from "node:test";
import { versionStyles } from "../scripts/lib/shared.mjs";

const SITE = fileURLToPath(new URL("../site/", import.meta.url));
const read = (path) => readFile(join(SITE, path), "utf8");
const exists = (path) => stat(path).then(() => true, () => false);

async function filesIn(dir, ext) {
  const entries = await readdir(dir, { withFileTypes: true, recursive: true });
  return entries.filter((e) => e.isFile() && e.name.endsWith(ext)).map((e) => join(e.parentPath, e.name));
}

/** Rutas locales a las que apunta un archivo (enlaces externos, anclas y mailto fuera). */
function localRefs(text, fromFile) {
  const refs = [
    ...text.matchAll(/(?:href|src)="([^"]+)"/g),
    ...text.matchAll(/url\(["']?([^"')]+)["']?\)/g),
    ...text.matchAll(/(?:import|from)\s+["'](\.[^"']+)["']/g),
  ].map((m) => m[1]);
  return refs
    .filter((ref) => !/^(?:[a-z]+:|\/\/|#|data:)/i.test(ref))
    .map((ref) => {
      const clean = ref.split(/[?#]/)[0];
      return clean.startsWith("/") ? join(SITE, clean) : join(dirname(fromFile), clean);
    });
}

describe("recursos locales", () => {
  const sources = async () => [
    join(SITE, "index.html"),
    join(SITE, "404.html"),
    ...(await filesIn(join(SITE, "assets/css"), ".css")),
    ...(await filesIn(join(SITE, "assets/js"), ".js")),
  ];

  test("todo lo que enlazan el HTML, el CSS y el JS existe", async () => {
    const missing = [];
    for (const file of await sources()) {
      const text = await readFile(file, "utf8");
      for (const target of localRefs(text, file)) {
        if (!(await exists(target))) missing.push(`${relative(SITE, file)} → ${relative(SITE, target)}`);
      }
    }
    assert.deepEqual(missing, []);
  });

  test("la imagen al compartir existe donde dice og:image", async () => {
    const html = await read("index.html");
    const url = html.match(/property="og:image" content="https:\/\/aabadmo4\.github\.io\/([^"]+)"/)[1];
    assert.ok(await exists(join(SITE, url)), url);
  });

  test("todas las hojas de estilo están enlazadas desde index.html", async () => {
    const html = await read("index.html");
    for (const file of await filesIn(join(SITE, "assets/css"), ".css")) {
      const path = relative(SITE, file).split("\\").join("/");
      assert.ok(html.includes(`href="${path}?v=`), `${path} no se carga`);
    }
  });
});

describe("versionStyles", () => {
  const link = '<link rel="stylesheet" href="a.css">';
  const version = (html, css) => versionStyles(html, async () => css);

  test("la dirección cambia solo si cambia el contenido de la hoja", async () => {
    const one = await version(link, "a{}");
    assert.match(one, /href="a\.css\?v=[0-9a-f]{8}"/);
    assert.equal(await version(one, "a{}"), one);
    assert.notEqual(await version(one, "b{}"), one);
  });
});

describe("HTML de index.html", () => {
  test("los id no se repiten", async () => {
    const ids = [...(await read("index.html")).matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]);
    const repeated = ids.filter((id, i) => ids.indexOf(id) !== i);
    assert.deepEqual(repeated, []);
  });

  test("cada aria-labelledby apunta a un id que existe", async () => {
    const html = await read("index.html");
    const ids = new Set([...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]));
    const broken = [...html.matchAll(/aria-labelledby="([^"]+)"/g)]
      .flatMap((m) => m[1].split(/\s+/))
      .filter((id) => !ids.has(id));
    assert.deepEqual(broken, []);
  });

  test("sin estilos en línea (salvo el <noscript> de Google Tag Manager)", async () => {
    const html = (await read("index.html")).replace(/<noscript>[\s\S]*?<\/noscript>/g, "");
    assert.doesNotMatch(html, /\sstyle="/);
  });

  test("las imágenes tienen texto alternativo", async () => {
    const imgs = [...(await read("index.html")).matchAll(/<img\b[^>]*>/g)].map((m) => m[0]);
    assert.deepEqual(imgs.filter((img) => !/\salt="/.test(img)), []);
  });

  test("idioma, título y descripción", async () => {
    const html = await read("index.html");
    assert.match(html, /<html lang="es"/);
    assert.match(html, /<title>[^<]+<\/title>/);
    assert.match(html, /<meta name="description" content="[^"]+"/);
  });

  test("un solo h1", async () => {
    assert.equal((await read("index.html")).match(/<h1\b/g).length, 1);
  });
});

describe("indexación", () => {
  test("los datos estructurados presentan la web como el portfolio de una persona y sus proyectos", async () => {
    const html = await read("index.html");
    const graph = JSON.parse(html.match(/<script type="application\/ld\+json">(.*?)<\/script>/s)[1])["@graph"];
    const byType = (type) => graph.find((node) => node["@type"] === type);
    const person = byType("Person");
    assert.equal(byType("ProfilePage").mainEntity["@id"], person["@id"]);
    const projects = graph.filter((node) => ["WebApplication", "CreativeWorkSeries"].includes(node["@type"]));
    assert.ok(projects.length >= 3);
    for (const project of projects) {
      assert.equal(project.creator["@id"], person["@id"]);
      assert.ok(html.includes(`>${project.name}</h3>`), `${project.name} no está en la página`);
      for (const url of [project.url, ...(project.sameAs ?? [])]) assert.ok(html.includes(`href="${url}"`), `${url} no está enlazada`);
    }
  });

  test("robots.txt apunta al sitemap", async () => {
    assert.match(await read("robots.txt"), /Sitemap: https:\/\/aabadmo4\.github\.io\/sitemap\.xml/);
  });

  test("sitemap.xml tiene la portada con una fecha válida", async () => {
    assert.match(await read("sitemap.xml"), /<loc>https:\/\/aabadmo4\.github\.io\/<\/loc><lastmod>\d{4}-\d{2}-\d{2}<\/lastmod>/);
  });

  test("sitemap.xml solo lista páginas, no archivos de texto como llms.txt", async () => {
    const locs = [...(await read("sitemap.xml")).matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
    assert.deepEqual(locs.filter((loc) => /\.(txt|xml)$/.test(loc)), []);
  });
});
