/**
 * La «Vista previa» del Termómetro en pantalla: moverse por el tiempo, comparar dos
 * fechas y las herramientas para comprobar contra el prototipo. `npm test`.
 *
 * Con las respuestas grabadas del backend (`src/pruebas/respuestas/entorno/`). Lo que se
 * vigila: al arrastrar, los números cambian sin esperar al servidor y el detalle se pide
 * al soltar; comparar no pide nada y dice cuánto cambió cada número y si es a mejor (en
 * la tasa, bajar es mejorar); «Qué cambió» ordena las áreas y trae los hitos del tramo;
 * «Reproducir» vuelve al primer día; más decimales y copiar los números del día.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { createElement } from "react";

const { pintar, pantalla, fireEvent, waitFor, within, servidor, grabada } = await import("../../../../scripts/pruebas/dom.mjs");
const { Termometro } = await import("./Termometro.jsx");

const RAIZ = "/admin/entorno";
const DIAS_GRABADOS = ["2026-09-01", "2026-11-03"];
const delDia = (zona) => (p) => grabada(`entorno/${zona}${DIAS_GRABADOS.includes(p.consulta.fecha) ? `-${p.consulta.fecha}` : ""}.json`);

const abrir = async () => {
  servidor.contestar("GET", `${RAIZ}/resumen`, delDia("resumen"));
  servidor.contestar("GET", `${RAIZ}/tasa`, delDia("tasa"));
  servidor.contestar("GET", `${RAIZ}/publico`, { success: true, data: { visible: false, por: null, cuando: null } });
  servidor.contestar("GET", `${RAIZ}/historia`, grabada("entorno/historia-areas.json"));
  servidor.contestar("GET", `${RAIZ}/tasa/historia`, grabada("entorno/tasa-historia.json"));
  servidor.contestar("GET", `${RAIZ}/metodologia`, grabada("entorno/metodologia.json"));
  pintar(createElement(Termometro), { ruta: RAIZ, rol: "publicador" });
  await pantalla.findByText("Las seis áreas");
  // Las series (la mini curva de cada área) ya llegaron: el tiempo se mueve sin servidor.
  await waitFor(() => assert.equal(document.querySelectorAll(".se-ent-mini path").length, 6));
};
const general = () => pantalla.getByRole("heading", { name: "Termómetro de Venezuela" }).closest("section");
const tasa = () => pantalla.getByRole("heading", { name: "Tasa de Riesgo Venezuela" }).closest("section");
const deslizador = () => pantalla.getByRole("slider", { name: "Día que se mira" });

test("al arrastrar, el número cambia al momento y el detalle se pide al soltar", async () => {
  await abrir();
  const pedidosAntes = servidor.a(`${RAIZ}/resumen`).length;
  fireEvent.change(deslizador(), { target: { value: "0" } });
  await waitFor(() => assert.match(general().textContent, /42,6 de 100/), "sale de las series");
  assert.equal(deslizador().getAttribute("aria-valuetext"), "1 de septiembre de 2026");
  assert.equal(servidor.a(`${RAIZ}/resumen`).length, pedidosAntes, "todavía sin pedir nada");
  await waitFor(() => assert.deepEqual(servidor.a(`${RAIZ}/resumen`).map((p) => p.consulta.fecha), [undefined, "2026-09-01"]));
  await waitFor(() => assert.match(general().textContent, /sin tendencia · hacen falta 7 días de historia/));
});

test("comparar con una semana antes: cada número dice cuánto cambió y si es a mejor", async () => {
  await abrir();
  const pedidos = servidor.peticiones.length;
  fireEvent.change(pantalla.getByLabelText("Comparar con"), { target: { value: "semana" } });
  await pantalla.findByText("con el 23 nov 2026");
  const dif = within(general()).getAllByText(/−1,0/)[0].closest(".se-ent-dif");
  assert.ok(dif.classList.contains("se-ent-dif--empeora"), "el número general bajó: a peor");
  assert.match(dif.textContent, /empeora frente al 23 nov 2026/, "dicho también en palabras");
  // La tasa y el rendimiento mínimo subieron lo mismo (+0,9 pp): los dos, a peor.
  const deLaTasa = within(tasa()).getAllByText(/\+0,9\spp/)[0].closest(".se-ent-dif");
  assert.ok(deLaTasa.classList.contains("se-ent-dif--empeora"), "la tasa subió: también a peor");
  const cambios = pantalla.getByRole("heading", { name: "Qué cambió del 23 nov 2026 al 30 nov 2026" }).closest("section");
  assert.match(cambios.textContent, /El número general bajó 1,0 \(de 47,2 a 46,2\), a peor\./);
  assert.match(cambios.textContent, /La Tasa de Riesgo subió 0,9 pp \(de 29,9 a 30,7\), a peor\./);
  const filas = within(cambios).getAllByRole("listitem").filter((li) => li.closest(".se-ent-movidas"));
  assert.deepEqual(filas.map((li) => li.querySelector(".se-ent-movidas__nombre").textContent), ["Económico", "Político", "Social", "Ecológico", "Tecnológico", "Legal"]);
  assert.ok(within(cambios).getByRole("button", { name: "Reestructuración de la deuda" }), "los hitos del tramo, con su ficha");
  assert.ok(within(cambios).getByRole("button", { name: "Inversión de Repsol y Eni (USD 2.000 millones)" }));
  assert.equal(servidor.peticiones.length, pedidos, "comparar no pide nada al servidor");
});

test("«Reproducir» empieza por el primer día si está en el último, y se pausa", async () => {
  await abrir();
  const boton = pantalla.getByRole("button", { name: "Reproducir el periodo" });
  fireEvent.click(boton);
  await waitFor(() => assert.ok(["2026-09-01", "2026-09-02", "2026-09-03"].includes(pantalla.getByLabelText("Fecha").value)));
  const pausa = pantalla.getByRole("button", { name: "Pausar" });
  assert.equal(pausa.getAttribute("aria-pressed"), "true");
  fireEvent.click(pausa);
  assert.equal(pantalla.getByRole("button", { name: "Reproducir el periodo" }).getAttribute("aria-pressed"), "false");
});

test("más decimales y copiar los números del día", async () => {
  let copiado = null;
  Object.defineProperty(globalThis.navigator, "clipboard", { configurable: true, value: { writeText: async (t) => { copiado = t; } } });
  await abrir();
  fireEvent.click(pantalla.getByRole("checkbox", { name: "Ver más decimales" }));
  await waitFor(() => assert.match(general().textContent, /46,17 de 100/));
  assert.match(tasa().textContent, /30,74 puntos porcentuales/);
  fireEvent.click(pantalla.getByRole("button", { name: "Copiar números del día" }));
  await pantalla.findByText("Copiados los números del 30 nov 2026");
  assert.match(copiado, /^Termómetro de Venezuela · 30 de noviembre de 2026\n/);
  assert.match(copiado, /Número general\t46,17/);
  assert.match(copiado, /Rendimiento mínimo en dólares \(%\)\t39,89/);
  assert.match(copiado, /Ecológico\t46,81/);
});
