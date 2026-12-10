/**
 * Lógica de los proyectos: leer y validar projects/*.md y generar su HTML. No escribe nada.
 * Cada proyecto es un archivo con su descripción, enlaces, cifras y apariciones en medios.
 * scripts/build.mjs la usa para escribir index.html y tests/projects.test.mjs para probarla.
 */

import { readFile, readdir } from "node:fs/promises";
import { join } from "node:path";
import matter from "gray-matter";
import { JSON_SCHEMA, load } from "js-yaml";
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

/* ---------- lectura y validación ---------- */

function required(data, fields, file, where = "en la cabecera") {
  for (const field of fields) {
    if (data[field] == null || data[field] === "") throw new Error(`${file}: falta «${field}» ${where}`);
  }
}

/** Cada elemento de una lista de la cabecera tiene que ser un objeto con sus campos. */
function toItems(value, field, file, fields) {
  return toList(value).map((item, index) => {
    if (typeof item !== "object" || item === null) {
      throw new Error(`${file}: «${field}» n.º ${index + 1} tiene que ser un objeto (${fields.join(", ")})`);
    }
    required(item, fields, file, `en «${field}» n.º ${index + 1}`);
    return item;
  });
}

export function parseProject(file, source) {
  const { data, content } = matter(source, FRONT_MATTER);
  required(data, ["titulo", "orden", "estado"], file);
  if (typeof data.orden !== "number") throw new Error(`${file}: «orden» tiene que ser un número`);

  const slug = file.replace(/\.md$/, "");
  if (!SLUG.test(slug)) {
    throw new Error(`${file}: el nombre del archivo solo puede llevar minúsculas, números y guiones (nombre-corto.md)`);
  }
  const body = content.trim();
  if (!body) throw new Error(`${file}: falta la descripción (el texto debajo de la cabecera)`);
  if (data.visual != null && !SLUG.test(String(data.visual))) {
    throw new Error(`${file}: «visual» solo puede llevar minúsculas, números y guiones`);
  }

  return {
    file,
    slug,
    title: String(data.titulo),
    order: data.orden,
    status: String(data.estado),
    visual: data.visual ? String(data.visual) : undefined,
    tech: toList(data.tecnologias).map(String),
    stats: toItems(data.cifras, "cifras", file, ["valor", "etiqueta"]).map((s) => ({
      value: String(s.valor),
      label: String(s.etiqueta),
    })),
    links: toItems(data.enlaces, "enlaces", file, ["texto", "url"]).map((l) => ({
      text: String(l.texto),
      url: toUrl(l.url, file, "url"),
    })),
    notice: data.aviso ? String(data.aviso) : undefined,
    press: toItems(data.medios, "medios", file, ["fecha", "texto", "url"])
      .map((m) => ({ date: toIsoDate(m.fecha, file), text: String(m.texto), url: toUrl(m.url, file, "url") }))
      .sort((a, b) => a.date.localeCompare(b.date)),
    body,
  };
}

/**
 * Lee y valida los proyectos de una carpeta, de menor a mayor «orden».
 * El visual de cada uno (si lo tiene) se lee de <carpeta>/visuales/<nombre>.html.
 */
export async function readProjects(dir) {
  const files = (await readdir(dir)).filter((f) => f.endsWith(".md") && !f.startsWith("_"));
  const projects = await Promise.all(
    files.map(async (file) => {
      const project = parseProject(file, await readFile(join(dir, file), "utf8"));
      if (!project.visual) return project;
      const path = join(dir, "visuales", `${project.visual}.html`);
      const visualHtml = await readFile(path, "utf8").catch(() => {
        throw new Error(`${file}: no existe el visual «${project.visual}» (projects/visuales/${project.visual}.html)`);
      });
      return { ...project, visualHtml: visualHtml.replace(/\s+$/, "") };
    }),
  );

  const orders = new Map();
  for (const { order, file } of projects) {
    if (orders.has(order)) throw new Error(`${file}: «orden» ${order} ya lo usa ${orders.get(order)}`);
    orders.set(order, file);
  }
  return projects.sort((a, b) => a.order - b.order);
}

/** La fecha más reciente entre las apariciones en medios; sirve para el sitemap. */
export const latestPressDate = (projects) =>
  projects.flatMap((p) => p.press.map((m) => m.date)).sort().at(-1);

