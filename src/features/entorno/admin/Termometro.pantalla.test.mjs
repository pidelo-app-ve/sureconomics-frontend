/**
 * «Termómetro (vista previa)» en pantalla (`scripts/pruebas/dom.mjs`). `npm test`.
 *
 * Con las respuestas de `src/pruebas/respuestas/entorno/` (los datos del prototipo del kit
 * con la forma del contrato de la fase 1). Lo que se vigila: el día entero se pinta con
 * sus números en español; un área se despliega ahí mismo y un asunto abre su ficha; cambiar
 * de día lo pide todo para ese día; y los estados vacío, de error y de un día sin cálculo.
 * Las curvas no se miran aquí (happy-dom no mide anchos): para eso, las capturas.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { createElement } from "react";

const { pintar, pantalla, fireEvent, waitFor, within, servidor, grabada } = await import("../../../../scripts/pruebas/dom.mjs");
const { Termometro } = await import("./Termometro.jsx");

const RAIZ = "/admin/entorno";
const NO_HAY = (mensaje) => ({ estado: 404, cuerpo: { success: false, error: { message: mensaje } } });

/** Todas las rutas del día, con lo grabado. `resumen` puede ser otra respuesta (o una función). */
const contestarTodo = ({ resumen = grabada("entorno/resumen.json") } = {}) => {
  servidor.contestar("GET", `${RAIZ}/resumen`, resumen);
  servidor.contestar("GET", `${RAIZ}/tasa`, grabada("entorno/tasa.json"));
  servidor.contestar("GET", `${RAIZ}/historia`, grabada("entorno/historia.json"));
  servidor.contestar("GET", `${RAIZ}/tasa/historia`, grabada("entorno/tasa-historia.json"));
  servidor.contestar("GET", `${RAIZ}/metodologia`, grabada("entorno/metodologia.json"));
  servidor.contestar("GET", `${RAIZ}/areas/POL`, grabada("entorno/area-pol.json"));
  servidor.contestar("GET", `${RAIZ}/asuntos/licencias-ofac`, grabada("entorno/asunto.json"));
};

const abrir = (rol = "publicador") => pintar(createElement(Termometro), { ruta: RAIZ, rol });
const botonDeArea = (nombre) => pantalla.getAllByRole("button", { expanded: false }).find((b) => b.textContent.startsWith(nombre));

test("pinta el día: los dos números en español, las seis áreas cerradas y el aviso", async () => {
  contestarTodo();
  abrir();
  await pantalla.findByText("Las seis áreas");
  const general = pantalla.getByRole("heading", { name: "Termómetro de Venezuela" }).closest("section");
  assert.match(general.textContent, /43,5 de 100/);
  assert.match(general.textContent, /Desfavorable/, "la banda va escrita, no solo en color");
  assert.match(general.textContent, /53,1/);
  assert.match(general.textContent, /14,9/);
  assert.match(general.textContent, /pesa 75 %/);
  assert.match(general.textContent, /pesa 25 %/);
  const tasa = pantalla.getByRole("heading", { name: "Tasa de Riesgo Venezuela" }).closest("section");
  assert.match(tasa.textContent, /25,1 puntos porcentuales/);
  assert.match(tasa.textContent, /23,1 pp a 27,1 pp/);
  assert.match(tasa.textContent, /34,3 % al año, en dólares/);
  const areas = pantalla.getAllByRole("button").filter((b) => b.getAttribute("aria-controls") === "se-ent-detalle-area");
  assert.equal(areas.length, 6);
  assert.ok(areas.every((b) => b.getAttribute("aria-expanded") === "false"));
  assert.match(pantalla.getByRole("contentinfo").textContent, /No constituye una recomendación de inversión/);
  assert.equal(pantalla.getByLabelText("Fecha").value, "2026-11-30");
  assert.ok(pantalla.getByRole("button", { name: "Día siguiente" }).disabled, "el último día no tiene siguiente");
  assert.match(pantalla.getByText(/^Método 1\.1/).textContent, /calculado el 2 de diciembre de 2026/);
  // La tasa por dentro: la lectura sin dato lo dice.
  // (Testing Library lee el espacio duro como uno normal.)
  await pantalla.findByText(/Sin dato; su peso \(20 %\) se reparte entre las demás/);
  assert.deepEqual(servidor.a(`${RAIZ}/resumen`).map((p) => p.consulta), [{}], "el primer día es el último, sin fecha");
});

