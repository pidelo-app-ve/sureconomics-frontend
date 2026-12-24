/**
 * El Termómetro del lector en pantalla: sus cuatro páginas, el módulo de la portada y el
 * botón del panel que lo publica. `npm test`. Con respuestas grabadas del backend.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { createElement } from "react";
import { Route, Routes } from "react-router-dom";
import { cargarZonas } from "../../i18n/motor.js";

const { pintar, pantalla, fireEvent, waitFor, servidor, grabada } = await import("../../../scripts/pruebas/dom.mjs");
const { TermometroPortada } = await import("./pages/TermometroPortada.jsx");
const { AreaDelTermometro } = await import("./pages/AreaDelTermometro.jsx");
const { TasaDeRiesgo } = await import("./pages/TasaDeRiesgo.jsx");
const { MetodologiaDelTermometro } = await import("./pages/MetodologiaDelTermometro.jsx");
const { ModuloDelTermometro } = await import("./components/ModuloDelTermometro.jsx");
const { TermometroEnCabecera } = await import("./components/TermometroEnCabecera.jsx");
const { olvidarResumen } = await import("./resumenDePortada.js");
const { EnElSitio } = await import("./admin/components/EnElSitio.jsx");

await cargarZonas("es", ["termometro"]);

const NO_HAY = { estado: 404, cuerpo: { success: false, error: { message: "No encontrado" } } };
const contestar = () => {
  for (const [ruta, archivo] of [["resumen", "resumen"], ["historia", "historia"], ["tasa", "tasa"], ["metodologia", "metodologia"], ["areas/pol", "area-pol"]]) {
    servidor.contestar("GET", `/datos/termometro/${ruta}`, grabada(`entorno/publico-${archivo}.json`));
  }
};
const abrir = (pagina, ruta) => pintar(createElement(pagina), { ruta, sitio: true });

test("la portada del Termómetro: el número, la tasa, los hechos y las seis áreas con su enlace", async () => {
  contestar();
  abrir(TermometroPortada, "/termometro");
  await pantalla.findByRole("heading", { name: "Las seis áreas" });
  assert.equal(pantalla.getByRole("heading", { level: 1 }).textContent, "Termómetro de Venezuela");
  assert.ok(pantalla.getByRole("img", { name: /48,9/ }), "la regla se lee en voz alta");
  for (const slug of ["economico", "politico", "legal", "social", "tecnologico", "ecologico"]) {
    assert.ok(document.querySelector(`a[href="/termometro/${slug}"]`), slug);
  }
  assert.ok(document.querySelector('a[href="/termometro/tasa-de-riesgo"]'));
  assert.ok(pantalla.getByRole("button", { name: /Guía/ }));
  assert.match(document.title, /^Termómetro de Venezuela/);
});

test("la tasa dice qué lectura falta y la metodología, los pesos", async () => {
  contestar();
  const { unmount } = abrir(TasaDeRiesgo, "/termometro/tasa-de-riesgo");
  await pantalla.findByText("Financiamiento local");
  assert.ok(pantalla.getByText("Sin dato hoy"));
  unmount();
  abrir(MetodologiaDelTermometro, "/termometro/metodologia");
  await pantalla.findByText("Seguridad jurídica y propiedad");
});

test("un área: sus noticias abren en su medio; una que no existe, la 404", async () => {
  contestar();
  const rutas = createElement(Routes, null, createElement(Route, { path: "/termometro/:area", element: createElement(AreaDelTermometro) }));
  const { unmount } = pintar(rutas, { ruta: "/termometro/politico", sitio: true });
  const noticia = grabada("entorno/publico-area-pol.json").data?.publicaciones?.[0] ?? grabada("entorno/publico-area-pol.json").respuesta.data.publicaciones[0];
  const enlace = (await pantalla.findByText(noticia.titulo)).closest("a");
  assert.equal(enlace.getAttribute("href"), noticia.url);
  assert.match(enlace.getAttribute("rel"), /noopener/);
  unmount();
  pintar(rutas, { ruta: "/termometro/inventada", sitio: true });
  await pantalla.findByText("Esta página no existe");
  assert.match(document.title, /^Esta página no existe/);
  assert.equal(servidor.a("/datos/termometro/areas/inventada").length, 0);
});

test("sin publicar, lo dice y no se indexa; no es un error", async () => {
  servidor.contestar("GET", "/datos/termometro/resumen", { success: true });
  servidor.contestar("GET", "/datos/termometro/historia", NO_HAY);
  abrir(TermometroPortada, "/termometro");
  await pantalla.findByText("El Termómetro no está disponible ahora");
  await waitFor(() => assert.match(document.querySelector('meta[name="robots"]')?.content ?? "", /noindex/));
});

test("el módulo de la portada lleva a la página", () => {
  const datos = grabada("entorno/publico-resumen.json");
  pintar(createElement(ModuloDelTermometro, { resumen: datos.data ?? datos.respuesta.data }), { ruta: "/", sitio: true });
  assert.ok(document.querySelector('a[href="/termometro"]'));
  assert.ok(pantalla.getByText("66,0"));
  assert.ok(pantalla.getByRole("heading", { name: /15,9 puntos más que hace un año/ }));
});

test("el termómetro de la cabecera: lleno hasta el número, y nada si no está publicado", async () => {
  olvidarResumen();
  contestar();
  const { unmount } = pintar(createElement(TermometroEnCabecera), { ruta: "/noticias", sitio: true });
  const enlace = await pantalla.findByRole("link", { name: "Termómetro de Venezuela: 48,9 de 100, Neutral" }, { timeout: 4000 });
  assert.equal(enlace.getAttribute("href"), "/termometro");
  const nivel = enlace.querySelector("rect");
  assert.ok(Math.abs(Number(nivel.getAttribute("y")) - (19 - 15 * 0.489)) < 0.01, "el líquido llega al 48,9 % del tubo");
  unmount();
  olvidarResumen();
  servidor.contestar("GET", "/datos/termometro/resumen", { success: true });
  const antes = servidor.a("/datos/termometro/resumen").length;
  pintar(createElement(TermometroEnCabecera), { ruta: "/noticias", sitio: true });
  await waitFor(() => assert.ok(servidor.a("/datos/termometro/resumen").length > antes), { timeout: 4000 });
  assert.equal(document.querySelector(".se-termo-cab"), null);
});

test("el panel: el Admin lo publica tras confirmar; los demás solo ven el estado", async () => {
  servidor.contestar("GET", "/admin/entorno/publico", { success: true, data: { visible: false, por: null, cuando: null } });
  servidor.contestar("PUT", "/admin/entorno/publico", { success: true, data: { visible: true, por: "Ramón", cuando: "2026-12-24T15:00:00+00:00" } });
  const { unmount } = pintar(createElement(EnElSitio, { esAdmin: false }), { ruta: "/admin/entorno", rol: "publicador" });
  await pantalla.findByText("Oculto para los lectores");
  assert.equal(pantalla.queryByRole("button", { name: "Publicar" }), null);
  unmount();
  pintar(createElement(EnElSitio, { esAdmin: true }), { ruta: "/admin/entorno", rol: "admin" });
  fireEvent.click(await pantalla.findByRole("button", { name: "Publicar" }));
  assert.equal(servidor.a("/admin/entorno/publico").filter((p) => p.metodo === "PUT").length, 0, "antes de confirmar, nada");
  const dialogo = await pantalla.findByRole("dialog").catch(() => pantalla.getByRole("alertdialog"));
  fireEvent.click([...dialogo.querySelectorAll("button")].find((b) => b.textContent === "Publicar"));
  await pantalla.findByText("Publicado en el sitio");
  assert.ok(document.querySelector('a[href="/termometro"]'));
});
