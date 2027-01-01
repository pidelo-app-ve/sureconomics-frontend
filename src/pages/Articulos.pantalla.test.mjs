/**
 * Las páginas de un listado en pantalla (`scripts/pruebas/dom.mjs`): que `?pagina=3` no se
 * pierda al abrirse, que «Cargar más» sea un enlace a la siguiente y que lo que no cabe en
 * la lista (de la quinientas en adelante) tenga su página. `npm test`.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { createElement } from "react";

const { pintar, pantalla, servidor, grabada, fireEvent, waitFor } = await import("../../scripts/pruebas/dom.mjs");
const { cargarZonas } = await import("../i18n/motor.js");
const { Articulos } = await import("./Articulos.jsx");
// En el sitio la pide la ruta, con el código de la página (`routes.jsx`).
await cargarZonas("es", ["listados"]);

/** Un archivo de `total` noticias, servido por páginas como lo hace la API. */
const conArchivo = (total) => {
  for (const [ruta, archivo] of [["formats", "formatos"], ["topics", "temas"], ["places", "lugares"]]) {
    servidor.contestar("GET", `/datos/${ruta}`, grabada(`sitio/${archivo}.json`));
  }
  servidor.contestar("GET", "/publicidad/espacios", grabada("portada/publicidad.json"));
  servidor.contestar("GET", "/datos/posts", ({ consulta }) => {
    const [page, limit] = [Number(consulta.page), Number(consulta.limit)];
    const data = Array.from({ length: total }, (_, i) => ({
      id: total - i, slug: `n-${i + 1}`, format: "noticia", title: `Noticia ${i + 1}`, excerpt: "", published_at: "2026-09-10T12:00:00Z", topics: [], places: [],
    })).slice((page - 1) * limit, page * limit);
    return { success: true, data, meta: { page, limit, total, pages: Math.ceil(total / limit) } };
  });
};
const abrir = (consulta, formato = "noticias") =>
  pintar(createElement(Articulos), { ruta: `/articulos?formato=${formato}${consulta}`, patron: "articulos", sitio: true });
const direccion = (router) => router.state.location.pathname + router.state.location.search;
const titulares = () => pantalla.getAllByRole("heading", { level: 3 }).length;

test("un enlace a la página 13 la abre, aunque la primera tanda de cien no llegue hasta ella", async () => {
  conArchivo(250);
  const { router } = abrir("&pagina=13");
  await waitFor(() => assert.equal(titulares(), 156));
  assert.equal(direccion(router), "/articulos?formato=noticias&pagina=13");
});

test("«Cargar más» es un enlace a la siguiente, y al pulsarlo carga debajo sin salir", async () => {
  conArchivo(30);
  const { router } = abrir("");
  const mas = await pantalla.findByRole("link", { name: "Cargar más" });
  assert.equal(mas.getAttribute("href"), "/articulos?formato=noticias&pagina=2");
  fireEvent.click(mas);
  await waitFor(() => assert.equal(titulares(), 24));
  assert.equal(direccion(router), "/articulos?formato=noticias&pagina=2");
  assert.equal(pantalla.getByRole("link", { name: "Cargar más" }).getAttribute("href"), "/articulos?formato=noticias&pagina=3");
});

test("mientras carga guarda una pantalla de alto, para que el pie no suba y baje; después, no", async () => {
  conArchivo(5);
  const { container } = abrir("", "articulos");
  const seccion = container.querySelector("section.se-articles__hero");
  assert.ok(seccion.classList.contains("se-cargando-pantalla"));
  await waitFor(() => assert.equal(titulares(), 5));
  assert.ok(!seccion.classList.contains("se-cargando-pantalla"));
});

test("una página de más en una lista corta vuelve a la última que hay", async () => {
  conArchivo(30);
  // Otro formato: las listas se guardan un rato, y la de noticias ya la pidió la primera prueba.
  const { router } = abrir("&pagina=9", "editorial");
  await waitFor(() => assert.equal(direccion(router), "/articulos?formato=editorial&pagina=3"));
});

test("más atrás de las quinientas: solo esa página, con la anterior y la siguiente", async () => {
  conArchivo(1203);
  abrir("&pagina=60");
  await pantalla.findByText("Página 60 de 101");
  assert.equal(titulares(), 12);
  assert.ok(pantalla.getByText("Noticia 709"));
  assert.deepEqual(servidor.a("/datos/posts").map((p) => p.consulta), [{ format: "noticia", page: "60", limit: "12" }]);
  assert.equal(pantalla.getByRole("link", { name: "Página siguiente" }).getAttribute("href"), "/articulos?formato=noticias&pagina=61");
  assert.equal(pantalla.getByRole("link", { name: "Página anterior" }).getAttribute("href"), "/articulos?formato=noticias&pagina=59");
});

test("y si no existe, al principio de la sección", async () => {
  conArchivo(1203);
  const { router } = abrir("&pagina=900");
  await waitFor(() => assert.equal(direccion(router), "/articulos?formato=noticias"));
});
