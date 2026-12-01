/**
 * La maqueta del estudio de Instagram contra los casos comunes con el servidor
 * (`casos-de-plantilla.json`, el mismo que comprueba `tests/domains/estudio/test_reglas.py`)
 * y el resto de lo puro. `npm run test:estudio` (y `npm test`).
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  ALTO,
  ANCHO,
  conLineaDeIa,
  consultaDePiezas,
  contarPalabras,
  cortarComoInstagram,
  elementoEn,
  encuadreDeFoto,
  maquetar,
  mover,
  nombreDelArchivo,
  sanearPlantilla,
  sinCuotaAhora,
  textoDeImagenes,
  topeEscrito,
} from "./utils.js";

const CASOS = JSON.parse(readFileSync(new URL("./casos-de-plantilla.json", import.meta.url), "utf8"));
const medir = (texto, peso, tam) => texto.length * tam * (peso >= 600 ? CASOS.medida.poppins : CASOS.medida.host_grotesk);

/** Igual, con los números a una millonésima (dos lenguajes pueden diferir en el último bit). */
const igual = (a, b, donde = "") => {
  if (typeof a === "number" && typeof b === "number") {
    assert.ok(Math.abs(a - b) < 1e-6, `${donde}: ${a} != ${b}`);
  } else if (Array.isArray(a)) {
    assert.ok(Array.isArray(b) && a.length === b.length, `${donde}: ${JSON.stringify(a)} != ${JSON.stringify(b)}`);
    a.forEach((x, i) => igual(x, b[i], `${donde}[${i}]`));
  } else if (a && typeof a === "object") {
    assert.ok(b && typeof b === "object", `${donde}: ${JSON.stringify(b)} no es un objeto`);
    assert.deepEqual(Object.keys(a).sort(), Object.keys(b).sort(), `${donde}: claves`);
    for (const k of Object.keys(a)) igual(a[k], b[k], `${donde}.${k}`);
  } else {
    assert.equal(a, b, donde);
  }
};

for (const caso of CASOS.maquetas) {
  test(`la maqueta da lo mismo que el servidor: ${caso.nombre}`, () => {
    igual(maquetar(caso.textos, caso.plantilla, medir, caso.logo), caso.esperado, caso.nombre);
  });
}

for (const caso of CASOS.encuadres) {
  test(`el encuadre de la foto da lo mismo que el servidor: ${JSON.stringify(caso.args)}`, () => {
    igual(encuadreDeFoto(...caso.args), caso.esperado);
  });
}

for (const caso of CASOS.saneos) {
  test(`sanear la plantilla da lo mismo que el servidor: ${JSON.stringify(caso.entrada).slice(0, 40)}`, () => {
    igual(sanearPlantilla(caso.entrada), caso.esperado);
  });
}

test("el titular achica la letra de 4 en 4 y ninguna línea pasa del ancho", () => {
  const p = sanearPlantilla({});
  const caja = maquetar({ titular: "China pone el foco en Venezuela: comercio, tecnología y energía" }, p, medir);
  assert.ok(caja.titular.tam < 76 && (76 - caja.titular.tam) % 4 === 0);
  assert.ok(caja.titular.lineas.length <= 4);
  for (const l of caja.titular.lineas) assert.ok(medir(l.texto, 600, caja.titular.tam) <= 790);
  assert.deepEqual(maquetar({ titular: "palabra ".repeat(40) }, p, medir).avisos, ["titular_no_cabe", "titular_fuera"]);
});

test("cada elemento se encuentra donde está, y moverlo lo mueve solo a él", () => {
  const p = sanearPlantilla({});
  const caja = maquetar({ etiqueta: "MUNDO", titular: "Repsol acelera", bajada: "Más producción" }, p, medir);
  assert.equal(elementoEn(caja, 540, caja.etiqueta.y + 10), "etiqueta");
  assert.equal(elementoEn(caja, 540, caja.logo.y + 10), "logo");
  assert.equal(elementoEn(caja, 540, caja.titular.y + 10), "titular");
  assert.equal(elementoEn(caja, 540, caja.bajada.y + 10), "bajada");
  assert.equal(elementoEn(caja, 60, 1300), "recuadro");
  assert.equal(elementoEn(caja, 540, 400), null);
  const movida = mover(p, "titular", 3, -7);
  assert.deepEqual(movida.posiciones.titular, { x: 3, y: -7 });
  assert.deepEqual(movida.posiciones.logo, { x: 0, y: 0 });
  assert.deepEqual(mover(p, "logo", 99999, 0).posiciones.logo, { x: 1350, y: 0 });
});

test("el encuadre cubre el post", () => {
  const { foto } = encuadreDeFoto(1600, 900);
  assert.ok(foto.x <= 0 && foto.y <= 0 && foto.x + foto.ancho >= ANCHO && foto.y + foto.alto >= ALTO);
});

test("la línea de imagen con IA se pone y se quita una sola vez", () => {
  const copy = "TITULAR\n\nUno.\n\nDos.\n\nFuente: X.";
  const con = conLineaDeIa(copy, true);
  assert.equal(con, `${copy}\n\nImagen generada con IA.`);
  assert.equal(conLineaDeIa(con, true), con);
  assert.equal(conLineaDeIa(con, false), copy);
  assert.equal(conLineaDeIa("", true), "");
});

