/** La lógica de la consulta privada (`flujo.js`): saltos, finales y lo que se manda. `npm test`. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { paraEnviar, preguntaLista, terminaEn, visibles } from "./flujo.js";

const NO = "No lo conozco";
const CONTACTO = "Me tocó";
const DEF = {
  municipios: { Miranda: ["Sucre", "Chacao"] },
  fuera_de_venezuela: "Fuera",
  preguntas: [
    { id: "p1", campos: [{ clave: "e", tipo: "estado", termina: ["Fuera"] }, { clave: "m", tipo: "municipio", de: "e" }] },
    { id: "p5", campos: [{ clave: "p5", tipo: "unica", opciones: ["Sí", NO] }] },
    { id: "p6", si: { clave: "p5", no_en: [NO] }, campos: [{ clave: "p6", tipo: "unica", opciones: [CONTACTO, "Noticias"] }] },
    { id: "p7", si: { clave: "p6", en: [CONTACTO] }, campos: [{ clave: "p7", tipo: "multiple", opciones: ["a", "b"] }] },
    { id: "p12", campos: [{ clave: "p12", tipo: "unica", opciones: ["x"] }] },
  ],
};

test("quien no conoce el plan salta de la 5 a la 12", () => {
  assert.deepEqual(visibles(DEF, { p5: NO }).map((p) => p.id), ["p1", "p5", "p12"]);
  assert.deepEqual(visibles(DEF, { p5: "Sí", p6: CONTACTO }).map((p) => p.id), ["p1", "p5", "p6", "p7", "p12"]);
  assert.deepEqual(visibles(DEF, { p5: "Sí", p6: "Noticias" }).map((p) => p.id), ["p1", "p5", "p6", "p12"]);
});

test("quien vive fuera termina sin elegir municipio", () => {
  const p1 = DEF.preguntas[0];
  assert.equal(preguntaLista(p1, { e: "Fuera" }), true);
  assert.equal(terminaEn(p1, { e: "Fuera" }), true);
  assert.equal(preguntaLista(p1, { e: "Miranda" }), false);
  assert.equal(preguntaLista(p1, { e: "Miranda", m: "Sucre" }), true);
});

test("lo que se manda deja fuera las respuestas de preguntas que ya no tocan", () => {
  const r = { e: "Miranda", m: "Sucre", p5: NO, p6: CONTACTO, p7: ["a"], p12: "x" };
  assert.deepEqual(paraEnviar(DEF, r), { p0: true, e: "Miranda", m: "Sucre", p5: NO, p12: "x" });
  assert.deepEqual(paraEnviar(DEF, { e: "Fuera", m: "Sucre" }), { p0: true, e: "Fuera" });
});
