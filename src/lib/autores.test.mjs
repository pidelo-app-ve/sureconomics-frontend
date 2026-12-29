// Lo que se dice de quien firma (`autores.js`): en la página, en Google y en «Quiénes somos».
import assert from "node:assert/strict";
import test from "node:test";
import { BLOQUES, bloquesDe, cargoDe, desdeCuando, inicialesDe, metaDeAutor, personasDelBloque, presentacionDe } from "./autores.js";

const ana = { slug: "ana", nombre: "Ana Pérez", cargo: "Analista", cargo_en: "Analyst", linea: "Economista.", bio: "Cubre energía." };

test("en inglés, lo que esté traducido; lo demás, en español", () => {
  assert.equal(cargoDe(ana, "en"), "Analyst");
  assert.equal(cargoDe({ cargo: "Analista" }, "en"), "Analista");
  assert.equal(presentacionDe({ ...ana, linea_en: "Economist." }, "en"), "Economist.");
  assert.equal(presentacionDe(ana, "en"), "Cubre energía.");
});

test("sin biografía aprobada, su línea; sin nada, nada", () => {
  assert.equal(presentacionDe(ana), "Cubre energía.");
  assert.equal(presentacionDe({ ...ana, bio: null }), "Economista.");
  assert.equal(presentacionDe({ nombre: "X" }), "");
});

test("el título de su página no repite la marca ni deja una coma suelta", () => {
  assert.equal(metaDeAutor(ana).titulo, "Ana Pérez, Analista — SurEconomics");
  assert.equal(metaDeAutor({ nombre: "Ana Pérez" }).titulo, "Ana Pérez — SurEconomics");
  assert.equal(metaDeAutor({ nombre: "Redacción SurEconomics", organizacion: true, cargo: "La firma de la casa" }).titulo, "Redacción SurEconomics");
  assert.equal(metaDeAutor({ nombre: "Ana Pérez" }).descripcion, "Las noticias y los análisis de Ana Pérez en SurEconomics.");
});

test("cada bloque, en su orden", () => {
  const gente = [{ slug: "b", grupos: { equipo: 2 } }, { slug: "a", grupos: { equipo: 1, junta: 1 } }, { slug: "c" }];
  assert.deepEqual(personasDelBloque(gente, "equipo").map((p) => p.slug), ["a", "b"]);
  assert.equal(Object.keys(BLOQUES).length, 6);
});

test("sus bloques, en el orden de la mancheta, y desde cuándo publica", () => {
  assert.deepEqual(bloquesDe({ grupos: { colaboradores: 1, junta: 2 } }), ["junta", "colaboradores"]);
  assert.deepEqual(bloquesDe({}), []);
  // La medianoche del 1 en UTC todavía es el mes anterior en Caracas.
  assert.equal(desdeCuando({ desde: "2026-11-01T01:00:00+00:00" }), "octubre de 2026");
  assert.equal(desdeCuando({ desde: "2026-11-01T12:00:00+00:00" }, "en"), "November 2026");
  assert.equal(desdeCuando({ desde: null }), "");
});

test("las iniciales de quien no tiene foto", () => {
  assert.equal(inicialesDe("María Fernanda Hernández"), "MH");
  assert.equal(inicialesDe("Óscar"), "Ó");
  assert.equal(inicialesDe(""), "SE");
});
