/**
 * Clasificación común de las incidencias. Mapa y tabla la comparten para que
 * un mismo aviso cuente igual en los dos sitios.
 */

/** Tipos que se muestran, de más a menos grave. */
export const KINDS = Object.freeze(["corte", "obra", "otro"]);

const KIND_BY_TYPE = Object.freeze({ Corte: "corte", Obras: "obra" });

/** Traduce el `tipo` del JSON a uno de KINDS; lo que no es corte ni obra es «otro». */
export const kindOf = (tipo) => KIND_BY_TYPE[tipo] ?? "otro";
