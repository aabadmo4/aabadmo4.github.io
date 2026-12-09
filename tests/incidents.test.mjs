/** Widget de Obras e Incidencias: clasificación, recuento por vía y por fuente, y carga de datos. */

import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { describe, test } from "node:test";
import { KINDS, kindOf } from "../site/assets/js/incidents/kinds.js";
import { ROADS } from "../site/assets/js/incidents/roads.js";
import * as source from "../site/assets/js/incidents/source.js";
import { TOP, quantity, tally } from "../site/assets/js/incidents/streets.js";
import { countByKind, countBySource } from "../site/assets/js/incidents/summary.js";

const { fetchIncidents } = source;

describe("kindOf", () => {
  test("corte y obras se reconocen; todo lo demás es «otro»", () => {
    assert.equal(kindOf("Corte"), "corte");
    assert.equal(kindOf("Obras"), "obra");
    for (const tipo of ["Evento", "Otros", "", undefined, null]) assert.equal(kindOf(tipo), "otro");
  });

  test("KINDS va de más a menos grave", () => assert.deepEqual(KINDS, ["corte", "obra", "otro"]));
});

describe("ROADS", () => {
  test("cada vía tiene patrón, nombres y una posición dentro del esquema", async () => {
    const html = await readFile(new URL("../site/index.html", import.meta.url), "utf8");
    const [, , width, height] = html.match(/<svg class="esquema" viewBox="([^"]+)"/)[1].split(/\s+/).map(Number);
    for (const road of ROADS) {
      assert.ok(road.pattern instanceof RegExp, road.label);
      assert.ok(road.label && road.short, `${road.label}: faltan nombres`);
      assert.ok(road.x >= 0 && road.x <= width && road.y >= 0 && road.y <= height, `${road.label} fuera del esquema`);
      assert.ok(["start", "middle", "end"].includes(road.anchor), road.label);
    }
  });

  test("no hay etiquetas repetidas", () => {
    for (const field of ["label", "short"]) {
      const values = ROADS.map((r) => r[field]);
      assert.equal(new Set(values).size, values.length, field);
    }
  });
});

describe("tally", () => {
  const counts = (result, label) => result.find((r) => r.label === label)?.counts;

  test("reconoce la vía aunque cambien tildes y mayúsculas", () => {
    const result = tally([{ nombre: "PASEO DE MARIA AGUSTÍN", tipo: "Obras" }]);
    assert.deepEqual(counts(result, "Paseo María Agustín"), { corte: 0, obra: 1, otro: 0 });
  });

  test("si el nombre no encaja, busca en el título", () => {
    const result = tally([{ nombre: "Tramo 4", titulo: "Corte en la Z-30", tipo: "Corte" }]);
    assert.equal(counts(result, "Z-30").corte, 1);
  });

  test("reconoce los nombres tal como vienen en el JSON real", () => {
    const result = tally([
      { nombre: "Calle del Coso", tipo: "Corte" },
      { nombre: "Calle Pedro Cerbuna", tipo: "Corte" },
      { nombre: "Avenida de Valencia", tipo: "Suministro" },
      { nombre: "Calle Maestro Tomás Bretón", tipo: "Obras" },
    ]);
    assert.deepEqual(result.map((r) => r.label).sort(), ["Avenida de Valencia", "Calle del Coso".replace("Calle del ", ""), "Pedro Cerbuna"].sort());
    assert.equal(counts(result, "Avenida de Valencia").otro, 1);
  });

  test("los avisos sin calle conocida no salen en la lista", () => {
    assert.deepEqual(tally([{ nombre: "Calle Inventada", tipo: "Corte" }, { tipo: "Obras" }]), []);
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
    assert.deepEqual(result.map((r) => r.label), ["Avenida de Valencia", "Coso", "Ronda Norte"]);
  });

  test("no modifica el catálogo de vías", () => {
    tally([{ nombre: "Coso", tipo: "Corte" }]);
    assert.equal("counts" in ROADS[0], false);
  });

  test("el panel enseña pocas calles y con el texto en singular o plural", () => {
    assert.ok(TOP >= 3 && TOP <= 10);
    assert.equal(quantity(1, "corte"), "1 corte");
    assert.equal(quantity(2, "obra"), "2 obras");
    assert.equal(quantity(1, "otro"), "1 otro aviso");
  });
});

describe("recuentos del panel", () => {
  const incidents = [
    { tipo: "Corte", fuente: "DGT" },
    { tipo: "Corte", fuente: "DGT" },
    { tipo: "Corte", fuente: "Ayuntamiento" },
    { tipo: "Evento", fuente: "Ayuntamiento" },
    { tipo: "Otros", fuente: "Ayuntamiento" },
  ];

  test("por tipo clasificado", () => {
    assert.deepEqual(countByKind(incidents), { corte: 3, otro: 2 });
  });

  test("por fuente", () => {
    assert.deepEqual(countBySource(incidents), { DGT: 2, Ayuntamiento: 3 });
  });
});

describe("panel en index.html", () => {
  const read = () => readFile(new URL("../site/index.html", import.meta.url), "utf8");

  test("tiene los elementos que usa main.js y una cifra por cada tipo", async () => {
    const html = await read();
    for (const id of ["panel", "vias", "sync", "marcadores"]) assert.match(html, new RegExp(`id="${id}"`), id);
    for (const kind of KINDS) assert.match(html, new RegExp(`data-kind="${kind}"`), kind);
    for (const state of ["cargando", "error", "listo"]) assert.match(html, new RegExp(`data-when="${state}"`), state);
  });

  test("el HTML no trae cifras escritas a mano que se queden viejas", async () => {
    const html = await read();
    assert.match(html, /data-kind="corte">0</);
    assert.doesNotMatch(html, /instantánea|snapshot/i);
    assert.equal("SNAPSHOT" in source, false);
  });

  test("nunca se muestra el recuento de avisos «sin ubicar» ni «en otras calles»", async () => {
    const files = ["index.html", "assets/js/incidents/streets.js", "assets/js/incidents/summary.js", "assets/js/main.js"];
    for (const file of files) {
      const text = file === "index.html" ? await read() : await readFile(new URL(`../site/${file}`, import.meta.url), "utf8");
      assert.doesNotMatch(text, /sin ubicar|otras calles/i, file);
    }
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
