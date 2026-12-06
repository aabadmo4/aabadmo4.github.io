/** Publicaciones: validación de la cabecera de cada post y HTML generado. */

import assert from "node:assert/strict";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, before, describe, test } from "node:test";
import {
  escapeHtml,
  injectPosts,
  parsePost,
  readPosts,
  renderPost,
  toIsoDate,
  touchSitemap,
} from "../scripts/lib/posts.mjs";

/** Construye un .md a partir de los campos de cabecera y el texto. */
function md(fields, body = "") {
  const yaml = Object.entries(fields)
    .map(([key, value]) => `${key}: ${value}`)
    .join("\n");
  return `---\n${yaml}\n---\n${body}`;
}

const BASE = { titulo: "Título", fecha: "2026-12-06", resumen: '"Resumen."' };
const post = (fields = {}, body = "") => parsePost("2026-12-06-prueba.md", md({ ...BASE, ...fields }, body));

describe("parsePost: campos obligatorios", () => {
  for (const field of ["titulo", "fecha", "resumen"]) {
    test(`sin «${field}» se detiene con un mensaje que lo nombra`, () => {
      const fields = { ...BASE };
      delete fields[field];
      assert.throws(() => parsePost("x.md", md(fields)), new RegExp(`x\\.md: falta «${field}»`));
    });
  }

  test("el nombre corto sale del archivo, sin la fecha", () => {
    assert.equal(post().slug, "prueba");
    assert.equal(parsePost("2026-12-06-mi-post-2.md", md(BASE)).slug, "mi-post-2");
  });

  for (const bad of ["2026-12-06-Mi post.md", "2026-12-06-canción.md", "2026-12-06-MAYUS.md", "2026-12-06-a--b.md"]) {
    test(`rechaza el nombre de archivo «${bad}»`, () => {
      assert.throws(() => parsePost(bad, md(BASE)), /solo puede llevar minúsculas, números y guiones/);
    });
  }
});

describe("parsePost: fecha", () => {
  test("acepta AAAA-MM-DD", () => assert.equal(post({ fecha: "2026-01-31" }).date, "2026-01-31"));

  for (const bad of ["6/12/2026", "06-12-2026", "2026-02-30", "2026-13-01", "mañana"]) {
    test(`rechaza «${bad}»`, () => {
      assert.throws(() => post({ fecha: bad }), /«fecha» no es válida/);
    });
  }

  test("toIsoDate también acepta las fechas que YAML ya convierte a Date", () => {
    assert.equal(toIsoDate(new Date("2026-03-05T00:00:00Z"), "x.md"), "2026-03-05");
  });
});

