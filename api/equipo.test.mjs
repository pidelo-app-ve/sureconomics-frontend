// La página de quien firma (`api/equipo.js`): entera en el HTML, sin inventar nada.
import assert from "node:assert/strict";
import test from "node:test";
import { AUTORES, autorPorSlug } from "../src/config/autores.js";
import { armarAutor, autorEnHtml, fichaDeAutor, personaDe } from "./equipo.js";
import { fichaDeNoticia, piezaEnHtml } from "./pieza.js";
import { mapaCompleto, mapaEnIngles } from "./sitemap.js";

const SHELL =
  '<!doctype html><html lang="es"><head><title>SurEconomics</title><meta name="description" content="x" /></head><body><div id="root"></div></body></html>';
const PIEZAS = [{ slug: "una", format: "articulo", title: 'La "tasa" & <b>el dólar</b>', published_at: "2026-12-20T12:00:00+00:00" }];
const pablo = autorPorSlug("pablo-quintero");

test("lleva nombre, cargo, línea, LinkedIn y sus piezas, con el texto escapado", () => {
  const html = autorEnHtml(pablo, PIEZAS);
  assert.match(html, /<h1 class="se-autor__nombre">Pablo Quintero<\/h1>/);
  assert.match(html, /Editor en Jefe/);
  assert.match(html, /href="\/articulos\/una">La &quot;tasa&quot; &amp; &lt;b&gt;el dólar&lt;\/b&gt;<\/a>/);
  assert.ok(html.includes(pablo.linkedin));
  assert.ok(!autorEnHtml(pablo, []).includes("se-newslist"));
});

test("en español se indexa y en inglés no", () => {
  assert.ok(!/noindex/.test(armarAutor(SHELL, { autor: pablo, piezas: PIEZAS })));
  assert.match(armarAutor(SHELL, { autor: pablo, piezas: PIEZAS, lang: "en" }), /noindex/);
});

test("la ficha es un ProfilePage con la persona; la redacción no es una persona", () => {
  const [pagina] = fichaDeAutor(pablo, PIEZAS)["@graph"];
  assert.equal(pagina["@type"], "ProfilePage");
  assert.equal(pagina.mainEntity.jobTitle, "Editor en Jefe");
  assert.equal(pagina.hasPart[0].url, "https://www.sureconomics.com/articulos/una");
  const casa = fichaDeAutor(autorPorSlug("redaccion"), [])["@graph"][0];
  assert.equal(casa.about["@type"], "Organization");
  assert.equal(casa.hasPart, undefined);
});

test("la pieza enlaza a quien firma, salvo que firme un lector con el mismo nombre", () => {
  const pieza = { title: "T", format: "articulo", content: "<p>x</p>", byline: "Saul Benarroch", topics: [] };
  const autor = fichaDeNoticia(pieza, { url: "https://www.sureconomics.com/articulos/t" }).author;
  assert.deepEqual(autor, personaDe(autorPorSlug("saul-benarroch")));
  assert.equal(autor.jobTitle, "Colaborador");
  assert.match(piezaEnHtml(pieza, {}), /<a href="\/equipo\/saul-benarroch" rel="author">Saúl Benarroch<\/a>/);
  const lector = { ...pieza, firma_de_colaborador: true };
  assert.deepEqual(fichaDeNoticia(lector, { url: "u" }).author, { "@type": "Person", name: "Saul Benarroch" });
  assert.ok(!piezaEnHtml(lector, {}).includes("/equipo/"));
});

test("«Lo esencial» llega en su caja en el HTML que lee Google", () => {
  const content = "<h2>Lo esencial</h2><ul><li><p>Uno</p></li><li><p>Dos</p></li></ul><p>x</p>";
  assert.match(piezaEnHtml({ title: "T", format: "noticia", content }, {}), /<section class="se-esencial"><h2>Lo esencial<\/h2>/);
});

test("el mapa del sitio lleva a todos los autores, solo en español", () => {
  for (const a of AUTORES) assert.ok(mapaCompleto([]).includes(`<loc>https://www.sureconomics.com/equipo/${a.slug}</loc>`));
  assert.ok(!mapaEnIngles([]).includes("/equipo/"));
});
