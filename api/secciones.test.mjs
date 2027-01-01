/**
 * Lo que llevan dentro las secciones (`_secciones.js`): que sea lo mismo que pinta la página,
 * que cada listado enlace a todas sus páginas y que un fallo de la API no tumbe nada.
 * `npm test`.
 */
import { test, describe, before, after } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { FORMATO_META } from "../src/lib/pieza.js";
import { CODIGOS_MONEDA, porDolar } from "../src/features/monedas/utils.js";

const SHELL = `<!doctype html>
<html lang="es">
  <head>
    <meta name="robots" content="index, follow" />
    <title>SurEconomics — Economía, mercados e inversión</title>
    <!-- og:generico --><!-- /og:generico -->
  </head>
  <body><div id="root"></div><script src="/assets/index-abc123.js"></script></body>
</html>`;
const carpeta = mkdtempSync(join(tmpdir(), "se-secciones-"));
writeFileSync(join(carpeta, "app.html"), SHELL);
process.env.SHELL_ARCHIVO = join(carpeta, "app.html");

const { default: pagina } = await import("./pagina.js");
const { default: pieza } = await import("./pieza.js");
const { POR_PAGINA, paginasVecinas } = await import("./_secciones.js");
const { TEXTOS, TEXTO_DE_PAGINA } = await import("./_textos.js");

const fila = (id, format = "noticia", mas = {}) => ({
  id, format, slug: `p-${id}`, title: `Titular ${id}`, excerpt: `<p>Entradilla ${id}</p>`,
  published_at: "2026-12-30T12:00:00+00:00", topics: [{ slug: "banca", name: "Banca" }], places: [{ slug: "venezuela", name: "Venezuela" }], ...mas,
});
/** Lo que contesta el quiosco: `{ "/posts?…": cuerpo }`; lo demás, sin red. Apunta lo pedido. */
let respuestas = {};
const pedidas = [];
const fetchReal = globalThis.fetch;
before(() => {
  globalThis.fetch = async (url) => {
    const lectura = String(url).split("/datos")[1] ?? new URL(url).pathname;
    pedidas.push(lectura);
    if (!(lectura in respuestas)) throw new Error("sin red");
    return { ok: true, status: 200, json: async () => respuestas[lectura] };
  };
});
after(() => {
  globalThis.fetch = fetchReal;
  process.env.SHELL_ARCHIVO = "";
});

const pedir = async (query, con = {}, handler = pagina) => {
  respuestas = con;
  pedidas.length = 0;
  const r = { headers: {}, code: 0, body: "" };
  r.setHeader = (k, v) => { r.headers[k] = v; };
  r.status = (c) => { r.code = c; return r; };
  r.send = (b) => { r.body = b; return r; };
  r.redirect = (c, destino) => { r.code = c; r.location = destino; return r; };
  await handler({ query }, r);
  return r;
};
const enlaces = (h) => [...h.matchAll(/<a\b[^>]*href="([^"]+)"/g)].map((m) => m[1].replace(/&amp;/g, "&"));
const fichas = (h) => [...h.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => JSON.parse(m[1]));

