/**
 * Calles y vías que el panel reconoce: patrón sobre el nombre normalizado
 * (sin tildes y en minúsculas) y etiqueta que se muestra.
 * Para reconocer otra calle, añade una línea.
 */
export const ROADS = Object.freeze([
  { pattern: /\bcoso\b/, label: "Coso" },
  { pattern: /pedro cerbuna/, label: "Pedro Cerbuna" },
  { pattern: /maria agustin/, label: "Paseo María Agustín" },
  { pattern: /avenida de valencia/, label: "Avenida de Valencia" },
  { pattern: /ronda de la hispanidad/, label: "Ronda de la Hispanidad" },
  { pattern: /ronda norte/, label: "Ronda Norte" },
  { pattern: /avenida de cataluna/, label: "Avenida de Cataluña" },
  { pattern: /avenida de navarra/, label: "Avenida de Navarra" },
  { pattern: /avenida de madrid/, label: "Avenida de Madrid" },
  { pattern: /\ba-2\b/, label: "A-2" },
  { pattern: /\bap-68\b/, label: "AP-68" },
  { pattern: /\bz-30\b/, label: "Z-30" },
  { pattern: /\bz-40\b/, label: "Z-40" },
]);
