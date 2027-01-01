/**
 * Las páginas legales: que no falte ni sobre un texto, y que un borrador no salga publicado.
 * Las claves se arman al vuelo (`legal.${pagina}.${seccion}.…`), así que `npm run i18n` no las
 * puede seguir; lo hace esta prueba.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { PRIVACIDAD, TERMINOS } from "./secciones.js";
import { APROBADO, LEGAL_EN_VIGOR, TITULAR, estanEnVigor } from "../../config/legal.js";
import { armarPagina } from "../../../api/pagina.js";

const leer = (lang) => JSON.parse(readFileSync(new URL(`../../i18n/${lang}/legal.json`, import.meta.url), "utf8")).legal;

const hojas = (nodo, raiz = "") =>
  Object.entries(nodo).flatMap(([k, v]) => (typeof v === "object" ? hojas(v, `${raiz}${k}.`) : [`${raiz}${k}`]));

const esperadas = (secciones) => [
  "meta.titulo",
  "meta.descripcion",
  "titulo",
  "entrada",
  ...secciones.flatMap(({ id, cuerpo, tabla }) => [
    `${id}.titulo`,
    ...cuerpo.filter((c) => c !== "tabla").map((c) => `${id}.${c}`),
    ...(tabla?.columnas ?? []).map((c) => `${id}.columnas.${c}`),
    ...(tabla?.filas ?? []).flatMap((f) => tabla.columnas.map((c) => `${id}.filas.${f}.${c}`)),
  ]),
];

for (const lang of ["es", "en"]) {
  for (const [pagina, secciones] of Object.entries({ privacidad: PRIVACIDAD, terminos: TERMINOS })) {
    test(`/${pagina} en «${lang}»: cada texto del diccionario se pinta, y cada sección tiene el suyo`, () => {
      assert.deepEqual(hojas(leer(lang)[pagina]).sort(), esperadas(secciones).sort());
    });
  }
}

test("solo entran en vigor con los datos de la empresa completos y el sí", () => {
  const completo = { nombre: "Empresa, C.A.", rif: "J-00000000-0", direccion: "Caracas" };
  assert.equal(estanEnVigor(completo, true), true);
  assert.equal(estanEnVigor(completo, false), false);
  assert.equal(estanEnVigor({ ...completo, rif: null }, true), false);
  assert.ok(!APROBADO || LEGAL_EN_VIGOR, `APROBADO con datos sin rellenar: ${JSON.stringify(TITULAR)}`);
});

test("el HTML del servidor dice lo mismo que la página: un borrador, fuera de Google", () => {
  const shell = '<!doctype html><html lang="es"><head><title>x</title></head><body><div id="root"></div></body></html>';
  for (const ruta of ["privacidad", "terminos"]) {
    for (const idioma of ["es", "en"]) {
      const html = armarPagina(shell, { ruta, idioma });
      assert.equal(/<meta[^>]+name="robots"[^>]+noindex/.test(html), !LEGAL_EN_VIGOR, `${idioma}/${ruta}`);
      assert.equal(/hreflang/.test(html), LEGAL_EN_VIGOR, `${idioma}/${ruta}`);
    }
  }
  assert.doesNotMatch(armarPagina(shell, { ruta: "cookies", idioma: "es" }), /noindex/);
});
