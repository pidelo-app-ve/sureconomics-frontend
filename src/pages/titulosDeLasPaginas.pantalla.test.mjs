/**
 * El título y la descripción de cada página, los mismos que escribe el servidor
 * (`META_POR_RUTA`, en `api/pagina.js`). Google se queda con los que hay al terminar de
 * cargar: hasta enero de 2027 el servidor decía «Noticias de economía y mercados» y la
 * página lo cambiaba por «Noticias», con una descripción de 25 letras. `npm test`.
 */
import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { createElement } from "react";

const { pintar, servidor, waitFor } = await import("../../scripts/pruebas/dom.mjs");
const { cargarIdioma, cargarZonas, fijarIdioma, traducir, rutaEnIdioma } = await import("../i18n/motor.js");
const { ContextoIdioma } = await import("../i18n/ProveedorIdioma.jsx");
const { META_POR_RUTA, PAGINAS } = await import("../../api/pagina.js");

const ZONAS = ["boletin", "educacion", "juegos", "legal", "listados", "lvbp", "monedas", "paginas", "resumen", "titulares"];
await cargarIdioma("en");
for (const lang of ["es", "en"]) await cargarZonas(lang, ZONAS);

/** La página de cada ruta, como en `routes.jsx`. */
const COMPONENTES = {
  anunciate: [() => import("./Anunciate.jsx"), "Anunciate"],
  articulos: [() => import("./Articulos.jsx"), "Articulos"],
  "articulos?formato=editorial": [() => import("./Articulos.jsx"), "Articulos"],
  "articulos?formato=noticias": [() => import("./Articulos.jsx"), "Articulos"],
  audiovisual: [() => import("./Audiovisual.jsx"), "Audiovisual"],
  clave: [() => import("../features/juegos/Clave.jsx"), "Clave"],
  consultoria: [() => import("./Consultoria.jsx"), "Consultoria"],
  contacto: [() => import("./Contacto.jsx"), "Contacto"],
  cookies: [() => import("../features/analitica/Cookies.jsx"), "Cookies"],
  educacion: [() => import("./Educacion.jsx"), "Educacion"],
  explorar: [() => import("./Explorar.jsx"), "Explorar"],
  informes: [() => import("./Informes.jsx"), "Informes"],
  juegos: [() => import("../features/juegos/Juegos.jsx"), "Juegos"],
  lvbp: [() => import("./Lvbp.jsx"), "Lvbp"],
  monedas: [() => import("../features/monedas/Monedas.jsx"), "Monedas"],
  pausa: [() => import("../features/juegos/Pausa.jsx"), "Pausa"],
  privacidad: [() => import("./Privacidad.jsx"), "Privacidad"],
  "quienes-somos": [() => import("./QuienesSomos.jsx"), "QuienesSomos"],
  resumen: [() => import("./Resumen.jsx"), "Resumen"],
  suscribirse: [() => import("../features/boletin/Subscribe.jsx"), "Subscribe"],
  terminos: [() => import("./Terminos.jsx"), "Terminos"],
  "ultima-hora": [() => import("../features/titulares/UltimaHora.jsx"), "UltimaHora"],
};

/** La página en un idioma: en el sitio lo da `ProveedorIdioma`, que pinta la ruta hija. */
const enIdioma = (lang, Pagina) => {
  fijarIdioma(lang);
  const valor = { lang, t: (clave, vars) => traducir(lang, clave, vars), ruta: (r) => rutaEnIdioma(r, lang) };
  return createElement(ContextoIdioma.Provider, { value: valor }, createElement(Pagina));
};

const descripcion = () => document.querySelector('meta[name="description"]')?.content;

test("están todas las páginas que arma el servidor", () => {
  // `/entorno` tiene su marco propio y, en español, su función (`api/pieza.js`).
  const faltan = [...PAGINAS].filter((r) => r !== "entorno" && !(r in COMPONENTES));
  assert.deepEqual(faltan, []);
});

for (const lang of ["es", "en"]) {
  describe(`en ${lang}, el título de la página es el del servidor`, () => {
    for (const [ruta, [importar, nombre]] of Object.entries(COMPONENTES)) {
      test(`/${ruta}`, async () => {
        const modulo = await importar();
        const Pagina = modulo[nombre] ?? modulo.default;
        // Sin datos: el título no puede depender de que la API conteste.
        servidor.contestar("GET", /.*/, { estado: 503, cuerpo: {} });
        document.title = "";
        pintar(enIdioma(lang, Pagina), {
          ruta: `${lang === "en" ? "/en" : ""}/${ruta}`, patron: "*", sitio: true,
        });
        const { titulo, descripcion: esperada } = META_POR_RUTA[lang][ruta];
        await waitFor(() => assert.equal(document.title, titulo));
        assert.equal(descripcion(), esperada);
      });
    }
  });
}

test("caben en Google: el título en 70 letras y la descripción en 160", () => {
  for (const lang of ["es", "en"]) {
    for (const [ruta, { titulo, descripcion: d }] of Object.entries(META_POR_RUTA[lang])) {
      assert.ok(titulo.length <= 70 && d.length <= 160, `${lang} ${ruta}: ${titulo.length} y ${d.length}`);
    }
  }
});
