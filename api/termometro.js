/**
 * El Termómetro de Venezuela (`/termometro` y sus páginas), con sus cifras y sus textos ya
 * en el HTML: título y descripción del día, la ficha para Google (JSON-LD) y el contenido.
 *
 * Lo pinta React en el navegador, como todo el sitio, pero un buscador que no ejecuta
 * JavaScript (y los de las IA casi nunca lo hacen) recibía una página vacía. Aquí va lo
 * mismo que enseña la página, con los mismos textos (`src/features/entorno/frases.js`, que
 * usan las dos), dentro de `#root`: React lo reemplaza al montar. Los datos viajan también
 * en `#se-termometro`, para que la página no los pida otra vez (`usePagina`).
 *
 * - **Apagado en el panel** (`/termometro/resumen` vacío, o 404): estado 404 y `noindex`.
 * - **Si la API falla**: la aplicación con su título, sin cifras y guardada muy poco.
 * - **En inglés**: `noindex` y sin `hreflang`. Los nombres de los asuntos están en español.
 * - **Una dirección inventada** (`/termometro/x`): la 404 del sitio.
 */
import { nivelDe } from "../src/features/entorno/basico.js";
import {
  AREAS,
  AVISO,
  LIMITES,
  META,
  ROTULOS,
  RUTA,
  RUTA_METODO,
  RUTA_TASA,
  areaPorSlug,
  bajadaDelDia,
  cambioDelAnio,
  cambiosDelDia,
  cierresPorAnio,
  cifra,
  conSigno,
  contrasteDeArea,
  cuentaDeTasa,
  cuentaDelTotal,
  fechaDe,
  fraseDeArea,
  fraseDeTasa,
  fraseDeTendencia,
  hitosEnSerie,
  metaDe,
  nombreDeArea,
  nombreDeBanda,
  pasosDelMetodo,
  porciento,
  preguntas,
  rutaDeArea,
  titularDeTasa,
  titularDelDia,
  tramosDeBandas,
} from "../src/features/entorno/frases.js";
import { LIMITE_MS, SIN_META, SITIO, conDeadline, consultaDelLector, escapar, esNuestroShell, inyectar, jsonEnScript, leerShell } from "./_comun.js";
import noEncontrada from "./no-encontrada.js";

/** Las lecturas salen del quiosco del dominio público, que el borde guarda. */
export const DATOS_URL = process.env.TERMOMETRO_DATOS_URL || `${SITIO}/datos/termometro`;

export const IMAGEN = { url: `${SITIO}/brand/og-termometro.jpg`, medido: true };

const e = escapar;

/** `portada`, `tasa`, `metodologia` o el id de un área; nulo si esa página no existe. */
export const paginaDe = (trozo) => {
  if (!trozo) return "portada";
  if (trozo === "tasa-de-riesgo") return "tasa";
  if (trozo === "metodologia") return "metodologia";
  return areaPorSlug(trozo)?.id ?? null;
};

const rutaDe = (pagina) =>
  ({ portada: RUTA, tasa: RUTA_TASA, metodologia: RUTA_METODO })[pagina] ?? rutaDeArea(pagina);

/* —— Las lecturas —— */

const APAGADO = Symbol("apagado");

const leer = async (que) => {
  const respuesta = await conDeadline(`${DATOS_URL}/${que}`, LIMITE_MS);
  if (respuesta.status === 404) return APAGADO;
  if (!respuesta.ok) throw new Error(`api-${respuesta.status}`);
  return (await respuesta.json())?.data ?? APAGADO;
};

/** Lo mismo que pide la página (`pedirPagina`, en `src/features/entorno/api.js`). */
const leerPagina = async (pagina) => {
  if (pagina === "portada") {
    const [resumen, historia] = await Promise.all([leer("resumen"), leer("historia")]);
    return resumen === APAGADO || historia === APAGADO ? APAGADO : { resumen, historia };
  }
  return leer(pagina === "tasa" || pagina === "metodologia" ? pagina : `areas/${pagina.toLowerCase()}`);
};

/* —— El HTML —— las mismas partes, en el mismo orden, que `src/features/entorno/pages/` */

