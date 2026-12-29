/**
 * Los mapas del sitio, con la API simulada. `node api/sitemap.test.mjs`, o `npm run test:sitemap`.
 */
import handler, { SECCION_DE, enIngles, esInglesRevisado, mapaCompleto, mapaDeNoticias, mapaEnIngles, urlDe } from "./sitemap.js";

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
  return r;
};

const AHORA = Date.parse("2026-10-05T18:00:00Z");
const pieza = (n, horasAtras, extra = {}) => ({
  slug: `pieza-${n}`,
  format: n % 2 ? "noticia" : "articulo",
  title: `Titular ${n} & "comillas"`,
  published_at: new Date(AHORA - horasAtras * 3600 * 1000).toISOString(),
  updated_at: new Date(AHORA - horasAtras * 3600 * 1000 + 60000).toISOString(),
  ...extra,
});

// 1. La dirección de cada pieza, por formato.
check("noticia -> /noticias/slug", urlDe({ format: "noticia", slug: "a" }) === "https://www.sureconomics.com/noticias/a");
check("formato desconocido -> nada", urlDe({ format: "otro", slug: "a" }) === null);

// 2. El mapa completo.
const piezas = [pieza(1, 2), pieza(2, 30), pieza(3, 100)];
const completo = mapaCompleto(piezas);
check("es XML de sitemap", completo.startsWith('<?xml') && completo.includes("sitemaps.org/schemas/sitemap/0.9"));
check("lleva las tres piezas", ["pieza-1", "pieza-2", "pieza-3"].every((s) => completo.includes(s)));
check("lleva la portada", completo.includes("<loc>https://www.sureconomics.com/</loc>"));
check("ni cuenta ni panel", !completo.includes("/cuenta") && !completo.includes("/admin"));
check("con su última edición", completo.includes("<lastmod>"));
check("las consultas escapadas", completo.includes("/articulos?formato=noticias"));
check("sitemap.xml solo declara <loc> en español (el inglés va a sitemap-en.xml)", !/<loc>https:\/\/www\.sureconomics\.com\/en(?:\/|<)/.test(completo));
check("las páginas fijas enlazan su par en inglés con hreflang", completo.includes('hreflang="en" href="https://www.sureconomics.com/en/informes"') && completo.includes('hreflang="x-default" href="https://www.sureconomics.com/informes"'));
check("las piezas sin versión en inglés no declaran /en", !completo.includes("/en/noticias/pieza-1"));
const automatica = mapaCompleto([{ ...pieza(1, 2), en_ingles: true, traduccion_automatica: true }]);
const revisada = mapaCompleto([{ ...pieza(1, 2), en_ingles: true, traduccion_automatica: false }]);
const aMedias = mapaCompleto([{ ...pieza(1, 2), title_en: "Piece one", en_ingles: false }]);
check("una traducción a medias no entra en inglés", !aMedias.includes("/en/noticias/pieza-1"));
check("una traducción automática sin revisar NO declara hreflang a /en", !automatica.includes("/en/noticias/pieza-1") && !esInglesRevisado({ en_ingles: true, traduccion_automatica: true }));
check("una traducción revisada sí enlaza su hreflang /en en sitemap.xml", revisada.includes('hreflang="en" href="https://www.sureconomics.com/en/noticias/pieza-1"') && esInglesRevisado({ en_ingles: true, traduccion_automatica: false }));
const mapaEn = mapaEnIngles([
  { ...pieza(1, 2), en_ingles: true, traduccion_automatica: true },
  { ...pieza(3, 4), en_ingles: true, traduccion_automatica: false },
]);
check("sitemap-en.xml lleva las páginas fijas en inglés", mapaEn.includes("<loc>https://www.sureconomics.com/en</loc>") && mapaEn.includes("<loc>https://www.sureconomics.com/en/informes</loc>"));
check("sitemap-en.xml excluye traducciones automáticas sin revisar", !mapaEn.includes("pieza-1"));
check("sitemap-en.xml incluye piezas con traducción revisada", mapaEn.includes("<loc>https://www.sureconomics.com/en/noticias/pieza-3</loc>"));
check("dentro de cada <url> solo etiquetas, sin texto suelto", !/<\/loc>[^<\s]/.test(completo) && !/<url>[^<\s]/.test(completo) && !/<\/loc>[^<\s]/.test(mapaEn));
check("enIngles", enIngles("/") === "/en" && enIngles("/articulos?formato=noticias") === "/en/articulos?formato=noticias");

check("sin publicar, el Termómetro no está en el mapa", !completo.includes("/termometro") && !mapaEn.includes("/termometro"));

// 3. El de noticias: solo 48 horas, y escapado.
const noticias = mapaDeNoticias(piezas, AHORA);
check("noticias: solo las de 48 h", noticias.includes("pieza-1") && noticias.includes("pieza-2") && !noticias.includes("pieza-3"));
check("noticias: nombre del medio e idioma", noticias.includes("<news:name>SurEconomics</news:name>") && noticias.includes("<news:language>es</news:language>"));
check("noticias: título escapado", noticias.includes("Titular 1 &amp; &quot;comillas&quot;"));

