/** Las frases y las cuentas del Termómetro público (`frases.js`). `npm test`. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { AREAS, META, SUBPAGINAS, areaPorSlug, bajadaDelDia, cambiosDelDia, cierresPorAnio, contrasteDeArea, cuentaDeTasa, cuentaDelTotal, fraseDeArea, fraseDeTasa, fraseDelDia, hitosEnSerie, metaDe, preguntas, titularDeTasa, titularDelDia, tramosDeBandas } from "./frases.js";
import { nivelDe } from "./basico.js";
import { paradasDeNivel, subirMarcas } from "./curva.js";

const grabada = (n) => JSON.parse(readFileSync(new URL(`../../pruebas/respuestas/entorno/publico-${n}.json`, import.meta.url), "utf8")).respuesta.data;
const DATOS = { portada: grabada("resumen"), tasa: grabada("tasa"), metodologia: grabada("metodologia"), POL: grabada("area-pol") };

test("la frase del día dice la fecha, el número, el nivel y las dos puntas", () => {
  const frase = fraseDelDia(DATOS.portada, "es");
  for (const trozo of ["24 de diciembre de 2026", "48,9 de 100", "neutral", "66,0", "46,1"]) assert.ok(frase.includes(trozo), `${trozo}: ${frase}`);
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

/** El resumen de hoy con otro número u otra historia. */
const conHistoria = (valor, comparacion = {}) => ({
  ...DATOS.portada,
  general: { ...DATOS.portada.general, valor },
  comparacion: { ...DATOS.portada.comparacion, maximo: { fecha: "2026-11-14", valor: 60 }, minimo: { fecha: "2020-12-18", valor: 30 }, ...comparacion },
});

test("el titular del día sale de la historia: techo, suelo, cambio del año o nada que contar", () => {
  assert.equal(titularDelDia(DATOS.portada), "Cerca de su punto más alto desde 2019: 15,9 puntos más que hace un año");
  const hace = (valor) => ({ anio: { ...DATOS.portada.comparacion.anio, valor } });
  assert.equal(titularDelDia(conHistoria(60, hace(50))), "En su punto más alto desde 2019: 10,0 puntos más que hace un año");
  assert.equal(titularDelDia(conHistoria(30.4, hace(41))), "Cerca de su punto más bajo desde 2019: 10,6 puntos menos que hace un año");
  assert.equal(titularDelDia(conHistoria(45, hace(45.2))), "Casi igual que hace un año");
  assert.equal(titularDelDia(conHistoria(45, { anio: null })), "Un entorno neutral para invertir");
  assert.match(titularDelDia(DATOS.portada, "en"), /^Near its highest point since 2019: 15\.9 points higher/);
});

test("con un servidor que aún no manda la comparación, la página sale igual", () => {
  const viejo = { ...DATOS.portada, comparacion: undefined };
  assert.equal(titularDelDia(viejo), "Un entorno neutral para invertir");
  assert.match(bajadaDelDia(viejo), /^El entorno para invertir es neutral\. /);
  assert.deepEqual(cambiosDelDia(viejo).map(([r]) => r), ["en una semana"]);
});

test("la bajada no nombra áreas que casi no pesan, y dice si el nivel se estrena", () => {
  const bajada = bajadaDelDia(DATOS.portada);
  assert.match(bajada, /neutral desde el 28 de junio de 2026\./);
  assert.ok(!bajada.includes("ambiental"), bajada);
  assert.match(bajadaDelDia(conHistoria(48, { nivel: { desde: "2026-06-28", estrena: true } })), /no había tocado antes/);
});

test("la cuenta cuadra: las áreas y el riesgo país, con su peso, dan el número", () => {
  const [areas, riesgo, total] = cuentaDelTotal(DATOS.portada);
  const peso = DATOS.portada.ancla_riesgo_pais.peso;
  assert.ok(Math.abs(areas.valor * (1 - peso) + riesgo.valor * peso - total.valor) < 0.01);
  assert.deepEqual([areas.banda, riesgo.banda, total.banda], ["Favorable", "Crítico", "Neutral"]);
  assert.deepEqual(cuentaDelTotal({ ...DATOS.portada, ancla_riesgo_pais: { valor: null, peso } }), []);
});

test("la tasa sumada a la vista da la tasa, y cada barra empieza donde acaba la anterior", () => {
  const filas = cuentaDeTasa(DATOS.tasa);
  const total = filas.at(-1);
  assert.equal(total.aporte, DATOS.tasa.tasa);
  assert.ok(Math.abs(filas.slice(0, -1).reduce((s, f) => s + (f.aporte ?? 0), 0) - total.aporte) < 0.01);
  assert.equal(filas.find((f) => f.clave === "financiamiento_local").aporte, null);
  assert.ok(filas.every((f) => f.desde <= f.hasta && f.desde >= 0));
  assert.equal(titularDeTasa({ serie: [{ valor: 3 }] }), "", "sin un año de serie no hay titular");
});

test("un área dice qué la sostiene y qué la frena", () => {
  assert.match(contrasteDeArea(DATOS.POL), /Relaciones internacionales y sanciones \(99,4\).*Institucionalidad y calidad democrática \(37,3\)/);
});

test("cada hito lleva lo de antes y lo de ocho semanas después, si la serie llega", () => {
  const serie = Array.from({ length: 12 }, (_, k) => ({ fecha: `2026-01-${String(k + 1).padStart(2, "0")}`, valor: 40 + k }));
  const [a, b, c] = hitosEnSerie([{ fecha: "2026-01-02" }, { fecha: "2026-01-10" }, { fecha: "2025-12-01" }], serie);
  assert.deepEqual([a.i, a.antes, a.despues], [1, 40, 49]);
  assert.equal(b.despues, null);
  assert.equal(c.antes, null);
});

test("las marcas de la curva no se pisan", () => {
  const puntos = [{ x: 10, y: 100 }, { x: 16, y: 98 }, { x: 25, y: 99 }, { x: 90, y: 50 }];
  const suben = subirMarcas(puntos, 21);
  const sitios = puntos.map((p, k) => ({ x: p.x, y: p.y - suben[k] }));
  sitios.forEach((p, i) => sitios.slice(i + 1).forEach((q) => assert.ok(Math.hypot(p.x - q.x, p.y - q.y) >= 21)));
  assert.equal(suben[0], 0);
  assert.equal(suben[3], 0);
});

test("cada nivel del método tiene su color, y la curva cambia donde empieza cada uno", () => {
  const { semaforo } = DATOS.portada;
  const hoja = readFileSync(new URL("./niveles.css", import.meta.url), "utf8");
  for (const { banda } of semaforo) {
    assert.ok(hoja.includes(`[data-nivel="${nivelDe(banda)}"]`), banda);
    assert.ok(hoja.includes(`--nivel-${nivelDe(banda)}:`), banda);
  }
  const enParte = paradasDeNivel(semaforo, { min: 20, max: 60 });
  assert.deepEqual(enParte.map((p) => [p.banda, p.desde, p.hasta]), [
    ["Crítico", 0, 0.25],
    ["Desfavorable", 0.25, 0.625],
    ["Neutral", 0.625, 0.9],
    ["Favorable", 0.9, 1],
  ]);
  assert.deepEqual(paradasDeNivel(semaforo, { min: 0, max: 100 }).at(-1), { banda: "Muy favorable", desde: 0.71, hasta: 1 });
});
