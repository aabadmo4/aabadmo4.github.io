/** Origen de los datos de Obras e Incidencias: JSON abierto en vivo. No hay copia de respaldo: unas cifras viejas engañarían. */

export const DATA_URL = "https://obraseincidenciaszaragoza.es/data/incidencias.json";

const TIMEOUT_MS = 8000;

const isValid = (data) =>
  Array.isArray(data?.incidencias) &&
  data.incidencias.every((item) => item !== null && typeof item === "object");

/**
 * Descarga los datos en vivo.
 * @returns {Promise<{incidencias: object[], actualizado?: string}>}
 * @throws si la red falla, tarda demasiado o el JSON no tiene la forma esperada.
 */
export async function fetchIncidents(url = DATA_URL) {
  const signal = AbortSignal.timeout?.(TIMEOUT_MS);
  const response = await fetch(url, { cache: "no-store", signal });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);

  const data = await response.json();
  if (!isValid(data)) throw new TypeError("Formato de datos inesperado");
  return data;
}
