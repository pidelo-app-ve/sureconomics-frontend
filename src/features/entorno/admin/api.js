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

// —— La lectura de noticias (fase 3): qué leyó la IA de cada pieza y la cola de revisión ——

/**
 * El estado de la lectura (encendida, IA, gasto y contadores) y las publicaciones leídas de
 * una `vista` («revisar», «aplicadas», «contexto», «descartadas» o «todas»), por páginas.
 */
export const getLectura = (vista, pagina = 1) => pedir("/lectura", { vista, pagina });

/** Lo que puede elegir quien corrige un hecho: tipos, asuntos abiertos y las listas cerradas. */
export const getOpcionesDeRevision = () => pedir("/lectura/opciones");

const mandar = async (ruta, method, json) => unwrapEntity(await adminRequest(`${RAIZ}${ruta}`, { method, json }));

/** Aprueba un hecho pendiente; `cambios` lleva solo lo que se corrigió (o nada). */
export const aprobarHecho = (id, cambios = {}) => mandar(`/lectura/evidencias/${encodeURIComponent(id)}/aprobar`, "POST", cambios);

/** Descarta un hecho pendiente, con su motivo si lo hay. */
export const descartarHecho = (id, motivo = "") => mandar(`/lectura/evidencias/${encodeURIComponent(id)}/descartar`, "POST", { motivo });

/**
 * Enciende o apaga la lectura automática (`{ activa }`) o la entrada de los titulares de
 * Última hora (`{ titulares }`); solo el Admin. Devuelve el estado nuevo.
 */
export const encenderLectura = (cambio) => mandar("/lectura/activa", "PUT", cambio);

/** Devuelve a la cola las noticias que la IA no pudo leer (solo el Admin). Devuelve el estado nuevo. */
export const reintentarLectura = () => mandar("/lectura/reintentar", "POST", {});

// —— Los datos que no salen de las noticias (fase 2): indicadores y sus lecturas ——

/** Cada indicador con su último dato, y cómo fue la última vez que se trajeron los automáticos. */
export const getDatos = () => pedir("/datos");

/** Pide al sistema que traiga ya los datos con fuente automática (solo el Admin). */
export const pedirDatos = () => mandar("/datos/traer", "POST", {});

/** Carga a mano una lectura de un indicador; si ya había una de esa fecha, la corrige. */
export const cargarDato = (indicadorId, cuerpo) => mandar(`/datos/${encodeURIComponent(indicadorId)}/lecturas`, "POST", cuerpo);

// —— Lo que ve el lector ——

/** Si el Termómetro se ve en el sitio, y quién lo cambió por última vez. */
export const getPublico = () => pedir("/publico");

/** Lo enseña o lo esconde en el sitio (solo el Admin). Devuelve el estado nuevo. */
export const cambiarPublico = (visible) => mandar("/publico", "PUT", { visible });