// 4. El manejador pide todas las páginas de la API. Sin el equipo, el mapa sale igual (abajo).
const conFetch = async (impl, fn) => {
  const previo = globalThis.fetch;
  globalThis.fetch = impl;
  try { return await fn(); } finally { globalThis.fetch = previo; }
};
const pedidas = [];
const EQUIPO = { ok: true, status: 200, json: async () => ({ data: { personas: [{ slug: "ana-perez", con_pagina: true }] } }) };
const TERMOMETRO = { ok: true, status: 200, json: async () => ({ data: { actualizado: "2026-12-24T13:17:07+00:00" } }) };
await conFetch(async (url) => {
  if (String(url).endsWith("/termometro/resumen")) return TERMOMETRO;
  if (String(url).endsWith("/equipo")) return EQUIPO;
  pedidas.push(String(url));
  const n = Number(new URL(url).searchParams.get("page"));
  return { ok: true, status: 200, json: async () => ({ meta: { pages: 3 }, data: [pieza(n * 10, 1)] }) };
}, async () => {
  const res = respuestaFalsa();
  await handler({ query: {} }, res);
  check("y la gente del equipo con página", String(res.body).includes("/equipo/ana-perez</loc>"));
  check("pide las tres páginas", pedidas.length === 3, pedidas.map((u) => new URL(u).searchParams.get("page")).join(","));
  check("200 con XML", res.code === 200 && res.headers["Content-Type"].startsWith("application/xml"));
  check("con el Termómetro publicado, sus nueve páginas en español y con su fecha",
    (res.body.match(/\/termometro/g) ?? []).length === 9 &&
      res.body.includes("<loc>https://www.sureconomics.com/termometro</loc><lastmod>2026-12-24T13:17:07+00:00</lastmod>") &&
      res.body.includes("/termometro/tasa-de-riesgo<") && !res.body.includes("/en/termometro"));
  check("y las piezas de las tres", ["pieza-10", "pieza-20", "pieza-30"].every((s) => res.body.includes(s)));
  check("se cachea en el borde", /s-maxage=1800/.test(res.headers["Cache-Control"]));
  const resEn = respuestaFalsa();
  await handler({ query: { tipo: "en" } }, resEn);
  check("handler tipo=en sirve sitemap-en.xml", resEn.code === 200 && resEn.body.includes("<loc>https://www.sureconomics.com/en</loc>"));
});

// 5. Si la API cae, 503 y no un mapa a medias.
await conFetch(async () => { throw new Error("ECONNREFUSED"); }, async () => {
  const res = respuestaFalsa();
  await handler({ query: { tipo: "noticias" } }, res);
  check("API caída: 503 con Retry-After", res.code === 503 && res.headers["Retry-After"]);
});

// 6. Solo direcciones canónicas (25-nov-2026): las mismas a las que redirige `pieza.js`.
// Revisado en producción ese día: 2.237 direcciones, ninguna con barra final, ninguna con
// mayúsculas y cada pieza en la sección de su formato. Esto vigila que siga así.
{
  const { SECCION_DE_FORMATO } = await import("./_comun.js");
  const { seccionDeLaPieza } = await import("./pieza.js");
  check("sección por formato: la misma tabla que la redirección",
    JSON.stringify(SECCION_DE) === JSON.stringify(SECCION_DE_FORMATO), JSON.stringify(SECCION_DE));
  const variadas = ["noticia", "articulo", "editorial", "entrevista", "informe", "podcast"].map((format, i) => ({
    ...pieza(i, 1), format, en_ingles: i % 2 === 0, traduccion_automatica: false,
  }));
  const mapa = mapaCompleto([...variadas, { ...pieza(9, 1), format: "otro" }]);
  const mapaIngles = mapaEnIngles([...variadas, { ...pieza(9, 1), format: "otro" }]);
  const locs = [...mapa.matchAll(/<loc>([^<]+)<\/loc>/g), ...mapaIngles.matchAll(/<loc>([^<]+)<\/loc>/g)]
    .map((m) => m[1].replace(/&amp;/g, "&"));
  const caminos = locs.map((u) => new URL(u).pathname);
  check("ninguna con barra final (salvo la portada)", caminos.every((c) => c === "/" || !c.endsWith("/")),
    caminos.filter((c) => c !== "/" && c.endsWith("/")).join(" "));
  check("ninguna con mayúsculas", caminos.every((c) => c === c.toLowerCase()));
  check("ninguna repetida", new Set(locs).size === locs.length);
  check("todas en www.sureconomics.com", locs.every((u) => u.startsWith("https://www.sureconomics.com/")));
  check("un formato desconocido no entra (no hay dirección buena que dar)", !mapa.includes("pieza-9"));
  const malas = variadas.filter((p) => {
    const suyas = caminos.filter((c) => c.endsWith(`/${p.slug}`));
    const buena = `/${seccionDeLaPieza(p, null)}/${p.slug}`;
    return !suyas.length || suyas.some((c) => c !== buena && c !== `/en${buena}`);
  });
  check("cada pieza en la sección de su formato, la que da 200", malas.length === 0, malas.map((p) => p.format).join(","));
  check("el de noticias, igual", [...mapaDeNoticias(variadas, AHORA).matchAll(/<loc>([^<]+)<\/loc>/g)]
    .every((m) => variadas.some((p) => m[1] === `https://www.sureconomics.com/${seccionDeLaPieza(p, null)}/${p.slug}`)));
}

await conFetch(async (url) => {
  if (String(url).endsWith("/equipo")) throw new Error("caído");
  if (String(url).endsWith("/termometro/resumen")) return TERMOMETRO;
  return { ok: true, status: 200, json: async () => ({ meta: { pages: 1 }, data: [pieza(7, 1)] }) };
}, async () => {
  const res = respuestaFalsa();
  await handler({ query: {} }, res);
  check("sin el equipo, el mapa sale con las piezas", res.code === 200 && res.body.includes("pieza-7") && !res.body.includes("/equipo/"));
});

console.log(fallos ? `\n  ${fallos} fallo(s)` : "\n  todo verde");
process.exit(fallos ? 1 : 0);