const enlace = (ruta, texto, lang) => `<a href="${lang === "en" ? "/en" : ""}${ruta}">${e(texto)}</a>`;
const lista = (filas) => `<ul>${filas.map((f) => `<li>${f}</li>`).join("")}</ul>`;
const bloque = (titulo, cuerpo) => `<section class="se-previo__bloque"><h2>${e(titulo)}</h2>${cuerpo}</section>`;
const p = (texto, clase = "") => (texto ? `<p${clase ? ` class="${clase}"` : ""}>${e(texto)}</p>` : "");

const regla = (valor, banda, lang) =>
  `<p class="se-previo__numero">${e(cifra(valor, lang))}</p>` +
  `<div class="se-previo__regla" data-nivel="${nivelDe(banda)}" role="img" aria-label="${e(ROTULOS[lang].regla(cifra(valor, lang), nombreDeBanda(banda, lang)))}"><span style="width:${Number(valor).toFixed(1)}%"></span></div>`;

const cierres = (serie, columnas, lang) => {
  const r = ROTULOS[lang];
  const filas = cierresPorAnio(serie).map(
    (x, k) => `<tr><th scope="row">${x.anio}${k === 0 ? ` (${e(r.hoy)})` : ""}</th>${columnas.map(([c]) => `<td>${e(cifra(x[c], lang))}</td>`).join("")}</tr>`
  );
  return (
    `<table><caption>${e(r.cierres)}</caption><thead><tr><th scope="col">${e(r.anio)}</th>` +
    `${columnas.map(([, n]) => `<th scope="col">${e(n)}</th>`).join("")}</tr></thead><tbody>${filas.join("")}</tbody></table>`
  );
};

