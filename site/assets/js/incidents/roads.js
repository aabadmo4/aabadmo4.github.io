/**
 * Calles y vías que el panel reconoce: patrón sobre el nombre normalizado (sin tildes y en
 * minúsculas), nombre completo para la lista y nombre corto para el esquema, con la posición
 * del marcador en el SVG (viewBox 0 0 420 340) y hacia qué lado va su nombre.
 * Es un esquema, no un plano: las posiciones indican la orientación aproximada.
 * Para reconocer otra calle, añade una línea.
 */
export const ROADS = Object.freeze([
  { pattern: /\bcoso\b/, label: "Coso", short: "Coso", x: 214, y: 189, anchor: "start" },
  { pattern: /pedro cerbuna/, label: "Pedro Cerbuna", short: "P. Cerbuna", x: 176, y: 198, anchor: "end" },
  { pattern: /maria agustin/, label: "Paseo María Agustín", short: "Mª Agustín", x: 172, y: 150, anchor: "end" },
  { pattern: /avenida de valencia/, label: "Avenida de Valencia", short: "Av. Valencia", x: 214, y: 262, anchor: "start" },
  { pattern: /ronda de la hispanidad/, label: "Ronda de la Hispanidad", short: "Hispanidad", x: 151, y: 224, anchor: "start" },
  { pattern: /ronda norte/, label: "Ronda Norte", short: "R. Norte", x: 210, y: 100, anchor: "middle" },
  { pattern: /avenida de cataluna/, label: "Avenida de Cataluña", short: "Av. Cataluña", x: 249, y: 70, anchor: "start" },
  { pattern: /avenida de navarra/, label: "Avenida de Navarra", short: "Av. Navarra", x: 168, y: 90, anchor: "end" },
  { pattern: /avenida de madrid/, label: "Avenida de Madrid", short: "Av. Madrid", x: 60, y: 194, anchor: "start" },
  { pattern: /\ba-2\b/, label: "A-2", short: "A-2", x: 372, y: 128, anchor: "end" },
  { pattern: /\bap-68\b/, label: "AP-68", short: "AP-68", x: 78, y: 68, anchor: "start" },
  { pattern: /\bz-30\b/, label: "Z-30", short: "Z-30", x: 330, y: 170, anchor: "start" },
  { pattern: /\bz-40\b/, label: "Z-40", short: "Z-40", x: 410, y: 170, anchor: "end" },
]);
