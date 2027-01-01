/**
 * Meta tags for one piece, injected before the HTML leaves the server.
 *
 * The site is assembled in the browser, so the HTML every URL served was the same
 * 1.2 KB shell with the outlet's name in the title and nothing else. A crawler
 * does not run JavaScript: WhatsApp, X and Google were all reading that shell, so
 * a shared link had no preview and a search engine could not see the content of a
 * single piece. There is no way around this for a client-rendered app -- somebody
 * has to know which piece it is at request time, and this is that somebody.
 *
 * It fails open, deliberately. Piece pages used to be static files that could
 * essentially not fail, and routing them through a function adds a dependency they
 * did not have. So: a short deadline on the API, and on anything going wrong the
 * plain shell goes out with a 200. The reader gets the page; only the preview is
 * missing, and only until the next request.
 *
 * ## Lo que ve un buscador (octubre de 2026)
 *
 * Hasta entonces esto solo ponía las etiquetas de la tarjeta: Google y Bing recibían el
 * título y nada más -- cero párrafos --, porque el cuerpo lo pinta el navegador después.
 * Bing apenas ejecuta JavaScript, y Google lo hace tarde y poco con un dominio joven:
 * medido con `site:sureconomics.com`, las secciones salían con el título genérico de la
 * plantilla y casi ninguna noticia con el suyo. Una noticia sin texto no compite.
 *
 * Así que ahora la página sale **con la pieza dentro**: titular, entradilla, firma,
 * fecha, imagen y cuerpo en el `<div id="root">`, y la ficha `NewsArticle` (JSON-LD)
 * que Google usa para Noticias destacadas. No es contenido para el robot y otro para la
 * persona: es el mismo texto que React pinta al cargar, y React lo sustituye. Para que
 * ese relevo no parpadee, la pieza también viaja en `<script id="se-pieza">` (JSON) y la página
 * la usa en vez de volver a pedirla (ver `src/features/pieza/Pieza.jsx`).
 *
 * Y una dirección que no corresponde a ninguna pieza responde 404 con `noindex`. Antes
 * respondía 200 con la portada: para un buscador, miles de páginas iguales.
 *
 * The shell travels with the function (`dist/app.html`, see `leerShell` in `_comun.js`;
 * until 18-nov-2026 it was read from the public domain) and is then *checked*, which is not
 * belt-and-braces caution -- it is the lesson from breaking this once. The first
 * version fetched `VERCEL_URL`, which has deployment protection on it, so what
 * came back was Vercel's own login page: 487 KB of somebody else's HTML, served to
 * readers with our meta tags injected into it. Anything that does not look like
 * this application is not served at all.
 */

// Los mismos módulos que usa la página, para que la foto del HTML previo sea la que
// pinta React. Con extensión y sin importaciones propias: Node los carga sin Vite.
import { enlaceWeb } from "../src/lib/enlaces.js";
import { cuerpoConTallas, fotoDePortada, imagenAncho, posicionDeFoco } from "../src/lib/fotoDePieza.js";
import { idDeYoutube } from "../src/lib/youtube.js";
import { conEstructura } from "../src/lib/estructuraDePieza.js";
import { cargoDe, presentacionDe, rutaDeAutor } from "../src/lib/autores.js";
import { personaDe, retratoEnHtml } from "./equipo.js";
import { leerRelacionadas, leerSeccion, relacionadasEnHtml, resumenEnHtml } from "./_secciones.js";
import { ESTILO_PREVIO, rutaDeFormato } from "./portada.js";
// Lo que comparte con la portada y la 404: el shell, cómo se escapa un texto y cómo
// se escribe la `<head>`. Se reexporta lo que otros (y las pruebas) importaban de aquí.
import {
  API,
  FORMAT_NAME,
  GENERICO,
  IMAGEN_DE_MARCA,
  LIMITE_MS,
  LOGO,
  NOMBRE_DE_FORMATO,
  SECCIONES,
  SECCION_DE_FORMATO,
  SIN_META,
  SITIO,
  conDeadline,
  consultaDelLector,
  escapar,
  esNuestroShell,
  leerShell,
  modificadaEn,
  fechaLarga,
  inyectar,
  textoLlano,
} from "./_comun.js";
// Una sección que no existe es la 404 del sitio, la misma que da cualquier otra dirección.
import noEncontrada from "./no-encontrada.js";

export { IMAGEN_DE_MARCA, esNuestroShell, inyectar };

/**
 * Las secciones de antes que todavía llegan en enlaces viejos: `/articulo/<slug>`, en
 * singular, es la del sitio de antes del rediseño. Se buscan como la sección actual y la
 * función redirige a la dirección de la pieza en un solo salto.
 */
export const SECCIONES_VIEJAS = { articulo: "articulos" };

/** La línea de lo que escribió la IA: la misma que `piezas.pieza.conIa` de los diccionarios. */
const LINEA_DE_IA = {
  es: "Elaborado con asistencia de IA y revisado por Redacción SurEconomics.",
  en: "Produced with AI assistance and reviewed by the SurEconomics newsroom.",
};

/**
 * Lo que `vercel.json` le añade a la consulta al mandar una pieza aquí. Al redirigir se
 * quita; lo demás (`utm_*`, `v`, …) es del lector y se conserva. `_barra=1`: la dirección
 * pedida acababa en `/` (`/noticias/<slug>/`), que la función no puede ver de otra manera.
 */