/* ---------- HTML ---------- */

const link = (url, text) => `<a href="${escapeHtml(url)}">${escapeHtml(text)}</a>`;

/**
 * HTML de un proyecto. `pad` es la sangría de la marca en index.html.
 * El visual puede llevar <pre>, donde los espacios se ven: se inserta tal cual, sin sangrar.
 */
export function renderProject(project, position, total, pad = 0) {
  const id = `h-${project.slug}`;
  const pressId = `h-medios-${project.slug}`;
  const lines = [
    `<article class="feat" aria-labelledby="${id}">`,
    `  <p class="pj">Proyecto ${position}/${total} · ${escapeHtml(project.status)}</p>`,
    `  <div class="info">`,
    `    <h3 id="${id}">${escapeHtml(project.title)}</h3>`,
    indent(marked.parse(project.body), 4),
  ];
  if (project.stats.length) {
    const stats = project.stats.map((s) => `<div><b>${escapeHtml(s.value)}</b>${escapeHtml(s.label)}</div>`).join("");
    lines.push(`    <div class="stats">${stats}</div>`);
  }
  if (project.tech.length) {
    const chips = project.tech.map((t) => `<li>${escapeHtml(t)}</li>`).join("");
    lines.push(`    <ul class="chips" aria-label="Tecnologías">${chips}</ul>`);
  }
  if (project.links.length) {
    lines.push(`    <div class="links">${project.links.map((l) => link(l.url, l.text)).join("")}</div>`);
  }
  if (project.notice) lines.push(`    <p class="aviso">${escapeHtml(project.notice)}</p>`);
  if (project.press.length) {
    lines.push(
      `    <p class="mh" id="${pressId}">En los medios</p>`,
      `    <ul class="press" aria-labelledby="${pressId}">`,
      ...project.press.map(
        (m) =>
          `      <li><a href="${escapeHtml(m.url)}"><time class="pd" datetime="${m.date}">${displayDate(m.date)}</time>${escapeHtml(m.text)} ↗</a></li>`,
      ),
      `    </ul>`,
    );
  }
  lines.push(`  </div>`);

  const margin = " ".repeat(pad);
  const out = lines.map((line) => margin + line);
  if (project.visualHtml) out.push(`${margin}  <div class="vis">`, project.visualHtml, `${margin}  </div>`);
  out.push(`${margin}</article>`);
  return out.join("\n");
}

export function injectProjects(html, projects) {
  return injectBetween(html, "projects", (pad) =>
    projects.map((project, i) => renderProject(project, i + 1, projects.length, pad)).join("\n\n"),
  );
}

/* ---------- «Más repositorios» ---------- */

/** Valida el contenido de projects/repositorios.yml: una lista de {nombre, descripcion, url}. */
export function parseRepos(source, file = "repositorios.yml") {
  // js-yaml rechaza un documento vacío; un archivo solo con comentarios es una lista vacía.
  const list = source.replace(/^\s*#.*$/gm, "").trim() ? load(source, { schema: JSON_SCHEMA }) : [];
  if (!Array.isArray(list)) throw new Error(`${file}: tiene que ser una lista de repositorios`);
  return list.map((item, index) => {
    const where = `en el repositorio n.º ${index + 1}`;
    if (typeof item !== "object" || item === null) throw new Error(`${file}: el repositorio n.º ${index + 1} tiene que llevar nombre, descripcion y url`);
    required(item, ["nombre", "descripcion", "url"], file, where);
    return { name: String(item.nombre), description: String(item.descripcion), url: toUrl(item.url, file, "url") };
  });
}

export async function readRepos(dir) {
  return parseRepos(await readFile(join(dir, "repositorios.yml"), "utf8"));
}

export function renderRepos(repos, pad = 0) {
  const margin = " ".repeat(pad);
  return repos
    .map(
      (r) =>
        `${margin}<li><a href="${escapeHtml(r.url)}"><span class="r">${escapeHtml(r.name)}</span><span class="d">${escapeHtml(r.description)}</span><span class="go">→</span></a></li>`,
    )
    .join("\n");
}

export function injectRepos(html, repos) {
  return injectBetween(html, "repos", (pad) => renderRepos(repos, pad));
}
