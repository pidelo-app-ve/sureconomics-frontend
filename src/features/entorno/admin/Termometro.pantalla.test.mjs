/**
 * La «Vista previa» del Termómetro en pantalla (`scripts/pruebas/dom.mjs`). `npm test`.
 *
 * Con las respuestas grabadas del backend de la fase 1 (`src/pruebas/respuestas/entorno/`,
 * con los campos que el contrato añadió tras la revisión; cada archivo dice en su `_origen`
 * de dónde sale). Lo que se vigila: el día entero se pinta
 * con sus números en español; un área se despliega ahí mismo y un asunto abre su ficha del
 * día elegido; cambiar de día lo pide todo para ese día; los días raros (sin historia de una
 * semana, sin inflación, sin tasa); que sin `/metodologia` la página siga sin inventar
 * números; y los estados vacío, de error y de un día sin cálculo. Las curvas no se miran
 * aquí (happy-dom no mide anchos): para eso, las capturas.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { createElement } from "react";

const { pintar, pantalla, fireEvent, waitFor, within, servidor, grabada } = await import("../../../../scripts/pruebas/dom.mjs");
const { Termometro } = await import("./Termometro.jsx");

const RAIZ = "/admin/entorno";
const NO_HAY = (mensaje) => ({ estado: 404, cuerpo: { success: false, error: { message: mensaje } } });
const DIAS_GRABADOS = ["2026-09-01", "2026-11-03"];
const delDia = (zona) => (p) => grabada(`entorno/${zona}${DIAS_GRABADOS.includes(p.consulta.fecha) ? `-${p.consulta.fecha}` : ""}.json`);

/** Todas las rutas, con lo grabado (el resumen y la tasa, del día pedido si está grabado). */
const contestarTodo = ({ resumen = delDia("resumen"), tasa = delDia("tasa") } = {}) => {
  servidor.contestar("GET", `${RAIZ}/resumen`, resumen);
  servidor.contestar("GET", `${RAIZ}/tasa`, tasa);
  servidor.contestar("GET", `${RAIZ}/publico`, { success: true, data: { visible: false, por: null, cuando: null } });
  servidor.contestar("GET", `${RAIZ}/historia`, grabada("entorno/historia-areas.json"));
  servidor.contestar("GET", `${RAIZ}/tasa/historia`, grabada("entorno/tasa-historia.json"));
  servidor.contestar("GET", `${RAIZ}/metodologia`, grabada("entorno/metodologia.json"));
  servidor.contestar("GET", `${RAIZ}/areas/POL`, grabada("entorno/area-pol.json"));
  servidor.contestar("GET", `${RAIZ}/areas/ECO`, grabada("entorno/area-eco.json"));
  servidor.contestar("GET", `${RAIZ}/asuntos/reestructuracion-deuda`, delDia("asunto"));
};

const abrir = (rol = "publicador") => pintar(createElement(Termometro), { ruta: RAIZ, rol });
const botonDeArea = (nombre) => pantalla.getAllByRole("button").find((b) => b.getAttribute("aria-controls") === "se-ent-detalle-area" && b.textContent.startsWith(nombre));
const seccion = (titulo) => pantalla.getByRole("heading", { name: titulo }).closest("section");
const irAlDia = (fecha) => fireEvent.change(pantalla.getByLabelText("Fecha"), { target: { value: fecha } });
const detalle = () => document.getElementById("se-ent-detalle-area");

