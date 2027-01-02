// La página de quien firma (`api/equipo.js`), su recuadro en la noticia y «Quiénes somos» en el HTML.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { CORREO, ROTULOS_DEL_EQUIPO, TEXTOS, armarAutor, autorEnHtml, fichaDeAutor, personaDe } from "./equipo.js";
import { armarPagina } from "./pagina.js";
import { CONTACT } from "../src/config/sitio.js";
import { TEXTOS_DE_FIRMA, fichaDeNoticia, piezaEnHtml } from "./pieza.js";
import { mapaCompleto, mapaEnIngles } from "./sitemap.js";

const SHELL =
  '<!doctype html><html lang="es"><head><title>SurEconomics</title><meta name="description" content="x" /></head><body><div id="root"></div></body></html>';
const PIEZAS = [{ slug: "una", format: "articulo", title: 'La "tasa" & <b>el dólar</b>', published_at: "2026-12-20T12:00:00+00:00" }];
const pablo = {
  slug: "pablo-quintero",
  nombre: "Pablo Quintero",
  cargo: "Editor en Jefe",
  cargo_en: "Editor-in-Chief",
  linea: "Politólogo, Caracas, Venezuela.",
  linkedin: "https://www.linkedin.com/in/pablo",
  foto: "/media/image/pablo.jpg",
  foto_ancho: 512,
  desde: "2026-10-03T12:00:00+00:00",
  temas: [{ slug: "petroleo", name: "Petróleo", name_en: "Oil" }],
  con_pagina: true,
  grupos: { editor_en_jefe: 1, colaboradores: 1 },
};
const casa = { slug: "redaccion", nombre: "Redacción SurEconomics", organizacion: true, cargo: "La firma de la casa", con_pagina: true, grupos: {} };
const mala = { slug: "mala", nombre: '<img src=x onerror="a">', bio: "</script><b>", con_pagina: false, grupos: { equipo: 1 } };
const EQUIPO = [pablo, casa, mala];
const PIEZA = { title: "T", format: "articulo", content: "<p>x</p>", byline: "Por Pablo Quintero", topics: [], autores: [pablo] };

test("lleva foto, nombre, cargo, línea, LinkedIn y sus piezas, con el texto escapado", () => {
  const html = autorEnHtml(pablo, PIEZAS);
  assert.match(html, /<h1 class="se-autor__nombre">Pablo Quintero<\/h1>/);
  // Su cargo y los bloques del árbol en los que está, sin repetir el cargo.
  assert.match(html, /<ul class="se-autor__cargos"><li>Editor en Jefe<\/li><li>Colaboradores<\/li><\/ul>/);
  assert.match(html, /Politólogo, Caracas, Venezuela\./);
  assert.match(html, /<img class="se-cara se-autor__foto" src="\/media\/image\/pablo-320\.jpg" srcset="[^"]*pablo\.jpg 512w"/);
  assert.match(html, /<dt>Escribe sobre<\/dt><dd><a href="\/explorar\?tema=petroleo">Petróleo<\/a><\/dd>/);
  assert.match(html, /<dt>Publica desde<\/dt><dd>octubre de 2026<\/dd>/);
  // Sin biografía, su línea va debajo del nombre y no se repite en los datos.
  assert.ok(!html.includes("<dt>Formación</dt>"));
  assert.match(autorEnHtml({ ...pablo, bio: "Escribe." }, []), /<dt>Formación<\/dt><dd>Politólogo/);
  assert.match(html, /href="\/articulos\/una">La &quot;tasa&quot; &amp; &lt;b&gt;el dólar&lt;\/b&gt;<\/a>/);
  assert.ok(html.includes(pablo.linkedin));
  assert.ok(!autorEnHtml(pablo, []).includes('class="se-obra"'));
  assert.ok(!autorEnHtml(mala, []).includes("<img src=x"));
});

test("«Quiénes somos» solo está en las migas de quien sale ahí, y en las de la casa", () => {
  const invitada = { ...pablo, slug: "eva-sol", nombre: "Eva Sol", cargo: "Firma invitada", grupos: {} };
  const migas = (autor) => /<nav class="se-autor__migas">(.*?)<\/nav>/.exec(autorEnHtml(autor, []))[1];
  const enDatos = (autor) => fichaDeAutor(autor, [])["@graph"].find((x) => x["@type"] === "BreadcrumbList").itemListElement.map((x) => x.name);
  for (const autor of [pablo, casa]) assert.match(migas(autor), /quienes-somos/);
  assert.equal(migas(invitada), '<a href="/">Inicio</a>');
  assert.deepEqual(enDatos(pablo), ["SurEconomics", "Quiénes somos", "Pablo Quintero"]);
  assert.deepEqual(enDatos(invitada), ["SurEconomics", "Eva Sol"]);
});

