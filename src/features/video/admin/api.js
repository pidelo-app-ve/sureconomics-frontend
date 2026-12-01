/**
 * El video de portada en el panel (`/admin/media/youtube` en el backend; ver
 * `youtube_service.video_de_portada`). Aparte del sitio: el lector no carga nada de esto.
 */
import { adminRequest } from "../../../lib/api";
import { unwrapEntity } from "../../../services/adminResponseUtils";

/**
 * Los videos del canal que el reloj ya trajo (sin preguntarle a YouTube):
 * `{ canal, videos: [{ id, titulo, publicado, duracion, tipo, portada, portada_srcset, enlace }] }`.
 */
export const videosDelCanal = async () => unwrapEntity(await adminRequest("/admin/media/youtube"));

/**
 * Elige un video por su enlace (uno del canal o uno pegado): el servidor deja su ficha y
 * copia su imagen a la biblioteca. `{ video, imagen, aviso }`; `imagen` nula si YouTube no
 * la dio, y entonces `aviso` lo dice.
 */
export const elegirVideoDeYoutube = async (enlace) =>
  unwrapEntity(await adminRequest("/admin/media/youtube", { method: "POST", json: { enlace } }));

