/**
 * Cuál pieza abre la portada y qué foto suya hay que pedir primero.
 *
 * Vivía en la primera plana (hoy `features/portada/components/PrimeraPlana.jsx`). Salió
 * aquí (auditoría 17-nov-2026, tanda 3) porque ahora lo usan dos sitios que tienen que
 * decir exactamente lo mismo:
 *  - la portada en el navegador (`PrimeraPlana`, `Home`, `usePieces`);
 *  - `api/portada.js`, que sirve el HTML de `/` y `/en` y pone en su `<head>` la precarga
 *    de esa foto, para que el teléfono la empiece a bajar antes que el JavaScript.
 * Si los dos eligieran distinto, el navegador bajaría una foto que nadie pinta.
 *
 * Solo importaciones con extensión y sin dependencias de React ni de Vite: Node lo carga
 * tal cual (`npm test` lo nota si no, porque carga `api/portada.js`).
 */
import { enlaceWeb } from "./enlaces.js";
import { ANCHOS_DE_TARJETA, imagenAncho, imagenSrcSet } from "./fotoDePieza.js";
import { esShort } from "./youtube.js";

/** Cuántas noticias acompañan a la principal bajo ella. */
export const EN_LA_COLUMNA = 3;

/**
 * El `sizes` de la foto de la apertura: lo que mide de verdad su caja (`primeraPlana.css`,
 * `.se-container` con 1440 de tope y márgenes de 24/32/40 px), medido el 24-nov-2026:
 *  - hasta 759: todo el ancho (la foto se sale de los márgenes, `.se-plana__foto`);
 *  - hasta 959: el ancho menos los márgenes;
 *  - 960-1199: dos tercios (rejilla 2fr/1fr) menos márgenes y el filete: 577 a 960, 722 a 1199;
 *  - 1200 en adelante: media página (3/6/3) menos los rellenos: 517 a 1200, 628 a 1440, y fija
 *    en 628 hasta 1919 y en 704 desde 1920 (el contenedor pasa a 1600).
 * Decía `50vw` en escritorio: a 1440 pedía 720 px para una caja de 628 y bajaba la talla de
 * 1100 donde basta la de 640. Cada tramo redondea hacia arriba: si se queda corto, la foto se
 * ve blanda; si se pasa un poco, solo pesa un poco más.
 *
 * Lo usan la `<img>` (`CardMedia`), la precarga de `api/portada.js` y la del navegador
 * (`precargarApertura`): los tres tienen que decir lo mismo o la foto se baja dos veces.
 */
export const SIZES_PRINCIPAL =
  "(max-width: 759px) 100vw, (max-width: 959px) calc(100vw - 48px), (max-width: 1199px) calc(65vw - 46px), " +
  "(max-width: 1439px) calc(47vw - 40px), (max-width: 1919px) 628px, 704px";

/* —— Lo que pinta la portada al cargar ——
   Desde la portada (`features/portada/Home.jsx`, 18-nov-2026): la portada servida
   (`api/portada.js`) mete en su HTML las mismas piezas que la página enseña sin filtros,
   con estos topes. */

/** Cuántos análisis con firma lleva la columna de opinión de la primera plana. */
export const ANALISIS_EN_PLANA = 2;

/**
 * How many pieces each block shows when nothing is filtered.
 *
 * `editorial` en 3 y no en 2: la rejilla tiene tres columnas, asi que con dos tarjetas
 * quedaba un hueco a la derecha -- y con una de las dos repitiendo la editorial del dia,
 * el lector veia **una sola** editorial nueva de las diez publicadas.
 */
export const PREVIEW = {
  // Once: la primera manda a todo el ancho y las otras diez van
  // en dos columnas parejas de cinco (con diez quedaba una nota suelta abajo).
  noticia: 11,
  // Cinco: la primera manda, a dos filas, y las otras cuatro van a su lado de dos en
  // dos. El anuncio, si lo hay, ocupa el sitio de la última: el bloque mide igual.
  articulo: 5,
  editorial: 4,
  entrevista: 3,
  informe: 2,
  podcast: 3,
};

/**
 * «Al punto» en la portada: Entrevistas y Podcast en una sola sección,
 * las cuatro piezas más recientes de los dos formatos, intercaladas. Eran dos
 * bloques seguidos de tres tarjetas oscuras y alargaban el final. Con un filtro puesto
 * vuelven a ir por separado: ahí son resultados de búsqueda, agrupados por formato.
 */
export const AL_PUNTO = { formatos: ["entrevista", "podcast"], cuantas: 4 };

/** El ancho que se pide sin `srcset` (y el `src` de la `<img>`, ver `CardMedia`). */
const ANCHO_PRINCIPAL = 1200;

