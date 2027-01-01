/**
 * Lo que enseña cada sección, escrito en su HTML: la lista de un formato con el enlace a
 * cada pieza y a las demás páginas, el resumen del día, la tabla de monedas, los videos del
 * canal y, en las páginas de texto, su título y su entrada. Lo sirve `api/pagina.js`.
 *
 * ## Por qué
 *
 * Hasta enero de 2027 estas páginas llegaban con su título y su canónica, y vacías por
 * dentro: cero palabras y cero enlaces. Google ejecuta el JavaScript, pero en una segunda
 * vuelta; los robots de ChatGPT, Claude y Perplexity no lo ejecutan. Y como ningún listado
 * llegaba a lo antiguo con un enlace, de 90 piezas del archivo 87 no tenían ninguno.
 *
 * ## Cómo
 *
 * - **Lo mismo que pinta la página**, de las mismas lecturas del quiosco (`/datos/…`): ni una
 *   pieza de más ni un texto que el lector no vea.
 * - **Recortado a la vista**, como la portada (`ESTILO_PREVIO`, en `portada.js`, que cuenta
 *   por qué no es `display: none`): son rejillas de tarjetas con filtros y publicidad, y una
 *   lista en su lugar daría un salto de página entera al montar React. Si React no llega, a
 *   los nueve segundos se ve.
 * - **Cada página de un listado, con su dirección** (`?pagina=2`) y su canónica
 *   (`src/lib/canonica.js`), y los enlaces a las demás: las vecinas, de diez en diez y la
 *   última, para que nada quede a cien saltos de la primera.
 * - Si la API no contesta a tiempo, la página sale como antes, sin lista. Nunca un error.
 */

import { numeroDePagina } from "../src/lib/canonica.js";
import { lineaDelPunto, rutaInterna } from "../src/lib/resumen.js";
import { RUTA_DEL_QUIOSCO } from "../src/api/quiosco.js";
import { FORMAT_NAME, NOMBRE_DE_FORMATO, SECCIONES, SITIO, conDeadline, escapar, fechaLarga } from "./_comun.js";
import { ESTILO_PREVIO, ORDEN_DE_SECCIONES, TEXTOS as TEXTOS_DE_PORTADA, articulo, rutaDeFormato, titularDe } from "./portada.js";
import { TEXTOS, TEXTO_DE_PAGINA } from "./_textos.js";

/** El quiosco del dominio público: la misma clave de caché que pide la página. */
const DATOS = process.env.SECCIONES_DATOS_URL || `${SITIO}${RUTA_DEL_QUIOSCO}`;

/** Lo más que espera una sección a sus datos: el lector que no la encuentra guardada, también. */
const LIMITE_SECCION_MS = 2500;

/** A las relacionadas de una pieza, bastante menos: la pieza no las espera más. */
const LIMITE_RELACIONADAS_MS = 1000;

/** Cuántas piezas trae cada página: `porPagina` de `FORMATO_META` (`src/lib/pieza.js`; lo vigila la prueba). */
export const POR_PAGINA = { noticia: 12, articulo: 12, editorial: 12, entrevista: 6, informe: 6, podcast: 6 };

/** Los formatos cuya tarjeta lleva la entradilla en la lista (`EditorialList` no). */
const CON_ENTRADILLA = new Set(["noticia", "articulo", "informe"]);

/** Una página que no lleva nada dentro a propósito; nulo es que faltaron los datos. */
const SIN_NADA = {};

const leer = async (lectura, limite = LIMITE_SECCION_MS) => {
  try {
    const respuesta = await conDeadline(`${DATOS}${lectura}`, limite);
    return respuesta.ok ? await respuesta.json() : null;
  } catch {
    return null;
  }
};

/** La lectura del listado, escrita como la arma `getPieces`: es la clave del borde. */
const lecturaDe = (formato, pagina = 1) => `/posts?format=${formato}&page=${pagina}&limit=${POR_PAGINA[formato]}`;

const con = (texto, datos) => texto.replace(/\{(\w+)\}/g, (_, clave) => datos[clave] ?? "");
const prefijoDe = (idioma) => (idioma === "en" ? "/en" : "");
const nombreDe = (formato, idioma) => (idioma === "en" ? FORMAT_NAME : NOMBRE_DE_FORMATO)[formato];
const lista = (titulares, formato) =>
  `<ol>${titulares.map((x) => `<li>${articulo(x, { resumen: CON_ENTRADILLA.has(formato) })}</li>`).join("")}</ol>`;

