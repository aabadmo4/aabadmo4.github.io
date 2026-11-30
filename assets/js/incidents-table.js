/** Tabla de incidencias por tipo y fuente, alimentada por el JSON de datos abiertos. */

const SOURCES = ["Ayuntamiento", "DGT"];
const NAMED_TYPES = new Set(["Corte", "Obras"]);
const OTHER_TYPE = "Otros";

const timeFormatter = new Intl.DateTimeFormat("es-ES", {
  dateStyle: "short",
  timeStyle: "short",
  timeZone: "Europe/Madrid",
});

const typeBucket = (tipo) => (NAMED_TYPES.has(tipo) ? tipo : OTHER_TYPE);

/** Devuelve { tipo: { fuente: nº } } agrupando los tipos poco frecuentes en «Otros». */
function countByTypeAndSource(incidents) {
  const counts = {};
  for (const { tipo, fuente } of incidents) {
    const bucket = (counts[typeBucket(tipo)] ??= {});
    bucket[fuente] = (bucket[fuente] ?? 0) + 1;
  }
  return counts;
}

function renderRows(counts) {
  const totals = Object.fromEntries(SOURCES.map((source) => [source, 0]));

  for (const row of document.querySelectorAll("#tabla tbody tr")) {
    let rowTotal = 0;
    for (const cell of row.querySelectorAll("td")) {
      const source = cell.dataset.f;
      if (source === "total") {
        cell.textContent = rowTotal;
        continue;
      }
      const value = counts[row.dataset.tipo]?.[source] ?? 0;
      cell.textContent = value;
      rowTotal += value;
      totals[source] += value;
    }
  }
  return totals;
}

function renderTotals(totals) {
  for (const source of SOURCES) {
    document.getElementById(`t-${source}`).textContent = totals[source];
  }
  const grandTotal = SOURCES.reduce((sum, source) => sum + totals[source], 0);
  document.getElementById("t-total").textContent = grandTotal;
}

function renderTimestamp(isoDate) {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return;
  const time = document.getElementById("sync");
  time.dateTime = isoDate;
  time.textContent = timeFormatter.format(date);
}

export function renderTable({ incidencias, actualizado }) {
  const totals = renderRows(countByTypeAndSource(incidencias));
  renderTotals(totals);
  renderTimestamp(actualizado);
}
