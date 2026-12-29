/**
 * La página de quien firma (`/equipo/pablo-quintero`), entera en el HTML: quién es, su cargo,
 * su LinkedIn, sus piezas y la ficha `ProfilePage` que Google usa para saber quién escribe
 * (playbook 2027, láminas 14 y 17). React la reemplaza al montar (`src/pages/Autor.jsx`).
 *
 * La ficha se escribe en el panel y sale de la API, como las piezas. Sin las piezas, la página
 * sale igual y guardada poco; sin la ficha, sale la aplicación sola, que la vuelve a pedir. Un
 * nombre que no existe, o que todavía no tiene biografía ni piezas, es la 404 del sitio. En
 * inglés va con `noindex`: los titulares de la lista están en español.
 */
import { LA_CASA, cargoDe, datosDeAutor, metaDeAutor, presentacionDe, rutaDeAutor } from "../src/lib/autores.js";
import { enlaceWeb } from "../src/lib/enlaces.js";
import { fotoDePortada, fotoDeRetrato, posicionDeFoco } from "../src/lib/fotoDePieza.js";
import {
  API,
  IMAGEN_DE_MARCA,
  LIMITE_MS,
  SECCION_DE_FORMATO,
  SIN_META,
  SITIO,
  conDeadline,
  consultaDelLector,
  equipoEnScript,
  escapar,
  esNuestroShell,
  fechaLarga,
  inyectar,
  jsonEnScript,
  leerEquipo,
  leerShell,
  textoLlano,
} from "./_comun.js";
import noEncontrada from "./no-encontrada.js";

export const CUANTAS = 30;

/** Los de la página (`paginas.autor` en `src/i18n`); una prueba comprueba que dicen lo mismo. */
export const TEXTOS = {
  es: {
    inicio: "Inicio",
    equipo: "Quiénes somos",
    piezas: "Lo que ha publicado",
    datos: { enSur: "En SurEconomics", formacion: "Formación", escribeSobre: "Escribe sobre", publicaDesde: "Publica desde", perfil: "Perfil", contacto: "Contacto" },
  },
  en: {
    inicio: "Home",
    equipo: "About us",
    piezas: "Published work",
    datos: { enSur: "At SurEconomics", formacion: "Background", escribeSobre: "Writes about", publicaDesde: "Publishing since", perfil: "Profile", contacto: "Contact" },
  },
};

/** Los rótulos de «Quiénes somos», como en `src/i18n/…/paginas.json` (la prueba los compara). */
export const ROTULOS_DEL_EQUIPO = {
  es: {
    titulo: "Quiénes somos",
    junta: "Junta Directiva",
    directorGeneral: "Director General",
    editorEnJefe: "Editor en Jefe",
    comiteEditorial: "Comité Editorial",
    equipo: "Equipo",
    colaboradores: "Colaboradores",
  },
  en: {
    titulo: "About us",
    junta: "Board of Directors",
    directorGeneral: "General Director",
    editorEnJefe: "Editor-in-Chief",
    comiteEditorial: "Editorial Committee",
    equipo: "Team",
    colaboradores: "Contributors",
  },
};

/** El buzón del sitio (`CONTACT.primaryEmail`): el correo de cada uno no se publica. */
export const CORREO = "info@sureconomics.com";

/**
 * Las medidas de la cabeza y de la lista (`src/styles/autor.css`), adelantadas: esa hoja llega
 * con la aplicación, y sin ellas la página se pintaba en una columna y luego saltaba.
 */
const MEDIDAS =
  "<style>.se-autor{padding-block:clamp(1.25rem,1rem + 1vw,2rem) 4rem}.se-autor__migas{margin:0 0 .75rem;font-size:.8125rem}.se-autor__migas a{display:inline-block;padding-block:.375rem}" +
  ".se-autor__cabeza{display:grid;gap:1.5rem clamp(2rem,4vw,4rem);align-items:start;padding-block:1.5rem clamp(2.5rem,5vw,4rem);border-top:2px solid}" +
  ".se-autor__nombre{margin:0;font:600 clamp(2.5rem,1.7rem + 3.2vw,4.5rem)/1 var(--titular);letter-spacing:-.02em;text-wrap:balance}.se-autor__cargo{margin:.75rem 0 0;font:italic 1.25rem var(--titular)}.se-autor__bio{max-width:58ch;margin:1.25rem 0 0;font-size:1.125rem;line-height:1.6}" +
  ".se-autor__foto{order:-1;width:144px;height:180px;object-fit:cover;object-position:center 20%}.se-autor__datos{margin:0;font-size:.9375rem;line-height:1.45}.se-autor__datos>div{display:grid;grid-template-columns:7.5rem minmax(0,1fr);gap:0 1rem;padding-block:.625rem}.se-autor__datos dd{grid-column:2;margin:0}" +
  ".se-obra__rotulo{margin:0;padding-block:.75rem .5rem;border-top:2px solid;font:600 clamp(1.625rem,1.25rem + 1.1vw,2.25rem)/1.1 var(--titular)}.se-obra__lista{margin:0;padding:0;list-style:none}.se-obra__fila{display:grid;gap:.375rem 2rem;padding-block:1rem}.se-obra__meta,.se-obra__titular{margin:0}.se-obra__meta{font-size:.8125rem}.se-obra__titular{font:600 1.125rem/1.3 var(--titular)}.se-obra__foto{order:-1;width:100%;height:auto;aspect-ratio:3/2;object-fit:cover}" +
  "@media (min-width:760px){.se-autor__cabeza{grid-template-columns:minmax(0,1fr) auto}.se-autor__foto{order:0;width:240px;height:300px}.se-autor__datos{grid-column:1/-1}.se-obra__fila{grid-template-columns:7.5rem minmax(0,1fr) 9rem}.se-obra__fila--principal{grid-template-columns:7.5rem minmax(0,1fr) minmax(0,26rem)}.se-obra__foto{order:0}}" +
  "@media (min-width:1120px){.se-autor__cabeza{grid-template-columns:minmax(0,1fr) auto 19rem}.se-autor__datos{grid-column:3}}</style>";

