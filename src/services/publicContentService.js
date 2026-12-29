import { createApiClient } from "./apiClient";
import { desenvolverPublico } from "../api/nucleo.js";
import { ID_DE_LA_PORTADA, LISTADO_DE_LA_PORTADA, leerDelHtml, soltarDelHtml } from "../api/quiosco.js";
import { tActual } from "../i18n/motor";
import { nombreTraducido, piezaFromApi, piezasFromApi } from "../lib/pieza";

/**
 * What the public site reads.
 *
 * The API speaks English (`?format=&topic=&place=&q=`); the reader-facing URLs are
 * Spanish (`/explorar?tema=&donde=`). That translation happens here rather than in
 * the backend, because the Spanish is a choice about what readers see and the
 * English is a choice about the codebase — neither should be forced to follow the
 * other.
 */

const defaultClient = (() => {
  try {
    return createApiClient();
  } catch {
    return null;
  }
})();

const client = () => defaultClient ?? createApiClient();

const listOf = (payload) => {
  if (Array.isArray(payload)) return payload;
  if (payload && Array.isArray(payload.data)) return payload.data;
  return [];
};

/** The five formats, with the section copy the API owns. */
export const getFormats = async () => listOf(await client().request("/formats"));

/**
 * Las caras del equipo: `{ id de persona: direccion de la foto }`.
 *
 * Solo trae a quien tiene foto. Quien no aparezca se dibuja con sus iniciales, que es
 * el estado normal de la pagina y no un error -- de ahi que un fallo de red devuelva
 * un mapa vacio en vez de propagarse: la lista del equipo la tiene el frontend, asi
 * que sin esto la pagina sigue completa, solo que con iniciales.
 */
export const getFotosDelEquipo = async () => {
  try {
    const payload = await client().request("/equipo/fotos");
    const fotos = payload?.data?.fotos ?? payload?.fotos;
    return fotos && typeof fotos === "object" ? fotos : {};
  } catch {
    return {};
  }
};

/**
 * Las publicaciones de redes curadas por la redaccion:
 * `{ instagram: [...], x: [...], tiktok: [...] }`.
 *
 * Como las fotos del equipo, un fallo devuelve las tres listas vacias en vez de
 * propagarse: el bloque entonces no pinta nada, y la pagina sigue completa.
 */
export const getRedes = async () => {
  try {
    const payload = await client().request("/social");
    const d = payload?.data ?? payload ?? {};
    return {
      instagram: Array.isArray(d.instagram) ? d.instagram : [],
      x: Array.isArray(d.x) ? d.x : [],
      tiktok: Array.isArray(d.tiktok) ? d.tiktok : [],
    };
  } catch {
    return { instagram: [], x: [], tiktok: [] };
  }
};

/**
 * El canal de YouTube de la casa: `{ canal, shorts, largos }`, con las portadas ya en
 * nuestro almacenamiento (ver `youtube_service.py`). Sin canal elegido, `canal` es nulo.
 * Como las redes, un fallo no se propaga: «En la calle» y «Nuestro canal» no se pintan.
 */
export const getCanal = async () => {
  try {
    const payload = await client().request("/canal");
    const d = payload?.data ?? payload ?? {};
    return {
      canal: d.canal && typeof d.canal === "object" ? d.canal : null,
      shorts: Array.isArray(d.shorts) ? d.shorts : [],
      largos: Array.isArray(d.largos) ? d.largos : [],
    };
  } catch {
    return { canal: null, shorts: [], largos: [] };
  }
};

/** The fourteen topics with their published counts. */
export const getTopics = async () => listOf(await client().request("/topics"));

/**
 * The geography tree, flattened into what the filter bar needs:
 * the root's name, and region → countries.
 */
/**
 * The geography tree, flattened into the shapes the UI asks of it.
 *
 * Walked to whatever depth the API sends. The previous version read
 * `children.children` directly, which was correct while the tree was exactly
 * "raíz -> regiones -> países" and would silently drop a whole level the day a
 * continent appeared between them: the countries under it would stop existing
 * for the filters, with nothing failing loudly enough to notice.
 */
export const getPlaces = async () => {
  const roots = listOf(await client().request("/places"));
  const root = roots[0] ?? null;

  const slugPorNombre = {};
  const conteoPorNombre = {};
  /** Name -> its ancestors, nearest first: Venezuela -> Andina, Las Américas, Mundo. */
  const ancestros = {};
  const continentes = [];
  /** A grouping node -> the leaves under it, which is what a picker draws. */
  const regiones = {};

  const walk = (node, arriba) => {
    if (!node?.name) return;
    // El nombre en el idioma del documento: el mismo que llevan `pieza.geos`, para que
    // en `/en` los filtros casen con las piezas igual que en español.
    const nombre = nombreTraducido(node);
    slugPorNombre[nombre] = node.slug;
    conteoPorNombre[nombre] = node.post_count ?? 0;
    ancestros[nombre] = arriba;
    if (node.level === "continent") continentes.push(nombre);

    const hijos = node.children ?? [];
    // A group is a node whose children are leaves: the five regions, and any
    // continent holding a country with no region in between.
    const hojas = hijos.filter((h) => !(h.children ?? []).length);
    if (hojas.length) regiones[nombre] = hojas.map((h) => nombreTraducido(h));

    hijos.forEach((h) => walk(h, [nombre, ...arriba]));
  };
  if (root) walk(root, []);

  return {
    geoTop: nombreTraducido(root) || tActual("piezas.geo.mundo"),
    continentes,
    regiones,
    ancestros,
    slugPorNombre,
    conteoPorNombre,
  };
};

