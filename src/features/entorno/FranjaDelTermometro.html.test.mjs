/**
 * La franja del Termómetro que pinta el HTML de la portada (`franjaEnHtml`, en
 * `api/portada.js`) es la que pinta React (`FranjaDelTermometro`). `npm test`.
 *
 * Por qué importa: va encima de la foto de la apertura. Si una de las dos dijera otra cosa,
 * o saliera sin la otra, la foto saltaría al montar.
 */
import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createElement } from "react";

const RESUMEN = JSON.parse(readFileSync(new URL("../../pruebas/respuestas/entorno/publico-resumen.json", import.meta.url), "utf8")).respuesta;
const { pintarEn } = await import("../../../scripts/pruebas/pintar.mjs");
const { cargarIdioma } = await import("../../i18n/motor.js");
const { FranjaDelTermometro } = await import("./components/FranjaDelTermometro.jsx");
const { olvidarResumen } = await import("./resumenDePortada.js");
const { franjaEnHtml } = await import("../../../api/portada.js");

beforeEach(olvidarResumen);

/** Lo que pinta React con `respuesta` en el bloque del HTML (o sin bloque). */
const conReact = async (ruta, respuesta, generada = new Date()) => {
  const bloque = JSON.stringify({ lectura: "/termometro/resumen", generada: generada.toISOString(), respuesta });
  globalThis.document = { getElementById: (id) => (respuesta && id === "se-termometro-portada" ? { textContent: bloque } : null), querySelector: () => null };
  try {
    return await pintarEn(ruta, "", createElement(FranjaDelTermometro));
  } finally {
    delete globalThis.document;
  }
};

/** Las etiquetas con sus clases, la dirección, el valor, el nivel y los textos, en orden. */
const forma = (html) => {
  const desde = html.indexOf('<a class="se-franja"');
  if (desde === -1) return [];
  const trozo = html.slice(desde, html.indexOf("</a>", desde)).replace(/<!-- -->/g, "");
  return [...trozo.matchAll(/<(\/?[a-z]+)([^>]*)>|([^<]+)/g)].map((m) =>
    m[3] ?? [m[1], ...["class", "href", "style", "data-nivel"].map((a) => new RegExp(`${a}="([^"]*)"`).exec(m[2])?.[1] ?? "")].join("|")
  );
};

for (const [idioma, ruta] of [["es", "/"], ["en", "/en"]]) {
  test(`la franja del HTML es la de React (${idioma})`, async () => {
    await cargarIdioma(idioma);
    const react = forma(await conReact(ruta, RESUMEN));
    assert.ok(react.length > 10, "React no tomó el resumen del HTML");
    assert.deepEqual(forma(franjaEnHtml(RESUMEN.data, idioma)), react);
  });
}

test("con un bloque viejo (o el reloj del teléfono mal) también sale: el HTML ya la pintó", async () => {
  assert.ok(forma(await conReact("/", RESUMEN, new Date(Date.now() - 86_400_000))).length > 10);
});

test("sin publicar, o si no llegó con el HTML, ninguna de las dos pinta nada", async () => {
  assert.equal(franjaEnHtml(null), "");
  assert.equal(franjaEnHtml(undefined), "");
  assert.deepEqual(forma(await conReact("/", null)), []);
  olvidarResumen();
  assert.deepEqual(forma(await conReact("/", { success: true })), []);
});
