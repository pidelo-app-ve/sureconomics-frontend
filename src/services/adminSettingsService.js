import { adminRequest } from "../lib/api";
import { unwrapEntity } from "./adminResponseUtils";

export const getCollaborativeSubmissionsSettings = async () =>
  unwrapEntity(await adminRequest("/admin/settings/collaborative-submissions"));

export const patchCollaborativeSubmissionsSettings = async (body) =>
  unwrapEntity(
    await adminRequest("/admin/settings/collaborative-submissions", { method: "PATCH", json: body })
  );

/** Las publicaciones curadas, con el id de imagen y su direccion. */
export const getSocial = async () =>
  unwrapEntity(await adminRequest("/admin/settings/social")) ?? { instagram: [], x: [], tiktok: [] };

/**
 * Reemplaza las dos listas de una vez. Devuelve como quedan, con las imagenes
 * resueltas, para repintar sin volver a pedir.
 */
export const putSocial = async (cuerpo) =>
  unwrapEntity(await adminRequest("/admin/settings/social", { method: "PUT", json: cuerpo }));

/** Instagram en automático: traer ya las últimas, sin esperar a la hora. */
export const sincronizarInstagram = async () =>
  unwrapEntity(
    await adminRequest("/admin/settings/social/instagram/sincronizar", { method: "POST" })
  );

/** Las publicaciones de Instagram que no salen en el sitio (lista completa de ids). */
export const ocultarInstagram = async (ids) =>
  unwrapEntity(
    await adminRequest("/admin/settings/social/instagram/ocultas", {
      method: "PUT",
      json: { ids },
    })
  );

/* —— TikTok en automático ——
   La conexión es un ida y vuelta con TikTok: `autorizarTiktok` da la dirección a la que
   se manda a quien tiene la sesión de la cuenta, y TikTok vuelve a /admin/redes/tiktok
   con `code` y `state`, que `conectarTiktok` entrega al servidor. Los tokens se quedan
   en el servidor: aquí nunca llegan. */

/** La dirección de TikTok a la que manda «Conectar TikTok». */
export const autorizarTiktok = async () =>
  unwrapEntity(await adminRequest("/admin/settings/social/tiktok/autorizar"))?.url ?? null;

/** La vuelta de TikTok. Devuelve el panel de redes con la cuenta ya conectada. */
export const conectarTiktok = async (code, state) =>
  unwrapEntity(
    await adminRequest("/admin/settings/social/tiktok/conectar", {
      method: "POST",
      json: { code, state },
    })
  );

/** Traer ya los últimos videos, sin esperar a la hora. */
export const sincronizarTiktok = async () =>
  unwrapEntity(await adminRequest("/admin/settings/social/tiktok/sincronizar", { method: "POST" }));

/** Los videos de TikTok que no salen en el sitio (lista completa de ids). */
export const ocultarTiktok = async (ids) =>
  unwrapEntity(
    await adminRequest("/admin/settings/social/tiktok/ocultos", { method: "PUT", json: { ids } })
  );

/** Olvida la conexión: «En redes» vuelve a la lista manual de TikTok. */
export const desconectarTiktok = async () =>
  unwrapEntity(await adminRequest("/admin/settings/social/tiktok", { method: "DELETE" }));

/* —— El canal de YouTube ——
   Se elige con su @nombre o su enlace; el servidor trae solo los últimos shorts y videos
   cada hora y copia las portadas. Ver `youtube_service.py`. */
export const getYoutube = async () => unwrapEntity(await adminRequest("/admin/settings/youtube"));

export const fijarCanalYoutube = async (canal) =>
  unwrapEntity(await adminRequest("/admin/settings/youtube", { method: "PUT", json: { canal } }));

export const sincronizarYoutube = async () =>
  unwrapEntity(await adminRequest("/admin/settings/youtube/sincronizar", { method: "POST" }));

/** Los videos que no salen en el sitio (lista completa de ids). */
export const ocultarYoutube = async (ids) =>
  unwrapEntity(await adminRequest("/admin/settings/youtube/ocultos", { method: "PUT", json: { ids } }));

export const quitarYoutube = async () =>
  unwrapEntity(await adminRequest("/admin/settings/youtube", { method: "DELETE" }));