const PARAMETROS_INTERNOS = ["seccion", "slug", "lang", "fecha", "edicion", "_barra"];

/**
 * La sección de la dirección buena de una pieza (`/noticias/<slug>`). Sale del formato de
 * la pieza, no de la dirección pedida: esa puede estar mal (un enlace viejo, una pieza que
 * cambió de formato, una mano que la escribió). Un formato que esta función no conoce se
 * queda con la sección pedida, como antes.
 */
export const seccionDeLaPieza = (pieza, pedida) => SECCION_DE_FORMATO[pieza?.format] ?? pedida;

/**
 * `/entorno`, la puerta del boletín desde Instagram. No es una pieza, pero sí se comparte
 * -- es el enlace del perfil --, así que lleva su propia tarjeta en vez de la genérica.
 */
export const ENTORNO = {
  titulo: "Entorno en Viñetas — SurEconomics",
  descripcion:
    "El boletín semanal de SurEconomics: el entorno económico de la semana, contado en viñetas. Gratis, cada lunes.",
  imagen: { url: `${SITIO}/brand/og-entorno.jpg`, medido: true },
  url: `${SITIO}/entorno`,
  tipo: "website",
  alternativas: { es: `${SITIO}/entorno`, en: `${SITIO}/en/entorno` },
};

/**
 * El resumen diario, `/resumen/<AAAA-MM-DD>/<manana|tarde|noche>`: es el enlace que va al
 * canal de WhatsApp y a Telegram, y la tarjeta que WhatsApp pinta debajo del mensaje sale
 * de estas etiquetas: la foto del día (en su versión para compartir) y el nombre de la
 * edición. Sin esto, la tarjeta llevaba la imagen genérica del sitio.
 */
const EDICIONES_DEL_RESUMEN = new Set(["manana", "tarde", "noche"]);
const FECHA_DEL_RESUMEN = /^\d{4}-\d{2}-\d{2}$/;

/** Los primeros puntos del resumen, en una línea: lo que la tarjeta dice bajo el título. */
export const descripcionDelResumen = (resumen) => {
  const lineas = (resumen?.secciones ?? [])
    .flatMap((s) => s?.puntos ?? [])
    .map((p) => (p?.linea || "").trim())
    .filter(Boolean);
  return lineas.length ? lineas.slice(0, 3).join(" · ") : null;
};

/**
 * The share image at the size WhatsApp and X actually want.
 *
 * Cloudinary resizes from the URL, so this costs nothing and avoids handing a
 * crawler a two-megabyte original it will refuse to fetch. A photograph hosted
 * anywhere else goes out untouched.
 */