const CUERPOS = {
  portada: ({ resumen: d, historia: h }, lang) => {
    const r = ROTULOS[lang];
    const hace = d.comparacion?.anio?.areas;
    const empuja = (titulo, xs) => `<h3>${e(titulo)}</h3>${lista(xs.map((x) => `${e(x.nombre)} (${e(nombreDeArea(x.area, lang))})`))}`;
    return [
      regla(d.general.valor, d.general.banda, lang),
      cambioDelAnio(d) === null ? "" : p(`${r.haceUnAnio}: ${cifra(d.comparacion.anio.valor, lang)}`),
      `<h2 class="se-previo__noticia">${e(titularDelDia(d, lang))}</h2>`,
      p(bajadaDelDia(d, lang), "se-previo__frase"),
      lista(cambiosDelDia(d, lang).map(([rotulo, n]) => e(`${conSigno(n, lang)} ${rotulo}`))),
      d.tasa ? bloque(r.tasa, `<p><strong>${e(cifra(d.tasa.valor, lang))}</strong> ${e(r.puntos)}</p>${p(r.tasaEntrada)}<p>${enlace(RUTA_TASA, r.verTasa, lang)}</p>`) : "",
      bloque(
        r.areas,
        lista(d.areas.map((a) => `${enlace(rutaDeArea(a.id), nombreDeArea(a.id, lang), lang)}: ${e(cifra(a.valor, lang))}, ${e(nombreDeBanda(a.banda, lang))}${hace ? ` (${e(conSigno(a.valor - hace[a.id], lang))} ${e(r.enUnAnio)})` : ""}`)) +
          lista(cuentaDelTotal(d, lang).map((f) => `<strong>${e(f.nombre)}</strong>: ${e(cifra(f.valor, lang))}, ${e(nombreDeBanda(f.banda, lang))}. ${e(f.nota)}`))
      ),
      bloque(
        r.historia,
        `<h3>${e(r.hitos)}</h3>${p(r.hitosNota)}<ol>${hitosEnSerie(h.hitos, h.serie).map((x) => `<li>${e(x.nombre)}, <time datetime="${e(x.fecha)}">${e(fechaDe(x.fecha, lang, "corta"))}</time>${x.antes !== null && x.despues !== null ? `, ${e(r.antesYDespues(cifra(x.antes, lang), cifra(x.despues, lang)))}` : ""}</li>`).join("")}</ol>` +
          cierres(h.serie, [["valor", r.termometro], ["tasa", r.tasa]], lang)
      ),
      bloque(r.empuja, p(r.fuerza) + empuja(r.suben, d.empuja.suben) + empuja(r.bajan, d.empuja.bajan)),
      bloque(r.preguntas, preguntas(d, lang).map(([q, a]) => `<h3>${e(q)}</h3>${p(a)}`).join("")),
    ].join("");
  },
  tasa: (d, lang) => {
    const r = ROTULOS[lang];
    return [
      `<p class="se-previo__numero">${e(cifra(d.tasa, lang))} <small>${e(r.puntos)}</small></p>`,
      `<h2 class="se-previo__noticia">${e(titularDeTasa(d, lang))}</h2>`,
      p(fraseDeTasa(d, lang), "se-previo__frase"),
      p(r.rango(cifra(d.rango[0], lang), cifra(d.rango[1], lang))),
      bloque(r.historia, cierres(d.serie, [["valor", r.tasa]], lang)),
      bloque(
        r.lecturas,
        p(r.lecturasTexto) +
          lista(
            cuentaDeTasa(d, lang).map((f) => {
              const aporte = f.aporte === null ? "" : f.clave === "total" ? cifra(f.aporte, lang) : conSigno(f.aporte, lang);
              return `<strong>${e(f.nombre)}</strong>: ${e([aporte, f.dato].filter(Boolean).join(" · "))}. ${e(f.que)}`;
            })
          )
      ),
    ].join("");
  },
  metodologia: (d, lang) => {
    const r = ROTULOS[lang];
    return [
      bloque(r.pasos, `<ol>${pasosDelMetodo(d, lang).map(([t, x]) => `<li><h3>${e(t)}</h3>${p(x)}</li>`).join("")}</ol>`),
      bloque(
        r.pesos,
        d.areas
          .map((a) => `<h3>${enlace(rutaDeArea(a.id), nombreDeArea(a.id, lang), lang)} ${e(porciento(a.peso, lang))}</h3>${lista(a.componentes.map((c) => `${e(c.nombre)}: ${e(porciento(c.peso, lang))}`))}`)
          .join("")
      ),
      bloque(r.niveles, lista(tramosDeBandas(d.semaforo).map((b) => `${e(nombreDeBanda(b.banda, lang))}: ${b.desde}–${b.hasta}`))),
      bloque(r.limites, lista(LIMITES[lang].map(e))),
    ].join("");
  },
  area: (d, lang) => {
    const r = ROTULOS[lang];
    const nombre = nombreDeArea(d.area.id, lang);
    return [
      regla(d.area.valor, d.area.banda, lang),
      p(contrasteDeArea(d, lang), "se-previo__frase"),
      p(`${fraseDeArea(d, lang)} ${fraseDeTendencia(d.area.tendencia, lang)}.`),
      bloque(r.componentes, lista(d.componentes.map((c) => `<strong>${e(c.nombre)}</strong>: ${e(cifra(c.valor, lang))}, ${e(nombreDeBanda(c.banda, lang))}. ${e(c.que_mide)}`))),
      bloque(r.historia, cierres(d.serie, [["valor", nombre]], lang)),
      bloque(r.asuntos, lista(d.asuntos.map((x) => `${e(x.nombre)} (${e(x.aporte > 0 ? r.sube : r.baja)})`))),
      bloque(
        r.noticias,
        lista(
          d.publicaciones.map(
            (x) =>
              `${/^https?:\/\//.test(x.url ?? "") ? `<a href="${e(x.url)}" rel="noopener noreferrer nofollow">${e(x.titulo)}</a>` : e(x.titulo)} ` +
              `(${e(x.fuente)}, ${e(fechaDe(x.fecha, lang, "corta"))})`
          )
        )
      ),
      bloque(r.otrasAreas, lista(AREAS.filter((a) => a.id !== d.area.id).map((a) => enlace(rutaDeArea(a.id), a[lang], lang)))),
    ].join("");
  },
};

const titularDe = (pagina, lang) => {
  const r = ROTULOS[lang];
  if (pagina === "portada") return [r.termometro, r.entrada];
  if (pagina === "tasa") return [r.tasa, r.tasaEntrada];
  if (pagina === "metodologia") return [META[lang].metodologia.titulo, META[lang].metodologia.descripcion()];
  const area = AREAS.find((a) => a.id === pagina);
  return [area.titulo[lang], area.que[lang]];
};

