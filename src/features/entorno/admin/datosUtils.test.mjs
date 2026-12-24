import assert from "node:assert/strict";
import { test } from "node:test";
import { agruparDatos, cuerpoDelDato, destinoDe, estadoDelDato, faltaEnElDato, formularioDeDato, seriesCaidas, valorConUnidad } from "./datosUtils.js";

const WGI = { id: "wgi", componente: { id: "POL.x", nombre: "Estabilidad del gobierno" }, area: { id: "POL", nombre: "Político" }, capa: "estructural" };
const EMBI = {
  id: "embi",
  componente: { id: "ECO.y", nombre: "Finanzas públicas y deuda" },
  area: { id: "ECO", nombre: "Económico" },
  capa: "coyuntural",
  insumo_tasa: "embi_pb",
  mercado: true,
  max_dias: 40,
};
const BONO = { id: "bono", componente: null, capa: null, insumo_tasa: "tasa_sin_riesgo_pct" };

test("cada indicador va a su grupo y un grupo vacío no sale", () => {
  assert.deepEqual(
    agruparDatos([BONO, EMBI, WGI]).map((g) => [g.clave, g.indicadores.map((i) => i.id)]),
    [
      ["estructural", ["wgi"]],
      ["coyuntural", ["embi"]],
      ["tasa", ["bono"]],
    ],
  );
  assert.deepEqual(agruparDatos([WGI]).map((g) => g.clave), ["estructural"]);
  assert.deepEqual(agruparDatos(null), []);
});

test("el estado dice si hay dato y si sigue valiendo", () => {
  assert.deepEqual(estadoDelDato(EMBI), { clave: "sin", texto: "Sin dato" });
  assert.deepEqual(estadoDelDato({ ...EMBI, ultima: { valor: 4262 }, vencida: true }), { clave: "vencido", texto: "Vencido: pasó de 40 días" });
  assert.equal(estadoDelDato({ ...EMBI, ultima: { valor: 4262 }, vencida: false }).clave, "vigente");
});

test("el valor se escribe con su unidad y los decimales justos", () => {
  assert.equal(valorConUnidad(25.6587, "puntos"), "25,66 puntos");
  assert.equal(valorConUnidad(4261.95, "pb"), "4262 pb"); // en español, cuatro cifras van sin punto
  assert.equal(valorConUnidad(321, "personas"), "321 personas");
  assert.equal(valorConUnidad(376.9, "%"), "376,9 %");
  // Por debajo de 10, los decimales que tiene (hasta cuatro): el multiplicador de Damodaran entero.
  assert.equal(valorConUnidad(1.5234, "veces"), "1,5234 veces");
  assert.equal(valorConUnidad(4.23, "%"), "4,23 %");
  assert.equal(valorConUnidad(8.4, "%"), "8,40 %", "con dos como mínimo, como antes");
  assert.equal(valorConUnidad(1.23456789, "veces"), "1,2346 veces");
  assert.equal(valorConUnidad(null, "%"), "—");
});

test("el destino se dice en una línea", () => {
  assert.equal(destinoDe(WGI), "Político · Estabilidad del gobierno");
  assert.equal(destinoDe(EMBI), "Económico · Finanzas públicas y deuda · también insumo de la Tasa de Riesgo · dato de mercado: solo cuenta por el ancla");
  assert.equal(destinoDe(BONO), "Insumo de la Tasa de Riesgo");
  // Los índices del mismo bloque se promedian entre sí antes de entrar (método 1.3).
  assert.equal(
    destinoDe({ ...WGI, bloque: "estado_de_derecho", componente: { id: "LEG.seguridad_juridica_y_propiedad", nombre: "Seguridad jurídica y propiedad" }, area: { nombre: "Legal" } }),
    "Legal · Seguridad jurídica y propiedad · bloque «estado de derecho»",
  );
  assert.match(destinoDe({ ...WGI, bloque: "corrupcion" }), /bloque «corrupción»$/, "con su tilde");
  assert.match(destinoDe({ ...WGI, bloque: "otro_bloque" }), /bloque «otro bloque»$/, "uno nuevo, legible igual");
});

test("las series que fallaron salen con lo que contestó la fuente", () => {
  const estado = { series: { "fred:DGS10": { ok: false, error: "contestó 503" }, "bcrp:X": { ok: true }, "a:b": { ok: false } } };
  assert.deepEqual(seriesCaidas(estado), [
    { serie: "fred:DGS10", error: "contestó 503" },
    { serie: "a:b", error: "no contestó" },
  ]);
  assert.deepEqual(seriesCaidas(null), []);
  const brecha = { series: { "brecha:paralelo": { ok: false, error: "las referencias no se parecen" } } };
  assert.equal(seriesCaidas(brecha)[0].serie, "Brecha con el dólar paralelo");
});

test("el formulario de un dato a mano se valida antes de mandarlo", () => {
  const hoy = "2026-12-02";
  const f = { ...formularioDeDato(hoy), valor: "8,4", fecha_dato: "2026-11-30" };
  assert.equal(faltaEnElDato(f, hoy), null);
  assert.deepEqual(cuerpoDelDato({ ...f, nota: "  BCV  " }), { valor: "8.4", fecha_dato: "2026-11-30", fecha_publicacion: hoy, nota: "BCV" });
  assert.match(faltaEnElDato({ ...f, valor: "muchos" }, hoy), /número/);
  assert.match(faltaEnElDato({ ...f, valor: " " }, hoy), /número/);
  assert.match(faltaEnElDato({ ...f, fecha_dato: "" }, hoy), /fecha/);
  assert.match(faltaEnElDato({ ...f, fecha_dato: "2026-12-05" }, hoy), /futuras/);
  assert.match(faltaEnElDato({ ...f, fecha_publicacion: "2026-11-01" }, hoy), /antes de su fecha/);
  assert.match(faltaEnElDato({ ...f, url: "javascript:alert(1)" }, hoy), /https/);
});
