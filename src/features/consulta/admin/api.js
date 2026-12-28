/**
 * Lo que la página «Consultas» del panel le pide al servidor (`/admin/consultas`, solo
 * administradores): la lista, abrir o cerrar, el resumen y las descargas en Excel o CSV.
 */
import { adminRequest } from "../../../lib/api";
import { entregarDescarga, pedirArchivo } from "../../../api/nucleo.js";
import { readStoredAuth } from "../../../lib/authStorage";
import { unwrapEntity } from "../../../services/adminResponseUtils";

const listaDe = (v) => (Array.isArray(v) ? v : []);

/** Los filtros como consulta de la dirección (`desde`, `hasta`, `solo_validas`, `version`). */
export const consultaDeFiltros = ({ desde, hasta, soloValidas, version }) => {
  const q = new URLSearchParams();
  if (desde) q.set("desde", desde);
  if (hasta) q.set("hasta", hasta);
  if (soloValidas) q.set("solo_validas", "1");
  if (version) q.set("version", version);
  return q.toString();
};

export const getConsultas = async () => listaDe(unwrapEntity(await adminRequest("/admin/consultas")));

export const setAbierta = async (id, abierta) =>
  unwrapEntity(await adminRequest(`/admin/consultas/${id}`, { method: "PATCH", json: { abierta } }));

export const getResumen = async (id, filtros) => {
  const q = consultaDeFiltros(filtros);
  const d = unwrapEntity(await adminRequest(`/admin/consultas/${id}/resumen${q ? `?${q}` : ""}`)) ?? {};
  return { respuestas: d.respuestas ?? 0, completas: d.completas ?? 0, preguntas: listaDe(d.preguntas) };
};

/**
 * Descarga las respuestas en `formato` («xlsx» o «csv»). Antes pide algo pequeño para
 * que la sesión se renueve si hace falta: la descarga va por `fetch` directo, sin esa renovación.
 */
export const descargar = async (consulta, formato, filtros) => {
  await adminRequest("/admin/consultas");
  const q = consultaDeFiltros(filtros);
  const res = await pedirArchivo(`/admin/consultas/${consulta.id}/respuestas.${formato}${q ? `?${q}` : ""}`, {
    headers: { Authorization: `Bearer ${readStoredAuth().accessToken || ""}` },
  });
  if (!res.ok) {
    const detalle = await res.json().catch(() => ({}));
    throw new Error(detalle?.error?.message || "No se pudo descargar.");
  }
  const hoy = new Date().toISOString().slice(0, 10);
  entregarDescarga(await res.blob(), `consulta-${consulta.nombre}-${hoy}.${formato}`);
};