/** Las secciones del sitio, al pie de todas: lo que enlazan la cabecera y el pie de la página. */
const menu = (idioma) => {
  const [t, prefijo] = [TEXTOS[idioma], prefijoDe(idioma)];
  const enlaces = [
    [prefijo || "/", t.inicio],
    ...["noticia", "articulo", "editorial"].map((f) => [`${prefijo}${rutaDeFormato(f)}`, t.menu[f]]),
    [`${prefijo}/informes`, t.menu.informe],
    [`${prefijo}/audiovisual`, TEXTOS_DE_PORTADA[idioma].alPunto],
    [`${prefijo}/educacion`, t.menu.educacion],
    [`${prefijo}/quienes-somos`, t.menu.quienesSomos],
    // «Más del sitio». Última hora no: está fuera de Google.
    ...["resumen", "monedas", "lvbp", "juegos", "anunciate"].map((r) => [`${prefijo}/${r}`, t.menu[r]]),
  ];
  return `<nav aria-label="${escapar(t.navegacion)}"><ul>${enlaces.map(([r, n]) => `<li><a href="${escapar(r)}">${escapar(n)}</a></li>`).join("")}</ul></nav>`;
};

const envuelto = (dentro, idioma) => `<div class="se-portada-previa"><main>${dentro}</main>${menu(idioma)}</div>`;

/**
 * A qué páginas enlaza cada una: la primera, las vecinas, las decenas y la última. Con cien
 * páginas, desde cualquiera se llega a cualquier otra en tres saltos.
 */
export const paginasVecinas = (pagina, paginas) => {
  const van = new Set([1, paginas]);
  for (let n = pagina - 5; n <= pagina + 5; n += 1) van.add(n);
  for (let n = 10; n < paginas; n += 10) van.add(n);
  return [...van].filter((n) => n >= 1 && n <= paginas && n !== pagina).sort((a, b) => a - b);
};

const paginacion = ({ base, pagina, paginas, idioma }) => {
  if (paginas < 2) return "";
  const t = TEXTOS[idioma];
  const ruta = (n) => escapar(n === 1 ? base : `${base}${base.includes("?") ? "&" : "?"}pagina=${n}`);
  return [
    `<nav aria-label="${escapar(t.paginacion)}"><p>${escapar(con(t.pagina, { n: pagina, total: paginas }))}</p><ul>`,
    pagina > 1 ? `<li><a href="${ruta(pagina - 1)}" rel="prev">${escapar(t.anterior)}</a></li>` : "",
    pagina < paginas ? `<li><a href="${ruta(pagina + 1)}" rel="next">${escapar(t.siguiente)}</a></li>` : "",
    ...paginasVecinas(pagina, paginas).map((n) => `<li><a href="${ruta(n)}">${n}</a></li>`),
    `</ul></nav>`,
  ].join("");
};

/** La lista para Google: la página y sus titulares, atada al sitio que ya declara el shell. */
const fichaDeLista = ({ url, nombre, idioma, titulares, desde = 0 }) => ({
  "@context": "https://schema.org",
  "@type": "CollectionPage",
  "@id": `${url}#pagina`,
  url,
  name: nombre,
  inLanguage: idioma,
  isPartOf: { "@id": `${SITIO}/#sitio` },
  publisher: { "@id": `${SITIO}/#medio` },
  mainEntity: {
    "@type": "ItemList",
    itemListElement: titulares.map((x, i) => ({
      "@type": "ListItem",
      position: desde + i + 1,
      url: `${SITIO}${x.ruta}`,
      name: x.titulo.slice(0, 110),
    })),
  },
});

/** El formato que pide `/articulos?formato=…` (sin él o con uno que no existe, artículos), como la página. */
export const formatoDelListado = (ruta, consulta) => {
  if (ruta === "informes") return "informe";
  return SECCIONES[new URLSearchParams(consulta).get("formato") ?? ""] ?? "articulo";
};

