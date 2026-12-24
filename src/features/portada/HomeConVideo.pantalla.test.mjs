/**
 * La portada con una noticia que trae video de portada, en pantalla (`scripts/pruebas/dom.mjs`).
 * Aparte de `Home.pantalla.test.mjs` porque la portada guarda su lista un minuto
 * (`usePieces`): en el mismo proceso, esta prueba vería la de la otra. `npm test`.
 *
 * Lo que se vigila: que la apertura lleve su ▶ sin cargar nada de YouTube, y que al
 * pulsarlo el video suene ahí mismo, en la primera plana, y la apertura deje de rotar.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { createElement } from "react";

const { pintar, pantalla, servidor, grabada, fireEvent, pasar } = await import("../../../scripts/pruebas/dom.mjs");
const { Home } = await import("./Home.jsx");

test("la noticia que abre la portada con video lleva su ▶, y al pulsarlo suena ahí y deja de rotar", async () => {
  const piezas = grabada("portada/piezas.json");
  const abre = piezas.data.find((p) => p.format === "noticia");
  abre.video_asset = { id: 50, kind: "video", url: "https://www.youtube.com/watch?v=AbCdEfGhIj0", duration_seconds: 188 };
  for (const [ruta, archivo] of [
    ["/datos/canal", "portada/canal"],
    ["/publicidad/espacios", "portada/publicidad"],
    ["/datos/formats", "sitio/formatos"],
    ["/datos/topics", "sitio/temas"],
    ["/datos/places", "sitio/lugares"],
    ["/datos/monedas", "sitio/monedas"],
    ["/datos/analitica/mas-leidas", "sitio/mas-leidas"],
    ["/datos/headlines", "sitio/titulares"],
  ]) {
    servidor.contestar("GET", ruta, grabada(`${archivo}.json`));
  }
  // El Termómetro, sin publicar: el resumen llega vacío y la portada no lo pinta.
  servidor.contestar("GET", "/datos/termometro/resumen", { success: true });
  servidor.contestar("GET", "/datos/posts", piezas);
  // La franja de la LVBP baja tras la foto de la apertura: fuera de temporada, sin juegos.
  servidor.contestar("GET", "/datos/lvbp/hoy", { success: true, data: { dias: { hoy: [] } } });
  const { container } = pintar(createElement(Home), { ruta: "/", sitio: true });

  const nombre = `Ver el video aquí: ${abre.title} (3:08)`;
  const boton = (await pantalla.findAllByRole("button", { name: nombre })).find((b) => b.closest(".se-plana__principal"));
  assert.ok(boton, "la apertura lleva el ▶");
  // Antes de pulsar, ningún reproductor de YouTube en la portada (los de «Nuestro canal»
  // tampoco: también esperan a que se pulsen).
  assert.equal(container.querySelector('iframe[src*="AbCdEfGhIj0"]'), null);
  const pausa = container.querySelector(".se-plana__pausa");
  fireEvent.click(boton);
  const marco = await pantalla.findByTitle(`Video: ${abre.title}`);
  assert.ok(marco.closest(".se-plana__principal"));
  assert.ok(marco.src.startsWith("https://www.youtube-nocookie.com/embed/AbCdEfGhIj0?"));
  // La rotación de la apertura queda en pausa (si rotaba).
  if (pausa) assert.equal(container.querySelector(".se-plana__pausa").getAttribute("aria-pressed"), "true");
  // Lo que la portada deja para después de la foto (la franja de la LVBP…) termina aquí,
  // antes de desmontar: si no, corre con el DOM ya cerrado.
  await pasar(300);
});
