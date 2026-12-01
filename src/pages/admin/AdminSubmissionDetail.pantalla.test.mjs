/**
 * Aceptar una propuesta de un lector, en pantalla (`scripts/pruebas/dom.mjs`): aceptarla
 * la publica, así que sin lugar «Aplicar estado» no llega al servidor, y con lugar llega
 * con `place_ids`. Todo de verdad: la página, el selector de lugares y la API (con el
 * servidor de prueba). `npm test`.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { createElement } from "react";

const { pintar, pantalla, fireEvent, waitFor, asentar, servidor } = await import("../../../scripts/pruebas/dom.mjs");
const { AdminSubmissionDetail } = await import("./AdminSubmissionDetail.jsx");

const AVISO = "Falta el lugar: elija un país o una región.";
const APROBAR = "/admin/submissions/5/approve";
const LUGARES = [
  { id: 1, name: "Mundo", level: "global", parent_id: null, sort_order: 0 },
  { id: 3, name: "Europa", level: "continent", parent_id: 1, sort_order: 0 },
  { id: 9, name: "Europa Occidental", level: "region", parent_id: 3, sort_order: 0 },
  { id: 10, name: "Francia", level: "country", parent_id: 9, sort_order: 0 },
];

/** La ficha de la propuesta 5, con «Aceptado» y el tema elegidos; sin lugar todavía. */
const aceptarConTema = async () => {
  servidor
    .contestar("GET", "/admin/submissions/5", {
      success: true,
      data: { id: 5, status: "submitted", format: "articulo", title: "Mi propuesta", content: "<p>El texto.</p>" },
    })
    .contestar("GET", "/admin/submissions/5/notes", { success: true, data: [], meta: { page: 1, limit: 20, total: 0, pages: 1 } })
    .contestar("GET", "/admin/topics", { success: true, data: [{ id: 4, name: "Economía" }] })
    .contestar("GET", "/admin/places", { success: true, data: LUGARES })
    .contestar("PATCH", APROBAR, { success: true, data: { id: 5, status: "approved", published_post_slug: "mi-propuesta" } });
  pintar(createElement(AdminSubmissionDetail), { ruta: "/admin/submissions/5", patron: "/admin/submissions/:id", rol: "publicador" });
  fireEvent.change(await pantalla.findByLabelText("Estado del flujo"), { target: { value: "approved" } });
  // Que lleguen los temas y los lugares antes de elegir.
  await pantalla.findByRole("option", { name: "Economía" });
  await pantalla.findByRole("button", { name: "Europa" });
  await asentar();
  fireEvent.change(pantalla.getByLabelText("Tema de la pieza"), { target: { value: "4" } });
};

const aplicar = () => fireEvent.click(pantalla.getByRole("button", { name: "Aplicar estado" }));

test("«Aceptado» sin lugar: «Aplicar estado» no llega al servidor, y se dice por qué", async () => {
  await aceptarConTema();
  aplicar();
  assert.ok(await pantalla.findByText(AVISO));
  assert.deepEqual(servidor.a(APROBAR, "PATCH"), []);
});

test("con lugar (un continente), llega con `place_ids` junto al tema", async () => {
  await aceptarConTema();
  fireEvent.click(pantalla.getByRole("button", { name: "Europa" }));
  aplicar();
  await waitFor(() => assert.equal(servidor.a(APROBAR, "PATCH").length, 1));
  assert.deepEqual(servidor.a(APROBAR, "PATCH")[0].cuerpo, { topic_ids: [4], place_ids: [3] });
  assert.ok(await pantalla.findByText(/La pieza se publicó/));
});
