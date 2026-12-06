/** Punto de entrada: localiza los elementos de la página y conecta cada módulo con ellos. */

import { initReveal } from "./ui/reveal.js";
import { SNAPSHOT, fetchIncidents } from "./incidents/source.js";
import { renderMap } from "./incidents/map.js";
import { renderTable } from "./incidents/table.js";

const mapTargets = {
  markers: document.getElementById("mk"),
  summary: document.getElementById("avisos"),
};
const tableTargets = {
  table: document.querySelector("#tabla table"),
  timestamp: document.getElementById("sync"),
};

/** Sustituye la instantánea por los datos en vivo. Si falla, la instantánea se queda. */
async function loadLiveData() {
  try {
    const data = await fetchIncidents();
    renderMap(data.incidencias, mapTargets);
    renderTable(data, tableTargets);
  } catch (error) {
    // Sin conexión, sin permiso CORS o JSON inesperado: se mantiene la instantánea.
    console.info("Obras e Incidencias: se muestra la instantánea.", error);
  }
}

initReveal();
renderMap(SNAPSHOT, mapTargets);
loadLiveData();
