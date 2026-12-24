/** Las frases y las cuentas del Termómetro público (`frases.js`). `npm test`. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { AREAS, META, SUBPAGINAS, areaPorSlug, cierresPorAnio, fraseDeArea, fraseDeTasa, fraseDelDia, metaDe, preguntas, tramosDeBandas } from "./frases.js";

const grabada = (n) => JSON.parse(readFileSync(new URL(`../../pruebas/respuestas/entorno/publico-${n}.json`, import.meta.url), "utf8")).respuesta.data;
const DATOS = { portada: grabada("resumen"), tasa: grabada("tasa"), metodologia: grabada("metodologia"), POL: grabada("area-pol") };

test("la frase del día dice la fecha, el número, el nivel y las dos puntas", () => {
  const frase = fraseDelDia(DATOS.portada, "es");
  for (const trozo of ["24 de diciembre de 2026", "48,9 de 100", "neutral", "66,0", "44,4"]) assert.ok(frase.includes(trozo), `${trozo}: ${frase}`);
  assert.match(fraseDelDia(DATOS.portada, "en"), /48\.9/);
  assert.match(fraseDeTasa(DATOS.tasa, "es"), /28,0 puntos porcentuales/);
  assert.match(fraseDeArea(DATOS.POL, "es"), /62,5/);
});

test("título y descripción de cada página: propios, del largo que Google enseña, con y sin datos", () => {
  for (const lang of ["es", "en"]) {
    const vistos = new Set();
    for (const pagina of ["portada", "tasa", "metodologia", ...AREAS.map((a) => a.id)]) {
      for (const datos of [DATOS[pagina] ?? null, null]) {
        const { titulo, descripcion } = metaDe(pagina, datos, lang);
        assert.ok(titulo.length <= 65, `${titulo.length}: ${titulo}`);
        assert.ok(descripcion.length >= 70 && descripcion.length <= 165, `${descripcion.length}: ${descripcion}`);
        assert.doesNotMatch(titulo + descripcion, /undefined|NaN|null/);
        vistos.add(titulo);
      }
    }
    assert.equal(vistos.size, 9, "nueve páginas, nueve títulos");
  }
  assert.ok(META.es && META.en);
});

test("cada área tiene su dirección y ninguna choca con las otras páginas", () => {
  assert.equal(SUBPAGINAS.length, 8);
  assert.equal(new Set(SUBPAGINAS).size, 8);
  for (const a of AREAS) assert.equal(areaPorSlug(a.slug).id, a.id);
  assert.ok(!areaPorSlug("inventada"));
});

test("los cierres: el último dato de cada año, el más reciente primero", () => {
  const c = cierresPorAnio(grabada("historia").serie);
  assert.deepEqual(c.map((x) => x.anio).map(Number), [2026, 2025, 2024, 2023, 2022, 2021, 2020, 2019]);
  assert.equal(c[0].valor, grabada("historia").serie.at(-1).valor);
});

test("los niveles cubren de 0 a 100 sin huecos", () => {
  const t = tramosDeBandas(DATOS.portada.semaforo);
  assert.equal(t[0].desde, 0);
  assert.equal(t.at(-1).hasta, 100);
  t.slice(1).forEach((b, i) => assert.equal(b.desde, t[i].hasta));
});

test("las preguntas dicen que la historia es una reconstrucción leída con IA", () => {
  const texto = preguntas(DATOS.portada, "es").flat().join(" ");
  assert.match(texto, /reconstrucción/);
  assert.match(texto, /esos años las leyó una inteligencia artificial/);
});
