/**
 * El termómetro en el servidor (`app/domains/entorno`, bajo `/admin/entorno`): las rutas
 * de la fase 1 (`docs/termometro/CONTRATO-FASE-1.md`, en el repo de la carpeta de arriba).
 * Solo lectura y solo el panel (Editor y Admin): el sitio no carga nada de esto.
 *
 * `fecha` es `AAAA-MM-DD`; sin ella, el servidor da el último día calculado. Un día sin
 * cálculo contesta 404.
 */
import { adminRequest } from "../../../lib/api";
import { unwrapEntity } from "../../../services/adminResponseUtils";

const RAIZ = "/admin/entorno";
const pedir = async (ruta, query) => unwrapEntity(await adminRequest(`${RAIZ}${ruta}`, { query }));

/** El día entero de un vistazo: número general, lectura propia, ancla, las seis áreas y la tasa. */
export const getResumen = (fecha) => pedir("/resumen", { fecha });

/** Un área por dentro: componentes con sus capas, los asuntos que la mueven y sus publicaciones. */
export const getArea = (id, fecha) => pedir(`/areas/${encodeURIComponent(id)}`, { fecha });

/**
 * La curva del número general día a día, con la lectura propia, el ancla, la incertidumbre y
 * las seis áreas de cada día (`areas=1`); o, con `area`, la de un área. Y sus hitos.
 */
export const getHistoria = (area = "") => pedir("/historia", area ? { area } : { areas: 1 });

/** Un asunto en un día: su estado de ese día, sus pasos hasta entonces y su impulso de cada día. */
export const getAsunto = (slug, fecha) => pedir(`/asuntos/${encodeURIComponent(slug)}`, { fecha });

/** La Tasa de Riesgo Venezuela desglosada: lecturas, ajustes, base, rango y rendimientos. */
export const getTasa = (fecha) => pedir("/tasa", { fecha });

/** La tasa día a día, con su base y su rango. */
export const getHistoriaDeTasa = () => pedir("/tasa/historia");

/** El método vigente: versión, áreas, componentes, catálogo, semáforo y ancla. */
export const getMetodologia = () => pedir("/metodologia");
