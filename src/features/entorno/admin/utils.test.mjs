/**
 * La lógica pura del termómetro en el panel (`utils.js`): `npm run test:entorno` (y `npm test`).
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  SIN_TASA,
  alAnio,
  bandaDe,
  capasDe,
  claseDeColor,
  conSigno,
  curvaDeContribucion,
  curvaDeHistoria,
  curvaDeTasa,
  dentroDelPeriodo,
  ejeDe,
  etiqueta,
  ESTADOS,
  fechaCorta,
  fechaLarga,
  fechaVecina,
  franjasDelSemaforo,
  hitosEnCurva,
  insumosDeLaTasa,
  lecturasDeLaTasa,
  marcasDeFecha,
  momento,
  nivelDeIncertidumbre,
  numero,
  peso,
  porcentaje,
  pp,
  ppConSigno,
  prepararCurva,
  sumarDias,
  tendenciaLegible,
} from "./utils.js";

const SEMAFORO = [
  { desde: 0, hasta: 29, banda: "Crítico", color: "rojo" },
  { desde: 30, hasta: 44, banda: "Desfavorable", color: "naranja" },
  { desde: 45, hasta: 55, banda: "Neutral", color: "amarillo" },
  { desde: 56, hasta: 70, banda: "Favorable", color: "verde_claro" },
  { desde: 71, hasta: 100, banda: "Muy favorable", color: "verde" },
];
const PERIODO = { desde: "2026-09-01", hasta: "2026-11-30" };

test("los números van con coma decimal, un decimal y el signo menos de verdad", () => {
  assert.equal(numero(43.54), "43,5");
  assert.equal(numero(43.55), "43,6");
  assert.equal(numero(-0.2), "\u22120,2");
  assert.equal(numero(4473, 0), "4473");
  assert.equal(numero(14.91, 2), "14,91");
  assert.equal(numero(null), "—");
  assert.equal(numero(Number.NaN), "—");
  assert.equal(numero("43"), "—", "un texto no es un número");
});

test("un cero redondeado no lleva signo", () => {
  assert.equal(numero(-0.04), "0,0");
  assert.equal(conSigno(-0.04), "0,0");
  assert.equal(conSigno(0), "0,0");
});

test("con signo: más delante cuando sube, menos cuando baja", () => {
  assert.equal(conSigno(0.4), "+0,4");
  assert.equal(conSigno(-0.996), "\u22121,0");
  assert.equal(conSigno(undefined), "—");
});

test("unidades: pp, por ciento y pesos, con espacio que no se parte", () => {
  assert.equal(pp(25.13), "25,1\u00a0pp");
  assert.equal(ppConSigno(-0.2), "\u22120,2\u00a0pp");
  assert.equal(ppConSigno(0.2), "+0,2\u00a0pp");
  assert.equal(porcentaje(34.26), "34,3\u00a0%");
  assert.equal(peso(0.25), "25\u00a0%");
  assert.equal(peso(0.3), "30\u00a0%", "0,3 × 100 no deja decimales de la coma flotante");
  assert.equal(peso(0.125), "12,5\u00a0%");
  assert.equal(pp(null), "—");
  assert.equal(peso(undefined), "—");
});

test("fechas en español, sin depender de la zona horaria", () => {
  assert.equal(fechaLarga("2026-11-30"), "30 de noviembre de 2026");
  assert.equal(fechaLarga("2026-09-01"), "1 de septiembre de 2026");
  assert.equal(fechaCorta("2026-09-01"), "1 sep");
  assert.equal(fechaCorta("2026-12-24", true), "24 dic 2026");
  assert.equal(fechaLarga("ayer"), "—");
  assert.equal(momento("no es una fecha"), "—");
  assert.match(momento("2026-12-02T10:00:00+00:00"), /^2 de diciembre de 2026, \d\d:\d\d$/);
});

test("el día anterior y el siguiente no se salen del periodo", () => {
  assert.equal(sumarDias("2026-11-30", 1), "2026-12-01");
  assert.equal(sumarDias("2026-03-01", -1), "2026-02-28");
  assert.equal(fechaVecina("2026-10-15", -1, PERIODO), "2026-10-14");
  assert.equal(fechaVecina("2026-10-31", 1, PERIODO), "2026-11-01");
  assert.equal(fechaVecina("2026-09-01", -1, PERIODO), null);
  assert.equal(fechaVecina("2026-11-30", 1, PERIODO), null);
  assert.equal(fechaVecina("2026-12-15", -1, PERIODO), null, "una fecha de fuera no tiene vecinas");
  assert.ok(dentroDelPeriodo("2026-11-30", PERIODO));
  assert.ok(!dentroDelPeriodo("2026-11-31x", PERIODO));
  assert.ok(!dentroDelPeriodo("2026-11-30", null));
});

test("el color del semáforo va a su clase; uno desconocido, en gris", () => {
  assert.equal(claseDeColor("verde_claro"), "se-ent-color--verde_claro");
  assert.equal(claseDeColor("morado"), "se-ent-color--sin");
  assert.equal(claseDeColor(undefined), "se-ent-color--sin");
});

test("la banda redondea como el motor: 44,5 ya es Neutral, 44,4 sigue Desfavorable", () => {
  assert.equal(bandaDe(44.5, SEMAFORO).banda, "Neutral");
  assert.equal(bandaDe(44.4, SEMAFORO).banda, "Desfavorable");
  assert.equal(bandaDe(0, SEMAFORO).color, "rojo");
  assert.equal(bandaDe(100, SEMAFORO).color, "verde");
  assert.equal(bandaDe(50, null), null);
  assert.equal(bandaDe(null, SEMAFORO), null);
});

test("la tendencia se lee con flecha, palabra y cambio", () => {
  assert.deepEqual(tendenciaLegible({ cambio_7d: 2.39, flecha: "sube" }), { simbolo: "↑", texto: "sube", detalle: "+2,4 en 7 días", clase: "sube" });
  assert.equal(tendenciaLegible({ cambio_7d: -3, flecha: "baja" }).simbolo, "↓");
  assert.equal(tendenciaLegible({ cambio_7d: 0.1, flecha: "rara" }).texto, "estable");
  const sin = tendenciaLegible(null);
  assert.equal(sin.clase, "sin");
  assert.match(sin.detalle, /7 días/);
});

test("la incertidumbre en palabras", () => {
  assert.equal(nivelDeIncertidumbre(12.4), "baja");
  assert.equal(nivelDeIncertidumbre(34), "media");
  assert.equal(nivelDeIncertidumbre(66.9), "media");
  assert.equal(nivelDeIncertidumbre(67), "alta");
  assert.equal(nivelDeIncertidumbre(null), null);
});

test("una palabra del método que no se conoce sale sin guiones bajos", () => {
  assert.equal(etiqueta(ESTADOS, "en_discusion"), "En discusión");
  assert.equal(etiqueta(ESTADOS, "en_pausa_larga"), "en pausa larga");
  assert.equal(etiqueta(ESTADOS, null), "—");
});

test("capa vacía: no pesa y su parte pasa a las demás", () => {
  const capas = capasDe({
    mezcla: { estructural: 0.1, coyuntural: 0.3, hechos: 0.6 },
    capas: { estructural: null, coyuntural: 40, hechos: 55.2 },
  });
  assert.deepEqual(capas.map((c) => c.clave), ["estructural", "coyuntural", "hechos"]);
  assert.equal(capas[0].sinDato, true);
  assert.equal(capas[0].efectivo, 0);
  assert.equal(capas[1].efectivo.toFixed(4), (0.3 / 0.9).toFixed(4));
  assert.equal(capas[2].efectivo.toFixed(4), (0.6 / 0.9).toFixed(4));
  const vacio = capasDe({ mezcla: { hechos: 1 }, capas: {} });
  assert.ok(vacio.every((c) => c.sinDato && c.efectivo === 0), "sin ninguna capa, nadie pesa");
});

test("las lecturas de la tasa: la que no tiene dato reparte su peso y la base cuadra", () => {
  const tasa = {
    lecturas: { fundamentos: 27.125, mercado: 23.11507626483935, financiamiento_local: null, inversores: 24.8 },
    pesos: { fundamentos: 0.35, mercado: 0.3, financiamiento_local: 0.2, inversores: 0.15 },
  };
  const filas = lecturasDeLaTasa(tasa);
  assert.deepEqual(filas.map((f) => f.clave), ["fundamentos", "mercado", "financiamiento_local", "inversores"]);
  const local = filas.find((f) => f.clave === "financiamiento_local");
  assert.equal(local.sinDato, true);
  assert.equal(local.peso, 0.2, "el peso nominal se sigue viendo");
  assert.equal(local.efectivo, 0);
  assert.equal(filas.reduce((s, f) => s + f.efectivo, 0).toFixed(10), "1.0000000000");
  const base = filas.reduce((s, f) => s + (f.valor ?? 0) * f.efectivo, 0);
  assert.equal(base.toFixed(2), "25.19", "es la base del contrato (25,19)");
});

test("los datos de entrada de la tasa, con su unidad o «sin dato»", () => {
  const filas = Object.fromEntries(insumosDeLaTasa({ embi_pb: 4473, costo_local_pct: null, tasa_sin_riesgo_pct: 4.923 }));
  assert.equal(filas["Riesgo país (EMBI)"], "4473\u00a0pb");
  assert.equal(filas["Costo del financiamiento local"], "sin dato");
  assert.equal(filas["Tasa sin riesgo (bono de EE. UU.)"], "4,92\u00a0%");
  assert.equal(insumosDeLaTasa(null).length, 10);
});

test("el eje: topes y marcas redondos que cubren todos los valores", () => {
  const eje = ejeDe([40.25, 43.71, null, 53.09]);
  assert.ok(eje.min <= 40.25 && eje.max >= 53.09);
  assert.deepEqual(eje.marcas, [40, 45, 50, 55]);
  assert.deepEqual(ejeDe([2.6, 4.8], { incluirCero: true }).marcas[0], 0);
  const plano = ejeDe([5, 5]);
  assert.ok(plano.max > plano.min, "una serie plana no deja el eje sin alto");
  assert.deepEqual(ejeDe([null]).marcas, [0, 1]);
  assert.ok(ejeDe([0.1, 0.3]).marcas.every((m) => String(m).length < 6), "sin restos de la coma flotante");
});

test("las fechas del eje: el 1 y el 15; con muchas, menos", () => {
  const tres = Array.from({ length: 91 }, (_, i) => sumarDias("2026-09-01", i));
  assert.deepEqual(marcasDeFecha(tres).map((m) => m.texto), ["1 sep", "15 sep", "1 oct", "15 oct", "1 nov", "15 nov"]);
  const dos = Array.from({ length: 730 }, (_, i) => sumarDias("2025-01-01", i));
  const marcas = marcasDeFecha(dos);
  assert.ok(marcas.length <= 7);
  assert.ok(marcas.every((m) => / \d{4}$/.test(m.texto)), "saltando meses, con el año");
});

test("la curva: escalas, trazos con huecos y la banda del rango", () => {
  const fechas = ["2026-09-01", "2026-09-02", "2026-09-03", "2026-09-04"];
  const c = prepararCurva({
    fechas,
    series: [{ clave: "a", valores: [10, 20, null, 40] }],
    banda: { bajo: [5, 15, 25, 35], alto: [15, 25, 35, 45] },
    ancho: 452,
    alto: 238,
  });
  assert.equal(c.x(0), 40);
  assert.equal(c.x(3), 440);
  assert.equal(c.y(c.eje.max), 12);
  assert.equal(c.y(c.eje.min), 212);
  assert.equal((c.trazos[0].d.match(/M/g) ?? []).length, 2, "un null corta la línea en dos");
  assert.match(c.relleno, /^M.*Z$/);
  assert.equal(c.indiceEn(0), 0);
  assert.equal(c.indiceEn(1000), 3);
  assert.equal(c.indiceEn(c.x(2) + 3), 2);
  const uno = prepararCurva({ fechas: ["2026-09-01"], series: [{ clave: "a", valores: [3] }], ancho: 100, alto: 100 });
  assert.equal(uno.indiceEn(80), 0, "con un solo día no hay división por cero");
});

test("las franjas del semáforo se recortan al eje", () => {
  const franjas = franjasDelSemaforo(SEMAFORO, { min: 40, max: 55 });
  assert.deepEqual(franjas.map((f) => f.color), ["naranja", "amarillo"]);
  assert.equal(franjas[0].desde, 40);
  assert.equal(franjas[0].hasta, 44.5);
  assert.equal(franjas[1].hasta, 55);
  assert.deepEqual(franjasDelSemaforo(null, { min: 0, max: 100 }), []);
});

test("los hitos caen sobre su día; varios el mismo día, un solo rombo", () => {
  const fechas = ["2026-09-01", "2026-09-02"];
  const hitos = [
    { fecha: "2026-09-02", asunto: { slug: "a" } },
    { fecha: "2026-09-02", asunto: { slug: "b" } },
    { fecha: "2026-05-13", asunto: { slug: "c" } },
  ];
  const marcas = hitosEnCurva(hitos, fechas, [40, 41]);
  assert.equal(marcas.length, 1);
  assert.equal(marcas[0].i, 1);
  assert.equal(marcas[0].valor, 41);
  assert.equal(marcas[0].hitos.length, 2);
  assert.deepEqual(hitosEnCurva(undefined, fechas, [1, 2]), []);
});

test("las series de cada curva salen de las respuestas del contrato", () => {
  const general = curvaDeHistoria({
    area: null,
    serie: [{ fecha: "2026-09-01", valor: 40.25, lectura_propia: 49.28, ancla: 13.16 }],
    hitos: [{ fecha: "2026-09-01" }],
  });
  assert.deepEqual(general.series.map((s) => s.clave), ["propia", "valor"], "la lectura propia, de fondo");
  assert.equal(general.hitos.length, 1);
  const area = curvaDeHistoria({ area: "ECO", serie: [{ fecha: "2026-09-01", valor: 49 }], hitos: [] });
  assert.deepEqual(area.series.map((s) => s.clave), ["valor"]);
  const tasa = curvaDeTasa({ serie: [{ fecha: "2026-09-01", tasa: 26.53, base: 26.53, minimo: 24.8, maximo: 27.13 }] });
  assert.deepEqual(tasa.banda, { bajo: [24.8], alto: [27.13] });
  assert.deepEqual(curvaDeContribucion([{ fecha: "2026-09-01", valor: 2.6 }]).series[0].valores, [2.6]);
  assert.deepEqual(curvaDeHistoria(null).fechas, []);
});

test("un rendimiento sin dato lo dice, nunca «NaN» ni «0,0 %»", () => {
  assert.equal(alAnio(34.26), "34,3 % al año");
  assert.equal(alAnio(null, "Sin dato de inflación para ese día"), "Sin dato de inflación para ese día");
  assert.equal(alAnio(Number.NaN), "Sin dato para ese día");
  assert.equal(alAnio(0), "0,0 % al año", "un cero de verdad sí se enseña");
  assert.match(SIN_TASA, /no hay datos suficientes para calcular la tasa/);
});

test("los puntos de un hito llegan como 7.0 en el JSON y se leen «+7»", () => {
  const hito = JSON.parse('{"fecha": "2026-11-24", "tipo": "E06", "puntos": 7.0, "area": "ECO"}');
  assert.equal(conSigno(hito.puntos, 0), "+7");
  assert.equal(conSigno(JSON.parse("-6.0"), 0), "−6");
  const curva = curvaDeHistoria({ area: null, serie: [{ fecha: "2026-11-24", valor: 43.2, lectura_propia: 52 }], hitos: [hito] });
  assert.equal(curva.hitos[0].hitos[0].area, "ECO", "un solo área por hito, tal cual llega");
});