/**
 * Si una pieza está fijada **ahora**. La fecha se vuelve a mirar aquí porque una lista
 * servida desde caché puede traer un «sí» de hace horas.
 */
const fijadaAhora = (p, ahora) =>
  Boolean(p?.enPortada) && p.destacadaHasta instanceof Date && p.destacadaHasta.getTime() > ahora;

const msDe = (p) => Date.parse(p?.fechaIso ?? "") || 0;

/**
 * La principal y las que van bajo ella. `piezas` es la lista entera, de todos los
 * formatos y ordenada por fecha: ahí se busca la fijada.
 *
 * **Cuál manda.** La redacción puede fijarla desde el editor («Abrir la portada con
 * esta pieza»), de cualquier formato, mientras no venza `destacada_hasta`. Sin nada
 * fijado se elige entre las noticias: la más reciente, salvo que entre las tres
 * últimas haya una con foto y ella no; una apertura con imagen se lee como apertura.
 */
export const elegirApertura = (piezas, noticias = null, ahora = Date.now()) => {
  const todas = piezas ?? [];
  const delDia = noticias ?? todas.filter((p) => p.formatoApi === "noticia");

  // Con más de una fijada (restos de una lista cosida de varias páginas) manda la más reciente.
  const fijada = todas
    .filter((p) => fijadaAhora(p, ahora))
    .sort((a, b) => msDe(b) - msDe(a))[0];

  if (fijada) {
    const secundarias = delDia.filter((n) => n.id !== fijada.id).slice(0, EN_LA_COLUMNA);
    return { principal: fijada, secundarias, fijada: true };
  }

  if (!delDia.length) return { principal: null, secundarias: [], fijada: false };
  const conFoto = delDia.slice(0, 3).find((n) => n.imagenUrl);
  const principal = delDia[0].imagenUrl ? delDia[0] : conFoto ?? delDia[0];
  const secundarias = delDia.filter((n) => n.id !== principal.id).slice(0, EN_LA_COLUMNA);
  return { principal, secundarias, fijada: false };
};

/** Un ISO de la API -> `Date`, o nulo si no hay nada o no se puede leer. */
const fechaValida = (iso) => {
  if (!iso) return null;
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? null : d;
};

/**
 * Una fila de la API con solo lo que `elegirApertura` y `precargaDeLaApertura` leen, con
 * los mismos nombres y la misma conversión que `piezaFromApi` (`lib/pieza.js`). Para
 * `api/portada.js`, que no puede cargar aquella: arrastra el motor de idiomas.
 */
export const paraLaApertura = (row) => ({
  id: String(row?.id ?? ""),
  formatoApi: row?.format ?? "",
  fechaIso: row?.published_at ?? null,
  imagenUrl: enlaceWeb(row?.image_asset?.url) || enlaceWeb(row?.featured_image_url),
  imagenAnchoOriginal: row?.image_asset?.width ?? null,
  videoUrl: enlaceWeb(row?.video_asset?.url),
  destacadaHasta: fechaValida(row?.destacada_hasta),
  enPortada: Boolean(row?.en_portada),
});

/**
 * La precarga de la foto de la apertura: los atributos del `<link rel="preload" as="image">`,
 * o nulo si no hay foto que pedir (sin foto, o abre con un short: ante la duda, nada).
 *
 * Con el mismo `srcset` y `sizes` que pinta `CardMedia` en la apertura, así que el
 * navegador elige la misma talla y la `<img>` la encuentra ya pedida.
 *
 * Sin `href` cuando hay `srcset`, a propósito: un navegador que no entiende
 * `imagesrcset` se salta la precarga entera, en vez de bajar la talla grande y luego otra
 * para la `<img>`.
 *
 * Con `href` (la original) cuando no hay tallas que ofrecer: una foto de fuera, un SVG o
 * GIF, o una de menos de 640 px (el 15 % de las de noviembre de 2026, casi todas de 560 a
 * 625). Esa última no tiene más talla que las de 160 y 320, que en la apertura se verían
 * borrosas (en un teléfono la caja pide más de 390 px), así que la original es la que toca.
 * Achicarla solo se puede desde el servidor: una copia WebP a su mismo ancho.
 */
export const precargaDeLaApertura = (principal) => {
  if (!principal?.imagenUrl || esShort(principal.videoUrl)) return null;
  const href = imagenAncho(principal.imagenUrl, ANCHO_PRINCIPAL);
  const srcset = imagenSrcSet(principal.imagenUrl, ANCHOS_DE_TARJETA, principal.imagenAnchoOriginal);
  return srcset ? { clave: href, imagesrcset: srcset, imagesizes: SIZES_PRINCIPAL } : { clave: href, href };
};
