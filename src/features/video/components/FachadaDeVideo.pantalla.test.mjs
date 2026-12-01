/**
 * El ▶ de una pieza con video, en pantalla (`scripts/pruebas/dom.mjs`). `npm test`.
 *
 * Lo que se vigila: que antes de pulsar ▶ no haya nada de YouTube (ni marco ni dirección),
 * solo nuestra imagen, el enlace a la pieza y un botón que dice qué hace; que al pulsarlo
 * el reproductor se cargue ahí mismo desde `youtube-nocookie.com`; que el ▶ no se coma el
 * enlace a la pieza; que una pieza sin video (o de un formato que no lo enseña) siga siendo
 * el enlace de siempre; que acercarse al ▶ no conecte por adelantado con YouTube; y que
 * suene un video a la vez. Si el reproductor no baja: `FachadaSinRed.pantalla.test.mjs`.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { createElement } from "react";

const { pintar, pantalla, fireEvent, act, pasar } = await import("../../../../scripts/pruebas/dom.mjs");
const { EVENTO_MEDIO, avisarMedio } = await import("../../../lib/youtube.js");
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

test("una pieza de un formato que no enseña video (un podcast) no pone ▶", () => {
  tarjeta({ ...PIEZA, formatoApi: "podcast" });
  assert.equal(pantalla.queryByRole("button"), null);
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

test("acercarse al ▶ no conecta por adelantado con YouTube: ni preconnect ni prefetch en la cabeza", async () => {
  const { container } = tarjeta(PIEZA);
  const boton = pantalla.getByRole("button", { name: BOTON });
  fireEvent.pointerEnter(boton);
  fireEvent.focus(boton);
  await pasar(50);
  const adelantos = [...document.head.querySelectorAll("link")].filter((l) => /youtube|ytimg|youtu\.be/.test(l.href));
  assert.deepEqual(adelantos.map((l) => `${l.rel} ${l.href}`), []);
  assert.equal(document.head.querySelector('link[rel="preconnect"], link[rel="dns-prefetch"], link[rel="prefetch"]'), null);
  nadaDeYoutube(container);
});

test("un video a la vez: al arrancar avisa a los demás, y si arranca otro, este se pausa", async () => {
  const avisos = [];
  const oir = (e) => avisos.push(e.detail);
  window.addEventListener(EVENTO_MEDIO, oir);
  try {
    tarjeta(PIEZA);
    fireEvent.click(pantalla.getByRole("button", { name: BOTON }));
    const marco = await pantalla.findByTitle("Video: El dólar en video");
    assert.equal(avisos.length, 1, "al arrancar calla a los demás");
    const mensajes = [];
    Object.defineProperty(marco, "contentWindow", { value: { postMessage: (m) => mensajes.push(JSON.parse(m)) } });
    // Arranca otro («Nuestro canal», por ejemplo): este se pausa.
    act(() => avisarMedio("nuestro-canal"));
    assert.deepEqual(mensajes.map((m) => m.func), ["pauseVideo"]);
    // Su propio aviso no lo pausa.
    act(() => avisarMedio(avisos[0]));
    assert.equal(mensajes.length, 1);
  } finally {
    window.removeEventListener(EVENTO_MEDIO, oir);
  }
});

test("las entrevistas también: su tarjeta lleva el ▶ de verdad y sigue abriendo la pieza", async () => {
  const { InterviewGrid } = await import("../../../components/home/InterviewGrid.jsx");
  const entrevista = { ...PIEZA, id: "9", slug: "habla-el-bcv", formatoApi: "entrevista", titulo: "Habla el BCV", duracion: "3 min", temas: [], geos: [] };
  pintar(createElement(InterviewGrid, { items: [entrevista, { ...entrevista, id: "10", slug: "sin-video", titulo: "Sin video", videoUrl: null }] }));
  const boton = pantalla.getByRole("button", { name: "Ver el video aquí: Habla el BCV (3:08)" });
  assert.ok(boton.closest(".se-vidcard__thumb"));
  const [foto, titular] = pantalla.getAllByRole("link", { name: "Habla el BCV" });
  assert.ok(foto.classList.contains("se-fachada__enlace") && !foto.contains(boton));
  assert.equal(titular.getAttribute("href"), "/entrevistas/habla-el-bcv");
  // La que no trae video sigue siendo el enlace de siempre, con su ▶ de adorno.
  assert.ok(pantalla.getAllByRole("link", { name: "Sin video" })[0].classList.contains("se-vidcard__thumb"));
  assert.equal(pantalla.getAllByRole("button").length, 1);
});