test("un área se despliega ahí mismo: componentes con sus capas, asuntos y publicaciones", async () => {
  contestarTodo();
  abrir();
  await pantalla.findByText("Las seis áreas");
  const politico = botonDeArea("Político");
  fireEvent.click(politico);
  assert.equal(politico.getAttribute("aria-expanded"), "true");
  await pantalla.findByText("Estabilidad del gobierno");
  const detalle = document.getElementById("se-ent-detalle-area");
  assert.ok(within(detalle).getAllByText("sin datos").length > 0, "una capa vacía dice «sin datos»");
  assert.ok(within(detalle).getAllByText(/Contexto: no mueve el número/).length > 0);
  const enlace = within(detalle).getByRole("link", { name: /PNB bloquea marcha de trabajadores/ });
  assert.equal(enlace.getAttribute("target"), "_blank");
  assert.equal(enlace.getAttribute("rel"), "noopener noreferrer");
  assert.equal(within(detalle).getAllByRole("listitem").filter((li) => li.querySelector("a")).length, 8, "ocho publicaciones a la vista");
  fireEvent.click(within(detalle).getByRole("button", { name: "Ver las 24 publicaciones" }));
  assert.equal(within(detalle).getAllByRole("listitem").filter((li) => li.querySelector("a")).length, 24);
  fireEvent.click(politico);
  assert.equal(politico.getAttribute("aria-expanded"), "false", "al tocarla otra vez, se cierra");
  assert.equal(pantalla.queryByText("Estabilidad del gobierno"), null);
});

test("un asunto abre su ficha con su línea de tiempo", async () => {
  contestarTodo();
  abrir();
  await pantalla.findByText("Las seis áreas");
  fireEvent.click(botonDeArea("Político"));
  const detalle = await waitFor(() => {
    const d = document.getElementById("se-ent-detalle-area");
    assert.ok(within(d).queryByText("Los asuntos que la mueven"));
    return d;
  });
  fireEvent.click(within(detalle).getAllByRole("button", { name: "Licencias OFAC petroleras y mineras" })[0]);
  const ficha = await pantalla.findByRole("dialog", { name: "Licencias OFAC petroleras y mineras" });
  await within(ficha).findByText("La historia, paso a paso");
  assert.match(ficha.textContent, /2 de septiembre de 2026/);
  assert.match(ficha.textContent, /P13 · Licencia general o flexibilización de sanciones \(\+6 puntos\)/);
  assert.match(ficha.textContent, /incertidumbre media/);
  assert.equal(servidor.a(`${RAIZ}/asuntos/licencias-ofac`).length, 1);
});

test("cambiar de día lo pide todo para ese día", async () => {
  contestarTodo({
    resumen: (p) => {
      const r = grabada("entorno/resumen.json");
      if (p.consulta.fecha) r.data.fecha = p.consulta.fecha;
      return r;
    },
  });
  abrir();
  await pantalla.findByText("Las seis áreas");
  fireEvent.click(pantalla.getByRole("button", { name: "Día anterior" }));
  await waitFor(() => assert.equal(pantalla.getByLabelText("Fecha").value, "2026-11-29"));
  await waitFor(() => assert.deepEqual(servidor.a(`${RAIZ}/tasa`).map((p) => p.consulta.fecha), [undefined, "2026-11-29"]));
  assert.deepEqual(servidor.a(`${RAIZ}/resumen`).map((p) => p.consulta.fecha), [undefined, "2026-11-29"]);
  assert.equal(servidor.a(`${RAIZ}/historia`).length, 1, "la curva es de todo el periodo: no se vuelve a pedir");
  assert.ok(!pantalla.getByRole("button", { name: "Día siguiente" }).disabled);
});