describe("un listado", () => {
  const LECTURA = "/posts?format=noticia&page=2&limit=12";
  const con = { [LECTURA]: { data: [fila(13), fila(14)], meta: { page: 2, pages: 101, total: 1203 } } };

  test("la página 2: sus piezas, su canónica y las demás páginas, con enlaces de verdad", async () => {
    const r = await pedir({ ruta: "articulos", lang: "es", formato: "noticias", pagina: "2" }, con);
    assert.equal(r.code, 200);
    assert.deepEqual(pedidas, [LECTURA], "la misma lectura que arma `getPieces`, y ninguna más");
    const van = enlaces(r.body);
    for (const ruta of ["/noticias/p-13", "/noticias/p-14", "/articulos?formato=noticias", "/articulos?formato=noticias&pagina=3", "/articulos?formato=noticias&pagina=60", "/articulos?formato=noticias&pagina=101"]) {
      assert.ok(van.includes(ruta), ruta);
    }
    assert.ok(!van.includes("/articulos?formato=noticias&pagina=1"), "la primera no lleva número");
    for (const ruta of ["/", "/informes", "/quienes-somos", "/monedas", "/resumen"]) assert.ok(van.includes(ruta), `el menú: ${ruta}`);
    assert.ok(!van.includes("/ultima-hora"), "lo que está fuera de Google no se enlaza aquí");
    assert.match(r.body, /<h1>Noticias<\/h1>/);
    assert.match(r.body, /Página 2 de 101/);
    assert.match(r.body, /Entradilla 13/);
    assert.match(r.body, /rel="canonical" href="https:\/\/www\.sureconomics\.com\/articulos\?formato=noticias&amp;pagina=2"/);
    assert.match(r.headers["Cache-Control"], /s-maxage=300, stale-while-revalidate=3600/);
    const lista = fichas(r.body).find((f) => f["@type"] === "CollectionPage");
    assert.equal(lista.mainEntity.itemListElement[0].position, 13);
    assert.equal(lista.url, "https://www.sureconomics.com/articulos?formato=noticias&pagina=2");
  });

  test("en inglés: el titular inglés si lo tiene, y los enlaces en /en", async () => {
    const r = await pedir({ ruta: "informes", lang: "en" }, {
      "/posts?format=informe&page=1&limit=6": { data: [fila(1, "informe", { en_ingles: true, title_en: "A report" })], meta: { pages: 3 } },
    });
    assert.match(r.body, /<h1>Reports &amp; research<\/h1>/);
    assert.match(r.body, /href="\/en\/informes\/p-1">A report</);
    assert.ok(enlaces(r.body).includes("/en/informes?pagina=2"));
  });

  test("una página que no existe: 404, sin índice ni canónica", async () => {
    const r = await pedir({ ruta: "informes", lang: "es", pagina: "9" }, { "/posts?format=informe&page=9&limit=6": { data: [], meta: { pages: 3 } } });
    assert.equal(r.code, 404);
    assert.match(r.body, /noindex, follow/);
    assert.doesNotMatch(r.body, /rel="canonical"|hreflang/);
  });

  test("sin la API, o con una respuesta rara, sale como antes y se guarda poco", async () => {
    for (const con2 of [{}, { [LECTURA]: { data: null } }, { [LECTURA]: { data: [null, 7, {}], meta: {} } }]) {
      const r = await pedir({ ruta: "articulos", lang: "es", formato: "noticias", pagina: "2" }, con2);
      assert.match(r.body, /<div id="root"><\/div>/);
      assert.match(r.headers["Cache-Control"], /s-maxage=(30|60)\b/);
      assert.ok([200, 404].includes(r.code));
    }
  });

  test("un titular con etiquetas no se cuela en el HTML", async () => {
    const r = await pedir({ ruta: "informes", lang: "es" }, {
      "/posts?format=informe&page=1&limit=6": { data: [fila(1, "informe", { title: '<img src=x onerror="a()">' })], meta: { pages: 1 } },
    });
    assert.ok(!r.body.includes("<img src=x"));
  });

  test("desde cualquier página se llega a cualquier otra en tres saltos", () => {
    const paginas = 101;
    for (let desde = 1; desde <= paginas; desde += 1) {
      let vistas = new Set([desde]);
      for (let salto = 0; salto < 3; salto += 1) vistas = new Set([...vistas].flatMap((n) => [n, ...paginasVecinas(n, paginas)]));
      assert.equal(vistas.size, paginas, `desde la ${desde}`);
    }
    assert.ok(paginasVecinas(50, paginas).length < 30, "sin llenar la página de números");
  });
});

