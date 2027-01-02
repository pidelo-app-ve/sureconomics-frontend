/** Lo que el panel le pide al servidor sobre el equipo y las firmas (`/admin/autores`). */
import { adminRequest } from "../../../lib/api";
import { unwrapEntity } from "../../../services/adminResponseUtils";

const listaDe = (v) => (Array.isArray(v) ? v : []);
const comoLista = (cuerpo) => {
  const d = unwrapEntity(cuerpo) ?? {};
  return { autores: listaDe(d.autores), sinFicha: listaDe(d.sin_ficha) };
};

/**
 * `{ autores, sinFicha }`: todas las fichas, también las ocultas, y las firmas publicadas que no
 * son de nadie: `{ firma, piezas, formas, foto: { asset_id, url } | null, parecida: { id, nombre } | null }`.
 */
export const getAutores = async () => comoLista(await adminRequest("/admin/autores"));

/** Crea la ficha (sin `id`) o cambia los campos que lleve `cuerpo`. Devuelve cómo quedó. */
export const guardarAutor = async (id, cuerpo) =>
  unwrapEntity(
    await adminRequest(id ? `/admin/autores/${id}` : "/admin/autores", { method: id ? "PATCH" : "POST", json: cuerpo })
  );

/** El orden de un bloque de «Quiénes somos»; devuelve la lista entera otra vez. */
export const ordenarBloque = async (grupo, ids) =>
  comoLista(await adminRequest("/admin/autores/orden", { method: "PUT", json: { grupo, ids } }));

/** De quién es una firma, tal como saldría en la noticia, y a quién se parece la que no tiene ficha. */
export const getFirma = async (texto) =>
  listaDe(unwrapEntity(await adminRequest(`/admin/autores/firma?texto=${encodeURIComponent(texto)}`))?.autores);
