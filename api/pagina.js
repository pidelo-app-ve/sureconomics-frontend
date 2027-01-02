/**
 * Las páginas fijas (`/informes`, `/en/articulos?formato=noticias`, …) con su idioma, su
 * canónica, sus `hreflang` y su contenido ya en el HTML.
 *
 * Hasta el 25-nov-2026 iban al archivo estático (`app.html`), el mismo para todas: decía
 * `<html lang="es">`, no tenía canónica ni `hreflang`, y la tarjeta era la española. La
 * página lo arreglaba al cargar (`useMetaPagina`), pero eso solo lo ve quien ejecuta
 * JavaScript, y tarde. Para un buscador, `/en/informes` era una página en español igual a
 * `/informes`: un duplicado, no su versión en inglés. El mapa del sitio ya las declaraba
 * así (`api/sitemap.js`, `filaBilingue`); ahora la página dice lo mismo.
 *
 * Dentro de `#root` va lo que la página enseña al cargar (`_secciones.js`: la lista de un
 * formato, el resumen del día, la tabla de monedas…) y, en «Quiénes somos», quién hace el
 * medio, con nombre y enlace a su página (`equipoEnHtml`; playbook 2027, lámina 17). React lo
 * reemplaza al montar. Si la API no contesta, sale solo la `<head>`; si el shell no se puede
 * leer, al archivo estático (`?_s=1`), como la portada.
 *
 * Las mismas reglas que la página al cargar (`senalesDeLaPagina`, en `useMetaPagina`):
 * - la canónica lleva solo la consulta que cambia de página (`consultaCanonica`: `formato` y,
 *   en los listados, `pagina`), sin `utm_*` ni `ver`;
 * - un filtro (`/en/explorar?tema=…`, `esPaginaDeFiltro`) sale con `noindex, follow` y sin
 *   canónica ni `hreflang`.
 *
 * El título y la descripción son los genéricos del sitio en inglés (los de la portada): los
 * de cada página viven en los diccionarios de `src/i18n/`, que aquí no se cargan. React pone
 * el de la página al montar.
 */

import {
  IMAGEN_DE_MARCA,
  SIN_META,
  SITIO,
  consultaDelLector,
  equipoEnScript,
  escapar,
  esNuestroShell,
  inyectar,
  leerEquipo,
  leerShell,
} from "./_comun.js";
import { ROTULOS_DEL_EQUIPO, personaDe } from "./equipo.js";
import { BLOQUES, cargoDe, lineaDe, personasDelBloque, rutaDeAutor } from "../src/lib/autores.js";
import { LEGAL_EN_VIGOR } from "../src/config/legal.js";
import { consultaCanonica, esPaginaDeFiltro } from "../src/lib/canonica.js";
import noEncontrada from "./no-encontrada.js";
import { leerSeccion, llevaDatos } from "./_secciones.js";
import { TEXTOS } from "./portada.js";

/**
 * Las páginas que pasan por aquí: las públicas e indexables de `src/routes.jsx` (todas las
 * del mapa del sitio, más contacto y cookies) y «Última hora», que no se indexa. Ni la
 * cuenta ni la baja del boletín. `vercel.json` manda aquí estas mismas (la prueba lo vigila).
 */
export const PAGINAS = new Set([
  "anunciate",
  "articulos",
  "audiovisual",
  "clave",
  "consultoria",
  "contacto",
  "cookies",
  "educacion",
  "entorno",
  "explorar",
  "informes",
  "juegos",
  "lvbp",
  "monedas",
  "pausa",
  "privacidad",
  "quienes-somos",
  "resumen",
  "suscribirse",
  "terminos",
  "ultima-hora",
]);

/**
 * Las que nunca se indexan, como dice la página al cargar. «Última hora» son titulares de
 * otros medios resumidos con IA: hasta enero de 2027 llegaba del archivo estático, que dice
 * «indexar» y lleva el título de la portada, y la página lo desmentía después.
 */
const SIN_INDICE = new Set(["ultima-hora"]);

/** Las legales: mientras sean borrador (`config/legal.js`), fuera de Google, como dice la página. */
const LEGALES = new Set(["privacidad", "terminos"]);

/** Lo que `vercel.json` añade a la consulta; lo demás es del lector. */
const PARAMETROS_INTERNOS = ["ruta", "lang"];

/**
 * Metadatos propios de cada página fija, para que Google no vea el título de la portada
 * repetido. Los textos son los mismos de `src/i18n/<idioma>/*.json` (la página los pone al
 * cargar); aquí van para quien no ejecuta JavaScript. Si cambian allí, cámbielos aquí.
 */
