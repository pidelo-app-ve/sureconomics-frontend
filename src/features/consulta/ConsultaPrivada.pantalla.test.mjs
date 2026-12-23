/**
 * La consulta privada en pantalla (`scripts/pruebas/dom.mjs`): que el control anti-bots
 * siga siendo **el mismo** al pasar de la bienvenida a las preguntas. El 23-dic-2026 iba
 * dentro de la bienvenida: al pulsar «Comenzar» se desmontaba y al enviar no había
 * permiso, así que casi nadie podía responder. `npm test`.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { createElement } from "react";

const { pintar, pantalla, fireEvent, servidor } = await import("../../../scripts/pruebas/dom.mjs");
const { ConsultaPrivada } = await import("./ConsultaPrivada.jsx");

const DEFINICION = {
  titulo: "Consulta de prueba", intro: "Gracias.", consentimiento: "Acepto participar.", gracias: "Listo.",
  fuera_de_marco: "No aplica.", version: 1, municipios: { Miranda: ["Sucre"] }, fuera_de_venezuela: "Fuera",
  preguntas: [
    { id: "a", titulo: "Primera", campos: [{ clave: "a", tipo: "unica", opciones: ["Uno", "Dos"] }] },
    { id: "b", titulo: "Segunda", campos: [{ clave: "b", tipo: "unica", opciones: ["Tres"] }] },
  ],
};

test("el control anti-bots no se desmonta entre la bienvenida y las preguntas", async () => {
  servidor.contestar("GET", "/consultas/clavePrueba1", { success: true, data: DEFINICION });
  servidor.contestar("GET", "/anti-bots/turnstile", { success: true, data: { activo: false, site_key: null } });
  pintar(createElement(ConsultaPrivada), { ruta: "/consulta/clavePrueba1", patron: "consulta/:clave" });

  await pantalla.findByRole("heading", { level: 1, name: "Consulta de prueba" });
  const control = document.querySelector(".se-verificacion-humana");
  assert.ok(control, "la bienvenida ya tiene el control");
  fireEvent.click(pantalla.getByLabelText("Acepto participar."));
  fireEvent.click(pantalla.getByRole("button", { name: "Comenzar" }));

  await pantalla.findByRole("heading", { level: 1, name: "Primera" });
  assert.equal(document.querySelector(".se-verificacion-humana"), control, "es el mismo nodo, no uno nuevo");
  fireEvent.click(pantalla.getByLabelText("Uno"));
  fireEvent.click(pantalla.getByRole("button", { name: "Siguiente" }));
  await pantalla.findByRole("heading", { level: 1, name: "Segunda" });
  assert.equal(document.querySelector(".se-verificacion-humana"), control);
});