/**
 * Lo justo para que se lea como la página mientras llega React. En `<style>` y dentro de
 * `#root`: se va con él. La política de seguridad (CSP) ya permite estilos en línea.
 */
const ESTILO =
  "<style>.se-previo{max-width:1440px;margin:0 auto;padding:11rem 1.5rem 4rem;color:#111827;line-height:1.55}" +
  ".se-previo h1,.se-previo h2,.se-previo__frase,.se-previo__numero{font-family:Newsreader,Georgia,serif}" +
  ".se-previo h1{margin:0;font-size:clamp(2.25rem,1.5rem + 3vw,4rem);line-height:1.02}.se-previo__fecha{border-top:3px double;padding-top:6px;font-style:italic}" +
  ".se-previo__numero{margin:0;font-size:5rem;font-weight:600;line-height:1}.se-previo__numero small{font-size:1rem}" +
  ".se-previo__regla{height:20px;padding:3px 0;border:1px solid}.se-previo__regla span{display:block;height:100%;background:var(--nivel,#b9532a)}" +
  ".se-previo__noticia{max-width:24ch;margin:1.5rem 0 .75rem;font-size:clamp(1.75rem,1.3rem + 1.9vw,2.75rem);line-height:1.08}.se-previo__frase{max-width:62ch;font-size:1.25rem;line-height:1.4}.se-previo__bloque{margin-top:3rem;border-top:2px solid}" +
  ".se-previo table{border-collapse:collapse}.se-previo td,.se-previo th{padding:.4rem 1.5rem .4rem 0;text-align:left}</style>";

export const contenidoEnHtml = (pagina, datos, lang = "es") => {
  const [titulo, entrada] = titularDe(pagina, lang);
  const fecha = pagina === "portada" ? datos.resumen.fecha : datos.fecha;
  const r = ROTULOS[lang];
  return (
    `<div class="se-publico">${ESTILO}<main class="se-previo">` +
    (pagina === "portada" ? "" : `<p>${enlace(RUTA, r.termometro, lang)}</p>`) +
    `<h1>${e(titulo)}</h1>${p(entrada)}` +
    (fecha ? `<p class="se-previo__fecha"><time datetime="${e(fecha)}">${e(fechaDe(fecha, lang))}</time></p>` : "") +
    (CUERPOS[pagina] ?? CUERPOS.area)(datos, lang) +
    `<p>${e(AVISO[lang])}</p>${pagina === "metodologia" ? "" : `<p>${enlace(RUTA_METODO, r.metodologia, lang)}</p>`}` +
    `</main></div>`
  );
};

/* —— La ficha para Google —— */