const urlDePieza = (p) => `${SITIO}/${SECCION_DE_FORMATO[p.format]}/${p.slug}`;

const leerPiezas = async (autor) => {
  const respuesta = await conDeadline(
    `${API}/posts?autor=${encodeURIComponent(autor.slug)}&page=1&limit=${CUANTAS}`,
    LIMITE_MS
  );
  if (!respuesta.ok) throw new Error(`api-${respuesta.status}`);
  const filas = (await respuesta.json())?.data;
  return Array.isArray(filas) ? filas.filter((p) => p?.slug && SECCION_DE_FORMATO[p.format]) : [];
};

/**
 * Quien firma, como lo entiende Google. La usa también la ficha de cada pieza. La casa es el
 * propio medio; un equipo con ficha, una organización; quien no tiene ficha, su nombre y ya.
 */
export const personaDe = (autor, lang = "es") => {
  if (!autor.slug) return { "@type": "Person", name: autor.nombre };
  if (autor.slug === LA_CASA) return { "@type": "Organization", "@id": `${SITIO}/#medio`, name: "SurEconomics", url: SITIO };
  const url = `${SITIO}${rutaDeAutor(autor)}`;
  const foto = enlaceWeb(autor.foto);
  return {
    "@type": autor.organizacion ? "Organization" : "Person",
    "@id": `${url}#${autor.organizacion ? "equipo" : "persona"}`,
    name: autor.nombre,
    url,
    ...(cargoDe(autor, lang) && !autor.organizacion ? { jobTitle: cargoDe(autor, lang) } : {}),
    ...(presentacionDe(autor, lang) ? { description: presentacionDe(autor, lang) } : {}),
    // De qué escribe: los temas de lo que ha publicado (solo los trae la lista del equipo).
    ...(autor.temas?.length ? { knowsAbout: autor.temas.map((t) => (lang === "en" && t.name_en) || t.name) } : {}),
    ...(foto ? { image: foto } : {}),
    [autor.organizacion ? "parentOrganization" : "worksFor"]: { "@id": `${SITIO}/#medio` },
    ...(autor.linkedin ? { sameAs: [autor.linkedin] } : {}),
  };
};

