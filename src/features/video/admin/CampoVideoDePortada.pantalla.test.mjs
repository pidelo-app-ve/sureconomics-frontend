/**
 * «Video de portada» del editor, en pantalla (`scripts/pruebas/dom.mjs`). `npm test`.
 *
 * Con un editor de mentira alrededor que guarda el formulario y los archivos igual que
 * `AdminPostEditor` (`setAsset`). Lo que se vigila: elegir un video del canal pone el video
 * y su imagen; una foto propia se respeta y se ofrece cambiarla; un enlace que no es de
 * YouTube no llega al servidor; el error del servidor se lee; y el buscador filtra sin
 * tildes.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { createElement, useState } from "react";

const { pintar, pantalla, fireEvent, waitFor, servidor } = await import("../../../../scripts/pruebas/dom.mjs");
const { CampoVideoDePortada } = await import("./CampoVideoDePortada.jsx");

const ENLACE = "https://www.youtube.com/watch?v=AbCdEfGhIj0";
const video = (i, titulo, extra = {}) => ({
  id: `Vid${String(i).padStart(8, "0")}`,
  titulo,
  publicado: `2026-11-${String(10 + i).padStart(2, "0")}T12:00:00+00:00`,
  duracion: 188,
  tipo: "largo",
  portada: `/media/image/redes/youtube/v${i}.webp`,
  portada_srcset: null,
  enlace: `https://www.youtube.com/watch?v=Vid${String(i).padStart(8, "0")}`,
  ...extra,
});
const CANAL = { nombre: "SurEconomics", url: "https://www.youtube.com/@sur" };
const ELEGIDO = {
  video: { id: 50, kind: "video", storage: "external", url: ENLACE, original_filename: "El BCV y el dólar", duration_seconds: 188, poster_url: "/media/image/2026/12/del-video.jpg" },
  imagen: { id: 60, kind: "image", storage: "r2", url: "/media/image/2026/12/del-video.jpg", width: 1280, height: 720 },
  aviso: null,
};

let ultimo = null;
/** Un editor de mentira: el mismo `setAsset` que `AdminPostEditor`. */
const Editor = ({ inicial, archivos }) => {
  const [form, setForm] = useState({ format: "noticia", video_asset_id: null, image_asset_id: null, imagen_foco: "", featured_image_url: "", ...inicial });
  const [assets, setAssets] = useState({ image: null, video: null, ...archivos });
  ultimo = { form, assets };
  const setAsset = (slot, kind) => (id, asset) => {
    setForm((prev) => ({ ...prev, [slot]: id }));
    setAssets((prev) => ({ ...prev, [kind]: asset }));
  };
  return createElement(CampoVideoDePortada, { form, setForm, assets, setAsset, subirVideo: async () => null });
};

const abrir = ({ videos = [video(1, "El BCV y el dólar", { enlace: ENLACE })], inicial = {}, archivos = {} } = {}) => {
  servidor.contestar("GET", "/admin/media/youtube", { success: true, data: { canal: CANAL, videos, actualizado: null } });
  pintar(createElement(Editor, { inicial, archivos }), { ruta: "/admin/posts/new", rol: "escritor" });
};

test("elegir un video del canal pone el video y su imagen de foto", async () => {
  servidor.contestar("POST", "/admin/media/youtube", { success: true, data: ELEGIDO });
  abrir();
  fireEvent.click(await pantalla.findByRole("button", { name: /El BCV y el dólar/ }));
  await pantalla.findByRole("button", { name: "Quitar el video" });
  assert.deepEqual(servidor.a("/admin/media/youtube", "POST").map((p) => p.cuerpo), [{ enlace: ENLACE }]);
  assert.equal(ultimo.form.video_asset_id, 50);
  assert.equal(ultimo.form.image_asset_id, 60);
  assert.ok(pantalla.getByText("El BCV y el dólar"));
  assert.ok(pantalla.getByRole("link", { name: "Verlo en YouTube" }));
});

test("si la pieza ya tiene su foto, se queda, y se ofrece la del video", async () => {
  servidor.contestar("POST", "/admin/media/youtube", { success: true, data: ELEGIDO });
  abrir({ inicial: { image_asset_id: 9 }, archivos: { image: { id: 9, url: "/media/image/propia.jpg" } } });
  fireEvent.click(await pantalla.findByRole("button", { name: /El BCV y el dólar/ }));
  const usar = await pantalla.findByRole("button", { name: "Usar la imagen del video" });
  assert.equal(ultimo.form.video_asset_id, 50);
  assert.equal(ultimo.form.image_asset_id, 9);
  fireEvent.click(usar);
  await waitFor(() => assert.equal(ultimo.form.image_asset_id, 60));
});

test("un enlace que no es de YouTube no llega al servidor y se explica", async () => {
  abrir();
  await pantalla.findByRole("button", { name: /El BCV y el dólar/ });
  fireEvent.change(pantalla.getByLabelText("¿No está en la lista? Pegue el enlace de YouTube"), { target: { value: "https://vimeo.com/1" } });
  fireEvent.click(pantalla.getByRole("button", { name: "Usar este enlace" }));
  assert.match((await pantalla.findByRole("alert")).textContent, /no es de YouTube/);
  assert.deepEqual(servidor.a("/admin/media/youtube", "POST"), []);
  assert.equal(ultimo.form.video_asset_id, null);
});

test("lo que diga el servidor de un enlace se lee en el campo", async () => {
  servidor.contestar("POST", "/admin/media/youtube", {
    estado: 400,
    cuerpo: { success: false, error: { code: "youtube_enlace_invalido", message: "Ese enlace no es de un video de YouTube." } },
  });
  abrir();
  await pantalla.findByRole("button", { name: /El BCV y el dólar/ });
  fireEvent.change(pantalla.getByLabelText("¿No está en la lista? Pegue el enlace de YouTube"), {
    target: { value: "https://www.youtube.com/@sureconomics" },
  });
  fireEvent.click(pantalla.getByRole("button", { name: "Usar este enlace" }));
  assert.match((await pantalla.findByRole("alert")).textContent, /no es de un video de YouTube/);
  assert.equal(ultimo.form.video_asset_id, null);
});

test("con muchos videos hay buscador, y no distingue tildes", async () => {
  const titulos = ["Petróleo en Maracaibo", "El BCV y el dólar", "Inflación de noviembre", "Bolsa de Caracas", "Remesas", "Cosecha de café", "Turismo en Mérida"];
  abrir({ videos: titulos.map((t, i) => video(i + 1, t)) });
  const buscar = await pantalla.findByRole("searchbox", { name: "Buscar un video del canal por su título" });
  fireEvent.change(buscar, { target: { value: "merida" } });
  await waitFor(() => assert.equal(pantalla.getAllByRole("listitem").length, 1));
  assert.ok(pantalla.getByRole("button", { name: /Turismo en Mérida/ }));
});