export const META_POR_RUTA = {
  es: {
    informes: {
      titulo: "Informes y reportes económicos — SurEconomics",
      descripcion: "Informes sectoriales, investigaciones y análisis propios sobre economía, banca, energía y mercados en Venezuela y América Latina.",
    },
    articulos: {
      titulo: "Artículos y análisis económico — SurEconomics",
      descripcion: "Análisis profundo, guías y perspectivas sobre macroeconomía, tipo de cambio, inflación, empresas e inversión en Venezuela y la región.",
    },
    "articulos?formato=noticias": {
      titulo: "Noticias de economía y mercados — SurEconomics",
      descripcion: "Actualidad verificada sobre la economía venezolana y latinoamericana: banca, energía, comercio, divisas y mercados financieros.",
    },
    "articulos?formato=editorial": {
      titulo: "Editorial — SurEconomics",
      descripcion: "La postura institucional y el análisis editorial de SurEconomics sobre la coyuntura económica de Venezuela y de América Latina.",
    },
    educacion: {
      titulo: "Educación financiera — SurEconomics",
      descripcion: "Módulos cortos de economía y finanzas, escritos por la redacción de SurEconomics. Cada uno empieza con una clase abierta.",
    },
    "quienes-somos": {
      titulo: "Quiénes somos — SurEconomics",
      descripcion: "Quiénes hacen SurEconomics: dirección, redacción y colaboradores, con presencia en Miami, Caracas, Bogotá, Asunción y Buenos Aires.",
    },
    monedas: {
      titulo: "Tipo de cambio y monedas de América Latina — SurEconomics",
      descripcion: "Cotización oficial e historial del dólar frente al bolívar (BCV), peso colombiano, real brasileño, peso argentino y monedas de la región.",
    },
    audiovisual: {
      titulo: "Al punto: entrevistas y videos de economía — SurEconomics",
      descripcion: "Los videos del canal de SurEconomics: entrevistas, análisis y lo que dice la calle sobre la economía de Venezuela y América Latina.",
    },
    resumen: {
      titulo: "Resumen económico diario — SurEconomics",
      descripcion: "Las claves económicas del día en Venezuela y América Latina, con sus fuentes y sus cifras. Preparado con IA en tres ediciones diarias.",
    },
    explorar: {
      titulo: "Archivo de noticias y análisis económico — SurEconomics",
      descripcion: "Busque por tema, por país y por formato entre todas las noticias, los análisis, los editoriales y los informes de SurEconomics.",
    },
    suscribirse: {
      titulo: "Suscripción — SurEconomics",
      descripcion: "Suscripción a SurEconomics: investigaciones, reportes y boletines con lectura ejecutiva para América Latina.",
    },
    consultoria: {
      titulo: "Consultoría e inteligencia económica — SurEconomics",
      descripcion: "Investigación económica, análisis sectorial y acompañamiento institucional para decidir en economía, finanzas y escenarios políticos.",
    },
    anunciate: {
      titulo: "Publicidad y patrocinios — SurEconomics",
      descripcion: "Formatos publicitarios claros, medibles y sin interrumpir la lectura, para llegar a quienes toman decisiones económicas en América Latina.",
    },
    contacto: {
      titulo: "Contacto con la redacción — SurEconomics",
      descripcion: "Escriba a la redacción de SurEconomics: consultas, alianzas, publicidad y proyectos de investigación o asesoría.",
    },
    "clave": {
      titulo: "La Clave: adivina la palabra del día — SurEconomics",
      descripcion: "Una palabra escondida y seis intentos. Elige de qué va (economía, deportes, entretenimiento, Venezuela y más) y adivina la de hoy, la misma para todos.",
    },
    "juegos": {
      titulo: "Juegos — SurEconomics",
      descripcion: "Los juegos de SurEconomics: Vuela, guacamaya, un minuto de vuelo sobre Venezuela, y La Clave, la palabra del día. Un reto nuevo cada día, el mismo para todos.",
    },
    "lvbp": {
      titulo: "LVBP hoy: resultados, tabla y Round Robin — SurEconomics",
      descripcion: "Los juegos de hoy de la LVBP, los marcadores en vivo y las tablas del béisbol venezolano: la ronda regular, el Round Robin y la final.",
    },
    "pausa": {
      titulo: "Un minuto de pausa: Vuela, guacamaya — SurEconomics",
      descripcion: "Un juego de un minuto con siete vuelos sobre Venezuela, de Caracas a Canaima y un jefe que tira piedras. Cada día, el mismo vuelo para todos.",
    },
    "cookies": {
      titulo: "Política de cookies — SurEconomics",
      descripcion: "Qué guarda cada cookie de SurEconomics y de Google Analytics, durante cuánto tiempo y cómo retirar el permiso en un clic.",
    },
    "privacidad": {
      titulo: "Política de privacidad — SurEconomics",
      descripcion: "Qué datos personales guarda SurEconomics, para qué los usa, quién más los recibe y cómo pedir que los borremos.",
    },
    "terminos": {
      titulo: "Términos de uso — SurEconomics",
      descripcion: "Las condiciones para usar SurEconomics: la cuenta, los comentarios, las propuestas, los derechos sobre lo publicado y los límites de la información.",
    },
    "ultima-hora": {
      titulo: "Última hora — SurEconomics",
      descripcion: "Las noticias de América Latina y del mundo, resumidas por SurEconomics con sus fuentes. Se actualiza cada 10 minutos.",
    },
  },
  en: {
    informes: {
      titulo: "Economic Reports & Research — SurEconomics",
      descripcion: "Proprietary sector reports, data and economic research on Venezuela and Latin American markets by SurEconomics and Rendigroup.",
    },
    articulos: {
      titulo: "Economic Analysis & Articles — SurEconomics",
      descripcion: "In-depth analysis and explainers on macroeconomics, inflation, exchange rates, banking and energy in Venezuela and Latin America.",
    },
    "articulos?formato=noticias": {
      titulo: "Latin America & Venezuela Economic News — SurEconomics",
      descripcion: "Verified reporting on Venezuelan and Latin American economics, oil, sanctions, banking and financial markets.",
    },
    "articulos?formato=editorial": {
      titulo: "Editorial — SurEconomics",
      descripcion: "Institutional perspective and editorial commentary from SurEconomics on Venezuela and Latin America.",
    },
    educacion: {
      titulo: "Financial education — SurEconomics",
      descripcion: "Short modules on economics and finance, written by the SurEconomics newsroom. Each one opens with a free lesson.",
    },
    "quienes-somos": {
      titulo: "About us — SurEconomics",
      descripcion: "Who makes SurEconomics: leadership, newsroom and contributors, based in Miami, Caracas, Bogotá, Asunción and Buenos Aires.",
    },
    monedas: {
      titulo: "Latin American Currencies & Exchange Rates — SurEconomics",
      descripcion: "Official central bank exchange rates and history for the Venezuelan bolívar (BCV) and major Latin American currencies.",
    },
    audiovisual: {
      titulo: "Al punto: interviews and videos on the economy — SurEconomics",
      descripcion: "Videos from the SurEconomics channel: interviews, analysis and the word on the street about the economies of Latin America.",
    },
    resumen: {
      titulo: "Daily economic briefing — SurEconomics",
      descripcion: "The day's key economic stories in Venezuela and Latin America, with sources and figures. Prepared with AI, three editions a day.",
    },
    explorar: {
      titulo: "Archive of economic news and analysis — SurEconomics",
      descripcion: "Search every news story, analysis, editorial and report published by SurEconomics, by topic, country and format.",
    },
    "entorno": {
      titulo: "Entorno en Viñetas — SurEconomics",
      descripcion: "SurEconomics' weekly newsletter: the week's economic landscape, told in vignettes. Free, every Monday.",
    },
    "suscribirse": {
      titulo: "Subscription — SurEconomics",
      descripcion: "Subscribe to SurEconomics: research, reports and newsletters with an executive read on Latin America.",
    },
    "consultoria": {
      titulo: "Advisory — SurEconomics",
      descripcion: "Research and institutional support for decisions in economics, finance and political scenarios.",
    },
    "anunciate": {
      titulo: "Advertise here — SurEconomics",
      descripcion: "SurEconomics ad formats: clear, measurable and non-intrusive. Eight ways to reach the people making economic decisions in Latin America.",
    },
    "contacto": {
      titulo: "Contact — SurEconomics",
      descripcion: "Write to the SurEconomics newsroom: inquiries, partnerships, advertising and research or advisory projects.",
    },
    "clave": {
      titulo: "La Clave: guess the word of the day — SurEconomics",
      descripcion: "A hidden word and six tries. Pick a topic (economy, sports, entertainment, Venezuela and more) and guess today's word, the same for everyone.",
    },
    "juegos": {
      titulo: "Games — SurEconomics",
      descripcion: "The SurEconomics games: Fly, macaw, a one-minute flight over Venezuela, and La Clave, the word of the day. A new challenge every day, the same for everyone.",
    },
    "lvbp": {
      titulo: "LVBP today: results, standings and Round Robin — SurEconomics",
      descripcion: "Today's LVBP games, live scores and the standings of Venezuelan baseball: the regular season, the Round Robin and the final.",
    },
    "pausa": {
      titulo: "A one-minute break: Fly, macaw — SurEconomics",
      descripcion: "A one-minute game with seven flights over Venezuela, from Caracas to Canaima, and a boss who throws stones. Every day, the same flight for everyone.",
    },
    "cookies": {
      titulo: "Cookie policy — SurEconomics",
      descripcion: "What each SurEconomics and Google Analytics cookie stores, for how long, and how to withdraw your permission in one click.",
    },
    "privacidad": {
      titulo: "Privacy policy — SurEconomics",
      descripcion: "What personal data SurEconomics keeps, what it is used for, who else receives it and how to ask us to delete it.",
    },
    "terminos": {
      titulo: "Terms of use — SurEconomics",
      descripcion: "The conditions for using SurEconomics: accounts, comments, proposals, rights over what we publish and the limits of the information.",
    },
    "ultima-hora": {
      titulo: "Latest news — SurEconomics",
      descripcion: "News from Latin America and the world, summarized by SurEconomics with its sources. Updated every 10 minutes.",
    },
  },
};

