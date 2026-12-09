/** Punto de entrada: localiza los elementos de la página y conecta cada módulo con ellos. */

import { initReveal } from "./ui/reveal.js";
import { fetchIncidents } from "./incidents/source.js";
import { renderSchema } from "./incidents/schema.js";
import { renderStreets } from "./incidents/streets.js";
import { renderSummary } from "./incidents/summary.js";

const panel = document.getElementById("panel");

/** El panel enseña uno de sus bloques según `data-estado`: cargando, listo o error. */
const setState = (state) => {
  if (panel) panel.dataset.estado = state;
};

async function loadLiveData() {
  if (!panel) return;
  setState("cargando");
  try {
    const data = await fetchIncidents();
    renderSummary(data, { root: panel, timestamp: document.getElementById("sync") });
    renderSchema(data.incidencias, { markers: document.getElementById("marcadores") });
    renderStreets(data.incidencias, { list: document.getElementById("vias") });
    setState("listo");
  } catch (error) {
    // Sin conexión, sin permiso CORS o JSON inesperado: se avisa y se enlaza a la web.
    console.info("Obras e Incidencias: no se pudieron cargar los datos.", error);
    setState("error");
  }
}

initReveal();
loadLiveData();
