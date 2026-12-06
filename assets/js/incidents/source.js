/** Origen de los datos de Obras e Incidencias: JSON abierto en vivo e instantánea de respaldo. */

export const DATA_URL = "https://obraseincidenciaszaragoza.es/data/incidencias.json";

const TIMEOUT_MS = 8000;

/**
 * Instantánea del 30.11.2026, coherente con la tabla que ya trae el HTML.
 * Se pinta al cargar para que el mapa nunca aparezca vacío.
 */
export const SNAPSHOT = Object.freeze([
  ...Array(3).fill({ nombre: "Calle Pedro Cerbuna", tipo: "Corte" }),
  ...Array(2).fill({ nombre: "Avenida de Valencia", tipo: "Corte" }),
  { nombre: "Coso", tipo: "Corte" },
  { nombre: "Ronda de la Hispanidad", tipo: "Obras" },
  { nombre: "Paseo de María Agustín", tipo: "Obras" },
]);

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
