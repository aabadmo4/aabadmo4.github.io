/** Esquema de Zaragoza: un círculo con el número de avisos sobre cada calle que tiene alguno. */

import { mainKind, tally, total } from "./streets.js";

const SVG_NS = "http://www.w3.org/2000/svg";
const LABEL_GAP = 4;
const BASE_RADIUS = 8;
const MAX_GROWTH = 4;

function svg(tag, attrs, text) {
  const node = document.createElementNS(SVG_NS, tag);
  for (const [name, value] of Object.entries(attrs)) node.setAttribute(name, value);
  if (text) node.textContent = text;
  return node;
}

/** Más avisos, círculo algo mayor; sin pasarse para que no tape las calles de al lado. */
const radiusFor = (count) => BASE_RADIUS + Math.min(count - 1, MAX_GROWTH);

function labelPosition({ x, y, anchor }, radius) {
  if (anchor === "middle") return { x, y: y - radius - LABEL_GAP - 2 };
  const dx = (radius + LABEL_GAP) * (anchor === "start" ? 1 : -1);
  return { x: x + dx, y: y + 4 };
}

function drawMarker(road) {
  const { x, y, anchor, short } = road;
  const count = total(road);
  const radius = radiusFor(count);
  const label = labelPosition(road, radius);

  const nodes = [];
  if (road.counts.corte) nodes.push(svg("circle", { class: "pu", cx: x, cy: y, r: radius }));
  nodes.push(
    svg("circle", { class: `marker is-${mainKind(road)}`, cx: x, cy: y, r: radius }),
    svg("text", { class: "num", x, y: y + 4, "text-anchor": "middle" }, count),
    svg("text", { class: "lbl", x: label.x, y: label.y, "text-anchor": anchor }, short),
  );
  return nodes;
}

/**
 * @param {object[]} incidents
 * @param {{markers: SVGGElement}} targets
 */
export function renderSchema(incidents, { markers }) {
  markers.replaceChildren(...tally(incidents).flatMap(drawMarker));
}
