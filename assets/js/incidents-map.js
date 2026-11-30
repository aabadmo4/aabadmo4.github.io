/**
 * Mapa esquemático de Zaragoza: cada vía principal muestra sus avisos activos.
 * Es un esquema, no un plano: las posiciones indican la orientación aproximada.
 */

const SVG_NS = "http://www.w3.org/2000/svg";

/** Vías con marcador: patrón sobre el nombre normalizado, posición y etiqueta. */
const ROADS = [
  { pattern: /\bcoso\b/, x: 214, y: 189, anchor: "start", label: "Coso" },
  {
    pattern: /pedro cerbuna/,
    x: 176,
    y: 198,
    anchor: "end",
    label: "P. Cerbuna",
  },
  {
    pattern: /maria agustin/,
    x: 172,
    y: 150,
    anchor: "end",
    label: "Mª Agustín",
  },
  {
    pattern: /avenida de valencia/,
    x: 214,
    y: 262,
    anchor: "start",
    label: "Av. Valencia",
  },
  {
    pattern: /ronda de la hispanidad/,
    x: 151,
    y: 224,
    anchor: "start",
    label: "Hispanidad",
  },
  {
    pattern: /ronda norte/,
    x: 210,
    y: 100,
    anchor: "middle",
    label: "R. Norte",
  },
  {
    pattern: /avenida de cataluna/,
    x: 249,
    y: 70,
    anchor: "start",
    label: "Av. Cataluña",
  },
  {
    pattern: /avenida de navarra/,
    x: 168,
    y: 90,
    anchor: "end",
    label: "Av. Navarra",
  },
  {
    pattern: /avenida de madrid/,
    x: 60,
    y: 194,
    anchor: "start",
    label: "Av. Madrid",
  },
  { pattern: /\ba-2\b/, x: 372, y: 128, anchor: "end", label: "A-2" },
  { pattern: /\bap-68\b/, x: 78, y: 68, anchor: "start", label: "AP-68" },
  { pattern: /\bz-30\b/, x: 330, y: 170, anchor: "start", label: "Z-30" },
  { pattern: /\bz-40\b/, x: 410, y: 170, anchor: "end", label: "Z-40" },
];

/** Instantánea inicial (30.11.2026), por si el JSON en vivo no se puede leer. */
export const SNAPSHOT = [
  ...Array(3).fill({ nombre: "Calle Pedro Cerbuna", tipo: "Corte" }),
  ...Array(2).fill({ nombre: "Avenida de Valencia", tipo: "Corte" }),
  { nombre: "Coso", tipo: "Corte" },
  { nombre: "Ronda de la Hispanidad", tipo: "Obras" },
  { nombre: "Paseo de María Agustín", tipo: "Obras" },
];

const LABEL_OFFSET = 9;
const MARKER_RADIUS = 4.5;
const SEVERITY = {
  cortes: { css: "kc", color: "var(--acc)" },
  obras: { css: "ko", color: "var(--fn)" },
  otros: { css: "kx", color: "var(--mut)" },
};

const normalize = (text) =>
  (text ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();

const kindOf = ({ tipo }) =>
  tipo === "Corte" ? "cortes" : tipo === "Obras" ? "obras" : "otros";
const total = (road) => road.cortes + road.obras + road.otros;
const plural = (n, word) => `${n} ${word}${n > 1 ? "s" : ""}`;
const mainSeverity = (road) =>
  road.cortes ? "cortes" : road.obras ? "obras" : "otros";

function svg(tag, attrs, text) {
  const node = document.createElementNS(SVG_NS, tag);
  for (const [name, value] of Object.entries(attrs))
    node.setAttribute(name, value);
  if (text) node.textContent = text;
  return node;
}

/** Reparte las incidencias entre las vías con marcador; el resto se cuenta aparte. */
function tally(incidents) {
  const roads = ROADS.map((road) => ({
    ...road,
    cortes: 0,
    obras: 0,
    otros: 0,
  }));
  let elsewhere = 0;

  for (const incident of incidents) {
    const name = normalize(incident.nombre);
    const title = normalize(incident.titulo);
    const road =
      roads.find((r) => r.pattern.test(name)) ??
      roads.find((r) => r.pattern.test(title));
    if (road) road[kindOf(incident)] += 1;
    else elsewhere += 1;
  }

  const active = roads
    .filter((road) => total(road) > 0)
    .sort(
      (a, b) => b.cortes - a.cortes || b.obras - a.obras || total(b) - total(a),
    );
  return { active, elsewhere };
}

function drawMarker(road) {
  const { x, y, anchor, label } = road;
  const { css } = SEVERITY[mainSeverity(road)];
  const labelX =
    x +
    (anchor === "end" ? -LABEL_OFFSET : anchor === "middle" ? 0 : LABEL_OFFSET);
  const labelY = anchor === "middle" ? y - 10 : y + 3.5;

  const nodes = [];
  if (road.cortes)
    nodes.push(svg("circle", { class: "pu", cx: x, cy: y, r: MARKER_RADIUS }));
  nodes.push(
    svg("circle", { class: css, cx: x, cy: y, r: MARKER_RADIUS }),
    svg(
      "text",
      { class: "lbl mk", x: labelX, y: labelY, "text-anchor": anchor },
      `${label} ${total(road)}`,
    ),
  );
  return nodes;
}

function summaryItem(road) {
  const parts = [
    road.cortes && plural(road.cortes, "corte"),
    road.obras && plural(road.obras, "obra"),
    road.otros && plural(road.otros, "otro"),
  ].filter(Boolean);

  const dot = document.createElement("i");
  dot.className = "dot";
  dot.style.background = SEVERITY[mainSeverity(road)].color;

  const detail = document.createElement("b");
  detail.textContent = parts.join(", ");

  const item = document.createElement("li");
  item.append(dot, `${road.label} `, detail);
  return item;
}

export function renderMap(incidents) {
  const markers = document.getElementById("mk");
  const summary = document.getElementById("avisos");
  const { active, elsewhere } = tally(incidents);

  markers.replaceChildren(...active.flatMap(drawMarker));
  summary.replaceChildren(...active.map(summaryItem));

  if (elsewhere > 0) {
    const item = document.createElement("li");
    item.textContent = `+ ${elsewhere} en otras calles`;
    summary.append(item);
  }
}