/** El equipo por bloques, en HTML sencillo. React lo reemplaza al montar por el árbol. */
export const equipoEnHtml = (personas, idioma) => {
  const rotulos = ROTULOS_DEL_EQUIPO[idioma];
  const prefijo = idioma === "en" ? "/en" : "";
  const bloques = Object.entries(BLOQUES).map(([bloque, clave]) => {
    const filas = personasDelBloque(personas, bloque).map((p) => {
      const nombre = escapar(p.nombre);
      const quien = p.con_pagina ? `<a href="${prefijo}${rutaDeAutor(p)}">${nombre}</a>` : nombre;
      // Lo mismo que se ve en el árbol: solo un colaborador lleva algo más que su nombre.
      const linea = bloque === "colaboradores" ? lineaDe(p, idioma) : "";
      return `<li>${quien}${linea ? `. ${escapar(linea)}` : ""}</li>`;
    });
    return filas.length ? `<h2>${rotulos[clave]}</h2><ul>${filas.join("")}</ul>` : "";
  });
  return `<main class="se-blog se-about se-previa"><div class="se-container"><h1>${rotulos.titulo}</h1>${bloques.join("")}</div></main>`;
};

/** El medio y su gente, para Google: `AboutPage` con cada persona una sola vez. */
export const fichaDelEquipo = (personas, { url, titulo, idioma }) => ({
  "@context": "https://schema.org",
  "@type": "AboutPage",
  "@id": `${url}#pagina`,
  url,
  name: titulo,
  inLanguage: idioma,
  isPartOf: { "@id": `${SITIO}/#sitio` },
  mainEntity: {
    "@type": "NewsMediaOrganization",
    "@id": `${SITIO}/#medio`,
    name: "SurEconomics",
    url: SITIO,
    employee: personas
      .filter((p) => !p.organizacion && Object.keys(p.grupos ?? {}).length)
      .map((p) =>
        p.con_pagina
          ? personaDe(p, idioma)
          : {
              "@type": "Person",
              name: p.nombre,
              ...(cargoDe(p, idioma) ? { jobTitle: cargoDe(p, idioma) } : {}),
              ...(p.linkedin ? { sameAs: [p.linkedin] } : {}),
            }
      ),
  },
});