/** `/articulos?formato=…` e `/informes`, en cualquiera de sus páginas. */
const listado = async ({ ruta, consulta, idioma }) => {
  const formato = formatoDelListado(ruta, consulta);
  // Entrevistas y podcast viven en «Al punto»: la página reenvía allí al cargar.
  if (formato === "entrevista" || formato === "podcast") return SIN_NADA;
  const pagina = numeroDePagina(new URLSearchParams(consulta).get("pagina"));
  const cuerpo = await leer(lecturaDe(formato, pagina));
  if (!Array.isArray(cuerpo?.data)) return null;
  const paginas = Number(cuerpo.meta?.pages) || 0;
  // Una página que no existe es un 404: si no, `?pagina=900` sería otra página vacía con 200.
  if (pagina > Math.max(1, paginas)) return { noExiste: true };
  const titulares = cuerpo.data.map((f) => titularDe(f, idioma)).filter(Boolean);
  if (!titulares.length) return null;
  const nombre = nombreDe(formato, idioma);
  const base = `${prefijoDe(idioma)}/${ruta}${ruta === "informes" ? "" : `?formato=${rutaDeFormato(formato).split("=")[1]}`}`;
  return {
    html: envuelto(
      `<h1>${escapar(nombre)}</h1><h2>${escapar(con(TEXTOS[idioma].todasLasPiezas, { titulo: nombre.toLowerCase() }))}</h2>` +
        lista(titulares, formato) +
        paginacion({ base, pagina, paginas, idioma }),
      idioma
    ),
    ficha: (url) => fichaDeLista({ url, nombre, idioma, titulares, desde: (pagina - 1) * POR_PAGINA[formato] }),
  };
};

/** `/explorar` sin filtros: lo más reciente de cada formato, con el paso a su sección. */
const explorar = async ({ consulta, idioma }) => {
  // Con filtros, la página sale `noindex` (`esPaginaDeFiltro`): no hace falta más.
  if (consulta) return SIN_NADA;
  const cuerpos = await Promise.all(ORDEN_DE_SECCIONES.map((f) => leer(lecturaDe(f))));
  const grupos = ORDEN_DE_SECCIONES.map((formato, i) => ({
    formato,
    titulares: (cuerpos[i]?.data ?? []).map((f) => titularDe(f, idioma)).filter(Boolean),
  })).filter((g) => g.titulares.length);
  if (!grupos.length) return null;
  const t = TEXTOS[idioma];
  return {
    html: envuelto(
      `<h1>${escapar(t.todoElContenido)}</h1>` +
        grupos
          .map(
            (g) =>
              `<section><h2><a href="${escapar(prefijoDe(idioma) + rutaDeFormato(g.formato))}">${escapar(nombreDe(g.formato, idioma))}</a></h2>${lista(g.titulares, g.formato)}</section>`
          )
          .join(""),
      idioma
    ),
    ficha: (url) => fichaDeLista({ url, nombre: t.todoElContenido, idioma, titulares: grupos.flatMap((g) => g.titulares) }),
  };
};

