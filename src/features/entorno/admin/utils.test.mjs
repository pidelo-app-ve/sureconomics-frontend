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
  duracionLegible,
  claseDeColor,
  conSigno,
  curvaDeContribucion,
  curvaDeHistoria,
  curvaDeTasa,
  dentroDelPeriodo,
  diasDelPeriodo,
  ejeDe,
  etiqueta,
  ESTADOS,
  fechaCorta,
  fechaLarga,
  fechaVecina,
  franjasDelSemaforo,
  historiaDeUnArea,
  hitosEnCurva,
  avisoDelEmbi,
  insumosDeLaTasa,
  lecturasDeLaTasa,
  marcasDeFecha,
  momento,
  nivelDeIncertidumbre,
  nombreDeTipo,
  numero,
  pesoDeCapa,
  peso,
  porcentaje,
  pp,
  ppConSigno,
  prepararCurva,
  sumarDias,
  tendenciaLegible,
  tramosDelSemaforo,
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
  const dias = diasDelPeriodo(PERIODO);
  assert.equal(dias.length, 91);
  assert.equal(dias[0], "2026-09-01");
  assert.equal(dias[90], "2026-11-30");
  assert.deepEqual(diasDelPeriodo(null), []);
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

test("la tendencia se lee con flecha, palabra y cambio; los días, del método", () => {
  assert.deepEqual(tendenciaLegible({ cambio_7d: 2.39, flecha: "sube" }, 7), { simbolo: "↑", texto: "sube", detalle: "+2,4 en 7 días", clase: "sube" });
  assert.equal(tendenciaLegible({ cambio_7d: -3, flecha: "baja" }, 7).simbolo, "↓");
  assert.equal(tendenciaLegible({ cambio_7d: 0.1, flecha: "rara" }, 7).texto, "estable");
  assert.match(tendenciaLegible(null, 7).detalle, /hacen falta 7 días/);
  assert.equal(tendenciaLegible(null, 7).clase, "sin");
  // Sin el método no se inventa la ventana.
  assert.equal(tendenciaLegible({ cambio_7d: 2.39, flecha: "sube" }).detalle, "+2,4");
  assert.doesNotMatch(tendenciaLegible(null).detalle, /\d/);
});

test("la incertidumbre en palabras, con los umbrales del método", () => {
  const niveles = { media_desde: 34, alta_desde: 67 };
  assert.equal(nivelDeIncertidumbre(12.4, niveles), "baja");
  assert.equal(nivelDeIncertidumbre(34, niveles), "media");
  assert.equal(nivelDeIncertidumbre(66.9, niveles), "media");
  assert.equal(nivelDeIncertidumbre(67, niveles), "alta");
  assert.equal(nivelDeIncertidumbre(20, { media_desde: 10, alta_desde: 15 }), "alta", "si el método cambia, cambia la palabra");
  assert.equal(nivelDeIncertidumbre(null, niveles), null);
  assert.equal(nivelDeIncertidumbre(50, null), null, "sin umbrales, sin palabra");
});

test("la duración de un tipo de hecho, en llano y con los números del método", () => {
  const duraciones = { media: { vida_media_dias: 60, minimo: 0 }, larga: { vida_media_dias: 180, minimo: 0.5 } };
  assert.equal(duracionLegible("larga", duraciones), "larga: pierde la mitad de su fuerza en 180 días y nunca baja del 50 %");
  assert.equal(duracionLegible("media", duraciones), "media: pierde la mitad de su fuerza en 60 días");
  assert.equal(duracionLegible("larga", null), null);
  assert.equal(nombreDeTipo("E06", [{ codigo: "E06", nombre: "Reestructuración de deuda" }]), "Reestructuración de deuda");
  assert.equal(nombreDeTipo("E06", null), null);
});

test("una palabra del método que no se conoce sale sin guiones bajos", () => {
  assert.equal(etiqueta(ESTADOS, "en_discusion"), "En discusión");
  assert.equal(etiqueta(ESTADOS, "en_pausa_larga"), "en pausa larga");
  assert.equal(etiqueta(ESTADOS, null), "—");
});

