/** Proyectos: validación de la cabecera de cada archivo y HTML generado. */

import assert from "node:assert/strict";
import { mkdtemp, mkdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, before, describe, test } from "node:test";
import {
  injectProjects,
  injectRepos,
  latestPressDate,
  parseProject,
  parseRepos,
  readProjects,
  renderProject,
  renderRepos,
} from "../scripts/lib/projects.mjs";

const md = (fields = {}, body = "Descripción.") => {
  const base = { titulo: "Proyecto", orden: 1, estado: "propio" };
  const yaml = Object.entries({ ...base, ...fields }).map(([k, v]) => `${k}: ${v}`).join("\n");
  return `---\n${yaml}\n---\n${body}`;
};
const project = (fields, body) => parseProject("prueba.md", md(fields, body));

describe("parseProject: campos obligatorios", () => {
  for (const field of ["titulo", "orden", "estado"]) {
    test(`sin «${field}» se detiene con un mensaje que lo nombra`, () => {
      const yaml = Object.entries({ titulo: "P", orden: 1, estado: "e" })
        .filter(([k]) => k !== field)
        .map(([k, v]) => `${k}: ${v}`)
        .join("\n");
      assert.throws(() => parseProject("x.md", `---\n${yaml}\n---\nTexto`), new RegExp(`x\\.md: falta «${field}»`));
    });
  }

  test("sin descripción se detiene", () => {
    assert.throws(() => project({}, ""), /prueba\.md: falta la descripción/);
  });

  test("«orden» tiene que ser un número", () => {
    assert.throws(() => project({ orden: '"uno"' }), /«orden» tiene que ser un número/);
  });

  test("el nombre del archivo es el identificador y no admite mayúsculas ni espacios", () => {
    assert.equal(project().slug, "prueba");
    assert.throws(() => parseProject("Mi Proyecto.md", md()), /solo puede llevar minúsculas/);
  });
});

describe("parseProject: campos opcionales", () => {
  test("sin ellos, las listas salen vacías", () => {
    const p = project();
    assert.deepEqual([p.stats, p.links, p.press, p.tech], [[], [], [], []]);
    assert.equal(p.visual, undefined);
  });

  test("tecnologías acepta un valor o una lista", () => {
    assert.deepEqual(project({ tecnologias: "PHP" }).tech, ["PHP"]);
    assert.deepEqual(project({ tecnologias: "[PHP, Docker]" }).tech, ["PHP", "Docker"]);
  });

  test("cifras y enlaces exigen sus campos y dicen cuál falta", () => {
    assert.throws(() => project({ cifras: "\n  - { valor: 1 }" }), /falta «etiqueta» en «cifras» n\.º 1/);
    assert.throws(() => project({ enlaces: "\n  - { texto: ver }" }), /falta «url» en «enlaces» n\.º 1/);
  });

  test("los enlaces tienen que empezar por https://", () => {
    assert.throws(() => project({ enlaces: '\n  - { texto: ver, url: "javascript:alert(1)" }' }), /«url» tiene que empezar por https/);
  });

  test("las fechas de los medios solo admiten AAAA-MM-DD y se ordenan solas", () => {
    const medios = (a, b) =>
      `\n  - { fecha: ${a}, texto: A, url: "https://a.es" }\n  - { fecha: ${b}, texto: B, url: "https://b.es" }`;
    assert.deepEqual(project({ medios: medios("2026-12-03", "2026-11-09") }).press.map((m) => m.date), ["2026-11-09", "2026-12-03"]);
    assert.throws(() => project({ medios: medios("3/12/2026", "2026-11-09") }), /«fecha» no es válida/);
  });
});

describe("renderProject", () => {
  const full = project(
    {
      cifras: "\n  - { valor: 0, etiqueta: servidores }",
      tecnologias: "[PHP]",
      enlaces: '\n  - { texto: "ver →", url: "https://a.es" }',
      medios: '\n  - { fecha: 2026-12-03, texto: "Medio <b>", url: "https://m.es" }',
    },
    "Texto con **negrita**.",
  );

  test("numera «Proyecto n/N» y enlaza el título con aria-labelledby", () => {
    const html = renderProject(full, 2, 3);
    assert.match(html, /<p class="pj">Proyecto 2\/3 · propio<\/p>/);
    assert.match(html, /<article class="feat" aria-labelledby="h-prueba">/);
    assert.match(html, /<h3 id="h-prueba">Proyecto<\/h3>/);
  });

  test("convierte el Markdown de la descripción", () => {
    assert.match(renderProject(full, 1, 1), /<strong>negrita<\/strong>/);
  });

  test("pinta cifras, etiquetas, enlaces y medios con la fecha en <time>", () => {
    const html = renderProject(full, 1, 1);
    assert.match(html, /<div class="stats"><div><b>0<\/b>servidores<\/div><\/div>/);
    assert.match(html, /<li>PHP<\/li>/);
    assert.match(html, /<a href="https:\/\/a\.es">ver →<\/a>/);
    assert.match(html, /<time class="pd" datetime="2026-12-03">03\.12\.2026<\/time>Medio &lt;b&gt; ↗/);
    assert.match(html, /<ul class="press" aria-labelledby="h-medios-prueba">/);
  });

  test("el aviso sale bajo los enlaces, escapado, y sin él no hay párrafo", () => {
    const html = renderProject(project({ aviso: '"Archivado <ya>"' }), 1, 1);
    assert.match(html, /<p class="aviso">Archivado &lt;ya&gt;<\/p>/);
    assert.doesNotMatch(renderProject(project(), 1, 1), /class="aviso"/);
  });

  test("sin medios no hay sección «En los medios»", () => {
    assert.doesNotMatch(renderProject(project(), 1, 1), /En los medios|class="press"/);
  });

  test("el visual se inserta sin tocar sus espacios", () => {
    const html = renderProject({ ...project(), visualHtml: '<pre>\n  a\n</pre>' }, 1, 1, 4);
    assert.match(html, /<div class="vis">\n<pre>\n {2}a\n<\/pre>\n {6}<\/div>/);
  });
});