describe("las demás secciones con datos", () => {
  test("monedas: la tabla con las reglas de la página", async () => {
    const m = (codigo, mas) => ({ codigo, valor: "950.646900", variacion: 0.06, fija: false, vieja: false, fuente: "BCV (vía bcv.today)", fecha_valor: "2026-12-30", ...mas });
    const r = await pedir({ ruta: "monedas", lang: "es" }, {
      "/monedas": { monedas: [m("VES"), m("BRL", { valor: "5.4321", vieja: true }), m("PEN", { valor: "3.3712" }), m("KYD", { valor: "0.8333", fija: true })] },
    });
    const celdas = [...r.body.matchAll(/<tr>(<th scope="row">[\s\S]*?)<\/tr>/g)].map((x) => x[1].replace(/<[^>]+>/g, "|"));
    assert.equal(celdas.length, 4);
    assert.ok(celdas[0].includes(porDolar("950.646900", "es")) && celdas[0].includes("Bolívar") && celdas[0].includes("BCV"), celdas[0]);
    assert.ok(celdas[1].includes("Sin dato reciente") && !celdas[1].includes("5,4321"), celdas[1]);
    assert.ok(celdas[2].includes(porDolar("3.3712", "es")), celdas[2]);
    assert.ok(celdas[3].includes("Paridad fija"), celdas[3]);
  });

  const EDICION = {
    fecha: "2027-01-01", edicion: "tarde", nombre: "SurEconomics · Lo importante de esta tarde",
    secciones: [{ clave: "importante", puntos: [{ url: "https://www.sureconomics.com/noticias/x", linea: "Sube el dólar", linea_en: "Dollar up", fuente: "Reuters" }] }],
    cifras: [{ etiqueta: "Dólar BCV", valor: "950,65 Bs", variacion: 0.06 }], monedas: [],
  };
  test("el resumen: cada punto con su enlace, y que lo prepara la IA", async () => {
    const es = await pedir({ ruta: "resumen", lang: "es" }, { "/resumen/ultimo": { data: EDICION } });
    assert.match(es.body, /<h1>Lo importante de esta tarde<\/h1>/);
    assert.match(es.body, /<a href="\/noticias\/x">Sube el dólar<\/a> · Reuters/);
    assert.match(es.body, /preparado automáticamente con IA/);
    const en = await pedir({ ruta: "resumen", lang: "en" }, { "/resumen/ultimo": { data: EDICION } });
    assert.match(en.body, /<a href="\/en\/noticias\/x">Dollar up<\/a>/);
  });
  test("y la dirección de cada edición también la lleva", async () => {
    const r = await pedir({ seccion: "resumen", fecha: "2027-01-01", edicion: "tarde" }, { "/resumen/2027-01-01/tarde": { data: EDICION } }, pieza);
    assert.equal(r.code, 200);
    assert.match(r.body, /<a href="\/noticias\/x">Sube el dólar<\/a>/);
  });

  test("explorar: cada formato con el paso a su sección; con un filtro, nada", async () => {
    const con = { "/posts?format=noticia&page=1&limit=12": { data: [fila(1)], meta: { pages: 1 } } };
    const r = await pedir({ ruta: "explorar", lang: "es" }, con);
    assert.match(r.body, /<h1>Todo el contenido<\/h1>/);
    assert.ok(enlaces(r.body).includes("/noticias/p-1"));
    const filtrada = await pedir({ ruta: "explorar", lang: "es", tema: "Banca" }, con);
    assert.match(filtrada.body, /noindex, follow/);
    assert.match(filtrada.body, /<div id="root"><\/div>/);
    assert.match(filtrada.headers["Cache-Control"], /s-maxage=300/, "no le faltan datos: se guarda como las demás");
  });

  test("al punto: los videos del canal; una dirección que no es https, no", async () => {
    const r = await pedir({ ruta: "audiovisual", lang: "es" }, {
      "/canal": { data: { canal: { nombre: "SurEconomics" }, largos: [{ titulo: "Entrevista", enlace: "https://www.youtube.com/watch?v=a" }, { titulo: "Mala", enlace: "javascript:alert(1)" }] } },
    });
    assert.ok(enlaces(r.body).includes("https://www.youtube.com/watch?v=a"));
    assert.ok(!r.body.includes("javascript:"));
  });
});

describe("una pieza", () => {
  const abrir = (mas, con = {}) => pedir({ seccion: "informes", slug: "p-1" }, { "/posts/p-1": { data: { ...fila(1, "informe"), content: "<p>Texto</p>", ...mas } }, ...con }, pieza);
  const noticia = (h) => fichas(h).find((f) => f.headline);

  test("lleva sus relacionadas, elegidas como en la página: sin repetir ni contarse a ella", async () => {
    const r = await abrir({}, {
      "/posts?topic=banca&page=1&limit=5": { data: [fila(1, "informe"), fila(2), fila(3)] },
      "/posts?place=venezuela&page=1&limit=5": { data: [fila(3), fila(4), fila(5), fila(6)] },
    });
    const cuerpo = r.body.slice(r.body.indexOf("se-piece__related"));
    assert.deepEqual(enlaces(cuerpo), ["/noticias/p-2", "/noticias/p-3", "/noticias/p-4", "/noticias/p-5"]);
    assert.ok(enlaces(r.body).includes("/articulos?formato=informes"), "y el paso a su sección");
  });
  test("sin ellas sale igual", async () => {
    const r = await abrir();
    assert.equal(r.code, 200);
    assert.ok(!r.body.includes("se-piece__related"));
  });
  test("nunca «modificada» antes de publicarse", async () => {
    const r = await abrir({ published_at: "2027-01-01T20:34:24.124777+00:00", updated_at: "2027-01-01T20:34:24.097404+00:00" });
    assert.equal(noticia(r.body).dateModified, "2027-01-01T20:34:24.124777+00:00");
    const tocada = await abrir({ updated_at: "2026-12-31T09:00:00+00:00" });
    assert.equal(noticia(tocada.body).dateModified, "2026-12-31T09:00:00+00:00");
  });
  test("RendiGroup firma como empresa; una persona, como persona", async () => {
    const empresa = noticia((await abrir({ byline: "Equipo de Investigación Rendigroup Advisors" })).body).author;
    assert.equal(empresa["@type"], "Organization");
    assert.equal(noticia((await abrir({ byline: "Ysrrael Camero" })).body).author["@type"], "Person");
  });
});

