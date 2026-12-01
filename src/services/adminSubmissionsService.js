import { adminRequest } from "../lib/api";
import { unwrapEntity, unwrapListResponse } from "./adminResponseUtils";

export const listAdminSubmissions = async (params = {}) => {
  const raw = await adminRequest("/admin/submissions", {
    query: {
      page: params.page ?? 1,
      limit: params.limit ?? 20,
      status: params.status,
    },
  });
  return unwrapListResponse(raw);
};

export const getAdminSubmission = async (id) =>
  unwrapEntity(await adminRequest(`/admin/submissions/${encodeURIComponent(id)}`));

/**
 * @param {string} status - `under_review` | `approved` | `rejected`
 * @param {{ topicIds?: number[], placeIds?: number[] }} [extra] - al aceptar, los temas y
 *   los lugares de la pieza. Sin tema el servidor no publica nada (`topic_required`); sin
 *   lugar lo frena el panel antes de llamar (`faltaParaAceptar`).
 */
export const applyAdminSubmissionWorkflow = async (id, status, { topicIds, placeIds } = {}) => {
  const s = String(status || "").toLowerCase();
  const encoded = encodeURIComponent(id);
  if (s === "under_review") {
    return unwrapEntity(await adminRequest(`/admin/submissions/${encoded}/under-review`, { method: "PATCH" }));
  }
  if (s === "approved") {
    const elegido = {
      ...(topicIds?.length ? { topic_ids: topicIds } : {}),
      ...(placeIds?.length ? { place_ids: placeIds } : {}),
    };
    const json = Object.keys(elegido).length ? elegido : undefined;
    return unwrapEntity(await adminRequest(`/admin/submissions/${encoded}/approve`, { method: "PATCH", json }));
  }
  if (s === "rejected") {
    return unwrapEntity(await adminRequest(`/admin/submissions/${encoded}/reject`, { method: "PATCH" }));
  }
  throw new Error("Estado no admitido. Use En revisión, Aceptado o Rechazado.");
};
