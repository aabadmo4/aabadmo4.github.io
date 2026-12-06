/**
 * Vías con marcador en el mapa esquemático: patrón sobre el nombre normalizado
 * (sin tildes y en minúsculas), posición en el SVG y etiqueta.
 * Es un esquema, no un plano: las posiciones indican la orientación aproximada.
 */
export const ROADS = Object.freeze([
  { pattern: /\bcoso\b/, x: 214, y: 189, anchor: "start", label: "Coso" },
  { pattern: /pedro cerbuna/, x: 176, y: 198, anchor: "end", label: "P. Cerbuna" },
  { pattern: /maria agustin/, x: 172, y: 150, anchor: "end", label: "Mª Agustín" },
  { pattern: /avenida de valencia/, x: 214, y: 262, anchor: "start", label: "Av. Valencia" },
  { pattern: /ronda de la hispanidad/, x: 151, y: 224, anchor: "start", label: "Hispanidad" },
  { pattern: /ronda norte/, x: 210, y: 100, anchor: "middle", label: "R. Norte" },
  { pattern: /avenida de cataluna/, x: 249, y: 70, anchor: "start", label: "Av. Cataluña" },
  { pattern: /avenida de navarra/, x: 168, y: 90, anchor: "end", label: "Av. Navarra" },
  { pattern: /avenida de madrid/, x: 60, y: 194, anchor: "start", label: "Av. Madrid" },
  { pattern: /\ba-2\b/, x: 372, y: 128, anchor: "end", label: "A-2" },
  { pattern: /\bap-68\b/, x: 78, y: 68, anchor: "start", label: "AP-68" },
  { pattern: /\bz-30\b/, x: 330, y: 170, anchor: "start", label: "Z-30" },
  { pattern: /\bz-40\b/, x: 410, y: 170, anchor: "end", label: "Z-40" },
]);
