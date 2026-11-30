import { adminRequest } from "../../../lib/api";
import { unwrapEntity, unwrapListResponse } from "../../../services/adminResponseUtils";

/**
 * El ranking de El Analista, para el panel (`AdminAnalista.jsx`): la lista de carreras y
 * ocultar o volver a mostrar una.
 *
 * Aparte de `api.js` (el catálogo de La Clave) a propósito: cada página del panel se
 * descarga en su propio trozo, y un archivo que importaran las dos iría a un trozo
 * compartido más.
 */
export const listAdminCarreras = async (params = {}) =>
  unwrapListResponse(
    await adminRequest("/admin/analista/carreras", {
      query: {
        page: params.page ?? 1,
        limit: params.limit ?? 20,
        oculta: params.oculta === undefined || params.oculta === "" ? undefined : params.oculta,
        q: params.q || undefined,
      },
    })
  );

export const moderarCarrera = async (id, oculta) =>
  unwrapEntity(
    await adminRequest(`/admin/analista/carreras/${encodeURIComponent(id)}`, {
      method: "PATCH",
      json: { oculta },
    })
  );