test("el copy se corta como en el feed de Instagram", () => {
  const corto = cortarComoInstagram("Hola mundo");
  assert.deepEqual(corto, { visible: "Hola mundo", cortado: false });
  const largo = cortarComoInstagram(`${"palabra ".repeat(40)}`);
  assert.ok(largo.cortado && largo.visible.length <= 125 && !largo.visible.endsWith(" "));
  const lineas = cortarComoInstagram("TITULAR\n\nPrimer párrafo.\n\nSegundo.");
  // Instagram cuenta la línea en blanco: del copy de Ramón se ve el titular y «… más».
  assert.deepEqual(lineas, { visible: "TITULAR", cortado: true });
});

test("las palabras se cuentan como en el servidor", () => {
  assert.equal(contarPalabras("Repsol sube 50 % su producción"), 5);
  assert.equal(contarPalabras(""), 0);
});

test("la consulta de piezas deja fuera lo vacío y la página 1", () => {
  assert.equal(consultaDePiezas({ q: " bcv ", fecha: "", tema: 3, pagina: 1 }), "?q=bcv&tema=3");
  assert.equal(consultaDePiezas({}), "");
  assert.equal(consultaDePiezas({ pagina: 2 }), "?pagina=2");
});

test("lo que queda de imágenes se dice en palabras", () => {
  assert.match(textoDeImagenes({ configurada: true, quedan: 3, gasto_mes: 0.5, tope_mes: 2, costo_por_imagen: 0.0158 }), /Quedan 3 imágenes/);
  assert.match(textoDeImagenes({ configurada: true, quedan: 1, gasto_mes: 1.99, tope_mes: 2, costo_por_imagen: 0.0158 }), /Quedan 1 imagen /);
  assert.match(textoDeImagenes({ configurada: true, quedan: 0, gasto_mes: 2, tope_mes: 2 }), /No quedan/);
  assert.equal(textoDeImagenes({ configurada: false, motivo: "Faltan claves" }), "Faltan claves");
});

test("el archivo se llama por la pieza y su titular", () => {
  assert.equal(nombreDelArchivo(12, "Repsol pisa el acelerador: ¡más producción!"), "post-12-repsol-pisa-el-acelerador-mas-produccion.png");
  assert.equal(nombreDelArchivo(3, ""), "post-3.png");
});

test("mover el recuadro mueve todo el bloque, como en el HTML de Ramón", () => {
  const textos = { etiqueta: "mundo", titular: "Repsol acelera en Venezuela", bajada: "Más producción" };
  const base = maquetar(textos, sanearPlantilla({}), medir);
  const movida = maquetar(textos, sanearPlantilla({ posiciones: { recuadro: { x: 0, y: -60 } } }), medir);
  const cerca = (a, b, que) => assert.ok(Math.abs(a - b) < 1e-6, `${que}: ${a} != ${b}`);
  for (const caja of ["etiqueta", "titular", "bajada", "recuadro"]) cerca(movida[caja].y, base[caja].y - 60, caja);
  cerca(movida.titular.lineas[0].base, movida.titular.y + movida.titular.tam * 0.78, "titular");
  cerca(movida.bajada.lineas[0].base, movida.bajada.y + 34, "bajada");
  assert.equal(base.logo.medio, 135);
  assert.equal(base.etiqueta.medio, base.etiqueta.y + 22);
});

test("la foto va nítida salvo «Suavizar»", () => {
  assert.equal(encuadreDeFoto(1600, 900).desenfoque, 0);
  assert.equal(encuadreDeFoto(1600, 900, 1, 50, 50, true).desenfoque, 3);
  assert.equal(encuadreDeFoto(1600, 900, 1, 50, 50, "true").desenfoque, 0);
});

test("sin cuota gratis de Cloudflare se dice y se espera a la medianoche UTC", () => {
  const imagenes = { configurada: true, quedan: 100, sin_cuota_hasta: "2026-12-02T00:00:00+00:00", aviso: "Se acabó la cuota gratis de hoy de Cloudflare (unas 7 imágenes al día)." };
  const antes = Date.parse("2026-12-01T23:00:00Z");
  const despues = Date.parse("2026-12-02T00:01:00Z");
  assert.equal(sinCuotaAhora(imagenes, antes), true);
  assert.equal(sinCuotaAhora(imagenes, despues), false);
  assert.equal(sinCuotaAhora({ configurada: true }), false);
  assert.match(textoDeImagenes(imagenes, antes), /cuota gratis/);
  assert.match(textoDeImagenes(imagenes, despues), /Quedan 100 imágenes/);
});

test("el tope que escribe el admin: de 0 a 100 USD, con punto o con coma", () => {
  assert.equal(topeEscrito("2,5"), 2.5);
  assert.equal(topeEscrito(" 3.25 "), 3.25);
  assert.equal(topeEscrito("0"), 0);
  assert.equal(topeEscrito("100"), 100);
  for (const malo of ["100,01", "-1", "dos", "", null, "2,5,1", "1e2"]) assert.equal(topeEscrito(malo), null, String(malo));
});