export const fichaDe = (pagina, datos, lang = "es") => {
  const prefijo = lang === "en" ? "/en" : "";
  const url = `${SITIO}${prefijo}${rutaDe(pagina)}`;
  const delDia = pagina === "portada" ? datos.resumen : datos;
  const meta = metaDe(pagina, delDia, lang);
  const medio = { "@id": `${SITIO}/#medio` };
  const migas = [["SurEconomics", `${SITIO}${prefijo || "/"}`], [ROTULOS[lang].termometro, `${SITIO}${prefijo}${RUTA}`]];
  if (pagina !== "portada") migas.push([titularDe(pagina, lang)[0], url]);
  const web = {
    "@type": "WebPage",
    "@id": `${url}#pagina`,
    url,
    name: meta.titulo,
    description: meta.descripcion,
    inLanguage: lang,
    isPartOf: { "@id": `${SITIO}/#sitio` },
    publisher: medio,
    breadcrumb: { "@id": `${url}#migas` },
    ...(delDia.fecha ? { dateModified: delDia.actualizado ?? delDia.fecha } : {}),
  };
  const grafo = [
    web,
    {
      "@type": "BreadcrumbList",
      "@id": `${url}#migas`,
      itemListElement: migas.map(([name, item], i) => ({ "@type": "ListItem", position: i + 1, name, item })),
    },
  ];
  // El número general y la tasa son series propias, con su historia en la página: un
  // conjunto de datos. Las demás páginas explican, no publican una serie nueva.
  if (pagina === "portada" || pagina === "tasa") {
    const serie = pagina === "portada" ? datos.historia.serie : datos.serie;
    const [nombre, entrada] = titularDe(pagina, lang);
    web.mainEntity = { "@id": `${url}#datos` };
    grafo.push({
      "@type": "Dataset",
      "@id": `${url}#datos`,
      url,
      name: nombre,
      description: `${entrada} ${meta.descripcion}`,
      creator: medio,
      publisher: medio,
      inLanguage: lang,
      isAccessibleForFree: true,
      spatialCoverage: { "@type": "Country", name: "Venezuela" },
      temporalCoverage: `${serie[0].fecha}/${serie[serie.length - 1].fecha}`,
      dateModified: delDia.actualizado ?? delDia.fecha,
      measurementTechnique: `${SITIO}${prefijo}${RUTA_METODO}`,
      variableMeasured: {
        "@type": "PropertyValue",
        name: nombre,
        value: Number((pagina === "portada" ? delDia.general.valor : delDia.tasa).toFixed(1)),
        ...(pagina === "portada" ? { minValue: 0, maxValue: 100 } : { unitText: ROTULOS[lang].puntos }),
      },
    });
  }
  return { "@context": "https://schema.org", "@graph": grafo };
};

/** La página entera a partir del shell. `datos` nulo: la API no contestó. */
export const armarTermometro = (shell, { pagina, datos = null, apagado = false, lang = "es", ahora = Date.now() }) => {
  const delDia = datos && (pagina === "portada" ? datos.resumen : datos);
  const meta = metaDe(pagina, delDia, lang);
  return inyectar(shell, {
    titulo: meta.titulo,
    descripcion: meta.descripcion,
    imagen: IMAGEN,
    url: `${SITIO}${lang === "en" ? "/en" : ""}${rutaDe(pagina)}`,
    tipo: "website",
    idioma: lang,
    locale: lang === "en" ? "en_US" : "es_LA",
    noindex: apagado || lang === "en",
    sinCanonica: apagado,
    ...(datos
      ? {
          ficha: fichaDe(pagina, datos, lang),
          html: contenidoEnHtml(pagina, datos, lang),
          cola: `<script type="application/json" id="se-termometro">${jsonEnScript({ lectura: pagina, generada: new Date(ahora).toISOString(), respuesta: datos })}</script>`,
        }
      : {}),
  });
};

export default async function handler(req, res) {
  const query = req.query ?? {};
  const lang = query.lang === "en" ? "en" : "es";
  const pagina = paginaDe(typeof query.pagina === "string" ? query.pagina : "");
  if (!pagina) {
    await noEncontrada({ query: lang === "en" ? { lang } : {} }, res);
    return;
  }
  const [{ shell, fuente }, datos] = await Promise.all([leerShell(), leerPagina(pagina).catch(() => null)]);
  res.setHeader("X-Shell", fuente);
  if (!esNuestroShell(shell)) {
    // Sin la aplicación, al archivo estático (`?_s=1`), como las demás páginas.
    const consulta = consultaDelLector(query, ["pagina", "lang"]);
    res.setHeader("Cache-Control", "public, s-maxage=10");
    res.redirect(307, `${lang === "en" ? "/en" : ""}${rutaDe(pagina)}${consulta ? `${consulta}&` : "?"}${SIN_META}=1`);
    return;
  }
  const apagado = datos === APAGADO;
  res.setHeader("Content-Type", "text/html; charset=utf-8");
  res.setHeader("X-Pieza-Meta", apagado ? "termometro-apagado" : datos ? "termometro" : "termometro-sin-datos");
  res.setHeader(
    "Cache-Control",
    datos && !apagado ? "public, s-maxage=600, stale-while-revalidate=1800, stale-if-error=86400" : "public, s-maxage=30"
  );
  res.status(apagado ? 404 : 200).send(armarTermometro(shell, { pagina, datos: apagado ? null : datos, apagado, lang }));
}
