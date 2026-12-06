/** Mapa esquemático de Zaragoza: cada vía principal muestra sus avisos activos. */

import { KINDS, kindOf } from "./incident-kinds.js";
import { ROADS } from "./roads.js";

const SVG_NS = "http://www.w3.org/2000/svg";
const LABEL_OFFSET = 9;
const MARKER_RADIUS = 4.5;

/** Texto del resumen para cada tipo: [singular, plural]. */
const NOUNS = Object.freeze({
  corte: ["corte", "cortes"],
  obra: ["obra", "obras"],
  otro: ["otro", "otros"],
});

const normalize = (text) =>
  (text ?? "")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase();

const emptyCounts = () => Object.fromEntries(KINDS.map((kind) => [kind, 0]));
const total = ({ counts }) => KINDS.reduce((sum, kind) => sum + counts[kind], 0);
const mainKind = ({ counts }) => KINDS.find((kind) => counts[kind] > 0);
const quantity = (n, [one, many]) => `${n} ${n === 1 ? one : many}`;

/** Ordena por gravedad: más cortes primero, luego más obras y luego más avisos. */
const bySeverity = (a, b) =>
  KINDS.reduce((diff, kind) => diff || b.counts[kind] - a.counts[kind], 0) ||
  total(b) - total(a);

function findRoad(roads, incident) {
  const name = normalize(incident.nombre);
  const title = normalize(incident.titulo);
  return (
    roads.find(({ pattern }) => pattern.test(name)) ??
    roads.find(({ pattern }) => pattern.test(title))
  );
}

/** Reparte las incidencias entre las vías con marcador; el resto se cuenta aparte. */
export function tally(incidents, roads = ROADS) {
  const tallied = roads.map((road) => ({ ...road, counts: emptyCounts() }));
  let elsewhere = 0;

  for (const incident of incidents) {
    const road = findRoad(tallied, incident);
    if (road) road.counts[kindOf(incident.tipo)] += 1;
    else elsewhere += 1;
  }

  const active = tallied.filter((road) => total(road) > 0).sort(bySeverity);
  return { active, elsewhere };
}

function svg(tag, attrs, text) {
  const node = document.createElementNS(SVG_NS, tag);
  for (const [name, value] of Object.entries(attrs)) node.setAttribute(name, value);
  if (text) node.textContent = text;
  return node;
}

function labelPosition({ x, y, anchor }) {
  const dx = { start: LABEL_OFFSET, middle: 0, end: -LABEL_OFFSET }[anchor];
  return { x: x + dx, y: anchor === "middle" ? y - 10 : y + 3.5 };
}

function drawMarker(road) {
  const { x, y, anchor, label } = road;
  const circle = { cx: x, cy: y, r: MARKER_RADIUS };
  const text = labelPosition(road);

  const nodes = [];
  if (road.counts.corte) nodes.push(svg("circle", { class: "pu", ...circle }));
  nodes.push(
    svg("circle", { class: `marker is-${mainKind(road)}`, ...circle }),
    svg(
      "text",
      { class: "lbl mk", x: text.x, y: text.y, "text-anchor": anchor },
      `${label} ${total(road)}`,
    ),
  );
  return nodes;
}

function dot(kind) {
  const node = document.createElement("span");
  node.className = `dot is-${kind}`;
  node.setAttribute("aria-hidden", "true");
  return node;
}

function summaryItem(road) {
  const detail = document.createElement("b");
  detail.textContent = KINDS.filter((kind) => road.counts[kind])
    .map((kind) => quantity(road.counts[kind], NOUNS[kind]))
    .join(", ");

  const item = document.createElement("li");
  item.append(dot(mainKind(road)), `${road.label} `, detail);
  return item;
}

function elsewhereItem(count) {
  const item = document.createElement("li");
  item.textContent = `+ ${count} en otras calles`;
  return item;
}

/**
 * Pinta los marcadores y el resumen de avisos.
 * @param {object[]} incidents
 * @param {{markers: SVGGElement, summary: HTMLUListElement}} targets
 */
export function renderMap(incidents, { markers, summary }) {
  const { active, elsewhere } = tally(incidents);

  markers.replaceChildren(...active.flatMap(drawMarker));
  summary.replaceChildren(...active.map(summaryItem));
  if (elsewhere > 0) summary.append(elsewhereItem(elsewhere));
}