/**
 * Published pieces, optionally narrowed.
 *
 * `place` is expanded down the tree by the backend, so asking for a region returns
 * the pieces tagged with its countries.
 */
export const getPieces = async ({
  format,
  topic,
  place,
  q,
  // Sólo las marcadas como contenido educativo. Se filtra en el servidor y no aquí
  // porque la sección educativa cruza los seis formatos: filtrarlo en el navegador
  // obligaría a traerse el sitio entero para quedarse con una parte.
  educational,
  // Las formas de una firma («Óscar Doval|Oscar Doval»): la página de quien firma.
  firma,
  page = 1,
  limit = 20,
} = {}) => {
  const payload = await client().request("/posts", {
    query: { format, topic, place, q, educational, firma, page, limit },
  });
  return listado(payload);
};

/** Una respuesta de `/posts` (ya desenvuelta) como la leen las vistas. */
const listado = (payload) => {
  const rows = payload && "data" in payload ? payload.data : payload;
  const meta = payload?.meta ?? null;
  return {
    items: piezasFromApi(rows),
    // Las filas tal como llegan. Quien las guarda en su estado convierte al pintar, en
    // el idioma de ese momento: así cambiar de idioma no deja piezas en el anterior.
    filas: Array.isArray(rows) ? rows : [],
    meta,
    total: meta?.total ?? (Array.isArray(rows) ? rows.length : 0),
    pages: meta?.pages ?? 1,
  };
};

/**
 * La primera página de la portada, si vino dentro del HTML (`api/portada.js`, ver
 * `leerDelHtml`): lo mismo que devolvería `getPieces({ page: 1, limit: 100 })`, sin
 * pedirlo, y además `generada` y `vieja` (si hay que pedir la de ahora por detrás). Nula si
 * no vino, no se puede leer o no trae piezas: entonces se pide.
 */
export const getPortadaDelHtml = () => {
  const delHtml = leerDelHtml(ID_DE_LA_PORTADA, LISTADO_DE_LA_PORTADA);
  if (!delHtml) return null;
  const lista = listado(desenvolverPublico(delHtml.respuesta));
  return lista.filas.length ? { ...lista, generada: delHtml.generada, vieja: delHtml.vieja } : null;
};

/** Ya usada: fuera del documento (ver `soltarDelHtml`). */
export const soltarPortadaDelHtml = () => soltarDelHtml(ID_DE_LA_PORTADA);

/**
 * Las piezas más leídas de los últimos `dias`, tal como las da la API (sin convertir):
 * quien las guarda convierte al pintar, en el idioma de ese momento.
 */
export const getMasLeidas = async (dias = 7) => {
  const payload = await client().request("/analitica/mas-leidas", { query: { dias } });
  const rows = payload && "data" in payload ? payload.data : payload;
  return Array.isArray(rows) ? rows : [];
};

/** Una pieza, tal como la da la API (sin convertir). Ver `filas` en `getPieces`. */
export const getPieceFila = async (slug) =>
  (await client().request(`/posts/${encodeURIComponent(slug)}`)) ?? null;

export const getPiece = async (slug) => piezaFromApi(await getPieceFila(slug));

/**
 * Pieces related to this one: same topic or same place, never itself.
 *
 * Two requests rather than one because "shares a topic OR a place" is not something
 * the listing endpoint expresses — and adding an OR filter to serve one sidebar
 * would be a worse trade than two cheap reads.
 */
export const getRelatedFilas = async (pieza, limite = 4) => {
  if (!pieza) return [];
  const [porTema, porLugar] = await Promise.all([
    pieza.temaSlug || pieza.temas?.length
      ? getPieces({ topic: pieza.temaSlug, limit: limite + 1 }).catch(() => ({ filas: [] }))
      : Promise.resolve({ filas: [] }),
    pieza.geoSlug
      ? getPieces({ place: pieza.geoSlug, limit: limite + 1 }).catch(() => ({ filas: [] }))
      : Promise.resolve({ filas: [] }),
  ]);
  const seen = new Set([pieza.slug]);
  const out = [];
  for (const candidate of [...porTema.filas, ...porLugar.filas]) {
    if (!candidate?.slug || seen.has(candidate.slug)) continue;
    seen.add(candidate.slug);
    out.push(candidate);
    if (out.length >= limite) break;
  }
  return out;
};