test("las capas: el peso del día sale de mezcla_efectiva y se dice en llano", () => {
  const capas = capasDe({
    mezcla: { estructural: 0.1, coyuntural: 0.3, hechos: 0.6 },
    mezcla_efectiva: { estructural: 0, coyuntural: 0.3333, hechos: 0.6667 },
    capas: { estructural: null, coyuntural: 40, hechos: 55.2 },
  });
  assert.deepEqual(capas.map((c) => c.clave), ["estructural", "coyuntural", "hechos"]);
  assert.equal(capas[0].sinDato, true);
  assert.equal(pesoDeCapa(capas[0]), "su 10 % pasa a las otras");
  assert.equal(pesoDeCapa(capas[1]), "cuenta 33,3 % (le tocaba 30 %)");
  assert.equal(pesoDeCapa(capas[2]), "cuenta 66,7 % (le tocaba 60 %)");
  const igual = capasDe({ mezcla: { hechos: 0.9 }, mezcla_efectiva: { hechos: 0.9 }, capas: { hechos: 50 } });
  assert.equal(pesoDeCapa(igual[2]), "cuenta 90 %");
  const sinCampo = capasDe({ mezcla: { hechos: 0.9 }, capas: { hechos: 50 } });
  assert.equal(sinCampo[2].efectivo, null, "sin mezcla_efectiva no se calcula aquí");
  assert.equal(pesoDeCapa(sinCampo[2]), "cuenta 90 %");
  assert.equal(pesoDeCapa(capasDe({ mezcla: { coyuntural: 0 }, capas: {} })[1]), "no entra");
});

test("las lecturas de la tasa: el peso del día sale de pesos_efectivos", () => {
  const tasa = {
    lecturas: { fundamentos: 26.66, mercado: 44.73, financiamiento_local: null, inversores: 24.77 },
    pesos: { fundamentos: 0.4, mercado: 0.25, financiamiento_local: 0.2, inversores: 0.15 },
    pesos_efectivos: { fundamentos: 0.5454545454545455, mercado: 0.25, financiamiento_local: 0, inversores: 0.20454545454545456 },
  };
  const filas = lecturasDeLaTasa(tasa);
  assert.deepEqual(filas.map((f) => f.clave), ["fundamentos", "mercado", "financiamiento_local", "inversores"]);
  const local = filas.find((f) => f.clave === "financiamiento_local");
  assert.equal(local.sinDato, true);
  assert.equal(local.peso, 0.2, "el peso del método se sigue viendo");
  assert.equal(filas[0].nombre, "Calificadoras");
  assert.equal(filas[0].efectivo, 0.5454545454545455);
  const base = filas.reduce((s, f) => s + (f.valor ?? 0) * f.efectivo, 0);
  assert.equal(base.toFixed(2), "30.79", "con los pesos del servidor, la base del método 1.3 (30,79)");
  assert.equal(lecturasDeLaTasa({ ...tasa, pesos_efectivos: undefined })[0].efectivo, null, "sin el campo, no se inventa");
});

test("los datos de entrada de la tasa, con su unidad o «sin dato»", () => {
  const filas = Object.fromEntries(insumosDeLaTasa({ embi_pb: 4473, costo_local_pct: null, tasa_sin_riesgo_pct: 4.923 }));
  assert.equal(filas["Riesgo país (EMBI)"], "4473\u00a0pb");
  assert.equal(filas["Costo del financiamiento local"], "sin dato");
  assert.equal(filas["Tasa sin riesgo (bono de EE. UU.)"], "4,92\u00a0%");
  assert.equal(insumosDeLaTasa(null).length, 13);
  const damodaran = Object.fromEntries(
    insumosDeLaTasa({ prima_pais_damodaran_pp: 26.66, multiplicador_volatilidad: 1.5234, prima_mercado_estable_pct: 4.23, embi_antiguedad_dias: 28 }),
  );
  assert.equal(damodaran["Prima país de Damodaran"], "26,66\u00a0pp");
  assert.equal(damodaran["Multiplicador de volatilidad"], "1,5234");
  assert.equal(damodaran["Prima de un mercado estable"], "4,23\u00a0%");
  assert.equal(damodaran["Antigüedad del último EMBI"], "28\u00a0días");
  assert.equal(Object.fromEntries(insumosDeLaTasa({ embi_antiguedad_dias: 1 }))["Antigüedad del último EMBI"], "1\u00a0día");
  assert.equal("Factor de corrección por impago" in filas, false, "el método 1.3 ya no lo tiene");
});