/**
 * La página entera a partir del shell. `ruta` sin barras (`informes`); `consulta`, la del
 * lector (`?formato=noticias&utm_source=x`); `seccion`, lo que lleva dentro (`leerSeccion`).
 * Separada del `handler` para las pruebas.
 */
export const armarPagina = (shell, { ruta, consulta = "", idioma = "en", personas = null, seccion = null }) => {
  const canonica = consultaCanonica(consulta, `/${ruta}`);
  const enEspanol = `${SITIO}/${ruta}${canonica}`;
  const enIngles = `${SITIO}/en/${ruta}${canonica}`;
  const filtro = esPaginaDeFiltro(`/${ruta}`, consulta);
  const fuera = SIN_INDICE.has(ruta) || (LEGALES.has(ruta) && !LEGAL_EN_VIGOR);
  const noExiste = Boolean(seccion?.noExiste);
  const url = idioma === "en" ? enIngles : enEspanol;
  // Las páginas de un listado, con el título de la primera: Google no pide uno distinto.
  const clave = `${ruta}${consultaCanonica(consulta)}`;
  const propio = META_POR_RUTA[idioma]?.[clave] ?? META_POR_RUTA[idioma]?.[ruta] ?? TEXTOS[idioma];
  return inyectar(shell, {
    titulo: propio.titulo,
    descripcion: propio.descripcion,
    imagen: IMAGEN_DE_MARCA,
    url,
    tipo: "website",
    idioma,
    locale: idioma === "en" ? "en_US" : "es_LA",
    alternativas: filtro || fuera || noExiste ? null : { es: enEspanol, en: enIngles },
    noindex: filtro || fuera || noExiste,
    sinCanonica: filtro || noExiste,
    ...(seccion?.html ? { html: seccion.html, cabecera: seccion.cabecera, ficha: seccion.ficha?.(url) } : {}),
    ...(personas?.length
      ? {
          html: equipoEnHtml(personas, idioma),
          cabecera: equipoEnScript(personas),
          ficha: fichaDelEquipo(personas, { url, titulo: propio.titulo, idioma }),
        }
      : {}),
  });
};

