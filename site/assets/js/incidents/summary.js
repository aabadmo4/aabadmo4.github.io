/** Cifras del panel: avisos por tipo y por fuente, y hora de los datos. */

import { kindOf } from "./kinds.js";

const timeFormatter = new Intl.DateTimeFormat("es-ES", {
  dateStyle: "short",
  timeStyle: "short",
  timeZone: "Europe/Madrid",
});

/** { corte: 17, obra: 13, otro: 31 }, con los tipos ya clasificados. */
export function countByKind(incidents) {
  const counts = {};
  for (const { tipo } of incidents) counts[kindOf(tipo)] = (counts[kindOf(tipo)] ?? 0) + 1;
  return counts;
}

/** { Ayuntamiento: 55, DGT: 6 } */
export function countBySource(incidents) {
  const counts = {};
  for (const { fuente } of incidents) counts[fuente] = (counts[fuente] ?? 0) + 1;
  return counts;
}

function renderTimestamp(time, isoDate) {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return;
  time.dateTime = isoDate;
  time.textContent = timeFormatter.format(date);
}

/**
 * Rellena las cifras. Qué tipos y qué fuentes hay sale del propio HTML
 * (data-kind y data-source), así que añadir una fuente no obliga a tocar este módulo.
 * @param {{incidencias: object[], actualizado?: string}} data
 * @param {{root: HTMLElement, timestamp: HTMLTimeElement}} targets
 */
export function renderSummary({ incidencias, actualizado }, { root, timestamp }) {
  const byKind = countByKind(incidencias);
  const bySource = countBySource(incidencias);
  for (const node of root.querySelectorAll("[data-kind]")) node.textContent = byKind[node.dataset.kind] ?? 0;
  for (const node of root.querySelectorAll("[data-source]")) node.textContent = bySource[node.dataset.source] ?? 0;
  if (actualizado) renderTimestamp(timestamp, actualizado);
}