test("cada pieza lleva su foto: la primera en grande y con su resumen; las demás, cuando se llega a ellas", () => {
  const con = (slug) => ({ ...PIEZAS[0], slug, excerpt: `Resumen de ${slug}`, image_asset: { url: `/media/${slug}.jpg`, width: 1536, height: 1024 } });
  const html = autorEnHtml({ ...pablo, piezas: 26 }, [con("una"), con("dos")]);
  assert.match(html, /Lo que ha publicado<span class="se-obra__cuantas"> 26<\/span>/);
  assert.match(html, /<img class="se-obra__foto" src="\/media\/una-1100\.jpg"[^>]*56vw"[^>]*height="1024" alt=""/);
  assert.match(html, /<img class="se-obra__foto" src="\/media\/dos-640\.jpg"[^>]*loading="lazy"/);
  assert.ok(html.includes("Resumen de una") && !html.includes("Resumen de dos"));
  const datos = armarAutor(SHELL, { autor: pablo, piezas: [con("una"), con("dos")] });
  const { filas } = JSON.parse(/id="se-piezas-de-autor">(.*?)<\/script>/s.exec(datos)[1]);
  assert.deepEqual([filas[1].image_asset.width, filas[1].excerpt], [1536, undefined]);
});

test("en español se indexa y en inglés no; las fichas viajan dentro, sin poder romper el HTML", () => {
  const html = armarAutor(SHELL, { autor: pablo, equipo: EQUIPO, piezas: PIEZAS });
  assert.ok(!/noindex/.test(html));
  assert.match(armarAutor(SHELL, { autor: pablo, piezas: PIEZAS, lang: "en" }), /noindex/);
  const datos = /<script type="application\/json" id="se-equipo">(.*?)<\/script>/s.exec(html)[1];
  assert.deepEqual(JSON.parse(datos), EQUIPO);
  const suyas = JSON.parse(/id="se-piezas-de-autor">(.*?)<\/script>/s.exec(html)[1]);
  assert.deepEqual([suyas.autor, suyas.filas[0].slug, suyas.filas[0].title], ["pablo-quintero", "una", PIEZAS[0].title]);
  assert.ok(!armarAutor(SHELL, { autor: pablo }).includes("se-piezas-de-autor"));
});

test("la ficha es un ProfilePage con la persona; la redacción no es una persona", () => {
  const [pagina] = fichaDeAutor(pablo, PIEZAS)["@graph"];
  assert.equal(pagina["@type"], "ProfilePage");
  assert.equal(pagina.mainEntity.jobTitle, "Editor en Jefe");
  assert.deepEqual(pagina.mainEntity.knowsAbout, ["Petróleo"]);
  assert.equal(pagina.hasPart[0].url, "https://www.sureconomics.com/articulos/una");
  const [suya] = fichaDeAutor(casa, [])["@graph"];
  assert.equal(suya.about["@type"], "Organization");
  assert.equal(suya.hasPart, undefined);
  const equipo = personaDe({ slug: "investigacion", nombre: "Equipo de Investigación", organizacion: true });
  assert.deepEqual([equipo["@type"], equipo.name, equipo.jobTitle], ["Organization", "Equipo de Investigación", undefined]);
});

test("la noticia enlaza a quien la firma y lleva su recuadro, en el HTML y para Google", () => {
  const html = piezaEnHtml(PIEZA, {});
  assert.match(html, /Por <a href="\/equipo\/pablo-quintero" rel="author">Pablo Quintero<\/a>/);
  assert.match(html, /<h2 class="se-autores__rotulo">Escrito por<\/h2>/);
  assert.match(html, /<p class="se-autores__cargo">Editor en Jefe<\/p>/);
  assert.deepEqual(fichaDeNoticia(PIEZA, { url: "u" }).author, personaDe(pablo));
});

test("con varias firmas van todas; quien no tiene ficha, solo con su nombre", () => {
  const dos = { ...PIEZA, byline: "Pablo Quintero y Luis Martínez", autores: [pablo, { slug: null, nombre: "Luis <Martínez>" }] };
  assert.match(piezaEnHtml(dos, {}), /rel="author">Pablo Quintero<\/a> y Luis &lt;Martínez&gt;/);
  assert.equal(piezaEnHtml(dos, {}).match(/se-autores__ficha/g).length, 1);
  assert.match(piezaEnHtml(dos, {}), /Escrito por<.*<p class="se-autores__con">Con Luis &lt;Martínez&gt;\.<\/p>/);
  const autores = fichaDeNoticia(dos, { url: "u" }).author;
  assert.deepEqual(autores.map((a) => a.name), ["Pablo Quintero", "Luis <Martínez>"]);
});

test("un lector que se llame igual no lleva ni enlace ni recuadro", () => {
  const lector = { ...PIEZA, byline: "Pablo Quintero", firma_de_colaborador: true, autores: [] };
  assert.deepEqual(fichaDeNoticia(lector, { url: "u" }).author, { "@type": "Person", name: "Pablo Quintero" });
  assert.ok(!piezaEnHtml(lector, {}).includes("/equipo/"));
  assert.ok(!piezaEnHtml(lector, {}).includes("se-autores"));
});

test("«Quiénes somos» lleva a su gente en el HTML, con enlace solo a quien tiene página", () => {
  const html = armarPagina(SHELL, { ruta: "quienes-somos", idioma: "es", personas: EQUIPO });
  assert.match(html, /<h2>Editor en Jefe<\/h2><ul><li><a href="\/equipo\/pablo-quintero">Pablo Quintero<\/a><\/li><\/ul>/);
  assert.match(html, /<h2>Colaboradores<\/h2><ul><li>.*?<\/a>\. Politólogo, Caracas, Venezuela\.<\/li>/);
  assert.match(html, /<li>&lt;img src=x/);
  assert.ok(!html.includes('href="/equipo/mala"'));
  const ficha = JSON.parse(/ld\+json">(.*?)<\/script>/s.exec(html)[1]);
  assert.deepEqual(ficha.mainEntity.employee.map((p) => p.name), [pablo.nombre, mala.nombre]);
  // Sin el equipo, la página sale como antes: la cabecera y el shell.
  assert.match(armarPagina(SHELL, { ruta: "quienes-somos", idioma: "es" }), /<div id="root"><\/div>/);
});

test("el recuadro lleva lo último que publicó, en el idioma en que está cada pieza", () => {
  const ultimas = [{ slug: "otra", format: "noticia", title: "Otra <b>", title_en: "Another", en_ingles: true, published_at: "2026-12-20T12:00:00+00:00" }];
  const suya = { ...PIEZA, autores: [{ ...pablo, ultimas }] };
  assert.match(piezaEnHtml(suya, {}), /Lo último de Pablo Quintero<.*href="\/noticias\/otra">Otra &lt;b&gt;<\/a><time/);
  assert.match(piezaEnHtml(suya, { idioma: "en" }), /Latest by Pablo Quintero<.*href="\/en\/noticias\/otra">Another<\/a>/);
  assert.ok(!piezaEnHtml(PIEZA, {}).includes("se-ultimo"));
});

test("los textos del servidor son los de la página", () => {
  assert.equal(CORREO, CONTACT.primaryEmail);
  for (const lang of ["es", "en"]) {
    const lee = (zona) => JSON.parse(readFileSync(new URL(`../src/i18n/${lang}/${zona}.json`, import.meta.url), "utf8"));
    const { autor, quienesSomos } = lee("paginas").paginas;
    const { secciones } = quienesSomos;
    assert.deepEqual([TEXTOS[lang].piezas, TEXTOS[lang].datos], [autor.piezas, autor.datos]);
    const firma = lee("piezas").piezas.autor;
    const suyos = TEXTOS_DE_FIRMA[lang];
    assert.deepEqual([suyos.rotulo, suyos.pagina], [firma.escritoPor, firma.suPagina]);
    assert.deepEqual([`${suyos.ultimo}{nombre}`, `${suyos.con}{nombres}.`], [firma.loUltimo, firma.con]);
    const { titulo, ...rotulos } = ROTULOS_DEL_EQUIPO[lang];
    assert.ok(titulo);
    assert.deepEqual(rotulos, secciones);
  }
});

test("«Lo esencial» llega en su caja en el HTML que lee Google", () => {
  const content = "<h2>Lo esencial</h2><ul><li><p>Uno</p></li><li><p>Dos</p></li></ul><p>x</p>";
  assert.match(piezaEnHtml({ title: "T", format: "noticia", content }, {}), /<section class="se-esencial"><h2>Lo esencial<\/h2>/);
});

test("el mapa del sitio lleva a quien tiene página, solo en español", () => {
  const mapa = mapaCompleto([], null, EQUIPO);
  assert.ok(mapa.includes("<loc>https://www.sureconomics.com/equipo/pablo-quintero</loc>"));
  assert.ok(!mapa.includes("/equipo/mala"));
  assert.ok(!mapaEnIngles([]).includes("/equipo/"));
});