test("un día sin cálculo lo dice y ofrece volver al último", async () => {
  contestarTodo({
    resumen: (p) => (p.consulta.fecha === "2026-11-29" ? NO_HAY("No hay cálculo para esa fecha.") : grabada("entorno/resumen.json")),
  });
  abrir();
  await pantalla.findByText("Las seis áreas");
  fireEvent.click(pantalla.getByRole("button", { name: "Día anterior" }));
  await pantalla.findByText("No hay cálculo para el 29 de noviembre de 2026.");
  fireEvent.click(pantalla.getByRole("button", { name: "Ir al último día" }));
  await pantalla.findByText("Las seis áreas");
  assert.equal(pantalla.getByLabelText("Fecha").value, "2026-11-30");
});

test("sin ningún día calculado: lo dice y no pide nada más", async () => {
  servidor.contestar("GET", `${RAIZ}/resumen`, NO_HAY("Todavía no hay ningún día calculado."));
  abrir();
  await pantalla.findByText("Todavía no hay ningún día calculado.");
  assert.deepEqual(
    servidor.peticiones.map((p) => p.ruta),
    [`${RAIZ}/resumen`],
  );
  assert.match(pantalla.getByRole("contentinfo").textContent, /No constituye una recomendación de inversión/, "el aviso, también aquí");
});

test("si el servidor falla, lo dice sin jerga y deja reintentar", async () => {
  servidor.contestar("GET", `${RAIZ}/resumen`, { estado: 500, cuerpo: { success: false, error: { message: "Internal Server Error" } } });
  abrir();
  await pantalla.findByText("No se pudo cargar el termómetro.");
  assert.ok(pantalla.getByText(/El servidor tuvo un error inesperado/));
  contestarTodo();
  fireEvent.click(pantalla.getByRole("button", { name: "Reintentar" }));
  await pantalla.findByText("Las seis áreas");
});

test("quien no es Editor ni Admin no ve nada ni pide nada", async () => {
  abrir("escritor");
  await pantalla.findByText("Esta página es del Editor y del Admin.");
  assert.equal(servidor.peticiones.length, 0);
});

test("un día sin inflación publicada: el rendimiento en bolívares lo dice", async () => {
  contestarTodo();
  const tasa = grabada("entorno/tasa.json");
  tasa.data.rendimiento_bolivares = null;
  servidor.contestar("GET", `${RAIZ}/tasa`, tasa);
  abrir();
  const fila = (await pantalla.findByText("Rendimiento mínimo exigido en bolívares")).closest("div");
  assert.match(fila.textContent, /Sin dato de inflación para ese día/);
  assert.doesNotMatch(document.body.textContent, /NaN/);
});

test("un día sin tasa: los dos bloques de la tasa lo dicen y el resto sigue", async () => {
  const resumen = grabada("entorno/resumen.json");
  resumen.data.tasa = null;
  contestarTodo({ resumen });
  servidor.contestar("GET", `${RAIZ}/tasa`, NO_HAY("No hay tasa para esa fecha."));
  abrir();
  await pantalla.findByText("Las seis áreas");
  await waitFor(() => assert.equal(pantalla.getAllByText("Ese día no hay datos suficientes para calcular la tasa.").length, 2));
  assert.match(pantalla.getByRole("heading", { name: "Termómetro de Venezuela" }).closest("section").textContent, /43,5 de 100/);
  assert.equal(pantalla.queryByRole("alert"), null, "un 404 de la tasa no es un error de la página");
  fireEvent.click(botonDeArea("Político"));
  await pantalla.findByText("Estabilidad del gobierno");
});

test("los hitos: un área cada uno y los puntos sin decimales («+7», no «+7.0»)", async () => {
  contestarTodo();
  const historia = grabada("entorno/historia.json");
  historia.data.hitos = [
    { fecha: "2026-11-24", asunto: { slug: "reestructuracion-deuda", nombre: "Reestructuración de la deuda" }, tipo: "E06", puntos: 7.0, relacion: "continua", area: "ECO" },
  ];
  servidor.contestar("GET", `${RAIZ}/historia`, historia);
  abrir();
  const boton = await pantalla.findByRole("button", { name: "Reestructuración de la deuda" });
  const fila = boton.closest("li");
  assert.match(fila.textContent, /E06 \(\+7\)/);
  assert.doesNotMatch(fila.textContent, /7\.0|7,0/);
});
