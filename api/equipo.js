/**
 * La página de quien firma (`/equipo/pablo-quintero`), entera en el HTML: quién es, su cargo,
 * su LinkedIn, sus piezas y la ficha `ProfilePage` que Google usa para saber quién escribe
 * (playbook 2027, láminas 14 y 17). React la reemplaza al montar (`src/pages/Autor.jsx`).
 *
 * Los datos de la persona viven en `src/config/autores.js`; las piezas, en la API. Si la API
 * falla, la página sale igual, sin la lista y guardada poco. Un nombre que no existe es la 404
 * del sitio. En inglés va con `noindex`: los titulares de la lista están en español.
 */
import { autorPorSlug, firmasDe, metaDeAutor, rutaDeAutor } from "../src/config/autores.js";
import {
  API,
  IMAGEN_DE_MARCA,
  LIMITE_MS,
  SECCION_DE_FORMATO,
  SIN_META,
  SITIO,
  conDeadline,
  consultaDelLector,
  escapar,
  esNuestroShell,
  fechaLarga,
  inyectar,
  leerShell,
} from "./_comun.js";
import noEncontrada from "./no-encontrada.js";

export const CUANTAS = 30;

const TEXTOS = {
  es: { inicio: "Inicio", equipo: "Quiénes somos", piezas: "Lo que ha publicado", perfil: "Perfil en LinkedIn" },
  en: { inicio: "Home", equipo: "About us", piezas: "Published work", perfil: "LinkedIn profile" },
};

const urlDePieza = (p) => `${SITIO}/${SECCION_DE_FORMATO[p.format]}/${p.slug}`;

const leerPiezas = async (autor) => {
  const respuesta = await conDeadline(
    `${API}/posts?firma=${encodeURIComponent(firmasDe(autor))}&page=1&limit=${CUANTAS}`,
    LIMITE_MS
  );
  if (!respuesta.ok) throw new Error(`api-${respuesta.status}`);
  const filas = (await respuesta.json())?.data;
  return Array.isArray(filas) ? filas.filter((p) => p?.slug && SECCION_DE_FORMATO[p.format]) : [];
};

/** La persona (o la redacción) como la entiende Google. La usa también la ficha de cada pieza. */
export const personaDe = (autor, lang = "es") => {
  const url = `${SITIO}${rutaDeAutor(autor)}`;
  if (autor.organizacion) return { "@type": "Organization", "@id": `${SITIO}/#medio`, name: "SurEconomics", url: SITIO };
  return {
    "@type": "Person",
    "@id": `${url}#persona`,
    name: autor.nombre,
    url,
    jobTitle: autor.cargo[lang],
    description: autor.bio?.[lang] ?? autor.linea[lang],
    worksFor: { "@id": `${SITIO}/#medio` },
    ...(autor.linkedin ? { sameAs: [autor.linkedin] } : {}),
  };
};

export const fichaDeAutor = (autor, piezas, lang = "es") => {
  const url = `${SITIO}${lang === "en" ? "/en" : ""}${rutaDeAutor(autor)}`;
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": autor.organizacion ? "CollectionPage" : "ProfilePage",
        "@id": `${url}#pagina`,
        url,
        name: metaDeAutor(autor, lang).titulo,
        inLanguage: lang,
        isPartOf: { "@id": `${SITIO}/#sitio` },
        [autor.organizacion ? "about" : "mainEntity"]: personaDe(autor, lang),
        ...(piezas.length
          ? { hasPart: piezas.slice(0, 10).map((p) => ({ "@type": "Article", headline: String(p.title).slice(0, 110), url: urlDePieza(p), datePublished: p.published_at })) }
          : {}),
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          ["SurEconomics", `${SITIO}/`],
          [TEXTOS[lang].equipo, `${SITIO}/quienes-somos`],
          [autor.nombre, url],
        ].map(([name, item], i) => ({ "@type": "ListItem", position: i + 1, name, item })),
      },
    ],
  };
};

export const autorEnHtml = (autor, piezas, lang = "es") => {
  const t = TEXTOS[lang];
  const prefijo = lang === "en" ? "/en" : "";
  const lista = piezas
    .map(
      (p) =>
        `<li class="se-newslist__row"><a class="se-newslist__title" href="${escapar(urlDePieza(p).slice(SITIO.length))}">${escapar(p.title)}</a>` +
        (p.published_at ? `<span class="se-newslist__meta"><time datetime="${escapar(p.published_at)}">${escapar(fechaLarga(p.published_at, lang))}</time></span>` : "") +
        `</li>`
    )
    .join("");
  return (
    `<main class="se-blog se-autor se-previa"><div class="se-container">` +
    `<nav class="se-autor__migas"><a href="${prefijo || "/"}">${t.inicio}</a> · <a href="${prefijo}/quienes-somos">${t.equipo}</a></nav>` +
    `<header class="se-autor__cabeza"><div><h1 class="se-autor__nombre">${escapar(autor.nombre)}</h1>` +
    `<p class="se-autor__cargo">${escapar(autor.cargo[lang])}</p>` +
    `<p class="se-autor__bio">${escapar(autor.bio?.[lang] ?? autor.linea[lang])}</p>` +
    (autor.linkedin ? `<p><a class="se-autor__perfil" href="${escapar(autor.linkedin)}" rel="noopener noreferrer me">${t.perfil}</a></p>` : "") +
    `</div></header>` +
    (lista ? `<section><h2 class="se-autor__titulo">${t.piezas}</h2><ul class="se-newslist">${lista}</ul></section>` : "") +
    `</div></main>`
  );
};

export const armarAutor = (shell, { autor, piezas = null, lang = "es" }) => {
  const meta = metaDeAutor(autor, lang);
  return inyectar(shell, {
    titulo: meta.titulo,
    descripcion: meta.descripcion,
    imagen: IMAGEN_DE_MARCA,
    url: `${SITIO}${lang === "en" ? "/en" : ""}${rutaDeAutor(autor)}`,
    tipo: autor.organizacion ? "website" : "profile",
    idioma: lang,
    locale: lang === "en" ? "en_US" : "es_LA",
    noindex: lang === "en",
    ficha: fichaDeAutor(autor, piezas ?? [], lang),
    html: autorEnHtml(autor, piezas ?? [], lang),
  });
};

export default async function handler(req, res) {
  const query = req.query ?? {};
  const lang = query.lang === "en" ? "en" : "es";
  const autor = autorPorSlug(typeof query.slug === "string" ? query.slug : "");
  if (!autor) {
    await noEncontrada({ query: lang === "en" ? { lang } : {} }, res);
    return;
  }
  const [{ shell, fuente }, piezas] = await Promise.all([leerShell(), leerPiezas(autor).catch(() => null)]);
  res.setHeader("X-Shell", fuente);
  if (!esNuestroShell(shell)) {
    const consulta = consultaDelLector(query, ["slug", "lang"]);
    res.setHeader("Cache-Control", "public, s-maxage=10");
    res.redirect(307, `${lang === "en" ? "/en" : ""}${rutaDeAutor(autor)}${consulta ? `${consulta}&` : "?"}${SIN_META}=1`);
    return;
  }
  res.setHeader("Content-Type", "text/html; charset=utf-8");
  res.setHeader("X-Pieza-Meta", piezas ? "autor" : "autor-sin-piezas");
  res.setHeader("Cache-Control", piezas ? "public, s-maxage=1800, stale-while-revalidate=86400" : "public, s-maxage=30");
  res.status(200).send(armarAutor(shell, { autor, piezas, lang }));
}
