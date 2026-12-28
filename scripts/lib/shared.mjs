/**
 * Piezas comunes de posts y proyectos: leer la cabecera YAML, validar fechas y enlaces,
 * escapar HTML y sustituir lo que hay entre dos marcas de index.html. No escribe nada.
 */

import { createHash } from "node:crypto";
import { JSON_SCHEMA, load } from "js-yaml";

/**
 * YAML con el esquema JSON: las fechas llegan como texto. Con el esquema por defecto,
 * «2026-02-30» se convertiría sin avisar en el 2 de marzo.
 */
export const FRONT_MATTER = { engines: { yaml: (text) => load(text, { schema: JSON_SCHEMA }) } };

/** Identificador válido para un nombre de archivo: minúsculas, números y guiones. */
export const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export const escapeHtml = (text) =>
  String(text).replace(
    /[&<>"']/g,
    (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char],
  );

export const indent = (html, spaces) =>
  html
    .trim()
    .split("\n")
    .map((line) => (line ? " ".repeat(spaces) + line : line))
    .join("\n");

export const displayDate = (iso) => iso.split("-").reverse().join(".");

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

/** Solo admite AAAA-MM-DD: «6/12/2026» se leería como 12 de junio. */
export function toIsoDate(value, file, field = "fecha") {
  const iso = value instanceof Date ? value.toISOString().slice(0, 10) : String(value).trim();
  const date = new Date(`${iso}T00:00:00Z`);
  if (!ISO_DATE.test(iso) || Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== iso) {
    throw new Error(`${file}: «${field}» no es válida (usa AAAA-MM-DD)`);
  }
  return iso;
}

/** Acepta `etiquetas: Redes` y `etiquetas: [Redes, IoT]`. */
export const toList = (value) => (value == null ? [] : Array.isArray(value) ? value : [value]);

/** Enlace http(s) o `undefined` si está vacío. */
export function toUrl(value, file, field = "enlace") {
  if (value == null || value === "") return undefined;
  if (!/^https?:\/\/\S+$/.test(String(value))) {
    throw new Error(`${file}: «${field}» tiene que empezar por https://`);
  }
  return String(value);
}

/**
 * Sustituye lo que hay entre `<!-- nombre:start … -->` y `<!-- nombre:end -->`,
 * con la sangría de la marca de inicio. `render(pad)` recibe esa sangría.
 */
export function injectBetween(html, name, render) {
  const start = html.match(new RegExp(`( *)<!-- ${name}:start[^>]*-->\\n`));
  const end = html.match(new RegExp(`\\n *<!-- ${name}:end -->`));
  if (!start || !end) throw new Error(`index.html: no encuentro las marcas <!-- ${name}:start --> / <!-- ${name}:end -->`);
  return html.slice(0, start.index + start[0].length) + render(start[1].length) + html.slice(end.index);
}

/**
 * Añade `?v=<huella del contenido>` a las hojas de estilo enlazadas. Si una cambia, cambia su dirección
 * y el navegador no mezcla la página nueva con la copia antigua que tenía guardada.
 * `read(ruta)` devuelve el contenido de la hoja.
 */
export async function versionStyles(html, read) {
  const links = [...html.matchAll(/(<link rel="stylesheet" href=")([^"?]+)(?:\?[^"]*)?"/g)];
  let out = html;
  for (const [tag, open, path] of links) {
    const hash = createHash("sha256").update(await read(path)).digest("hex").slice(0, 8);
    out = out.replace(tag, `${open}${path}?v=${hash}"`);
  }
  return out;
}
