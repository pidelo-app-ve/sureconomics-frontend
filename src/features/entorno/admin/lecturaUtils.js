/**
 * Lo puro de «Lectura de noticias» (`Lectura.jsx`): las palabras de cada cosa, las cuentas
 * de las pestañas y lo que se manda al corregir un hecho. Sin React: lo prueba node.
 */
import { conSigno, esNumero, numero } from "./utils.js";

/** Las pestañas, en su orden, y cuántas publicaciones o hechos anuncia cada una. */
export const VISTAS = [
  { clave: "revisar", nombre: "Por revisar", cuenta: (e) => e?.hechos?.por_revisar ?? 0 },
  { clave: "aplicadas", nombre: "Ya cuentan", cuenta: (e) => (e?.hechos?.aplicados_solos ?? 0) + (e?.hechos?.aprobados ?? 0) },
  { clave: "contexto", nombre: "Solo contexto", cuenta: (e) => e?.contexto ?? 0 },
  { clave: "descartadas", nombre: "Descartados", cuenta: (e) => e?.hechos?.descartados ?? 0 },
  { clave: "todas", nombre: "Todo lo leído", cuenta: (e) => (e?.publicaciones?.clasificada ?? 0) + (e?.publicaciones?.ajena ?? 0) },
];

/** Lo que se dice cuando una pestaña no tiene nada. */
export const VACIO_DE_VISTA = {
  revisar: ["No hay nada por revisar.", "Lo que la IA no aplique sola aparecerá aquí para que alguien lo apruebe, lo corrija o lo descarte."],
  aplicadas: ["Todavía ningún hecho mueve el termómetro.", "Aquí salen los hechos que la IA aplicó sola y los que aprobó una persona."],
  contexto: ["Ninguna noticia quedó como contexto.", "Opinión, análisis y notas sin un hecho nuevo: se guardan, pero no mueven los números."],
  descartadas: ["No se ha descartado ningún hecho.", "Lo que alguien descarte en la revisión queda aquí, con su motivo."],
  todas: ["La IA todavía no ha leído ninguna noticia.", "Cuando un Admin encienda la lectura, las noticias publicadas sobre Venezuela se irán leyendo solas."],
};

/** Qué se decidió con un hecho, en palabras y con su clase de color. */
export const DECISIONES = {
  aplicada_auto: { nombre: "Aplicado solo", clase: "ok" },
  en_revision: { nombre: "Por revisar", clase: "espera" },
  aprobada: { nombre: "Aprobado", clase: "ok" },
  corregida: { nombre: "Corregido y aprobado", clase: "ok" },
  descartada: { nombre: "Descartado", clase: "fuera" },
};

/** Los datos que la IA anota cuando una noticia los trae, con su nombre para el panel. */
export const CIFRAS = {
  inflacion_mensual_pct: "Inflación del mes (%)",
  dolar_oficial_bs: "Dólar oficial (Bs)",
  dolar_paralelo_bs: "Dólar paralelo (Bs)",
  riesgo_pais_embi_pb: "Riesgo país (puntos básicos)",
  produccion_petrolera_kbd: "Producción petrolera (miles de barriles al día)",
  presos_politicos: "Presos políticos",
  protestas_mes: "Protestas del mes",
  canasta_alimentaria_usd: "Canasta alimentaria (USD)",
  capacidad_instalada_pct: "Capacidad industrial en uso (%)",
};

/** De qué está segura la IA, en el orden en que se enseña. */
export const CONFIANZAS_DE_LA_IA = [
  ["tipo_hecho", "en el tipo de hecho"],
  ["asunto", "en el asunto"],
  ["relacion", "en la relación"],
];

/** Una confianza de 0 a 1 como porcentaje entero («85 %»). */
export const porCiento = (x) => (esNumero(x) ? `${Math.round(x * 100)} %` : "—");

/** Los puntos de un hecho con su signo («+6», «−2,5»); vacío si no hay. */
export const puntosDelHecho = (x) => (esNumero(x) ? conSigno(x, Number.isInteger(x) ? 0 : 1) : "");

/** «0,13 de 5,00 USD» de lo gastado en leer este mes. */
export const gastoLegible = (ia) => (ia ? `${numero(ia.gasto_mes ?? 0, 2)} de ${numero(ia.tope_mes ?? 0, 2)} USD` : "—");

/** Cuántas páginas hacen falta para `total` publicaciones. */
export const paginasDe = (total, porPagina) => Math.max(1, Math.ceil((total || 0) / (porPagina || 1)));

