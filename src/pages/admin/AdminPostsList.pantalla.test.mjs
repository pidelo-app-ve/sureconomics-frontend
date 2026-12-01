/**
 * «Publicar» del listado de piezas, en pantalla (`scripts/pruebas/dom.mjs`): sin lugar no
 * llega al servidor. `npm test`.
 *
 * El botón de verdad ya se apaga sin lugar (lo prueba `PublicarDesdeLaLista.test.mjs`), así
 * que con él un clic nunca llegaría a la página. Aquí va con un doble **siempre encendido**
 * -- el caso para el que la página vuelve a mirar el lugar antes de llamar, un botón que
 * llega encendido -- para vigilar que la página publica por `publicarFila` y no llamando a
 * la API a secas. Lo demás de la página, de verdad.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { createElement } from "react";
import PropTypes from "prop-types";
import { sustituir } from "../../../scripts/pruebas/dobles.mjs";

const SiempreEncendido = ({ fila, onPublicar, etiqueta }) =>
  createElement("button", { type: "button", "aria-label": etiqueta, onClick: () => onPublicar(fila) }, "Publicar");
SiempreEncendido.propTypes = { fila: PropTypes.object.isRequired, onPublicar: PropTypes.func.isRequired, etiqueta: PropTypes.string };

sustituir({ "src/components/admin/PublicarDesdeLaLista.jsx": { BotonPublicarDeLaLista: SiempreEncendido } });

const { pintar, pantalla, fireEvent, waitFor, servidor } = await import("../../../scripts/pruebas/dom.mjs");
const { AdminPostsList } = await import("./AdminPostsList.jsx");

const AVISO = "Falta el lugar: elija un país o una región.";
const fila = (extra) => ({ format: "noticia", status: "draft", topics: [{ id: 4, name: "Economía" }], places: [], ...extra });
const FILAS = [
  fila({ id: 7, slug: "sin-lugar", title: "Sin lugar" }),
  fila({ id: 8, slug: "con-lugar", title: "Con lugar", places: [{ id: 3, name: "Europa" }] }),
];

const abrirListado = async () => {
  servidor
    .contestar("GET", "/admin/posts", { success: true, data: FILAS, meta: { page: 1, limit: 20, total: 2, pages: 1 } })
    .contestar("GET", "/admin/formats", { success: true, data: [] })
    .contestar("PATCH", /^\/admin\/posts\/\d+\/publish$/, (p) => ({ success: true, data: { id: Number(p.ruta.split("/")[3]), status: "published" } }));
  pintar(createElement(AdminPostsList), { ruta: "/admin/posts", rol: "publicador" });
  return pantalla.findByRole("button", { name: "Publicar «Sin lugar»" });
};

const publicaciones = () => servidor.peticiones.filter((p) => p.metodo === "PATCH" && p.ruta.endsWith("/publish"));

test("una pieza sin lugar: pulsar «Publicar» no llega al servidor, y se dice por qué", async () => {
  fireEvent.click(await abrirListado());
  assert.ok(await pantalla.findByText(AVISO));
  assert.deepEqual(publicaciones(), []);
});

test("con lugar (una región), sí llega, y dice que se publicó", async () => {
  await abrirListado();
  fireEvent.click(pantalla.getByRole("button", { name: "Publicar «Con lugar»" }));
  assert.ok(await pantalla.findByText("«Con lugar» se publicó correctamente."));
  assert.deepEqual(publicaciones().map((p) => p.ruta), ["/admin/posts/8/publish"]);
});
