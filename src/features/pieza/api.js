/**
 * Lo que la página de una pieza le pide al servidor: el archivo de un informe
 * (`fetchPieceDocument`) y los comentarios publicados de la pieza (`pedirComentarios`).
 * Enviar un comentario va con la sesión del lector, en `services/userMeService.js`.
 */
import { userOptionalAuthRequest } from "../../lib/userApi";
import { createApiClient } from "../../services/apiClient";
import { normalizePaginatedComments } from "../../services/contentMappers";

/**
 * Ask for a report's file.
 *
 * The article payload deliberately reports that a document exists — its page
 * count, so the page can offer it — and withholds the address. This is the only
 * way to get it.
 *
 * Quién puede lo decide el servidor en cada petición, y no este archivo: un informe
 * marcado como abierto contesta 200 a cualquiera, y el resto sigue contestando 401 a
 * quien no tenga sesión con el correo confirmado. De ahí `userOptionalAuthRequest`, que
 * manda el token si lo hay en vez de exigirlo — con `userRequest` el navegador cortaba
 * al lector anónimo antes de preguntar, y los informes abiertos no se podían descargar.
 */
export const fetchPieceDocument = async (slug) => {
  const data = await userOptionalAuthRequest(`/posts/${encodeURIComponent(slug)}/document`, {
    method: "GET",
  });
  if (!data || typeof data !== "object" || !data.url) return null;
  return {
    url: String(data.url),
    pages: typeof data.pages === "number" ? data.pages : null,
    bytes: typeof data.bytes === "number" ? data.bytes : null,
    filename: data.original_filename ? String(data.original_filename) : null,
  };
};

/** El cliente de la API pública; si no se puede crear al cargar, se crea al pedir. */
const clientePorDefecto = (() => {
  try {
    return createApiClient();
  } catch {
    return null;
  }
})();

/**
 * Los comentarios publicados de una pieza, ya normalizados (`{ items, … }`). Antes era
 * `contentService.getPostComments`, en `services/contentService.js`.
 *
 * @param {string} slug
 * @param {{ page?: number, limit?: number }} [params]
 * @param {{ client?: { request: Function } }} [opts]
 */
export const pedirComentarios = async (slug, params = {}, opts = {}) => {
  const client = opts.client ?? clientePorDefecto ?? createApiClient();
  const payload = await client.request(`/posts/${encodeURIComponent(slug)}/comments`, {
    query: {
      page: params.page,
      limit: params.limit,
    },
  });
  return normalizePaginatedComments(payload);
};