/**
 * A dónde enlaza una publicación: una pieza propia, a su página del sitio; un titular de
 * Última hora, a su sitio en esa página; una de otro medio, a su dirección si es de la web.
 * Cualquier otra cosa no se enlaza.
 *
 * De una pieza propia se guarda solo su «/slug»: la sección («/noticias», «/articulos»…)
 * sale de su formato, como en el resto del sitio. `seccionDe` la da (un formato → su
 * sección); sin ella, o con un formato que no tiene sección, no hay enlace (antes llevaba
 * a «/slug», que no existe: página no encontrada).
 */
export const enlaceDePublicacion = (p, seccionDe = () => null) => {
  const url = String(p?.url ?? "");
  if (p?.origen === "propia") {
    const slug = /^\/([^/?#]+)$/.exec(url)?.[1];
    const seccion = slug ? seccionDe(p.formato) : null;
    if (slug) return seccion ? `/${seccion}/${slug}` : null;
    return /^\/[^/]/.test(url) ? url : null;
  }
  if (p?.formato === "titular" && /^\/ultima-hora#t-\d+$/.test(url)) return url;
  return /^https?:\/\//i.test(url) ? url : null;
};

/** De dónde viene una publicación, para su ficha: «SurEconomics», «Última hora · Reuters, EFE» o el medio. */
export const firmaDePublicacion = (p) => {
  if (p?.origen === "propia") return "SurEconomics";
  if (p?.formato === "titular") return p.medio ? `Última hora · ${p.medio}` : "Última hora";
  return p?.medio || "";
};

/** El nombre de un área por su clave («ECO» → «Económico»). */
export const nombreDeArea = (id, areas) => (Array.isArray(areas) ? areas.find((a) => a.id === id)?.nombre : null) ?? id ?? "ninguna área";

export const NUEVO = "nuevo";

/** El formulario de corregir, relleno con lo que propuso la IA. */
export const formularioDe = (evidencia) => ({
  tipo_hecho: evidencia?.tipo?.codigo ?? "",
  asunto: evidencia?.asunto?.id ? String(evidencia.asunto.id) : NUEVO,
  asunto_nombre: evidencia?.asunto_propuesto ?? "",
  relacion: evidencia?.relacion ?? "abre",
  estado: evidencia?.estado ?? "",
  alcance: evidencia?.alcance ?? "",
  certeza_nivel: evidencia?.certeza_nivel ?? "",
  fecha: evidencia?.fecha ?? "",
});

/**
 * Lo que falta o no cuadra en el formulario, en palabras; `null` si se puede guardar. Un
 * asunto que ya existe no se «abre», y uno nuevo necesita nombre.
 */
export const faltaEnElFormulario = (f, { interpretado = false } = {}) => {
  if (!f.tipo_hecho && !interpretado) return "Elija el tipo de hecho.";
  if (f.asunto === NUEVO && !f.asunto_nombre.trim()) return "Póngale nombre al asunto nuevo.";
  if (f.asunto !== NUEVO && f.relacion === "abre") return "Un asunto que ya existe no se abre: elija «Continúa», «Confirma» u otra relación.";
  if (!f.fecha) return "Ponga el día del hecho.";
  return null;
};

/**
 * Solo lo que cambió respecto a lo que propuso la IA: es lo que se manda al aprobar. Un
 * objeto vacío es «aprobar tal cual». Con un asunto nuevo la relación es siempre «abre»
 * (la pone el servidor), así que no se manda.
 */
export const cambiosDe = (evidencia, f) => {
  const antes = formularioDe(evidencia);
  const cambios = {};
  if (f.tipo_hecho && f.tipo_hecho !== antes.tipo_hecho) cambios.tipo_hecho = f.tipo_hecho;
  if (f.asunto !== antes.asunto) cambios.asunto_id = f.asunto === NUEVO ? null : Number(f.asunto);
  if (f.asunto === NUEVO && f.asunto_nombre.trim() !== antes.asunto_nombre.trim()) cambios.asunto_nombre = f.asunto_nombre.trim();
  if (f.asunto !== NUEVO && f.relacion !== antes.relacion) cambios.relacion = f.relacion;
  for (const campo of ["estado", "alcance", "certeza_nivel", "fecha"]) {
    if (f[campo] && f[campo] !== antes[campo]) cambios[campo] = f[campo];
  }
  return cambios;
};

/** Los tipos del catálogo agrupados por área, en el orden de las áreas, para el selector. */
export const tiposPorArea = (opciones) =>
  (opciones?.areas ?? [])
    .map((area) => ({ area, tipos: (opciones?.tipos ?? []).filter((t) => t.area === area.id) }))
    .filter((grupo) => grupo.tipos.length);

/** Los estados que admite un hecho, juntos y sin repetir, en su orden. */
export const estadosDe = (opciones) => [...(opciones?.estados?.norma ?? []), ...(opciones?.estados?.evento ?? [])];