/** «Al punto»: los videos del canal y, si la redacción publicó alguna, entrevistas y podcast. */
const audiovisual = async ({ idioma }) => {
  const [canal, ...cuerpos] = await Promise.all([leer("/canal"), leer(lecturaDe("entrevista")), leer(lecturaDe("podcast"))]);
  const t = TEXTOS[idioma];
  const videos = canal?.data?.canal ? (canal.data.largos ?? []).filter((v) => /^https:\/\//.test(v?.enlace ?? "") && v.titulo) : [];
  const titulares = cuerpos.flatMap((c) => c?.data ?? []).map((f) => titularDe(f, idioma)).filter(Boolean);
  if (!canal && !titulares.length) return null;
  const deVideos = videos.map(
    (v) =>
      `<li><a href="${escapar(v.enlace)}" rel="noopener noreferrer">${escapar(v.titulo)}</a>` +
      (v.publicado ? ` · <time datetime="${escapar(v.publicado)}">${escapar(fechaLarga(v.publicado, idioma))}</time>` : "") +
      `</li>`
  );
  return {
    html: envuelto(
      `<h1>${escapar(TEXTOS_DE_PORTADA[idioma].alPunto)}</h1><p>${escapar(t.alPunto)}</p>` +
        (deVideos.length ? `<h2>${escapar(t.todosLosVideos)}</h2><ul>${deVideos.join("")}</ul>` : "") +
        (titulares.length ? `<h2>${escapar(t.todoLoPublicado)}</h2>${lista(titulares)}` : ""),
      idioma
    ),
  };
};

const numero = (valor, idioma, decimales = 2) =>
  new Intl.NumberFormat(idioma === "en" ? "en-US" : "es-VE", {
    minimumFractionDigits: decimales,
    maximumFractionDigits: decimales,
    useGrouping: "always",
  }).format(valor);

const variacion = (v, idioma) =>
  typeof v !== "number" || Math.abs(v) < 0.005 ? "" : ` (${v > 0 ? "+" : "−"}${numero(Math.abs(v), idioma)} %)`;

const diaDelResumen = (fecha, idioma) =>
  new Intl.DateTimeFormat(idioma === "en" ? "en-US" : "es-VE", {
    weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "UTC",
  }).format(new Date(`${fecha}T12:00:00Z`));

/**
 * Una edición de «Lo importante de hoy», como la pinta `Resumen.jsx`: sus puntos con su
 * enlace y su fuente, las cifras y, siempre, que la prepara la IA. También para la dirección
 * de cada edición (`api/pieza.js`).
 */
export const resumenEnHtml = (datos, idioma = "es") => {
  const t = TEXTOS[idioma].resumen;
  const punto = (p) => {
    const linea = escapar(lineaDelPunto(p, idioma));
    // Solo direcciones del sitio, que es adonde lleva la página; sin ella, la línea sola.
    const ruta = rutaInterna(p.url ?? "");
    const texto = ruta.startsWith("/") ? `<a href="${escapar(prefijoDe(idioma) + ruta)}">${linea}</a>` : linea;
    return `<li>${texto}${p.fuente ? ` · ${escapar(p.fuente)}` : ""}</li>`;
  };
  const cifras = [...(datos.cifras ?? []), ...(datos.cifras_manuales ?? [])];
  return envuelto(
    `<h1>${escapar(t.titulos[datos.edicion] ?? t.titulo)}</h1><p>${escapar(diaDelResumen(datos.fecha, idioma))}</p>` +
      (datos.secciones ?? [])
        .map((s) => `<section><h2>${escapar(t.secciones[s.clave] ?? "")}</h2><ul>${(s.puntos ?? []).map(punto).join("")}</ul></section>`)
        .join("") +
      (cifras.length
        ? `<section><h2>${escapar(t.cifras)}</h2><dl>${cifras.map((c) => `<dt>${escapar(c.etiqueta)}</dt><dd>${escapar(c.valor)}${escapar(variacion(c.variacion, idioma))}</dd>`).join("")}</dl></section>`
        : "") +
      (datos.monedas?.length
        ? `<p>${escapar(t.porDolar)}: ${datos.monedas.map((m) => escapar(`${m.etiqueta} ${m.valor}${variacion(m.variacion, idioma)}`)).join(" · ")}</p>`
        : "") +
      `<p>${escapar(t.sale)}</p><p>${escapar(t.hechoConIa)}</p>`,
    idioma
  );
};

const resumen = async ({ idioma }) => {
  const cuerpo = await leer("/resumen/ultimo");
  const datos = cuerpo?.data ?? cuerpo;
  return datos?.fecha && Array.isArray(datos.secciones) ? { html: resumenEnHtml(datos, idioma) } : null;
};

/** Una fecha sin hora (`2026-12-30`), como la columna «Dato del»: «30 dic». */
const diaMes = (fecha, idioma) =>
  new Intl.DateTimeFormat(idioma === "en" ? "en-US" : "es", { day: "numeric", month: "short", timeZone: "UTC" }).format(
    new Date(`${String(fecha).slice(0, 10)}T12:00:00Z`)
  );

/**
 * `/monedas`: la tabla, con las reglas de la página. Un dato viejo no se publica como cifra
 * de hoy («sin dato reciente»), y cada fila dice su fuente. Solo las oficiales, que son las
 * únicas que da esta lectura.
 */
const monedas = async ({ idioma }) => {
  const cuerpo = await leer("/monedas");
  const filas = (cuerpo?.data ?? cuerpo)?.monedas;
  if (!Array.isArray(filas) || !filas.length) return null;
  const t = TEXTOS[idioma].monedas;
  const fila = (m) => {
    const valor = Number(m.valor);
    const sinDato = m.valor === null || m.vieja || !Number.isFinite(valor);
    const cambio = m.fija ? t.fija : typeof m.variacion === "number" && !sinDato ? `${m.variacion > 0 ? "+" : ""}${numero(m.variacion, idioma)} %` : "—";
    return (
      `<tr><th scope="row">${escapar(m.codigo)} ${escapar(t.nombres[m.codigo] ?? m.nombre)} · ${escapar(t.paises[m.codigo] ?? m.pais)}</th>` +
      `<td>${sinDato ? escapar(t.sinDato) : numero(valor, idioma, valor >= 100 ? 2 : 4)}</td><td>${escapar(cambio)}</td>` +
      `<td>${escapar(m.fuente ?? "—")}</td><td>${m.fecha_valor ? `<time datetime="${escapar(String(m.fecha_valor).slice(0, 10))}">${escapar(diaMes(m.fecha_valor, idioma))}</time>` : "—"}</td></tr>`
    );
  };
  return {
    html: envuelto(
      `<h1>${escapar(t.titulo)}</h1><p>${escapar(t.entrada)}</p>` +
        `<table><thead><tr>${t.columnas.map((c) => `<th scope="col">${escapar(c)}</th>`).join("")}</tr></thead><tbody>${filas.map(fila).join("")}</tbody></table>` +
        `<p>${escapar(t.nota)}</p><p>${escapar(t.aviso)}</p>`,
      idioma
    ),
  };
};

/** Las de texto (`TEXTO_DE_PAGINA`): su título y su entrada. No piden nada a la API. */
const deTexto = ({ ruta, idioma }) => {
  const [titulo, entrada] = TEXTO_DE_PAGINA[idioma][ruta];
  return { html: envuelto(`<h1>${escapar(titulo)}</h1><p>${escapar(entrada)}</p>`, idioma) };
};

/** Cuántas relacionadas enseña la pieza: las de `getRelatedFilas`. */
const RELACIONADAS = 4;

/**
 * Las relacionadas de una pieza, elegidas como en la página (`getRelatedFilas`): las últimas
 * de su tema y después las de su lugar, sin repetir ni contarla a ella. Van escritas en el
 * HTML de la pieza: sin ellas, quien no ejecuta JavaScript llegaba a un texto sin salida.
 */
export const leerRelacionadas = async (pieza) => {
  const pedir = (filtro, slug) => (slug ? leer(`/posts?${filtro}=${encodeURIComponent(slug)}&page=1&limit=${RELACIONADAS + 1}`, LIMITE_RELACIONADAS_MS) : null);
  const cuerpos = await Promise.all([pedir("topic", pieza?.topics?.[0]?.slug), pedir("place", pieza?.places?.[0]?.slug)]);
  const vistas = new Set([pieza?.slug]);
  return cuerpos
    .flatMap((c) => (Array.isArray(c?.data) ? c.data : []))
    .filter((f) => f?.slug && !vistas.has(f.slug) && vistas.add(f.slug))
    .slice(0, RELACIONADAS);
};

/** «También te puede interesar», con las clases de la página (`RelatedPieces`). */
export const relacionadasEnHtml = (filas, idioma = "es") => {
  const titulares = filas.map((f) => titularDe(f, idioma)).filter(Boolean);
  if (!titulares.length) return "";
  const filasHtml = titulares.map(
    (x) =>
      `<li class="se-newslist__row"><a class="se-newslist__title" href="${escapar(x.ruta)}">${escapar(x.titulo)}</a>` +
      (x.fecha ? `<span class="se-newslist__meta"><time class="se-newslist__date" datetime="${escapar(x.fechaIso)}">${escapar(x.fecha)}</time></span>` : "") +
      `</li>`
  );
  return `<section class="se-piece__related"><h2 class="se-piece__related-title">${escapar(TEXTOS[idioma].relacionadas)}</h2><ul class="se-newslist">${filasHtml.join("")}</ul></section>`;
};

const CON_DATOS = { articulos: listado, informes: listado, explorar, audiovisual, resumen, monedas };

/** Si el HTML de esta página sale de la API (y entonces se guarda menos). */
export const llevaDatos = (ruta) => ruta in CON_DATOS;

/**
 * Lo que lleva dentro una página: `{ html, cabecera, ficha }`, `{ noExiste: true }` (una
 * página del listado que no hay), `SIN_NADA` o nulo (la API no contestó). Sin `html` sale
 * solo con su `<head>`, y nulo además se guarda poco.
 * `ficha` recibe la dirección canónica. Un dato raro de la API tampoco la tumba: sin lista.
 */
export const leerSeccion = async ({ ruta, consulta = "", idioma = "es" }) => {
  const arma = CON_DATOS[ruta] ?? (TEXTO_DE_PAGINA[idioma][ruta] ? deTexto : null);
  if (!arma) return null;
  try {
    const seccion = await arma({ ruta, consulta, idioma });
    return seccion?.html ? { ...seccion, cabecera: ESTILO_PREVIO } : seccion;
  } catch (error) {
    console.error(`[secciones] ${ruta}: ${error?.message}`);
    return null;
  }
};
