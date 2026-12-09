/** Calles con más avisos: cada una con una barra repartida por tipo de aviso. */

import { KINDS, kindOf } from "./kinds.js";
import { ROADS } from "./roads.js";

/** Cuántas calles se muestran como máximo. */
export const TOP = 6;

/** Texto de cada tipo: [singular, plural]. */
const NOUNS = Object.freeze({
  corte: ["corte", "cortes"],
  obra: ["obra", "obras"],
  otro: ["otro aviso", "otros avisos"],
});

const normalize = (text) =>
  (text ?? "")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase();

const emptyCounts = () => Object.fromEntries(KINDS.map((kind) => [kind, 0]));
export const total = ({ counts }) => KINDS.reduce((sum, kind) => sum + counts[kind], 0);
export const quantity = (n, kind) => `${n} ${NOUNS[kind][n === 1 ? 0 : 1]}`;

/** El tipo más grave que tiene la calle. */
export const mainKind = ({ counts }) => KINDS.find((kind) => counts[kind] > 0);

/** Ordena por gravedad: más cortes primero, luego más obras y luego más avisos. */
const bySeverity = (a, b) =>
  KINDS.reduce((diff, kind) => diff || b.counts[kind] - a.counts[kind], 0) || total(b) - total(a);

function findRoad(roads, incident) {
  const name = normalize(incident.nombre);
  const title = normalize(incident.titulo);
  return (
    roads.find(({ pattern }) => pattern.test(name)) ?? roads.find(({ pattern }) => pattern.test(title))
  );
}

/** Reparte los avisos entre las calles conocidas. Los que no encajan en ninguna no se muestran aquí. */
export function tally(incidents, roads = ROADS) {
  const tallied = roads.map((road) => ({ ...road, counts: emptyCounts() }));
  for (const incident of incidents) {
    const road = findRoad(tallied, incident);
    if (road) road.counts[kindOf(incident.tipo)] += 1;
  }
  return tallied.filter((road) => total(road) > 0).sort(bySeverity);
}

function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text) node.textContent = text;
  return node;
}

function row(road, max) {
  const bar = element("span", "barra");
  bar.setAttribute("aria-hidden", "true");
  bar.style.setProperty("--w", total(road) / max); // largo respecto a la calle con más avisos
  for (const kind of KINDS.filter((k) => road.counts[k])) {
    const part = element("span", `is-${kind}`);
    part.style.setProperty("--n", road.counts[kind]); // reparto del tramo entre tipos
    bar.append(part);
  }

  const detail = KINDS.filter((k) => road.counts[k])
    .map((k) => quantity(road.counts[k], k))
    .join(" · ");

  const item = element("li");
  item.append(element("span", "nombre", road.label), bar, element("b", "detalle", detail));
  return item;
}

/**
 * Pinta las calles con más avisos.
 * @param {object[]} incidents
 * @param {{list: HTMLOListElement}} targets
 */
export function renderStreets(incidents, { list }) {
  const streets = tally(incidents).slice(0, TOP);
  const max = Math.max(1, ...streets.map(total));
  list.replaceChildren(...streets.map((road) => row(road, max)));
  list.hidden = streets.length === 0;
}