/**
 * Cuánto la guarda el borde. Las de texto solo cambian al desplegar (o con la consulta, que
 * es parte de la clave): una hora. «Quiénes somos», cuando alguien corrige una ficha. Las que
 * llevan datos, unos minutos, y hasta una hora sirviendo la anterior mientras se renueva;
 * el resumen, menos, porque una edición se puede retirar (como en `api/pieza.js`). Y lo que
 * salió sin sus datos, medio minuto, para que la próxima pruebe otra vez.
 */
const cacheDe = ({ ruta, personas, seccion }) => {
  const falto = ruta === "quienes-somos" ? !personas : llevaDatos(ruta) && !seccion;
  if (falto) return "public, s-maxage=30";
  if (seccion?.noExiste) return "public, s-maxage=60";
  if (ruta === "resumen") return "public, s-maxage=120, stale-while-revalidate=300";
  if (llevaDatos(ruta)) return "public, s-maxage=300, stale-while-revalidate=3600";
  return `public, s-maxage=${ruta === "quienes-somos" ? 300 : 3600}, stale-while-revalidate=86400`;
};

export default async function handler(req, res) {
  const query = req.query ?? {};
  const idioma = query.lang === "en" ? "en" : "es";
  const ruta = typeof query.ruta === "string" ? query.ruta : "";
  if (!PAGINAS.has(ruta)) {
    // Alguien llamando a `/api/pagina` a mano con otra cosa: no es una página del sitio.
    await noEncontrada({ query: idioma === "en" ? { lang: "en" } : {} }, res);
    return;
  }
  const consulta = consultaDelLector(query, PARAMETROS_INTERNOS);
  const rutaPropia = `${idioma === "en" ? "/en" : ""}/${ruta}`;

  const conEquipo = ruta === "quienes-somos";
  const [{ shell, fuente }, personas, seccion] = await Promise.all([
    leerShell(),
    conEquipo ? leerEquipo().catch(() => null) : null,
    leerSeccion({ ruta, consulta, idioma }),
  ]);
  res.setHeader("X-Shell", fuente);
  if (!esNuestroShell(shell)) {
    // Sin la aplicación no hay nada que servir con honradez: al archivo estático, que
    // `vercel.json` deja pasar con `?_s=1`. Guardado muy poco por si pasa.
    res.setHeader("X-Pieza-Meta", "pagina-shell-no-reconocido");
    res.setHeader("Cache-Control", "public, s-maxage=10");
    res.redirect(307, `${rutaPropia}${consulta ? `${consulta}&` : "?"}${SIN_META}=1`);
    return;
  }

  res.setHeader("Content-Type", "text/html; charset=utf-8");
  res.setHeader("Cache-Control", cacheDe({ ruta, personas, seccion }));
  res.setHeader("X-Pieza-Meta", seccion?.noExiste ? "pagina-inexistente" : llevaDatos(ruta) && !seccion ? "pagina-sin-datos" : "pagina");
  res.status(seccion?.noExiste ? 404 : 200).send(armarPagina(shell, { ruta, consulta, idioma, personas, seccion }));
}
