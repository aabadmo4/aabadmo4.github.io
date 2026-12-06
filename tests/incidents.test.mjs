/** Widget de Obras e Incidencias: clasificación, recuento por vía y por fuente, y carga de datos. */

import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { describe, test } from "node:test";
import { KINDS, kindOf } from "../site/assets/js/incidents/kinds.js";
import { tally } from "../site/assets/js/incidents/map.js";
import { ROADS } from "../site/assets/js/incidents/roads.js";
import { SNAPSHOT, fetchIncidents } from "../site/assets/js/incidents/source.js";
import { countByKindAndSource } from "../site/assets/js/incidents/table.js";

describe("kindOf", () => {
  test("corte y obras se reconocen; todo lo demás es «otro»", () => {
    assert.equal(kindOf("Corte"), "corte");
    assert.equal(kindOf("Obras"), "obra");
    for (const tipo of ["Evento", "Otros", "", undefined, null]) assert.equal(kindOf(tipo), "otro");
  });

  test("KINDS va de más a menos grave", () => assert.deepEqual(KINDS, ["corte", "obra", "otro"]));
});

describe("ROADS", () => {
  test("cada vía tiene patrón, posición dentro del mapa y etiqueta", async () => {
    const html = await readFile(new URL("../site/index.html", import.meta.url), "utf8");
    const [, , width, height] = html.match(/<svg[^>]*viewBox="([^"]+)"/)[1].split(/\s+/).map(Number);
    for (const road of ROADS) {
      assert.ok(road.pattern instanceof RegExp, road.label);
      assert.ok(road.x >= 0 && road.x <= width && road.y >= 0 && road.y <= height, `${road.label} fuera del mapa`);
      assert.ok(["start", "middle", "end"].includes(road.anchor), road.label);
    }
  });

  test("no hay etiquetas repetidas", () => {
    const labels = ROADS.map((r) => r.label);
    assert.equal(new Set(labels).size, labels.length);
  });
});

describe("tally", () => {
  const counts = (result, label) => result.active.find((r) => r.label === label)?.counts;

  test("reconoce la vía aunque cambien tildes y mayúsculas", () => {
    const result = tally([{ nombre: "PASEO DE MARIA AGUSTÍN", tipo: "Obras" }]);
    assert.deepEqual(counts(result, "Mª Agustín"), { corte: 0, obra: 1, otro: 0 });
  });

  test("si el nombre no encaja, busca en el título", () => {
    const result = tally([{ nombre: "Tramo 4", titulo: "Corte en la Z-30", tipo: "Corte" }]);
    assert.equal(counts(result, "Z-30").corte, 1);
  });

  test("los avisos sin vía conocida se cuentan aparte", () => {
    const result = tally([{ nombre: "Calle Inventada", tipo: "Corte" }, { tipo: "Obras" }]);
    assert.equal(result.active.length, 0);
    assert.equal(result.elsewhere, 2);
  });

  test("ordena por cortes, luego obras, luego total", () => {
    const result = tally([
      { nombre: "Coso", tipo: "Obras" },
      { nombre: "Coso", tipo: "Obras" },
      { nombre: "Avenida de Valencia", tipo: "Corte" },
      { nombre: "Ronda Norte", tipo: "Obras" },
      { nombre: "Ronda Norte", tipo: "Evento" },
      { nombre: "Ronda Norte", tipo: "Evento" },
    ]);
    assert.deepEqual(result.active.map((r) => r.label), ["Av. Valencia", "Coso", "R. Norte"]);
  });

  test("no modifica el catálogo de vías", () => {
    tally([{ nombre: "Coso", tipo: "Corte" }]);
    assert.equal("counts" in ROADS[0], false);
  });

  test("la instantánea coincide con la tabla del HTML: 6 cortes y 2 obras", () => {
    const result = tally(SNAPSHOT);
    const sum = (kind) => result.active.reduce((n, r) => n + r.counts[kind], 0);
    assert.equal(sum("corte"), 6);
    assert.equal(sum("obra"), 2);
    assert.equal(result.elsewhere, 0);
  });
});

describe("countByKindAndSource", () => {
  test("agrupa por tipo clasificado y por fuente", () => {
    const result = countByKindAndSource([
      { tipo: "Corte", fuente: "DGT" },
      { tipo: "Corte", fuente: "DGT" },
      { tipo: "Corte", fuente: "Ayuntamiento" },
      { tipo: "Evento", fuente: "Ayuntamiento" },
      { tipo: "Otros", fuente: "Ayuntamiento" },
    ]);
    assert.deepEqual(result, {
      corte: { DGT: 2, Ayuntamiento: 1 },
      otro: { Ayuntamiento: 2 },
    });
  });
});

describe("fetchIncidents", () => {
  const respond = (t, body, { ok = true, status = 200 } = {}) =>
    t.mock.method(globalThis, "fetch", async () => ({ ok, status, json: async () => body }));

  test("devuelve los datos si tienen la forma esperada", async (t) => {
    const data = { incidencias: [{ nombre: "Coso", tipo: "Corte" }], actualizado: "2026-12-06T08:00:00Z" };
    respond(t, data);
    assert.deepEqual(await fetchIncidents("https://example.com/x.json"), data);
  });

  test("pide los datos sin caché", async (t) => {
    const mock = respond(t, { incidencias: [] });
    await fetchIncidents("https://example.com/x.json");
    assert.equal(mock.mock.calls[0].arguments[1].cache, "no-store");
  });

  test("falla con un error HTTP", async (t) => {
    respond(t, {}, { ok: false, status: 503 });
    await assert.rejects(fetchIncidents("https://example.com/x.json"), /HTTP 503/);
  });

  for (const [name, body] of [
    ["sin «incidencias»", { otra: [] }],
    ["«incidencias» no es una lista", { incidencias: "x" }],
    ["con elementos nulos", { incidencias: [null] }],
    ["null", null],
  ]) {
    test(`rechaza un JSON ${name}`, async (t) => {
      respond(t, body);
      await assert.rejects(fetchIncidents("https://example.com/x.json"), /Formato de datos inesperado/);
    });
  }
});