test("pinta el día: los dos números en español, las seis áreas cerradas y el aviso", async () => {
  contestarTodo();
  abrir();
  await pantalla.findByText("Las seis áreas");
  assert.ok(pantalla.getByRole("heading", { name: "Vista previa", level: 1 }));
  const general = seccion("Termómetro de Venezuela");
  // Los textos que dependen del método esperan a /metodologia, que llega después.
  await waitFor(() => assert.match(general.textContent, /−1,0 en 7 días/, "los días de la tendencia salen del método"));
  assert.match(general.textContent, /46,2 de 100/);
  assert.match(general.textContent, /100Neutral/, "la banda va escrita, no solo en color");
  assert.match(general.textContent, /53,4/);
  assert.match(general.textContent, /24,4/);
  assert.match(general.textContent, /pesa 75 %/, "el peso sale de ancla_riesgo_pais.peso");
  assert.match(general.textContent, /pesa 25 %/);
  assert.match(general.textContent, /L 53,4/, "la L de la escala, con su número");
  assert.match(general.textContent, /A 24,4/);
  assert.match(general.textContent, /Incertidumbre baja \(25 de 100\)/);
  const tasa = seccion("Tasa de Riesgo Venezuela");
  assert.match(tasa.textContent, /30,7 puntos porcentuales \(pp\)/);
  assert.match(tasa.textContent, /24,7 pp a 44,7 pp/);
  assert.match(tasa.textContent, /39,9 % al año, en dólares/);
  const areas = pantalla.getAllByRole("button").filter((b) => b.getAttribute("aria-controls") === "se-ent-detalle-area");
  assert.equal(areas.length, 6);
  assert.ok(areas.every((b) => b.getAttribute("aria-expanded") === "false"));
  assert.match(pantalla.getByRole("contentinfo").textContent, /No constituye una recomendación de inversión/);
  assert.equal(pantalla.getByLabelText("Fecha").value, "2026-11-30");
  assert.ok(pantalla.getByRole("button", { name: "Día siguiente" }).disabled, "el último día no tiene siguiente");
  // La tasa por dentro: la lectura sin dato lo dice, y el peso del día sale de pesos_efectivos.
  // (Testing Library lee el espacio duro como uno normal.)
  await pantalla.findByText(/Sin dato; su peso \(20 %\) se reparte entre las demás/);
  const lecturas = pantalla.getByRole("table");
  assert.ok(within(lecturas).getByRole("columnheader", { name: "Peso que le toca hoy" }));
  // El método 1.3: Damodaran pesa 40 % y hoy le toca 54,5 % (su parte del crédito local, sin dato);
  // el riesgo país entra tal cual y se queda en su 25 %.
  assert.match(within(lecturas).getByRole("row", { name: /Calificadoras/ }).textContent, /40\s%54,5\s%/);
  assert.match(within(lecturas).getByRole("row", { name: /Mercado/ }).textContent, /44,7\spp25\s%25\s%/);
  // El último riesgo país tiene 28 días: pasó de los 15 y conviene cargar el de la prensa.
  assert.match(seccion("La Tasa de Riesgo por dentro").textContent, /tiene 28\sdías\. Conviene cargar el que publica la prensa/);
  assert.match(seccion("La Tasa de Riesgo por dentro").textContent, /tan alto por la inflación/);
  assert.deepEqual(servidor.a(`${RAIZ}/resumen`).map((p) => p.consulta), [{}], "el primer día es el último, sin fecha");
});

test("un área se despliega ahí mismo: capas en llano, impulso y publicaciones", async () => {
  contestarTodo();
  abrir();
  await pantalla.findByText("Las seis áreas");
  const politico = botonDeArea("Político");
  fireEvent.click(politico);
  assert.equal(politico.getAttribute("aria-expanded"), "true");
  await pantalla.findByText("Estabilidad del gobierno");
  const d = detalle();
  assert.ok(within(d).getAllByText("sin datos").length > 0, "una capa vacía dice «sin datos»");
  assert.ok(within(d).getAllByText(/^cuenta 100 % \(le tocaba 90 %\)$/).length > 0, "la mezcla del día, en llano");
  assert.ok(within(d).getAllByText(/pasa a las otras/).length > 0);
  assert.match(d.textContent, /cambios bruscos y hechos inciertos \d+/);
  assert.match(d.textContent, /Impulso: la fuerza de sus hechos/);
  assert.match(d.textContent, /impulso \+3,2/);
  assert.ok(within(d).getAllByText(/Contexto: no mueve el número/).length > 0);
  const enlace = within(d).getByRole("link", { name: /PNB bloquea marcha de trabajadores/ });
  assert.equal(enlace.getAttribute("target"), "_blank");
  assert.equal(enlace.getAttribute("rel"), "noopener noreferrer");
  const conEnlace = () => within(d).getAllByRole("listitem").filter((li) => li.querySelector("a")).length;
  assert.equal(conEnlace(), 8, "ocho publicaciones a la vista");
  fireEvent.click(within(d).getByRole("button", { name: "Ver las 23 publicaciones" }));
  assert.equal(conEnlace(), 23);
  fireEvent.click(politico);
  assert.equal(politico.getAttribute("aria-expanded"), "false", "al tocarla otra vez, se cierra");
  assert.equal(pantalla.queryByText("Estabilidad del gobierno"), null);
});

