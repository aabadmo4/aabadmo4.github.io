import { initReveal } from "./reveal.js";
import { SNAPSHOT, renderMap } from "./incidents-map.js";
import { renderTable } from "./incidents-table.js";

const DATA_URL = "https://obraseincidenciaszaragoza.es/data/incidencias.json";

/** Sustituye la instantánea por los datos en vivo. Si falla, la instantánea se queda. */
async function loadLiveData() {
  try {
    const response = await fetch(DATA_URL, { cache: "no-store" });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const data = await response.json();
    renderMap(data.incidencias);
    renderTable(data);
  } catch {
    /* sin conexión o sin permiso CORS: se mantiene la instantánea */
  }
}

initReveal();
renderMap(SNAPSHOT);
loadLiveData();