test("el aviso del riesgo país: nada si está al día, a cargar si pasa de 15 días, en rojo si pierde peso", () => {
  const con = (antiguedad_dias, mercado = 0.25) => ({
    embi: { antiguedad_dias, validez_dias: 120, desvanecimiento_dias: 60, aviso_dias: 15 },
    pesos_efectivos: { mercado },
  });
  assert.equal(avisoDelEmbi(con(3)), null);
  assert.equal(avisoDelEmbi(con(15)), null, "el día 15 todavía no");
  const viejo = avisoDelEmbi(con(28));
  assert.equal(viejo.grave, false);
  assert.match(viejo.texto, /tiene 28\u00a0días\. Conviene cargar el que publica la prensa\. Cárguelo en Termómetro → Datos\./);
  assert.equal(avisoDelEmbi(con(120)).grave, false, "el día 120 aún vale entero");
  const bajando = avisoDelEmbi(con(150, 0.125));
  assert.equal(bajando.grave, true);
  assert.match(bajando.texto, /tiene 150\u00a0días: pasó de los 120 y su peso está bajando \(hoy cuenta 12,5\u00a0%\)/);
  const fuera = avisoDelEmbi(con(180, 0));
  assert.equal(fuera.grave, true);
  assert.match(fuera.texto, /tiene 180\u00a0días y ya no cuenta en la tasa/);
  // Sin EMBI no hay antigüedad: la tabla ya dice «sin dato». Sin los plazos, no se inventan.
  assert.equal(avisoDelEmbi({ embi: { antiguedad_dias: null, validez_dias: 120 } }), null);
  assert.equal(avisoDelEmbi({ embi: { antiguedad_dias: 400 } }), null);
  assert.equal(avisoDelEmbi({}), null);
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
  // De mayo a diciembre en un teléfono (cuatro fechas sin año): con el año caben dos, no cuatro.
  const siete = Array.from({ length: 211 }, (_, i) => sumarDias("2026-05-13", i));
  assert.deepEqual(marcasDeFecha(siete, 4).map((m) => m.texto), ["1 jun 2026", "1 oct 2026"]);
  assert.equal(marcasDeFecha(siete, 7).length, 7, "en el escritorio caben todas, sin año");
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

test("los tramos del semáforo van seguidos, sin suponer límites enteros", () => {
  const tramos = tramosDelSemaforo(SEMAFORO);
  assert.deepEqual(tramos.map((t) => [t.desde, t.hasta]), [[0, 30], [30, 45], [45, 56], [56, 71], [71, 100]]);
  const decimales = tramosDelSemaforo([
    { desde: 0, hasta: 29.99, color: "rojo" },
    { desde: 30, hasta: 59.5, color: "amarillo" },
    { desde: 59.5, hasta: 100, color: "verde" },
  ]);
  assert.deepEqual(decimales.map((t) => [t.desde, t.hasta]), [[0, 30], [30, 59.5], [59.5, 100]]);
  assert.deepEqual(tramosDelSemaforo(null), []);
});

test("las franjas del semáforo se recortan al eje", () => {
  const franjas = franjasDelSemaforo(SEMAFORO, { min: 40, max: 55 });
  assert.deepEqual(franjas.map((f) => f.color), ["naranja", "amarillo"]);
  assert.equal(franjas[0].desde, 40);
  assert.equal(franjas[0].hasta, 45);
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
  const conAreas = {
    serie: [{ fecha: "2026-09-01", valor: 40, lectura_propia: 49, areas: { ECO: 49.5, POL: 47.6 } }],
    hitos: [{ fecha: "2026-09-01", area: "ECO" }, { fecha: "2026-09-01", area: "POL" }],
  };
  const eco = historiaDeUnArea(conAreas, "ECO");
  assert.deepEqual(eco.serie, [{ fecha: "2026-09-01", valor: 49.5 }]);
  assert.deepEqual(eco.hitos.map((h) => h.area), ["ECO"], "solo los hitos de esa área");
  assert.deepEqual(curvaDeHistoria(eco).series.map((s) => s.clave), ["valor"]);
  assert.equal(historiaDeUnArea(null, "ECO"), null);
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
