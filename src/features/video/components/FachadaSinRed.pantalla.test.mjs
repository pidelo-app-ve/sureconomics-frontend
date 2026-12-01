/**
 * El ▶ cuando el reproductor no baja (sin red, o un despliegue con la página abierta: el
 * trozo de antes ya no existe). `npm test`.
 *
 * Lo que se vigila: que la página no se rompa, que la foto y el enlace a la pieza sigan
 * ahí, y que el ▶ pase a ser un enlace al video en otra pestaña. Va aparte porque el doble
 * de `cargarReproductor` es para todo el archivo.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { createElement } from "react";
import { sustituir } from "../../../../scripts/pruebas/dobles.mjs";

let pedidos = 0;
sustituir({
  "src/features/video/components/cargarReproductor.js": {
    cargarReproductor: () => {
      pedidos += 1;
      return Promise.reject(new TypeError("Failed to fetch dynamically imported module"));
    },
  },
});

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
const foto = createElement("img", { alt: "", src: "/media/image/2026/12/foto-del-video.jpg" });

test("si el reproductor no baja, la tarjeta sigue entera y el ▶ lleva al video en otra pestaña", async () => {
  const { container } = pintar(
    createElement(MediaDeTarjeta, { pieza: PIEZA, className: "se-artcard__media", enlace: { "aria-label": PIEZA.titulo } }, foto),
    { ruta: "/" }
  );
  fireEvent.click(pantalla.getByRole("button", { name: "Ver el video aquí: El dólar en video (3:08)" }));
  const fuera = await pantalla.findByRole("link", { name: "Ver el video en otra pestaña: El dólar en video" });
  assert.equal(fuera.getAttribute("href"), PIEZA.videoUrl);
  assert.equal(fuera.getAttribute("target"), "_blank");
  assert.match(fuera.getAttribute("rel"), /noopener/);
  // La foto y el enlace a la pieza siguen ahí; ningún marco.
  assert.ok(container.querySelector("img"));
  assert.equal(pantalla.getByRole("link", { name: PIEZA.titulo }).getAttribute("href"), "/noticias/el-dolar-en-video");
  assert.equal(container.querySelector("iframe"), null);
  assert.ok(pedidos >= 1);
});

test("en la cabecera de la pieza, lo mismo: la foto se queda", async () => {
  const { container } = pintar(createElement(VideoDeCabecera, { pieza: PIEZA }, foto));
  fireEvent.click(pantalla.getByRole("button", { name: "Ver el video aquí: El dólar en video (3:08)" }));
  assert.ok(await pantalla.findByRole("link", { name: "Ver el video en otra pestaña: El dólar en video" }));
  assert.ok(container.querySelector("img"));
  assert.equal(container.querySelector("iframe"), null);
});
