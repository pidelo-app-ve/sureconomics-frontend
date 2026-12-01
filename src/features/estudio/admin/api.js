/**
 * El estudio de Instagram en el servidor (`app/domains/estudio`, bajo `/admin/estudio`).
 * Solo el panel: el sitio no carga nada de esto.
 */
import { adminRequest } from "../../../lib/api";
import { unwrapEntity } from "../../../services/adminResponseUtils";
import { consultaDePiezas } from "./utils";

const RAIZ = "/admin/estudio";
const pedir = async (ruta, opciones) => unwrapEntity(await adminRequest(`${RAIZ}${ruta}`, opciones));

/** Las piezas publicadas: `{ items, total, por_pagina }`. */
export const getPiezas = (filtros) => pedir(`/piezas${consultaDePiezas(filtros)}`);

/** Los formatos, temas y lugares de los selectores. */
export const getFiltros = () => pedir("/filtros");

/** Todo lo de una pieza: datos, foto, textos por reglas, pedidos de imagen y estados. */
export const getFicha = (id) => pedir(`/piezas/${encodeURIComponent(id)}`);

/** Los 5 titulares, la etiqueta y el copy de la IA, ya revisados. `evitar`: titulares ya vistos. */
export const proponerTextos = (id, evitar = []) => pedir(`/piezas/${encodeURIComponent(id)}/textos`, { method: "POST", json: { evitar } });

/** El pedido para FLUX (`modo`: «nueva» o «vertical»); con `anterior` y `correccion`, corregido. */
export const proponerPedido = (id, { modo, anterior = "", correccion = "" }) =>
  pedir(`/piezas/${encodeURIComponent(id)}/pedido-de-imagen`, { method: "POST", json: { modo, anterior, correccion } });

/**
 * Genera la imagen con FLUX: `{ imagen, pedido, costo, imagenes }`. `foto`: en vertical, el id
 * de la foto propia (subida con `subirFoto`); sin ella, la de la pieza.
 */
export const generarImagen = (id, { modo, pedido, partirDe = null, foto = null }) =>
  pedir(`/piezas/${encodeURIComponent(id)}/imagen`, { method: "POST", json: { modo, pedido, partir_de: partirDe, foto } });

/** Una foto propia (también la HEIC del iPhone) para pasarla a vertical: `{ id, url, ancho, alto }`. */
export const subirFoto = (archivo) => {
  const datos = new FormData();
  datos.append("file", archivo);
  return pedir("/fotos", { method: "POST", body: datos });
};

/** Marca (o desmarca) que la pieza ya tiene post. */
export const marcarHecho = (id, hecho) => pedir(`/piezas/${encodeURIComponent(id)}/hecho`, { method: "PUT", json: { hecho } });

export const getPlantilla = () => pedir("/plantilla");

/** «Guardar posición como plantilla»: para todo el equipo. */
export const guardarPlantilla = (plantilla) => pedir("/plantilla", { method: "PUT", json: plantilla });

/** El logo del equipo (PNG o JPG): se sube una vez. */
export const subirLogo = (archivo) => {
  const datos = new FormData();
  datos.append("file", archivo);
  return pedir("/logo", { method: "POST", body: datos });
};

export const quitarLogo = () => pedir("/logo", { method: "DELETE" });

/** El tope de gasto en imágenes, en USD al mes (solo el admin): `{ imagenes }`, el saldo nuevo. */
export const cambiarTope = (usd) => pedir("/tope", { method: "PUT", json: { usd } });
