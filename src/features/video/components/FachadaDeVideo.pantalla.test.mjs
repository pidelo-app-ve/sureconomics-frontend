/**
 * El ▶ de una pieza con video, en pantalla (`scripts/pruebas/dom.mjs`). `npm test`.
 *
 * Lo que se vigila: que antes de pulsar ▶ no haya nada de YouTube (ni marco ni dirección),
 * solo nuestra imagen, el enlace a la pieza y un botón que dice qué hace; que al pulsarlo
 * el reproductor se cargue ahí mismo desde `youtube-nocookie.com`; que el ▶ no se coma el
 * enlace a la pieza; y que una pieza sin video siga siendo el enlace de siempre.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { createElement } from "react";

const { pintar, pantalla, fireEvent } = await import("../../../../scripts/pruebas/dom.mjs");
const { MediaDeTarjeta, VideoDeCabecera } = await import("./FachadaDeVideo.jsx");

const PIEZA = {
  id: "7",
  slug: "el-dolar-en-video",
  formatoApi: "noticia",
  titulo: "El dólar en video",
  videoUrl: "https://www.youtube.com/watch?v=AbCdEfGhIj0",
  duracionSegundos: 188,
};
const BOTON = "Ver el video aquí: El dólar en video (3:08)";
const foto = createElement("img", { alt: "", src: "/media/image/2026/12/foto-del-video.jpg" });

const tarjeta = (pieza, extra = {}) =>
  pintar(
    createElement(
      MediaDeTarjeta,
      { pieza, className: "se-artcard__media", enlace: { "aria-label": pieza.titulo }, ...extra },
      foto
    ),
    { ruta: "/" }
  );

const nadaDeYoutube = (contenedor) => {
  assert.equal(contenedor.querySelector("iframe"), null, "ningún marco antes de pulsar");
  assert.ok(!/youtube\.com|youtube-nocookie|youtu\.be|ytimg/.test(contenedor.innerHTML), contenedor.innerHTML);
};

test("antes de pulsar: nuestra imagen, el enlace a la pieza y el ▶, sin nada de YouTube", async () => {
  const { container } = tarjeta(PIEZA);
  const enlace = await pantalla.findByRole("link", { name: "El dólar en video" });
  assert.equal(enlace.getAttribute("href"), "/noticias/el-dolar-en-video");
  // El ▶ es un botón aparte, no está dentro del enlace: reproducir no abre la pieza.
  const boton = pantalla.getByRole("button", { name: BOTON });
  assert.equal(enlace.contains(boton), false);
  assert.equal(boton.closest("a"), null);
  // La caja de la rejilla sigue siendo la misma: la lleva quien envuelve al enlace.
  assert.ok(boton.parentElement.classList.contains("se-artcard__media"));
  nadaDeYoutube(container);
});

test("al pulsar ▶ el reproductor se carga ahí mismo, desde youtube-nocookie y arrancando", async () => {
  let rotacion = "corre";
  tarjeta(PIEZA, { alReproducir: () => (rotacion = "parada") });
  fireEvent.click(pantalla.getByRole("button", { name: BOTON }));
  const marco = await pantalla.findByTitle("Video: El dólar en video");
  assert.equal(marco.tagName, "IFRAME");
  assert.ok(marco.src.startsWith("https://www.youtube-nocookie.com/embed/AbCdEfGhIj0?"), marco.src);
  assert.match(marco.src, /autoplay=1/);
  assert.equal(pantalla.queryByRole("button", { name: BOTON }), null);
  // La apertura de la portada deja de rotar mientras suena.
  assert.equal(rotacion, "parada");
});

test("una pieza sin video es el enlace de siempre, sin ▶", () => {
  const { container } = tarjeta({ ...PIEZA, videoUrl: null });
  const enlace = pantalla.getByRole("link", { name: "El dólar en video" });
  assert.ok(enlace.classList.contains("se-artcard__media"));
  assert.equal(pantalla.queryByRole("button"), null);
  nadaDeYoutube(container);
});

test("un video que no sabemos reproducir aquí (Vimeo) no pone ▶", () => {
  tarjeta({ ...PIEZA, videoUrl: "https://vimeo.com/123" });
  assert.equal(pantalla.queryByRole("button"), null);
});

test("la cabecera de la pieza: la foto con su ▶; sin video, la foto tal cual", async () => {
  const { container, unmount } = pintar(createElement(VideoDeCabecera, { pieza: PIEZA }, foto));
  assert.ok(pantalla.getByRole("button", { name: BOTON }).closest(".se-piece__video"));
  nadaDeYoutube(container);
  fireEvent.click(pantalla.getByRole("button", { name: BOTON }));
  assert.ok((await pantalla.findByTitle("Video: El dólar en video")).src.includes("youtube-nocookie.com"));
  unmount();

  const sin = pintar(createElement(VideoDeCabecera, { pieza: { ...PIEZA, videoUrl: null } }, foto));
  assert.equal(sin.container.querySelector(".se-piece__video"), null);
  assert.ok(sin.container.querySelector("img"));
});