describe("parsePost: campos opcionales", () => {
  test("sin plataforma, enlace, etiquetas ni texto", () => {
    const p = post();
    assert.equal(p.platform, undefined);
    assert.equal(p.url, undefined);
    assert.deepEqual(p.tags, []);
    assert.equal(p.body, "");
    assert.equal(p.draft, false);
  });

  test("«plataforma:» vacía cuenta como sin plataforma", () => {
    assert.equal(post({ plataforma: "" }).platform, undefined);
  });

  test("una sola etiqueta sin corchetes", () => {
    assert.deepEqual(post({ etiquetas: "Redes" }).tags, ["Redes"]);
  });

  test("lista de etiquetas", () => {
    assert.deepEqual(post({ etiquetas: "[Redes, IoT]" }).tags, ["Redes", "IoT"]);
  });

  test("el enlace tiene que ser http(s)", () => {
    assert.equal(post({ enlace: "https://example.com/a" }).url, "https://example.com/a");
    assert.throws(() => post({ enlace: "www.example.com" }), /«enlace» tiene que empezar por https:\/\//);
    assert.throws(() => post({ enlace: "javascript:alert(1)" }), /«enlace»/);
  });

  test("borrador: true", () => assert.equal(post({ borrador: true }).draft, true));
});

describe("renderPost", () => {
  test("con plataforma: se muestra junto a la fecha y en el enlace", () => {
    const html = renderPost(post({ plataforma: "xplataforma", enlace: "https://example.com" }));
    assert.match(html, /<time datetime="2026-12-06">06\.12\.2026<\/time><span>xplataforma<\/span><\/p>/);
    assert.match(html, />leer en xplataforma ↗<\/a>/);
  });

  test("sin plataforma: no se muestra nada y el enlace dice «leer el original»", () => {
    const html = renderPost(post({ enlace: "https://example.com" }));
    assert.match(html, /<\/time><\/p>/);
    assert.doesNotMatch(html, /<span>/);
    assert.match(html, />leer el original ↗<\/a>/);
  });

  test("sin enlace no hay bloque de enlaces", () => {
    assert.doesNotMatch(renderPost(post()), /class="links"/);
  });

  test("sin texto no hay desplegable; con texto, el Markdown va dentro", () => {
    assert.doesNotMatch(renderPost(post()), /<details>/);
    const html = renderPost(post({}, "Hola **mundo**.\n\n- uno\n- dos"));
    assert.match(html, /<details>[\s\S]*<p>Hola <strong>mundo<\/strong>\.<\/p>[\s\S]*<li>dos<\/li>[\s\S]*<\/details>/);
  });

  test("etiquetas con «#» y sin él salen igual", () => {
    const html = renderPost(post({ etiquetas: '["#Redes", IoT]' }));
    assert.match(html, /<li>#Redes<\/li><li>#IoT<\/li>/);
  });

  test("el título y el resumen se escapan", () => {
    const html = renderPost(post({ titulo: '"<b>A & B</b>"', resumen: '"x < y"' }));
    assert.match(html, />&lt;b&gt;A &amp; B&lt;\/b&gt;<\/h3>/);
    assert.match(html, /<p class="res">x &lt; y<\/p>/);
  });

  test("el encabezado y el artículo comparten id", () => {
    const html = renderPost(post());
    assert.match(html, /aria-labelledby="h-post-prueba"/);
    assert.match(html, /<h3 id="h-post-prueba">/);
  });

  test("escapeHtml", () => assert.equal(escapeHtml(`<a href="x">'&'</a>`), "&lt;a href=&quot;x&quot;&gt;&#39;&amp;&#39;&lt;/a&gt;"));
});

describe("readPosts", () => {
  let dir;
  before(async () => {
    dir = await mkdtemp(join(tmpdir(), "posts-"));
  });
  after(() => rm(dir, { recursive: true, force: true }));

  const write = (name, fields) => writeFile(join(dir, name), md({ ...BASE, ...fields }));

  test("ordena del más reciente al más antiguo y omite plantillas y borradores", async () => {
    await write("2026-01-01-viejo.md", { fecha: "2026-01-01" });
    await write("2026-03-01-nuevo.md", { fecha: "2026-03-01" });
    await write("2026-02-01-medio.md", { fecha: "2026-02-01" });
    await write("2026-04-01-oculto.md", { fecha: "2026-04-01", borrador: true });
    await write("_plantilla.md", {});
    await writeFile(join(dir, "notas.txt"), "no es un post");

    const posts = await readPosts(dir);
    assert.deepEqual(posts.map((p) => p.slug), ["nuevo", "medio", "viejo"]);
  });

  test("dos posts con el mismo nombre corto detienen la publicación", async () => {
    await write("2026-05-01-repetido.md", {});
    await write("2026-06-01-repetido.md", {});
    await assert.rejects(readPosts(dir), /ya hay otro post con el nombre «repetido»/);
  });
});

describe("injectPosts", () => {
  const page = "<section>\n  <!-- posts:start · no editar -->\n  viejo\n  <!-- posts:end -->\n</section>";

  test("sustituye solo lo que hay entre las marcas y respeta la sangría", () => {
    const html = injectPosts(page, [post()]);
    assert.doesNotMatch(html, /viejo/);
    assert.match(html, /<!-- posts:start · no editar -->\n  <article class="post"/);
    assert.match(html, /<\/article>\n  <!-- posts:end -->\n<\/section>$/);
  });

  test("es idempotente", () => {
    const once = injectPosts(page, [post()]);
    assert.equal(injectPosts(once, [post()]), once);
  });

  test("sin marcas se detiene", () => {
    assert.throws(() => injectPosts("<section></section>", []), /no encuentro las marcas/);
  });
});

describe("touchSitemap", () => {
  const xml = (date) => `<url><loc>https://aabadmo4.github.io/</loc><lastmod>${date}</lastmod></url>`;

  test("adelanta la fecha si hay un post más reciente", () => {
    assert.equal(touchSitemap(xml("2026-11-01"), "2026-12-06"), xml("2026-12-06"));
  });

  test("no la retrasa", () => {
    assert.equal(touchSitemap(xml("2026-12-10"), "2026-12-06"), xml("2026-12-10"));
  });
});
