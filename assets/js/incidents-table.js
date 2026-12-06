/** Tabla de incidencias por tipo y fuente, alimentada por el JSON de datos abiertos. */

import { kindOf } from "./incident-kinds.js";

const TOTAL = "total";

const timeFormatter = new Intl.DateTimeFormat("es-ES", {
  dateStyle: "short",
  timeStyle: "short",
  timeZone: "Europe/Madrid",
});

/** Devuelve { tipo: { fuente: nº } } con los tipos ya clasificados (corte, obra, otro). */
export function countByKindAndSource(incidents) {
  const counts = {};
  for (const { tipo, fuente } of incidents) {
    const bucket = (counts[kindOf(tipo)] ??= {});
    bucket[fuente] = (bucket[fuente] ?? 0) + 1;
  }
  return counts;
}

/** Rellena cada celda de tbody y devuelve los totales por columna. */
function renderBody(tbody, counts) {
  const columnTotals = {};

  for (const row of tbody.rows) {
    let rowTotal = 0;
    for (const cell of row.querySelectorAll("td[data-source]")) {
      const { source } = cell.dataset;
      const value = source === TOTAL ? rowTotal : (counts[row.dataset.kind]?.[source] ?? 0);
      cell.textContent = value;
      columnTotals[source] = (columnTotals[source] ?? 0) + value;
      rowTotal += source === TOTAL ? 0 : value;
    }
  }
  return columnTotals;
}

function renderFooter(tfoot, columnTotals) {
  for (const cell of tfoot.querySelectorAll("td[data-source]")) {
    cell.textContent = columnTotals[cell.dataset.source] ?? 0;
  }
}

function renderTimestamp(time, isoDate) {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return;
  time.dateTime = isoDate;
  time.textContent = timeFormatter.format(date);
}

/**
 * Actualiza la tabla con los datos en vivo. Las filas y columnas salen del propio HTML
 * (data-kind en cada fila, data-source en cada celda), así que añadir una fuente
 * no obliga a tocar este módulo.
 * @param {{incidencias: object[], actualizado?: string}} data
 * @param {{table: HTMLTableElement, timestamp: HTMLTimeElement}} targets
 */
export function renderTable({ incidencias, actualizado }, { table, timestamp }) {
  const columnTotals = renderBody(table.tBodies[0], countByKindAndSource(incidencias));
  renderFooter(table.tFoot, columnTotals);
  renderTimestamp(timestamp, actualizado);
}