/** La cara de una ficha en el HTML, con las clases y las tallas de la página (`RetratoDeAutor`). */
export const retratoEnHtml = (autor, clase, ancho, alto = ancho) => {
  const url = enlaceWeb(autor.foto);
  if (!url) return "";
  const { src, srcSet, sizes } = fotoDeRetrato(url, autor.foto_ancho, alto);
  return (
    `<img class="se-cara ${clase}" src="${escapar(src)}"${srcSet ? ` srcset="${escapar(srcSet)}" sizes="${sizes}"` : ""}` +
    ` alt="" width="${ancho}" height="${alto}" />`
  );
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

const parteEnHtml = ({ texto, ruta, url }, prefijo) => {
  if (ruta) return `<a href="${escapar(prefijo + ruta)}">${escapar(texto)}</a>`;
  return url ? `<a href="${escapar(url)}"${url.startsWith("http") ? ' rel="noopener noreferrer me"' : ""}>${escapar(texto)}</a>` : escapar(texto);
};

/** Una pieza de su lista; la primera, con su resumen y su foto (`ObraDeAutor`). */
const filaEnHtml = (p, i, lang) => {
  const lugar = p.places?.[0];
  const url = i ? null : enlaceWeb(p.image_asset?.url) || enlaceWeb(p.featured_image_url);
  const foto = url ? fotoDePortada(url, p.image_asset?.width ?? null, p.image_asset?.height ?? null) : null;
  const foco = foto ? posicionDeFoco(p.imagen_foco) : undefined;
  const resumen = i ? "" : textoLlano(p.excerpt, 600);
  return (
    `<li class="se-obra__fila${i ? "" : " se-obra__fila--principal"}"><p class="se-obra__meta">` +
    (p.published_at ? `<time datetime="${escapar(p.published_at)}">${escapar(fechaLarga(p.published_at, lang))}</time>` : "") +
    (lugar?.name ? ` <span>${escapar((lang === "en" && lugar.name_en) || lugar.name)}</span>` : "") +
    `</p><div class="se-obra__texto"><h3 class="se-obra__titular"><a href="${escapar(urlDePieza(p).slice(SITIO.length))}">${escapar(p.title)}</a></h3>` +
    (resumen ? `<p class="se-obra__resumen">${escapar(resumen)}</p>` : "") +
    `</div>` +
    (foto
      ? `<img class="se-obra__foto" src="${escapar(foto.src)}"${foto.srcSet ? ` srcset="${escapar(foto.srcSet)}"` : ""} sizes="${escapar(foto.sizes)}"` +
        `${foto.width ? ` width="${foto.width}" height="${foto.height}"` : ""}${foco ? ` style="object-position:${escapar(foco)}"` : ""} alt="" />`
      : "") +
    `</li>`
  );
};

export const autorEnHtml = (autor, piezas, lang = "es") => {
  const t = TEXTOS[lang];
  const prefijo = lang === "en" ? "/en" : "";
  const cargo = cargoDe(autor, lang);
  const presentacion = presentacionDe(autor, lang);
  const datos = datosDeAutor(autor, { lang, textos: t.datos, secciones: ROTULOS_DEL_EQUIPO[lang], correo: CORREO });
  return (
    `${MEDIDAS}<main class="se-blog se-autor se-previa"><div class="se-container">` +
    `<nav class="se-autor__migas"><a href="${prefijo || "/"}">${t.inicio}</a> › <a href="${prefijo}/quienes-somos">${t.equipo}</a></nav>` +
    `<header class="se-autor__cabeza"><div class="se-autor__quien"><h1 class="se-autor__nombre">${escapar(autor.nombre)}</h1>` +
    (cargo ? `<p class="se-autor__cargo">${escapar(cargo)}</p>` : "") +
    (presentacion ? `<p class="se-autor__bio">${escapar(presentacion)}</p>` : "") +
    `</div>${retratoEnHtml(autor, "se-autor__foto", 240, 300)}<dl class="se-autor__datos">` +
    datos
      .map(({ rotulo, partes }) => `<div><dt>${rotulo}</dt>${partes.map((p) => `<dd>${parteEnHtml(p, prefijo)}</dd>`).join("")}</div>`)
      .join("") +
    `</dl></header>` +
    (piezas.length
      ? `<section class="se-obra"><h2 class="se-obra__rotulo">${t.piezas}</h2><ul class="se-obra__lista">${piezas.map((p, i) => filaEnHtml(p, i, lang)).join("")}</ul></section>`
      : "") +
    `</div></main>`
  );
};

/** Lo que la lista de su página necesita de cada pieza, para que React no la pida otra vez. */
const piezasEnScript = (autor, piezas) =>
  `<script type="application/json" id="se-piezas-de-autor">${jsonEnScript({
    autor: autor.slug,
    filas: piezas.map((p, i) => ({
      slug: p.slug,
      format: p.format,
      title: p.title,
      title_en: p.title_en,
      en_ingles: p.en_ingles,
      published_at: p.published_at,
      places: p.places,
      // La primera va con su resumen y su foto.
      ...(i ? {} : { excerpt: p.excerpt, excerpt_en: p.excerpt_en, image_asset: p.image_asset, featured_image_url: p.featured_image_url, imagen_foco: p.imagen_foco }),
    })),
  })}</script>`;

export const armarAutor = (shell, { autor, equipo = [autor], piezas = null, lang = "es" }) => {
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
    cabecera: equipoEnScript(equipo) + (piezas ? piezasEnScript(autor, piezas) : ""),
  });
};

export default async function handler(req, res) {
  const query = req.query ?? {};
  const lang = query.lang === "en" ? "en" : "es";
  const slug = typeof query.slug === "string" ? query.slug : "";
  const [{ shell, fuente }, equipo] = await Promise.all([leerShell(), leerEquipo().catch(() => null)]);
  const autor = equipo?.find((p) => p.slug === slug && p.con_pagina) ?? null;
  if (equipo && !autor) {
    await noEncontrada({ query: lang === "en" ? { lang } : {} }, res);
    return;
  }
  res.setHeader("X-Shell", fuente);
  if (!autor || !esNuestroShell(shell)) {
    // Sin la ficha o sin la aplicación no hay página que armar: al archivo estático, y React la pide.
    const consulta = consultaDelLector(query, ["slug", "lang"]);
    res.setHeader("Cache-Control", "public, s-maxage=10");
    res.redirect(307, `${lang === "en" ? "/en" : ""}${rutaDeAutor({ slug: encodeURIComponent(slug) })}${consulta ? `${consulta}&` : "?"}${SIN_META}=1`);
    return;
  }
  const piezas = await leerPiezas(autor).catch(() => null);
  res.setHeader("Content-Type", "text/html; charset=utf-8");
  res.setHeader("X-Pieza-Meta", piezas ? "autor" : "autor-sin-piezas");
  res.setHeader("Cache-Control", piezas ? "public, s-maxage=300, stale-while-revalidate=86400" : "public, s-maxage=30");
  res.status(200).send(armarAutor(shell, { autor, equipo, piezas, lang }));
}