export const imagenParaCompartir = (url, foco = null) => {
  if (!url) return null;
  if (/\.svg(\?|$)/i.test(url)) return IMAGEN_DE_MARCA;

  // Absolute, always. The API now answers `/media/image/...` for anything stored in
  // R2, and a relative `og:image` is simply dropped: WhatsApp, X, Facebook and
  // Telegram all require a full URL and none of them resolve one against the page.
  // This was the bug -- the tag was there, correct-looking, and worth nothing.
  const absoluta = url.startsWith("/") ? `${SITIO}${url}` : url;

  // R2: the backend keeps a sibling made for exactly this -- `foo-abc.png` has
  // `foo-abc-og.jpg`, always a 1200x630 JPEG of ~150 KB -- and creates it on first
  // request if an older photo does not have one yet (`vista_previa.py`). Before
  // this, X was handed the 1.9 MB original, uncached, in ~2 s, and gave up.
  const enR2 = absoluta.indexOf(`${SITIO}/media/image/`) === 0;
  if (enR2) {
    const sinConsulta = absoluta.split("?")[0];
    const punto = sinConsulta.lastIndexOf(".");
    const base = punto > sinConsulta.lastIndexOf("/") ? sinConsulta.slice(0, punto) : sinConsulta;
    // Encuadrada: `foo-abc-og-30-70.jpg`, recortada por ese punto (ver `vista_previa.py`).
    // Otro nombre y no el mismo archivo: las redes guardan la tarjeta por su dirección.
    const enPasos = /^(100|[1-9]?[05]),(100|[1-9]?[05])$/.test(String(foco ?? "")) && foco !== "50,50";
    const sufijo = enPasos ? `-og-${String(foco).replace(",", "-")}.jpg` : "-og.jpg";
    return { url: `${base}${sufijo}`, medido: true };
  }

  const marca = "/image/upload/";
  const corte = absoluta.indexOf(marca);
  if (!absoluta.includes("res.cloudinary.com") || corte === -1) {
    // Served as it is, so its real size is unknown here. `medido: false` is what
    // stops the tags from claiming 1200x630 over a photograph that is not.
    return { url: absoluta, medido: false };
  }
  const resto = absoluta.slice(corte + marca.length);
  if (!/^v\d+\//.test(resto)) return { url: absoluta, medido: false };
  // `f_jpg` and not `f_auto`: the only consumer of this URL is a crawler, and
  // `f_auto` makes the format depend on who asks. It happens to answer JPEG to
  // WhatsApp today, which is one more thing that could quietly change.
  return {
    url: `${absoluta.slice(0, corte + marca.length)}f_jpg,q_auto,c_fill,w_1200,h_630/${resto}`,
    medido: true,
  };
};

/**
 * The description, from whatever the piece actually has.
 *
 * Three of eighty-four pieces in production had an excerpt -- the field exists and
 * the newsroom does not fill it, which is fair, it is optional. So the body stands
 * in: the opening of a piece is a summary of it, and a preview with a headline and
 * no line under it is the version a phone is most likely to refuse to draw.
 */
export const descripcionDe = (pieza) =>
  // Primero la que se escribió para esto. Desde el 11-nov-2026 el servidor se la pone
  // sola a lo publicado (`seo_service` en el backend): antes iba detrás de la entradilla
  // y, como nadie la llenaba, daba igual.
  textoLlano(pieza?.meta_description) ||
  textoLlano(pieza?.excerpt) ||
  textoLlano(pieza?.content) ||
  null;

/**
 * El título de la pestaña y de los resultados de Google: el meta título si la pieza lo
 * tiene, y si no el titular. Las tarjetas de las redes (`og:title`) siguen con el
 * titular entero: ahí cabe, y es lo que la redacción quiso decir.
 */
export const tituloParaBuscadores = (pieza) => textoLlano(pieza?.meta_title) || pieza?.title || "";

/**
 * La pieza leída en inglés: los campos `_en` en el sitio de los españoles, para que el
 * resto de este archivo -- descripción, HTML previo, ficha -- no tenga que saber de
 * idiomas. Solo para piezas con `en_ingles` (título y cuerpo en inglés).
 */
export const enSuIngles = (pieza) => ({
  ...pieza,
  title: pieza.title_en,
  excerpt: pieza.excerpt_en || "",
  content: pieza.content_en,
  // El SEO está escrito en español: en inglés mandan el título y la entradilla.
  meta_title: null,
  meta_description: null,
});

/**
 * El cuerpo de la redacción, sin nada que pueda ejecutarse.
 *
 * Ya llega saneado: el backend lo pasa por una lista blanca al guardarlo, y es el mismo
 * HTML que la página mete con `dangerouslySetInnerHTML`. Esto es una segunda red, porque
 * aquí el HTML sale del servidor con nuestro dominio: scripts, estilos, marcos,
 * manejadores `on…` y enlaces `javascript:` no pasan, aunque la primera red fallara.
 */
export const cuerpoSeguro = (html) =>
  String(html ?? "")
    .replace(/<(script|style|iframe|object|embed|form)[\s\S]*?<\/\1\s*>/gi, "")
    .replace(/<(script|style|iframe|object|embed|form|link|meta)[^>]*>/gi, "")
    .replace(/\son[a-z]+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, "")
    .replace(/(href|src)\s*=\s*("|')\s*javascript:[^"']*\2/gi, '$1="#"');

/**
 * La ficha de la pieza para Google (schema.org `NewsArticle`).
 *
 * Es lo que permite que Google la trate como noticia -- fecha, autor, medio, imagen --
 * y la considere para Noticias destacadas. Todos los formatos van como `NewsArticle`:
 * Google no hace nada distinto con los subtipos de opinión o análisis, y uno mal
 * elegido es peor que el genérico.
 */
/**
 * Para la ficha de Google, además de la de compartir (1200x630, recortada): la foto entera,
 * en su talla de 1.400 px, si la tiene (una original de más de 1.400 de nuestro bucket).
 * Google pide imágenes de al menos 1.200 de ancho y en varias proporciones; la recortada
 * puede dejar fuera lo importante de la foto.
 */
export const fotoEnteraParaGoogle = (pieza) => {
  const ruta = pieza?.image_asset?.url;
  const ancho = pieza?.image_asset?.width;
  if (!ruta || !ruta.startsWith("/media/") || !Number.isInteger(ancho) || ancho <= 1400) return null;
  const talla = imagenAncho(ruta, 1400, ancho);
  return talla !== ruta && /-1400\.[a-z]+$/i.test(talla) ? `${SITIO}${talla}` : null;
};

/**
 * El video de la pieza para Google (schema.org `VideoObject`), si es de YouTube: el de
 * portada de una noticia o el de una entrevista. Va dentro de la ficha de la noticia
 * (`video`), con lo que Google pide (nombre, miniatura y fecha) y el reproductor de YouTube
 * en `embedUrl`, que no se carga: es un dato. La miniatura es la de compartir, la nuestra.
 * Sin miniatura o con otro video (el de nuestro Stream), nada: mejor sin ficha que a medias.
 */
export const videoParaGoogle = (pieza, imagen) => {
  const enlace = enlaceWeb(pieza?.video_asset?.url);
  const id = idDeYoutube(enlace);
  if (!id || !imagen?.url) return undefined;
  return {
    "@type": "VideoObject",
    name: String(pieza.title).slice(0, 110),
    description: descripcionDe(pieza) || String(pieza.title),
    thumbnailUrl: [imagen.url],
    // La de la pieza: Google la acepta, y la del video en YouTube no se guarda (el panel
    // enseña `label` como el nombre del archivo).
    uploadDate: pieza.published_at || undefined,
    embedUrl: `https://www.youtube.com/embed/${id}`,
    url: enlace,
    duration: duracionIso(pieza.video_asset?.duration_seconds),
  };
};

/** La duración en ISO 8601, como la pide Google: 3725 s → «PT1H2M5S», 188 → «PT3M8S», 45 → «PT45S». */
export const duracionIso = (valor) => {
  const total = Math.round(Number(valor));
  if (!Number.isFinite(total) || total <= 0) return undefined;
  const [h, m, s] = [Math.floor(total / 3600), Math.floor((total % 3600) / 60), total % 60];
  return `PT${h ? `${h}H` : ""}${m ? `${m}M` : ""}${s ? `${s}S` : ""}`;
};

const rutaListadoDeFormato = (formato, en) => {
  const prefijo = en ? "/en" : "";
  if (formato === "informe") return `${SITIO}${prefijo}/informes`;
  if (formato === "entrevista") return `${SITIO}${prefijo}/audiovisual?ver=entrevistas`;
  if (formato === "podcast") return `${SITIO}${prefijo}/audiovisual?ver=podcast`;
  const seccion = SECCION_DE_FORMATO[formato];
  return seccion ? `${SITIO}${prefijo}/articulos?formato=${seccion}` : `${SITIO}${prefijo}/articulos`;
};

export const migasDeNoticia = (pieza, { url, idioma = "es" }) => {
  const en = idioma === "en";
  const nombreSeccion = (en ? FORMAT_NAME : NOMBRE_DE_FORMATO)[pieza.format] || (en ? "Articles" : "Artículos");
  return {
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: en ? "Home" : "Inicio", item: en ? `${SITIO}/en` : `${SITIO}/` },
      { "@type": "ListItem", position: 2, name: nombreSeccion, item: rutaListadoDeFormato(pieza.format, en) },
      { "@type": "ListItem", position: 3, name: String(pieza.title).slice(0, 110), item: url },
    ],
  };
};

export const fichaDeNoticia = (pieza, { url, imagen, idioma = "es" }) => {
  // En la pieza de un lector (`firma_de_colaborador`), `byline` es el nombre que se copió
  // de su cuenta al aceptarla: una persona, se llame como se llame (sin asignarle perfiles
  // verificados de la casa).
  const autor = String(pieza.byline || "").trim();
  const esRedaccion =
    !autor || (!pieza.firma_de_colaborador && /redacci[oó]n|sureconomics/i.test(autor));
  // Cada persona que la firma, con su cargo de verdad y su página (`autores`, del servidor).
  const personas = (pieza.autores ?? []).map((a) => personaDe(a, idioma));
  const fichaAutor = personas.length
    ? personas.length > 1 ? personas : personas[0]
    : esRedaccion
      ? { "@type": "Organization", name: "SurEconomics", url: SITIO }
      : pieza.firma_de_colaborador
        ? { "@type": "Person", name: autor }
        : personaDe({ nombre: autor }, idioma);
  const tipoSchema = pieza.format === "informe" ? "Report" : "NewsArticle";
  const ficha = {
    "@context": "https://schema.org",
    "@type": tipoSchema,
    mainEntityOfPage: {
      "@type": "WebPage",
      "@id": url,
      breadcrumb: migasDeNoticia(pieza, { url, idioma }),
    },
    url,
    headline: String(pieza.title).slice(0, 110),
    description: descripcionDe(pieza) || undefined,
    image: imagen?.url ? [imagen.url, fotoEnteraParaGoogle(pieza)].filter(Boolean) : undefined,
    datePublished: pieza.published_at || undefined,
    dateModified: modificadaEn(pieza) || undefined,
    inLanguage: idioma,
    isAccessibleForFree: true,
    articleSection: pieza.topics?.[0]?.name || NOMBRE_DE_FORMATO[pieza.format] || undefined,
    author: fichaAutor,
    publisher: {
      "@type": "NewsMediaOrganization",
      "@id": `${SITIO}/#medio`,
      name: "SurEconomics",
      url: SITIO,
      logo: { "@type": "ImageObject", url: LOGO },
      parentOrganization: { "@type": "Organization", name: "RendiGroup", url: "https://rendigroup.com" },
      sameAs: [
        "https://www.instagram.com/sur_economics",
        "https://x.com/Sur_economics",
        "https://www.tiktok.com/@surecon0mics",
        "https://rendigroup.com",
      ],
    },
    video: videoParaGoogle(pieza, imagen),
  };
  return ficha;
};

/** La firma: cada nombre con el enlace a su página, igual que en la página (`PieceByline`). */
const firmaEnHtml = (pieza, en) => {
  const autores = pieza.autores ?? [];
  if (!autores.length) return escapar(String(pieza.byline || (en ? "SurEconomics" : "Redacción SurEconomics")).trim());
  const enlazados = autores.map((a) =>
    a.slug ? `<a href="${en ? "/en" : ""}${rutaDeAutor(a)}" rel="author">${escapar(a.nombre)}</a>` : escapar(a.nombre)
  );
  return new Intl.ListFormat(en ? "en" : "es", { type: "conjunction" }).format(enlazados);
};

/** Los del recuadro (`piezas.autor` en `src/i18n`). */
export const TEXTOS_DE_FIRMA = {
  es: { rotulo: "Escrito por", pagina: "Todo lo que ha publicado", ultimo: "Lo último de ", con: "Con " },
  en: { rotulo: "Written by", pagina: "All published work", ultimo: "Latest by ", con: "With " },
};

/** Lo último que publicó quien firma: `LoUltimo` en la página. */
const ultimoEnHtml = (a, t, idioma) => {
  const filas = (a.ultimas ?? []).filter((p) => p?.slug && SECCION_DE_FORMATO[p.format]);
  if (!filas.length) return "";
  const lista = filas.map((p) => {
    // La versión en inglés solo si la pieza la tiene, como la página.
    const enIngles = idioma === "en" && p.en_ingles;
    return (
      `<li><a class="se-ultimo__titular" href="${enIngles ? "/en" : ""}/${SECCION_DE_FORMATO[p.format]}/${escapar(p.slug)}">${escapar(enIngles ? p.title_en : p.title)}</a>` +
      (p.published_at ? `<time class="se-ultimo__fecha" datetime="${escapar(p.published_at)}">${escapar(fechaLarga(p.published_at, idioma))}</time>` : "") +
      `</li>`
    );
  });
  return `<div class="se-ultimo"><p class="se-ultimo__rotulo">${t.ultimo}${escapar(a.nombre)}</p><ul class="se-ultimo__lista">${lista.join("")}</ul></div>`;
};

/** «Escrito por», al final del texto: lo mismo que pinta `RecuadroDeAutores`. */
const recuadroEnHtml = (autores, idioma) => {
  const en = idioma === "en";
  const t = TEXTOS_DE_FIRMA[idioma];
  const conFicha = (autores ?? []).filter((a) => a.slug);
  if (!conFicha.length) return "";
  const fichas = conFicha.map((a) => {
    const cargo = cargoDe(a, idioma);
    const presentacion = presentacionDe(a, idioma);
    const ruta = `${en ? "/en" : ""}${rutaDeAutor(a)}`;
    return (
      `<article class="se-autores__ficha"><div class="se-autores__quien">${retratoEnHtml(a, "se-autores__foto", 96)}<div class="se-autores__datos">` +
      `<h3 class="se-autores__nombre"><a class="se-enlace-nombre" href="${ruta}" rel="author">${escapar(a.nombre)}</a></h3>` +
      (cargo ? `<p class="se-autores__cargo">${escapar(cargo)}</p>` : "") +
      (presentacion ? `<p class="se-autores__bio">${escapar(presentacion)}</p>` : "") +
      `<p class="se-autores__enlaces"><a href="${ruta}">${t.pagina}</a>` +
      (a.linkedin ? ` <a href="${escapar(a.linkedin)}" rel="noopener noreferrer">LinkedIn</a>` : "") +
      `</p></div></div>${ultimoEnHtml(a, t, idioma)}</article>`
    );
  });
  const sinFicha = autores.filter((a) => !a.slug).map((a) => escapar(a.nombre));
  const con = sinFicha.length ? `<p class="se-autores__con">${t.con}${new Intl.ListFormat(idioma, { type: "conjunction" }).format(sinFicha)}.</p>` : "";
  return `<section class="se-autores"><h2 class="se-autores__rotulo">${t.rotulo}</h2>${fichas.join("")}${con}</section>`;
};

/**
 * La pieza en HTML sencillo, para el `<div id="root">`.
 *
 * Lleva las mismas clases que la página de verdad, así que mientras carga el JavaScript
 * se ve como el artículo y no como texto suelto. React la reemplaza al montar.
 */
export const piezaEnHtml = (pieza, { imagen, idioma = "es", relacionadas = [] }) => {
  const en = idioma === "en";
  const kicker = (en ? FORMAT_NAME : NOMBRE_DE_FORMATO)[pieza.format] || "";
  const fecha = pieza.published_at ? fechaLarga(pieza.published_at, idioma) : "";
  const entradilla = textoLlano(pieza.excerpt, 600);
  // La foto de cabecera: la misma `<img>` que pinta la página (`Media`, con
  // `fotoDePortada`) y en el mismo sitio, junto al titular y antes de la firma. Así el
  // navegador la baja con el HTML y en la talla que va a usar -- antes pedía la
  // original, un PNG de casi 2 MB --, y React, al montar, reutiliza ese archivo con el
  // mismo tamaño en vez de pintar otra foto más tarde, que era lo que Google medía
  // como LCP. La entrevista no lleva foto arriba: su portada es el video.
  const url = enlaceWeb(pieza.image_asset?.url) || enlaceWeb(pieza.featured_image_url);
  const foto =
    url && pieza.format !== "entrevista"
      ? fotoDePortada(url, pieza.image_asset?.width ?? null, pieza.image_asset?.height ?? null)
      : null;
  const encuadre = foto ? posicionDeFoco(pieza.imagen_foco) : undefined;
  const img = foto
    ? `<img class="se-piece__img" src="${escapar(foto.src)}"` +
      (encuadre ? ` style="object-position:${escapar(encuadre)}"` : "") +
      (foto.srcSet ? ` srcset="${escapar(foto.srcSet)}"` : "") +
      ` sizes="${escapar(foto.sizes)}"` +
      (foto.width ? ` width="${foto.width}" height="${foto.height}"` : "") +
      ` alt="${escapar(pieza.title)}" loading="eager" fetchpriority="high" />`
    : "";
  const partes = [
    `<main class="se-blog se-articles se-previa"><section class="se-section"><div class="se-container"><article class="se-piece">`,
    // El formato como las migas de la página, que es donde lo pinta React: sin el
    // rótulo encima del titular, la pieza no salta al hidratarse.
    // Con su enlace al listado: es por donde un buscador vuelve de la pieza a su sección.
    kicker
      ? `<nav class="se-piece__crumbs"><a href="${en ? "/en" : "/"}">${en ? "Home" : "Inicio"}</a><span aria-hidden="true"> › </span>` +
        `<a href="${en ? "/en" : ""}${escapar(rutaDeFormato(pieza.format))}">${escapar(kicker)}</a></nav>`
      : "",
    // La cabecera de la página: titular y entradilla, y la foto al lado (debajo en el
    // teléfono). Sin ella la foto salía a todo el ancho y React la encogía al montar.
    // Sin `<figure>` a propósito: fuera de `.se-publico` lleva esquinas redondas, y la
    // de la página no; el ancho es el mismo.
    `<header class="se-piece__head${img ? " se-piece__head--media" : ""}"><div class="se-piece__head-text">`,
    `<h1 class="se-piece__title">${escapar(pieza.title)}</h1>`,
    entradilla ? `<p class="se-piece__lead se-piece__lead--head">${escapar(entradilla)}</p>` : "",
    `</div>${img ? `<div class="se-piece__head-media">${img}</div>` : ""}</header>`,
    `<p class="se-piece__meta">${en ? "By" : "Por"} ${firmaEnHtml(pieza, en)}${fecha ? ` · <time datetime="${escapar(pieza.published_at)}">${escapar(fecha)}</time>` : ""}</p>`,
    // Lo que escribió la IA lo dice bajo la firma, como la página (`FirmaDeLaPieza`;
    // playbook 2027, láminas 17 y 26). El servidor no la deja salir sin que alguien la lea.
    pieza.con_ia ? `<p class="se-piece__ia">${en ? LINEA_DE_IA.en : LINEA_DE_IA.es}</p>` : "",
    // Las fotos del cuerpo, con una talla en `src` y no la original (`cuerpoConTallas`).
    `<div class="se-piece__body">${conEstructura(cuerpoConTallas(cuerpoSeguro(pieza.content)))}</div>`,
    recuadroEnHtml(pieza.autores, idioma),
    relacionadasEnHtml(relacionadas, idioma),
    `</article></div></section></main>`,
  ];
  void imagen;
  return partes.filter(Boolean).join("");
};

export default async function handler(req, res) {
  const query = req.query ?? {};
  const { seccion, slug, lang, fecha, edicion } = query;
  // `/en/noticias/x` llega aquí con `lang=en` (ver `vercel.json`).
  const pideIngles = lang === "en";
  const prefijo = pideIngles ? "/en" : "";
  const esPieza = seccion !== "entorno" && seccion !== "resumen";
  // La sección como llegó (`Noticias`, `articulo`) y la que es (`noticias`, `articulos`).
  const seccionPedida = String(seccion ?? "");
  const seccionMinuscula = seccionPedida.toLowerCase();
  const seccionNormal = SECCIONES_VIEJAS[seccionMinuscula] ?? seccionMinuscula;
  /** La dirección propia de lo pedido, para volver a ella o declararla como canónica. */
  const rutaPropia =
    seccion === "entorno"
      ? "/entorno"
      : seccion === "resumen"
        ? `/resumen/${fecha ?? ""}/${edicion ?? ""}`
        : `${prefijo}/${seccionNormal}${slug ? `/${slug}` : ""}`;

  // Una sección que no es de piezas (`/Recetas/x`, o alguien llamando a `/api/pieza` a
  // mano) es una dirección que no existe: la 404 del sitio, igual que las demás. Antes
  // salía la aplicación con 200 y la canónica a la portada.
  if (esPieza && (!SECCIONES[seccionNormal] || !slug || typeof slug !== "string")) {
    await noEncontrada({ query: pideIngles ? { lang: "en" } : {} }, res);
    return;
  }

  /** Hand the request back to the static file. Used whenever we cannot produce
   *  the application's own HTML: one redirect, and the reader gets the page. */
  const alEstatico = (motivo) => {
    res.setHeader("X-Pieza-Meta", motivo);
    res.setHeader("Cache-Control", "public, s-maxage=30");
    res.redirect(307, `${rutaPropia}?${SIN_META}=1`);
  };

  // El shell viaja con la función (`leerShell`, en `_comun.js`); la red es solo el respaldo.
  const { shell, fuente } = await leerShell();
  res.setHeader("X-Shell", fuente);
  if (shell === null) {
    alEstatico("shell-sin-respuesta");
    return;
  }

  if (!esNuestroShell(shell)) {
    // What came back is not this application. Serving it with our tags on top is
    // exactly the failure this check exists for.
    alEstatico("shell-no-reconocido");
    return;
  }

  const seco = (mensaje) => {
    // Fell back: the page works, and the preview is the site's generic card rather
    // than nothing -- X would cache "nothing" for days. Cached briefly here so the
    // next request tries for the real one instead of inheriting the miss.
    res.setHeader("Content-Type", "text/html; charset=utf-8");
    res.setHeader("Cache-Control", "public, s-maxage=30");
    res.setHeader("X-Pieza-Meta", mensaje);
    res.status(200).send(
      inyectar(shell, {
        ...GENERICO,
        imagen: IMAGEN_DE_MARCA,
        url: `${SITIO}${rutaPropia}`,
      })
    );
  };

  // Una página fija, sin pieza detrás: sus etiquetas no dependen de la API.
  if (seccion === "entorno") {
    res.setHeader("Content-Type", "text/html; charset=utf-8");
    res.setHeader("Cache-Control", "public, s-maxage=3600, stale-while-revalidate=86400");
    res.setHeader("X-Pieza-Meta", "entorno");
    res.status(200).send(inyectar(shell, { ...ENTORNO, ...(await leerSeccion({ ruta: "entorno" })) }));
    return;
  }

  // Una edición del resumen diario: el enlace del canal. La tarjeta lleva la foto del
  // día y el nombre de la edición; una que no salió es un 404, como una pieza que no existe,
  // y una retirada desde el panel, un 410 (la API lo dice así): sin nada de lo que llevaba.
  if (seccion === "resumen") {
    if (!FECHA_DEL_RESUMEN.test(fecha ?? "") || !EDICIONES_DEL_RESUMEN.has(edicion ?? "")) {
      seco("ruta-desconocida");
      return;
    }
    const url = `${SITIO}${rutaPropia}`;
    let resumen = null;
    try {
      const respuesta = await conDeadline(`${API}/resumen/${fecha}/${edicion}`, LIMITE_MS);
      if (respuesta.status === 404 || respuesta.status === 410) {
        const retirado = respuesta.status === 410;
        res.setHeader("Content-Type", "text/html; charset=utf-8");
        res.setHeader("Cache-Control", "public, s-maxage=60");
        res.setHeader("X-Pieza-Meta", retirado ? "resumen-retirado" : "resumen-inexistente");
        res.status(respuesta.status).send(
          inyectar(shell, {
            ...GENERICO,
            titulo: retirado ? "Resumen retirado — SurEconomics" : "Resumen no encontrado — SurEconomics",
            imagen: IMAGEN_DE_MARCA,
            url,
            noindex: true,
            // Ni canónica ni `og:url`: no existe (o ya no), no hay dirección «buena».
            sinCanonica: true,
          })
        );
        return;
      }
      if (!respuesta.ok) {
        seco(`api-${respuesta.status}`);
        return;
      }
      const cuerpo = await respuesta.json();
      resumen = cuerpo?.data ?? cuerpo;
    } catch {
      seco("api-sin-respuesta");
      return;
    }
    if (!resumen?.nombre) {
      seco("resumen-sin-nombre");
      return;
    }
    const imagen = imagenParaCompartir(resumen.imagen?.url) ?? IMAGEN_DE_MARCA;
    res.setHeader("Content-Type", "text/html; charset=utf-8");
    // Menos que una pieza: una edición se puede retirar desde el panel, y su tarjeta (con
    // sus primeras líneas) no debe seguir saliendo en las vistas previas 10 minutos más.
    // Dos minutos guardada y cinco más sirviendo la vieja mientras se renueva.
    res.setHeader("Cache-Control", "public, s-maxage=120, stale-while-revalidate=300");
    res.setHeader("X-Pieza-Meta", "resumen");
    res.status(200).send(
      inyectar(shell, {
        titulo: resumen.fecha_larga ? `${resumen.nombre} · ${resumen.fecha_larga}` : resumen.nombre,
        descripcion: descripcionDelResumen(resumen),
        imagen,
        url,
        publicado: resumen.publicado_en || null,
        ...(Array.isArray(resumen.secciones) ? { html: resumenEnHtml({ ...resumen, fecha, edicion }), cabecera: ESTILO_PREVIO } : {}),
      })
    );
    return;
  }

  let pieza = null;
  // El slug con el que la API la encontró: el pedido o, si traía mayúsculas, el mismo en
  // minúsculas (los slugs se escriben siempre así, y la API distingue unas de otras).
  let slugHallado = slug;
  try {
    const buscar = (s) => conDeadline(`${API}/posts/${encodeURIComponent(s)}`, LIMITE_MS);
    let respuesta = await buscar(slug);
    if (respuesta.status === 404 && slug !== slug.toLowerCase()) {
      slugHallado = slug.toLowerCase();
      respuesta = await buscar(slugHallado);
    }
    if (respuesta.status === 404) {
      // No hay pieza con ese nombre: un 404 de verdad, para que el buscador la olvide.
      // La página sigue siendo la aplicación, que dice «No encontramos esta pieza».
      res.setHeader("Content-Type", "text/html; charset=utf-8");
      res.setHeader("Cache-Control", "public, s-maxage=60");
      res.setHeader("X-Pieza-Meta", "pieza-inexistente");
      res.status(404).send(
        inyectar(shell, {
          ...GENERICO,
          titulo: "Pieza no encontrada — SurEconomics",
          imagen: IMAGEN_DE_MARCA,
          url: `${SITIO}${prefijo}/${seccion}/${slug}`,
          noindex: true,
          // Una 404 no declara canónica: con `noindex` al lado eran dos señales opuestas
          // (Search Console, 19-nov-2026, `/articulos/riesgos-en-el-tipo-de-cambio-en-per--6`).
          sinCanonica: true,
        })
      );
      return;
    }
    if (!respuesta.ok) {
      seco(`api-${respuesta.status}`);
      return;
    }
    const cuerpo = await respuesta.json();
    pieza = cuerpo?.data ?? cuerpo;
  } catch {
    seco("api-sin-respuesta");
    return;
  }

  if (!pieza?.title) {
    seco("pieza-sin-titulo");
    return;
  }

  // ¿Es esta la dirección de la pieza? Una noticia abierta como `/articulos/<slug>` (o
  // `/Noticias/<slug>`, o el `/articulo/<slug>` de antes) respondía 200 con la canónica
  // apuntando a esa misma dirección equivocada: para Google, otra página igual. Ahora va a
  // la buena con una 301, en un solo salto, con `/en` si lo traía y con la consulta del
  // lector (`?utm_source=…`). La página ya hacía lo mismo al cargar (`Pieza.jsx`), pero
  // eso solo lo ve quien ejecuta JavaScript, y con un 200 delante.
  //
  // Lo mismo con la barra final (`/noticias/<slug>/`): servía la aplicación vacía con 200,
  // un «404 suave». Las demás direcciones con barra las redirige `vercel.json`; las de las
  // piezas vienen aquí (`_barra=1`) para que una con barra *y* sección equivocada llegue a
  // la buena en un salto y no en dos.
  const seccionBuena = seccionDeLaPieza(pieza, seccionNormal);
  const conBarra = query._barra === "1";
  // Los enlaces antiguos con `?v=` duplicaban URLs en Search Console: consolidamos con 301
  // hacia la ruta limpia en un solo salto (dejando `200` solo a Twitterbot por tarjetas viejas).
  const esTarjetaDeX = /Twitterbot/i.test(String(req?.headers?.["user-agent"] ?? ""));
  const conVersion = query.v !== undefined && !esTarjetaDeX;
  if (seccionPedida !== seccionBuena || slug !== slugHallado || conBarra || conVersion) {
    res.setHeader("X-Pieza-Meta", "otra-direccion");
    // Sin `max-age`, una 301 se guarda en el navegador para siempre. Si la pieza cambia de
    // formato, la 301 vieja y la nueva se apuntarían la una a la otra y el lector daría
    // vueltas («demasiadas redirecciones»): nada en el navegador, 5 minutos en el borde y
    // sin `stale-while-revalidate`, que serviría la vieja un día. A Google le da igual.
    res.setHeader("Cache-Control", "public, max-age=0, s-maxage=300");
    res.redirect(
      301,
      `${prefijo}/${seccionBuena}/${encodeURIComponent(slugHallado)}${consultaDelLector(query, [...PARAMETROS_INTERNOS, "v"])}`
    );
    return;
  }

  // Las dos direcciones de la pieza.
  // - `tieneIngles`: hay traducción (`en_ingles`), así que `/en` pinta el texto en inglés.
  // - `inglesRevisado`: además de existir, un humano la revisó (`!traduccion_automatica`).
  //   Solo entonces `/en` se indexa y ambas versiones se enlazan por `hreflang`.
  // - Si en `/en` falta traducción o sigue sin revisar, sale con `noindex, follow`, sin
  //   `hreflang` y con canónica autorreferente limpia a `/en/…` (sin apuntar al español
  //   junto a un `noindex`, que son señales contradictorias para Google).
  const urlEs = `${SITIO}/${seccionBuena}/${slugHallado}`;
  const urlEn = `${SITIO}/en/${seccionBuena}/${slugHallado}`;
  const tieneIngles = Boolean(pieza.en_ingles);
  const inglesRevisado = Boolean(pieza.en_ingles && !pieza.traduccion_automatica);
  const enIngles = pideIngles && tieneIngles;
  const idioma = enIngles ? "en" : "es";
  const leida = enIngles ? enSuIngles(pieza) : pieza;
  const url = pideIngles ? urlEn : urlEs;
  const imagen =
    imagenParaCompartir(pieza.image_asset?.url || pieza.featured_image_url, pieza.imagen_foco) ?? IMAGEN_DE_MARCA;
  const relacionadas = await leerRelacionadas(pieza);
  const html = inyectar(shell, {
    titulo: leida.title,
    tituloDePestana: tituloParaBuscadores(leida),
    descripcion: descripcionDe(leida),
    imagen,
    url,
    publicado: pieza.published_at || null,
    seccion: pieza.topics?.[0]?.name || null,
    // El editorial firma como la casa, igual que en la página.
    autor: pieza.format === "editorial" ? "SurEconomics" : String(pieza.byline || "").trim() || "SurEconomics",
    html: piezaEnHtml(leida, { imagen, idioma, relacionadas }),
    ficha: fichaDeNoticia(leida, { url, imagen, idioma }),
    // La pieza tal cual la da la API: la página elige el idioma al convertirla.
    datos: pieza,
    idioma,
    locale: enIngles ? "en_US" : "es_LA",
    alternativas: inglesRevisado ? { es: urlEs, en: urlEn } : null,
    noindex: pideIngles && !inglesRevisado,
  });

  res.setHeader("Content-Type", "text/html; charset=utf-8");
  // Cached at the edge, so after the first visitor this is as fast as the static
  // file it replaced. `stale-while-revalidate` means a correction to a headline
  // shows up without anyone waiting for it.
  // Con `?v=` solo llega aquí Twitterbot (a los demás se les dio la 301). Esa respuesta no
  // se guarda en el borde: la caché no distingue lectores, y si la guardara, un Googlebot
  // que pidiera la misma dirección después recibiría la página con `?v=` y no la 301.
  res.setHeader(
    "Cache-Control",
    query.v !== undefined ? "private, no-store" : "public, s-maxage=600, stale-while-revalidate=86400"
  );
  res.status(200).send(html);
}