test("un asunto abre su ficha: tipo con su código detrás, impulso y duración del método", async () => {
  contestarTodo();
  abrir();
  await pantalla.findByText("Las seis áreas");
  fireEvent.click(botonDeArea("Económico"));
  await waitFor(() => assert.ok(within(detalle()).queryByText("Los asuntos que la empujan")));
  fireEvent.click(within(detalle()).getAllByRole("button", { name: "Reestructuración de la deuda" })[0]);
  const ficha = await pantalla.findByRole("dialog", { name: "Reestructuración de la deuda" });
  await within(ficha).findByText("La historia, paso a paso");
  assert.match(ficha.textContent, /Reestructuración de deuda \(plan, negociación o acuerdo, según su estado\) \(\+7\) E06/);
  assert.match(ficha.textContent, /larga: pierde la mitad de su fuerza en 180 días y nunca baja del 50 %/);
  assert.match(ficha.textContent, /incertidumbre media/);
  assert.match(ficha.textContent, /Su impulso, día a día \(en puntos del catálogo de hechos\)/);
  assert.ok(within(ficha).getByText("Ahora"), "el último día, «Ahora»");
  assert.equal(within(ficha).getAllByTitle("empieza la historia").length, 1, "«Abre» explica qué es al pasar el ratón");
  assert.deepEqual(servidor.a(`${RAIZ}/asuntos/reestructuracion-deuda`).map((p) => p.consulta), [{}]);
});

test("la ficha es la del día elegido: lo pide con su fecha y lo dice", async () => {
  contestarTodo();
  abrir();
  await pantalla.findByText("Las seis áreas");
  irAlDia("2026-09-01");
  await waitFor(() => assert.match(seccion("Termómetro de Venezuela").textContent, /42,6 de 100/));
  fireEvent.click(botonDeArea("Económico"));
  await waitFor(() => assert.ok(within(detalle()).queryByText("Los asuntos que la empujan")));
  fireEvent.click(within(detalle()).getAllByRole("button", { name: "Reestructuración de la deuda" })[0]);
  const ficha = await pantalla.findByRole("dialog", { name: "Reestructuración de la deuda" });
  await within(ficha).findByText("El 1 de septiembre de 2026");
  assert.match(ficha.textContent, /Anunciado/, "el estado de ese día, no el de hoy");
  assert.deepEqual(servidor.a(`${RAIZ}/asuntos/reestructuracion-deuda`).map((p) => p.consulta.fecha), ["2026-09-01"]);
});

test("un asunto que ese día aún no existía lo dice, sin error", async () => {
  contestarTodo();
  servidor.contestar("GET", `${RAIZ}/asuntos/reestructuracion-deuda`, grabada("entorno/asunto-aun-no-existia.json"));
  abrir();
  await pantalla.findByText("Las seis áreas");
  fireEvent.click(botonDeArea("Económico"));
  await waitFor(() => assert.ok(within(detalle()).queryByText("Los asuntos que la empujan")));
  fireEvent.click(within(detalle()).getAllByRole("button", { name: "Reestructuración de la deuda" })[0]);
  const ficha = await pantalla.findByRole("dialog");
  await within(ficha).findByText("El 30 de noviembre de 2026 este asunto todavía no había empezado.");
  assert.equal(within(ficha).queryByRole("alert"), null);
});

