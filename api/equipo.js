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
import { LA_CASA, cargoDe, datosDeAutor, esDelEquipo, metaDeAutor, presentacionDe, rotulosDe, rutaDeAutor } from "../src/lib/autores.js";
import { enlaceWeb } from "../src/lib/enlaces.js";
import { fotoDeObra, fotoDeRetrato, posicionDeFoco } from "../src/lib/fotoDePieza.js";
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
    datos: { formacion: "Formación", escribeSobre: "Escribe sobre", publicaDesde: "Publica desde", perfil: "Perfil", contacto: "Contacto" },
  },
  en: {
    inicio: "Home",
    equipo: "About us",
    piezas: "Published work",
    datos: { formacion: "Background", escribeSobre: "Writes about", publicaDesde: "Publishing since", perfil: "Profile", contacto: "Contact" },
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
  "<style>.se-autor{padding-block:clamp(1.25rem,1rem + 1vw,2rem) 4rem}.se-autor__migas{margin:0;font-size:.8125rem}.se-autor__migas a{display:inline-block;padding-block:.375rem}" +
  ".se-autor__cabeza{display:grid;gap:1.25rem clamp(1.5rem,3.5vw,3.5rem);align-items:start;padding-block:1.5rem clamp(2.5rem,5vw,4rem)}" +
  ".se-autor__nombre{margin:0;font:600 clamp(2.25rem,1.6rem + 2.8vw,4rem)/1 var(--titular);letter-spacing:-.02em;text-wrap:balance}.se-autor__cargos{display:flex;flex-wrap:wrap;gap:.5rem;margin:1.125rem 0 0;padding:0;list-style:none}.se-autor__cargos li{padding:5px 13px 6px;border:1px solid;font:600 .9375rem/1.2 var(--titular);font-variant:small-caps;letter-spacing:.05em}.se-autor__bio{max-width:58ch;margin:1.25rem 0 0;font-size:1.0625rem;line-height:1.6}" +
  ".se-autor__foto{width:128px;height:128px;border:2px solid;border-radius:50%;object-fit:cover;object-position:center 20%}.se-autor__datos{align-self:center;margin:0;font-size:.9375rem;line-height:1.45}.se-autor__datos>div{display:grid;grid-template-columns:7.5rem minmax(0,1fr);gap:0 1rem;padding-block:.625rem;border-top:1px solid transparent}.se-autor__datos dd{grid-column:2;margin:0}" +
  ".se-obra__rotulo{margin:0;padding-block:.75rem 1.25rem;border-top:2px solid;font:600 clamp(1.625rem,1.25rem + 1.1vw,2.25rem)/1.1 var(--titular)}.se-obra__lista{display:grid;gap:1.25rem 2rem;margin:0;padding:0;list-style:none}.se-obra__fila{display:grid;grid-template-columns:minmax(0,1fr) 112px;gap:.75rem 1rem;align-content:start;padding-top:1.25rem;border-top:1px solid transparent}.se-obra__fila--principal{grid-template-columns:minmax(0,1fr);padding-top:0;border-top:0}" +
  ".se-obra__titular{margin:0;font:600 1.125rem/1.25 var(--titular)}.se-obra__fila--principal .se-obra__titular{font-size:clamp(1.625rem,1.2rem + 1.5vw,2.5rem);line-height:1.1}.se-obra__resumen{margin:.75rem 0 0;font-size:1.0625rem;line-height:1.5}.se-obra__meta{margin:.5rem 0 0;font-size:.8125rem;line-height:1.5}.se-obra__foto{width:100%;height:auto;aspect-ratio:3/2;object-fit:cover}.se-obra__fila--principal .se-obra__foto{order:-1;aspect-ratio:16/9}" +
  "@media (min-width:640px){.se-obra__lista{grid-template-columns:repeat(2,minmax(0,1fr));gap:2.25rem 2rem}.se-obra__fila{grid-template-columns:minmax(0,1fr)}.se-obra__foto{order:-1;aspect-ratio:16/9}.se-obra__fila--principal{grid-column:1/-1}}" +
  "@media (min-width:760px){.se-autor__cabeza{grid-template-columns:auto minmax(0,1fr)}.se-autor__quien{align-self:center}.se-autor__foto{width:208px;height:208px}.se-autor__datos{grid-column:1/-1}}" +
  "@media (min-width:900px){.se-obra__fila--principal:has(.se-obra__foto){grid-template-columns:minmax(0,7fr) minmax(0,5fr);gap:0 2.5rem;align-items:center}}" +
  "@media (min-width:1120px){.se-autor__cabeza{grid-template-columns:auto minmax(0,1fr) 19rem;padding-top:2.5rem}.se-autor__datos{grid-column:3}.se-obra__lista{grid-template-columns:repeat(3,minmax(0,1fr))}}</style>";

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

/** La firma de los informes («Equipo de Investigación Rendigroup Advisors»): una empresa. */
const ES_RENDIGROUP = /rendi\s?group/i;

/**
 * Quien firma, como lo entiende Google. La usa también la ficha de cada pieza. La casa es el
 * propio medio; un equipo con ficha, una organización; quien no tiene ficha, su nombre y ya
 * (una persona, salvo la empresa que firma los informes).
 */
export const personaDe = (autor, lang = "es") => {
  if (!autor.slug) {
    return ES_RENDIGROUP.test(autor.nombre)
      ? { "@type": "Organization", name: autor.nombre, url: "https://rendigroup.com" }
      : { "@type": "Person", name: autor.nombre };
  }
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
          ...(esDelEquipo(autor) ? [[TEXTOS[lang].equipo, `${SITIO}/quienes-somos`]] : []),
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

/** Una pieza de su lista, con su foto; la primera, también con su resumen (`ObraDeAutor`). */
const filaEnHtml = (p, i, lang) => {
  const lugar = p.places?.[0];
  const url = enlaceWeb(p.image_asset?.url) || enlaceWeb(p.featured_image_url);
  const foto = url ? fotoDeObra(url, p.image_asset?.width ?? null, p.image_asset?.height ?? null, !i) : null;
  const foco = foto ? posicionDeFoco(p.imagen_foco) : undefined;
  const resumen = i ? "" : textoLlano(p.excerpt, 600);
  return (
    `<li class="se-obra__fila${i ? "" : " se-obra__fila--principal"}"><div class="se-obra__texto"><h3 class="se-obra__titular"><a href="${escapar(urlDePieza(p).slice(SITIO.length))}">${escapar(p.title)}</a></h3>` +
    (resumen ? `<p class="se-obra__resumen">${escapar(resumen)}</p>` : "") +
    `<p class="se-obra__meta">${lugar?.name ? `<span>${escapar((lang === "en" && lugar.name_en) || lugar.name)}</span> ` : ""}` +
    (p.published_at ? `<time datetime="${escapar(p.published_at)}">${escapar(fechaLarga(p.published_at, lang))}</time>` : "") +
    `</p></div>` +
    (foto
      ? `<img class="se-obra__foto" src="${escapar(foto.src)}"${foto.srcSet ? ` srcset="${escapar(foto.srcSet)}"` : ""} sizes="${escapar(foto.sizes)}"` +
        `${foto.width ? ` width="${foto.width}" height="${foto.height}"` : ""}${foco ? ` style="object-position:${escapar(foco)}"` : ""}${i ? ' loading="lazy"' : ""} alt="" />`
      : "") +
    `</li>`
  );
};

export const autorEnHtml = (autor, piezas, lang = "es") => {
  const t = TEXTOS[lang];
  const prefijo = lang === "en" ? "/en" : "";
  const rotulos = rotulosDe(autor, { lang, secciones: ROTULOS_DEL_EQUIPO[lang] });
  const presentacion = presentacionDe(autor, lang);
  const datos = datosDeAutor(autor, { lang, textos: t.datos, correo: CORREO });
  return (
    `${MEDIDAS}<main class="se-blog se-autor se-previa"><div class="se-container">` +
    `<nav class="se-autor__migas"><a href="${prefijo || "/"}">${t.inicio}</a>${esDelEquipo(autor) ? ` › <a href="${prefijo}/quienes-somos">${t.equipo}</a>` : ""}</nav>` +
    `<header class="se-autor__cabeza">${retratoEnHtml(autor, "se-autor__foto", 208)}<div class="se-autor__quien"><h1 class="se-autor__nombre">${escapar(autor.nombre)}</h1>` +
    (rotulos.length ? `<ul class="se-autor__cargos">${rotulos.map((r) => `<li>${escapar(r)}</li>`).join("")}</ul>` : "") +
    (presentacion ? `<p class="se-autor__bio">${escapar(presentacion)}</p>` : "") +
    `</div><dl class="se-autor__datos">` +
    datos
      .map(({ rotulo, partes }) => `<div><dt>${rotulo}</dt>${partes.map((p) => `<dd>${parteEnHtml(p, prefijo)}</dd>`).join("")}</div>`)
      .join("") +
    `</dl></header>` +
    (piezas.length
      ? `<section class="se-obra"><h2 class="se-obra__rotulo">${t.piezas}${autor.piezas ? `<span class="se-obra__cuantas"> ${Number(autor.piezas)}</span>` : ""}</h2><ul class="se-obra__lista">${piezas.map((p, i) => filaEnHtml(p, i, lang)).join("")}</ul></section>`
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
      image_asset: p.image_asset && { url: p.image_asset.url, width: p.image_asset.width, height: p.image_asset.height },
      featured_image_url: p.featured_image_url,
      imagen_foco: p.imagen_foco,
      // La primera va con su resumen.
      ...(i ? {} : { excerpt: p.excerpt, excerpt_en: p.excerpt_en }),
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