describe("los textos y los topes, los de la página", () => {
  const dicc = (lang) => {
    const junta = (a, b) => {
      for (const [k, v] of Object.entries(b)) {
        if (v && typeof v === "object" && a[k]) junta(a[k], v);
        else a[k] = v;
      }
      return a;
    };
    const dir = new URL(`../src/i18n/${lang}/`, import.meta.url);
    return readdirSync(dir).filter((f) => f.endsWith(".json")).reduce((a, f) => junta(a, JSON.parse(readFileSync(new URL(f, dir), "utf8"))), {});
  };
  /** Dónde está cada texto en los diccionarios. Lo que no es una clave suelta, aparte. */
  const CLAVES = {
    inicio: "nav.inicio", navegacion: "nav.navegacionPrincipal", todasLasPiezas: "listados.formato.todasLasPiezas",
    todoElContenido: "listados.explorar.todoElContenido", pagina: "listados.archivo.pagina", paginacion: "comun.paginacion",
    anterior: "comun.paginaAnterior", siguiente: "comun.paginaSiguiente", alPunto: "listados.alPunto.kicker",
    todosLosVideos: "listados.alPunto.todosLosVideos", todoLoPublicado: "listados.alPunto.vistas.todo.lista", relacionadas: "piezas.relacionadas.titulo",
  };
  const MENU = { noticia: "noticias", articulo: "articulos", editorial: "editorial", informe: "informesReportes", educacion: "educacion", quienesSomos: "quienesSomos" };
  const PIE = { resumen: "mas.resumenDiario", monedas: "mas.monedas", lvbp: "mas.lvbp", juegos: "mas.juegos", anunciate: "anunciateAqui" };
  const PAGINAS = {
    anunciate: ["paginas.anunciate.titulo", "paginas.anunciate.lead"], clave: ["juegos.clave.titulo", "juegos.clave.entrada"],
    consultoria: ["paginas.consultoria.titulo", "paginas.consultoria.lead"], contacto: ["paginas.contacto.titulo", "paginas.contacto.claim"],
    cookies: ["paginas.cookies.titulo", "paginas.cookies.entrada"], educacion: ["educacion.catalogo.titulo", "educacion.catalogo.claim"],
    entorno: ["boletin.nombre", "boletin.entorno.texto"], juegos: ["juegos.lista.titulo", "juegos.lista.entrada"],
    lvbp: ["lvbp.nombre", "lvbp.entrada"], pausa: ["juegos.pausa.titulo", "juegos.pausa.entrada"],
    suscribirse: ["boletin.suscripcion.titulo", "boletin.suscripcion.claim"],
  };
  for (const lang of ["es", "en"]) {
    test(`en ${lang}, palabra por palabra`, () => {
      const d = dicc(lang);
      const de = (clave) => clave.split(".").reduce((x, k) => x?.[k], d);
      const t = TEXTOS[lang];
      for (const [k, clave] of Object.entries(CLAVES)) assert.equal(t[k], de(clave), clave);
      for (const [k, clave] of Object.entries(MENU)) assert.equal(t.menu[k], de(`nav.${clave}`), clave);
      for (const [k, clave] of Object.entries(PIE)) assert.equal(t.menu[k], de(`pie.${clave}`), clave);
      assert.deepEqual(Object.keys(TEXTO_DE_PAGINA[lang]).sort(), Object.keys(PAGINAS).sort());
      for (const [ruta, claves] of Object.entries(PAGINAS)) {
        assert.deepEqual(TEXTO_DE_PAGINA[lang][ruta], claves.map((c) => de(c).replaceAll("{marca}", "SurEconomics")), ruta);
      }
      for (const k of ["titulo", "titulos", "secciones", "cifras", "porDolar", "sale", "hechoConIa"]) assert.deepEqual(t.resumen[k], de(`resumen.${k}`), k);
      for (const k of ["titulo", "entrada", "sinDato", "fija", "nota", "aviso"]) assert.equal(t.monedas[k], de(`monedas.${k}`), k);
      assert.deepEqual(t.monedas.columnas, ["moneda", "porDolar", "variacion", "fuente", "fecha"].map((k) => de(`monedas.columnas.${k}`)));
      for (const k of ["nombres", "paises"]) assert.deepEqual(t.monedas[k], Object.fromEntries(CODIGOS_MONEDA.map((c) => [c, de(`monedas.${k}.${c}`)])));
    });
  }
  test("cuántas piezas por página", () => {
    assert.deepEqual(POR_PAGINA, Object.fromEntries(Object.entries(FORMATO_META).map(([f, m]) => [f, m.porPagina])));
  });
});