test("el primer día no tiene tendencia: lo dice con la ventana del método", async () => {
  contestarTodo();
  abrir();
  await pantalla.findByText("Las seis áreas");
  irAlDia("2026-09-01");
  await waitFor(() => assert.match(seccion("Termómetro de Venezuela").textContent, /sin tendencia · hacen falta 7 días de historia/));
  assert.match(seccion("Tasa de Riesgo Venezuela").textContent, /Sin cambio semanal todavía/);
  assert.ok(pantalla.getByRole("button", { name: "Día anterior" }).disabled, "el primer día no tiene anterior");
});

test("un día sin inflación publicada: el rendimiento en bolívares lo dice", async () => {
  contestarTodo();
  abrir();
  await pantalla.findByText("Las seis áreas");
  irAlDia("2026-11-03");
  await waitFor(() => assert.deepEqual(servidor.a(`${RAIZ}/tasa`).map((p) => p.consulta.fecha), [undefined, "2026-11-03"]));
  const fila = (await pantalla.findByText("Rendimiento mínimo exigido en bolívares")).closest("div");
  await waitFor(() => assert.match(fila.textContent, /Sin dato de inflación para ese día/));
  assert.doesNotMatch(document.body.textContent, /NaN/);
  assert.doesNotMatch(seccion("La Tasa de Riesgo por dentro").textContent, /tan alto por la inflación/);
});

test("un día sin tasa: los dos bloques de la tasa lo dicen y el resto sigue", async () => {
  const resumen = grabada("entorno/resumen.json");
  resumen.data.tasa = null;
  contestarTodo({ resumen, tasa: NO_HAY("No hay tasa para esa fecha.") });
  abrir();
  await pantalla.findByText("Las seis áreas");
  await waitFor(() => assert.equal(pantalla.getAllByText("Ese día no hay datos suficientes para calcular la tasa.").length, 2));
  assert.match(seccion("Termómetro de Venezuela").textContent, /46,2 de 100/);
  assert.equal(pantalla.queryByRole("alert"), null, "un 404 de la tasa no es un error de la página");
  fireEvent.click(botonDeArea("Político"));
  await pantalla.findByText("Estabilidad del gobierno");
});

test("sin /metodologia la página sigue y no inventa los números del método", async () => {
  contestarTodo();
  servidor.contestar("GET", `${RAIZ}/metodologia`, { estado: 500, cuerpo: { success: false, error: { message: "Internal Server Error" } } });
  abrir();
  await pantalla.findByText("Las seis áreas");
  const general = seccion("Termómetro de Venezuela");
  await waitFor(() => assert.match(general.textContent, /Incertidumbre \(25 de 100\)/), "sin umbrales, sin palabra");
  assert.doesNotMatch(general.textContent, /7 días/);
  await pantalla.findByText("Hitos: los hechos más grandes");
  assert.doesNotMatch(document.body.textContent, /±5/);
});

test("los hitos: el nombre del tipo, el código detrás y los puntos sin decimales", async () => {
  contestarTodo();
  abrir();
  await pantalla.findByText("Hitos: los hechos de ±5 puntos o más");
  const fila = pantalla.getAllByRole("button", { name: "Inversión de Repsol y Eni (USD 2.000 millones)" })[0].closest("li");
  assert.match(fila.textContent, /Inversión privada o ingreso de divisas: más de USD 1\.000 millones \(\+5\) E09c/);
  assert.doesNotMatch(fila.textContent, /5\.0|5,0/);
  assert.ok(within(fila).getByTitle("empieza la historia"));
});

test("cambiar de día lo pide todo para ese día", async () => {
  contestarTodo();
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
  contestarTodo({ resumen: (p) => (p.consulta.fecha === "2026-11-29" ? NO_HAY("No hay foto del termómetro del 2026-11-29.") : grabada("entorno/resumen.json")) });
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