describe("readProjects", () => {
  let dir;
  before(async () => {
    dir = await mkdtemp(join(tmpdir(), "projects-"));
    await mkdir(join(dir, "visuales"));
    await writeFile(join(dir, "b.md"), md({ titulo: "B", orden: 2 }));
    await writeFile(join(dir, "a.md"), md({ titulo: "A", orden: 1, visual: "demo" }));
    await writeFile(join(dir, "_plantilla.md"), "no es un proyecto");
    await writeFile(join(dir, "visuales", "demo.html"), "<div>demo</div>\n");
  });
  after(() => rm(dir, { recursive: true, force: true }));

  test("ordena por «orden», ignora «_» y carga el visual", async () => {
    const projects = await readProjects(dir);
    assert.deepEqual(projects.map((p) => p.title), ["A", "B"]);
    assert.equal(projects[0].visualHtml, "<div>demo</div>");
  });

  test("un visual que no existe se detiene nombrando el proyecto", async () => {
    await writeFile(join(dir, "c.md"), md({ orden: 3, visual: "nada" }));
    await assert.rejects(readProjects(dir), /c\.md: no existe el visual «nada»/);
    await rm(join(dir, "c.md"));
  });

  test("dos proyectos con el mismo «orden» se detienen", async () => {
    await writeFile(join(dir, "c.md"), md({ orden: 1 }));
    await assert.rejects(readProjects(dir), /«orden» 1 ya lo usa/);
    await rm(join(dir, "c.md"));
  });
});

describe("injectProjects y sitemap", () => {
  test("sustituye solo lo que hay entre las marcas y respeta la sangría", () => {
    const html = "<a>\n  <!-- projects:start -->\n  VIEJO\n  <!-- projects:end -->\n<b>";
    const out = injectProjects(html, [project()]);
    assert.match(out, /^<a>\n {2}<!-- projects:start -->\n {2}<article class="feat"/);
    assert.match(out, /<\/article>\n {2}<!-- projects:end -->\n<b>$/);
    assert.doesNotMatch(out, /VIEJO/);
  });

  test("sin marcas se detiene", () => {
    assert.throws(() => injectProjects("<section></section>", []), /no encuentro las marcas <!-- projects:start/);
  });

  test("la fecha más reciente de prensa sale de todos los proyectos", () => {
    const a = project({ medios: '\n  - { fecha: 2026-11-09, texto: A, url: "https://a.es" }' });
    const b = project({ medios: '\n  - { fecha: 2026-12-03, texto: B, url: "https://b.es" }' });
    assert.equal(latestPressDate([a, b]), "2026-12-03");
    assert.equal(latestPressDate([project()]), undefined);
  });
});

describe("«Más repositorios»", () => {
  const yaml = (extra = "") => `- nombre: repo\n  descripcion: "Hace: algo."\n  url: https://github.com/u/repo\n${extra}`;

  test("lee nombre, descripción y enlace", () => {
    assert.deepEqual(parseRepos(yaml()), [{ name: "repo", description: "Hace: algo.", url: "https://github.com/u/repo" }]);
  });

  test("un archivo vacío es una lista vacía", () => {
    assert.deepEqual(parseRepos("# nada\n"), []);
  });

  for (const field of ["nombre", "descripcion", "url"]) {
    test(`sin «${field}» se detiene diciendo cuál falta y en qué repositorio`, () => {
      const fields = { nombre: "repo", descripcion: "Algo.", url: "https://github.com/u/repo" };
      delete fields[field];
      const source = "- " + Object.entries(fields).map(([k, v]) => `${k}: ${v}`).join("\n  ");
      assert.throws(() => parseRepos(source), new RegExp(`falta «${field}» en el repositorio n\\.º 1`));
    });
  }

  test("la url tiene que empezar por https://", () => {
    assert.throws(() => parseRepos(yaml().replace("https://github.com/u/repo", "github.com/u/repo")), /«url» tiene que empezar por https/);
  });

  test("tiene que ser una lista", () => {
    assert.throws(() => parseRepos("nombre: x"), /tiene que ser una lista/);
  });

  test("escapa el HTML y respeta la sangría de las marcas", () => {
    const repos = parseRepos(yaml().replace("Hace: algo.", "<b>x</b>"));
    assert.match(renderRepos(repos, 4), /^ {4}<li><a href="https:\/\/github\.com\/u\/repo"><span class="r">repo<\/span><span class="d">&lt;b&gt;x&lt;\/b&gt;<\/span>/);
    const out = injectRepos("<ul>\n    <!-- repos:start -->\n    VIEJO\n    <!-- repos:end -->\n</ul>", repos);
    assert.doesNotMatch(out, /VIEJO/);
    assert.match(out, /<!-- repos:start -->\n {4}<li>/);
  });

  test("sin marcas se detiene", () => {
    assert.throws(() => injectRepos("<ul></ul>", []), /no encuentro las marcas <!-- repos:start/);
  });
});
