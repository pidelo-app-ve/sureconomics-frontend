/**
 * Moverse por el tiempo y comparar (`comparar.js`), con las respuestas grabadas del backend:
 * `npm run test:entorno` (y `npm test`). Lo que más importa: que el día sacado de las
 * series diga lo mismo que el resumen que calcula el servidor para ese día.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  MODOS_DE_COMPARAR,
  cambiosEntre,
  diaDeLasSeries,
  diferencia,
  dominioComun,
  fechaDeComparacion,
  fusionarDia,
  mesAntes,
  miniCurva,
  prepararSeries,
  tablaDelDia,
  tendenciaDeSerie,
} from "./comparar.js";

const grabada = (nombre) => JSON.parse(readFileSync(new URL(`../../../pruebas/respuestas/entorno/${nombre}`, import.meta.url), "utf8")).respuesta.data;
const HISTORIA = grabada("historia-areas.json");
const TASAS = grabada("tasa-historia.json");
const METODO = grabada("metodologia.json");
const RESUMEN = grabada("resumen.json");
const RESUMEN_1_SEP = grabada("resumen-2026-09-01.json");
const AREAS = RESUMEN.areas.map(({ id, nombre, peso }) => ({ id, nombre, peso }));
const SERIES = prepararSeries(HISTORIA, TASAS);
const PERIODO = { desde: "2026-09-01", hasta: "2026-11-30" };
const opciones = { metodo: METODO, areas: AREAS, pesoAncla: RESUMEN.ancla_riesgo_pais.peso };

test("el día sacado de las series dice lo mismo que el resumen del servidor", () => {
  for (const resumen of [RESUMEN, RESUMEN_1_SEP, grabada("resumen-2026-11-03.json")]) {
    const dia = diaDeLasSeries(SERIES, resumen.fecha, opciones);
    assert.equal(dia.general.valor, resumen.general.valor, `general del ${resumen.fecha}`);
    assert.equal(dia.general.banda, resumen.general.banda);
    assert.equal(dia.general.color, resumen.general.color);
    assert.equal(dia.general.incertidumbre, resumen.general.incertidumbre);
    assert.equal(dia.lectura_propia, resumen.lectura_propia);
    assert.equal(dia.ancla_riesgo_pais.valor, resumen.ancla_riesgo_pais.valor);
    assert.deepEqual(dia.general.tendencia?.flecha ?? null, resumen.general.tendencia?.flecha ?? null);
    if (resumen.general.tendencia) assert.ok(Math.abs(dia.general.tendencia.cambio_7d - resumen.general.tendencia.cambio_7d) < 1e-9);
    for (const a of resumen.areas) {
      const mia = dia.areas.find((x) => x.id === a.id);
      assert.equal(mia.valor, a.valor, `${a.id} del ${resumen.fecha}`);
      assert.equal(mia.banda, a.banda);
      assert.equal(mia.tendencia?.flecha ?? null, a.tendencia?.flecha ?? null, `tendencia de ${a.id} del ${resumen.fecha}`);
    }
    assert.equal(dia.tasa.valor, resumen.tasa.valor);
    assert.deepEqual(dia.tasa.rango, resumen.tasa.rango);
    assert.equal(dia.tasa.rendimiento_minimo_usd, resumen.tasa.rendimiento_minimo_usd, "el rendimiento, de la serie");
    if (resumen.tasa.cambio_7d === null) assert.equal(dia.tasa.cambio_7d, null);
    else assert.ok(Math.abs(dia.tasa.cambio_7d - resumen.tasa.cambio_7d) < 1e-9);
  }
  assert.deepEqual(diaDeLasSeries(SERIES, "2026-08-31", opciones), null);
  assert.deepEqual(
    diaDeLasSeries(SERIES, "2026-11-30", opciones).areas.map((a) => a.id),
    ["ECO", "POL", "LEG", "SOC", "TEC", "ECL"],
    "el orden del método, no el alfabético del JSON",
  );
});

test("sin el método, el día de las series no inventa banda ni tendencia", () => {
  const dia = diaDeLasSeries(SERIES, "2026-11-30", { areas: AREAS });
  assert.equal(dia.general.banda, null);
  assert.equal(dia.general.tendencia, null);
  assert.equal(dia.tasa.cambio_7d, null);
});

test("la tendencia de una serie, con la ventana y el umbral del método", () => {
  const regla = { dias: 2, umbral_puntos: 1 };
  assert.deepEqual(tendenciaDeSerie([10, 10, 12], 2, regla), { cambio_7d: 2, flecha: "sube" });
  assert.equal(tendenciaDeSerie([10, 10, 9.5], 2, regla).flecha, "estable");
  assert.equal(tendenciaDeSerie([10, 10, 8], 2, regla).flecha, "baja");
  assert.equal(tendenciaDeSerie([10, 10], 1, regla), null, "sin historia suficiente");
  assert.equal(tendenciaDeSerie([10, null, 12], 2, regla).flecha, "sube");
  assert.equal(tendenciaDeSerie([10, 10, 12], 2, null), null);
});

test("el resumen del día manda; si es de otro día, lo que falta queda pendiente", () => {
  const deSeries = diaDeLasSeries(SERIES, "2026-11-29", opciones);
  const fusion = fusionarDia(deSeries, RESUMEN);
  assert.equal(fusion.pendiente, true);
  assert.equal(fusion.fecha, "2026-11-29");
  assert.equal(fusion.areas[0].confianza, RESUMEN.areas[0].confianza, "lo que no está en las series, el último conocido");
  assert.equal(fusion.tasa.rendimiento_minimo_usd, deSeries.tasa.rendimiento_minimo_usd, "el de la serie, que sí es de ese día");
  const mismo = fusionarDia(diaDeLasSeries(SERIES, "2026-11-30", opciones), RESUMEN);
  assert.equal(mismo.pendiente, false);
  assert.equal(mismo.general, RESUMEN.general, "es el del servidor");
  assert.equal(fusionarDia(null, null), null);
  assert.equal(fusionarDia(null, RESUMEN).pendiente, false, "sin series, el resumen tal cual");
});

test("la fecha con que se compara, siempre dentro del periodo", () => {
  assert.deepEqual(MODOS_DE_COMPARAR.map((m) => m.clave), ["", "semana", "mes", "inicio", "otra"]);
  assert.equal(fechaDeComparacion("semana", "2026-11-30", PERIODO), "2026-11-23");
  assert.equal(fechaDeComparacion("mes", "2026-11-30", PERIODO), "2026-10-30");
  assert.equal(fechaDeComparacion("mes", "2026-09-20", PERIODO), "2026-09-01", "antes del periodo, su primer día");
  assert.equal(fechaDeComparacion("inicio", "2026-11-30", PERIODO), "2026-09-01");
  assert.equal(fechaDeComparacion("otra", "2026-11-30", PERIODO, "2026-10-15"), "2026-10-15");
  assert.equal(fechaDeComparacion("otra", "2026-11-30", PERIODO, ""), null, "otra fecha a medio escribir, sin comparar");
  assert.equal(fechaDeComparacion("", "2026-11-30", PERIODO), null);
  assert.equal(mesAntes("2026-03-31"), "2026-02-28");
  assert.equal(mesAntes("2026-01-15"), "2025-12-15");
});

test("qué cuenta como mejora: subir en el termómetro, bajar en la tasa", () => {
  assert.equal(diferencia(43.5, 44.5).sentido, "empeora");
  assert.equal(diferencia(44.5, 43.5).sentido, "mejora");
  assert.equal(diferencia(25.1, 24.2, { menorEsMejor: true }).sentido, "empeora", "la tasa sube: peor");
  assert.equal(diferencia(24.2, 25.1, { menorEsMejor: true }).sentido, "mejora");
  assert.equal(diferencia(43.54, 43.52).sentido, "igual", "lo que no se ve con un decimal es igual");
  assert.equal(diferencia(43.54, 43.52, { dec: 2 }).sentido, "mejora", "con dos decimales, sí se ve");
  assert.equal(diferencia(null, 43), null);
  assert.equal(diferencia(1, undefined), null);
});

test("qué cambió entre dos fechas: áreas de más a menos movidas e hitos del tramo", () => {
  const c = cambiosEntre(SERIES, HISTORIA.hitos, "2026-11-23", "2026-11-30", AREAS);
  assert.equal(c.areas.length, 6);
  for (let k = 1; k < c.areas.length; k += 1) assert.ok(Math.abs(c.areas[k - 1].d) >= Math.abs(c.areas[k].d));
  assert.ok(c.hitos.every((h) => h.fecha > "2026-11-23" && h.fecha <= "2026-11-30"));
  assert.deepEqual(c.hitos.map((h) => h.fecha), [...c.hitos.map((h) => h.fecha)].sort().reverse());
  assert.ok(c.hitos.length > 0, "a fines de noviembre hubo hitos");
  const alReves = cambiosEntre(SERIES, HISTORIA.hitos, "2026-11-30", "2026-11-23", AREAS);
  assert.deepEqual(alReves.hitos, c.hitos, "el tramo es el mismo aunque la comparada sea posterior");
  assert.equal(alReves.areas[0].d, -c.areas[0].d);
});

test("las mini curvas: un eje común y la posición de cada día", () => {
  const dom = dominioComun(Object.values(SERIES.areas));
  for (const vs of Object.values(SERIES.areas)) assert.ok(vs.every((v) => v === null || (v > dom.min && v < dom.max)));
  const curva = miniCurva([10, 20, null, 30], { min: 10, max: 30 }, 120, 36);
  assert.equal((curva.d.match(/M/g) ?? []).length, 2, "un hueco corta el trazo");
  assert.deepEqual(curva.en(0), { x: 0, y: 100 });
  assert.deepEqual(curva.en(3), { x: 100, y: 0 });
  assert.equal(curva.en(2), null);
  assert.deepEqual(dominioComun([[null]]), { min: 0, max: 1 });
});

test("copiar los números del día: una tabla de texto con dos decimales", () => {
  const texto = tablaDelDia({ ...RESUMEN });
  const filas = Object.fromEntries(texto.split("\n").slice(1).map((l) => l.split("\t")));
  assert.match(texto, /^Termómetro de Venezuela · 30 de noviembre de 2026/);
  assert.equal(filas["Número general"], "46,17");
  assert.equal(filas["Lectura propia"], "53,44");
  assert.equal(filas["Ancla de riesgo país"], "24,37");
  assert.equal(filas["Tasa de Riesgo (pp)"], "30,74");
  assert.equal(filas["Rango (pp)"], "24,72 a 44,68");
  assert.equal(filas["Rendimiento mínimo en dólares (%)"], "39,89");
  assert.equal(filas["Económico"], "49,84");
  assert.equal(filas["Ecológico"], "46,81");
  assert.equal(tablaDelDia(null), "");
  assert.doesNotMatch(tablaDelDia({ fecha: "2026-01-01", general: { valor: -1.5 }, areas: [] }), /−/, "el menos de teclado, para la hoja de cálculo");
});
