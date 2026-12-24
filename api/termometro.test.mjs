/**
 * El HTML del Termómetro (`api/termometro.js`), con el shell y la API simulados.
 * `node api/termometro.test.mjs`, o `npm run test:og`.
 */
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { olvidarShell } from "./_comun.js";
import handler, { paginaDe } from "./termometro.js";
import { AREAS, SUBPAGINAS } from "../src/features/entorno/frases.js";

const SHELL = `<!doctype html>
<html lang="es">
  <head>
    <meta charset="UTF-8" />
    <meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1" />
    <title>SurEconomics — Economía, mercados e inversión</title>
    <!-- og:generico -->
    <meta property="og:locale" content="es_LA" />
    <meta property="og:image" content="https://www.sureconomics.com/brand/og-default.jpg" />
    <!-- /og:generico -->
  </head>
  <body><div id="root"></div><script src="/assets/index-abc123.js"></script></body>
</html>`;

let fallos = 0;
const check = (nombre, ok, detalle) => {
  console.log(`  ${ok ? "ok " : "X  "} ${nombre}${detalle ? "  → " + detalle : ""}`);
  if (!ok) fallos++;
};
const respuestaFalsa = () => {
  const r = { headers: {}, code: 0, body: "" };
  r.setHeader = (k, v) => { r.headers[k] = v; };
  r.status = (c) => { r.code = c; return r; };
  r.send = (b) => { r.body = b; return r; };
  r.redirect = (c, destino) => { r.code = c; r.location = destino; return r; };
  return r;
};
const carpeta = mkdtempSync(join(tmpdir(), "se-termo-"));
const archivo = join(carpeta, "app.html");
writeFileSync(archivo, SHELL);
process.env.SHELL_ARCHIVO = archivo;

const grabada = (n) => JSON.parse(readFileSync(new URL(`../src/pruebas/respuestas/entorno/publico-${n}.json`, import.meta.url), "utf8")).respuesta;
const contesta = (que) => {
  if (que.startsWith("areas/")) return { ...grabada("area-pol"), data: { ...grabada("area-pol").data, area: { ...grabada("area-pol").data.area, id: que.slice(6).toUpperCase() } } };
  return grabada(que);
};
const encendido = async (url) => ({ ok: true, status: 200, json: async () => contesta(String(url).split("/termometro/")[1]) });
const pedir = async (query, red = encendido) => {
  olvidarShell();
  globalThis.fetch = red;
  const res = respuestaFalsa();
  await handler({ query }, res);
  return res;
};
const canonicaDe = (h) => (h.match(/<link rel="canonical" href="([^"]+)"/) || [])[1];
const fichaDe = (h) => JSON.parse(h.match(/<script type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/)[1]);

console.log("la página principal");
const p = await pedir({ pagina: "" });
check("200 y guardada en el borde", p.code === 200 && /s-maxage=600/.test(p.headers["Cache-Control"]));
check("un solo h1, con su nombre", p.body.split("<h1").length === 2 && p.body.includes("<h1>Termómetro de Venezuela</h1>"));
check("las cifras del día, en el HTML", p.body.includes("48,9") && p.body.includes("28,0"));
check("los doce hechos y las seis áreas, enlazadas", (p.body.match(/<ol>[\s\S]*?<\/ol>/)[0].match(/<li>/g) ?? []).length === 12 && AREAS.every((a) => p.body.includes(`href="/termometro/${a.slug}"`)));
check("la noticia del día y la cuenta, también para quien no ejecuta JavaScript", p.body.includes("15,9 puntos más que hace un año") && p.body.includes("Riesgo país</strong>: 24,5"));
check("canónica propia e indexable", canonicaDe(p.body) === "https://www.sureconomics.com/termometro" && !/noindex/.test(p.body));
const grafo = fichaDe(p.body)["@graph"];
check("ficha: página, migas y conjunto de datos", ["WebPage", "BreadcrumbList", "Dataset"].every((t) => grafo.some((g) => g["@type"] === t)));
check("la serie empieza en 2019", grafo.find((g) => g["@type"] === "Dataset").temporalCoverage.startsWith("2019-01-03/2026-12-24"));
check("la imagen es la suya", p.body.includes("https://www.sureconomics.com/brand/og-termometro.jpg"));
const datos = JSON.parse(p.body.match(/<script type="application\/json" id="se-termometro">([\s\S]*?)<\/script>/)[1]);
check("los datos viajan con la forma que lee la página", datos.lectura === "portada" && datos.respuesta.resumen.general && datos.respuesta.historia.serie.length > 0);

console.log("las demás");
const titulos = new Set();
for (const s of SUBPAGINAS) {
  const r = await pedir({ pagina: s });
  titulos.add(r.body.match(/<title>([^<]*)/)[1]);
  check(s, r.code === 200 && canonicaDe(r.body) === `https://www.sureconomics.com/termometro/${s}` && !/undefined|NaN/.test(r.body.split('id="se-termometro"')[0]) && r.body.includes("<h1>"));
}
check("cada una con su título", titulos.size === SUBPAGINAS.length);
check("las direcciones", paginaDe("tasa-de-riesgo") === "tasa" && paginaDe("politico") === "POL" && paginaDe("x") === null);
check("una inventada: 404", (await pedir({ pagina: "inventada" })).code === 404);

console.log("en inglés");
const en = await pedir({ pagina: "", lang: "en" });
check("sin índice, sin hreflang, en inglés", /noindex/.test(en.body) && !/hreflang/.test(en.body) && /<html lang="en"/.test(en.body) && en.body.includes("48.9"));

console.log("cuando algo falta");
const apagado = await pedir({ pagina: "" }, async (url) => String(url).endsWith("resumen") ? { ok: true, status: 200, json: async () => ({ success: true }) } : { ok: false, status: 404 });
check("apagado: 404, sin índice y sin canónica", apagado.code === 404 && /noindex/.test(apagado.body) && !canonicaDe(apagado.body));
check("apagado: se guarda poco, para que encenderlo se note", /s-maxage=30\b/.test(apagado.headers["Cache-Control"]));
const caida = await pedir({ pagina: "" }, async () => { throw new Error("sin red"); });
check("API caída: la aplicación con su título, sin cifras ni noindex", caida.code === 200 && caida.body.includes("Termómetro de Venezuela") && !caida.body.includes("se-termometro") && !/noindex/.test(caida.body) && /s-maxage=30\b/.test(caida.headers["Cache-Control"]));
const malo = grabada("area-pol");
malo.data.publicaciones = [{ fecha: "2026-12-01", titulo: '<img src=x onerror="a()">', fuente: "x", url: "javascript:alert(1)" }];
const inyeccion = await pedir({ pagina: "politico" }, async () => ({ ok: true, status: 200, json: async () => malo }));
check("un titular con HTML se escapa y un enlace raro no se enlaza", !inyeccion.body.includes("<img src=x") && !inyeccion.body.includes('href="javascript'));
writeFileSync(archivo, "<html>otra cosa</html>");
const ajeno = await pedir({ pagina: "politico", utm_source: "x" });
check("sin nuestro shell: al archivo estático, con lo que traía", ajeno.code === 307 && ajeno.location === "/termometro/politico?utm_source=x&_s=1", ajeno.location);

console.log(fallos ? `\n  ${fallos} fallo(s)` : "\n  todo verde");
process.exit(fallos ? 1 : 0);
