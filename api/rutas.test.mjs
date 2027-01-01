/**
 * Que cada ruta de la aplicación tenga su regla en `vercel.json`.
 *
 * Sin runtime de pruebas: `node api/rutas.test.mjs`, o `npm run test:rutas`.
 *
 * Desde la auditoría del 17-nov-2026 (B-11) el borde solo manda a la aplicación las
 * direcciones que existen; lo demás va a `api/no-encontrada.js`, con un 404. Una ruta
 * nueva en `src/routes.jsx` sin su línea en `vercel.json` se seguiría viendo bien (la
 * aplicación la pinta igual), pero respondería 404 y el buscador la olvidaría sin que
 * nadie lo notara. Esta prueba lo nota.
 *
 * Las reglas de la lista tienen la forma `/(expresión)` y van a `/app.html` (el shell; desde
 * el 18-nov-2026 no se llama `index.html`, ver `scripts/shell-como-app.mjs`): así se
 * pueden leer como expresiones de JavaScript sin la librería de Vercel
 * (`path-to-regexp`, con `strict`: la barra final no se da por supuesta).
 */
import { readFileSync } from "node:fs";

const leer = (ruta) => readFileSync(new URL(ruta, import.meta.url), "utf8");
const config = JSON.parse(leer("../vercel.json"));
const fuente = leer("../src/routes.jsx");

let fallos = 0;
const check = (nombre, ok, detalle) => {
  console.log(`  ${ok ? "ok " : "X  "} ${nombre}${detalle ? "  → " + detalle : ""}`);
  if (!ok) fallos++;
};

const lista = config.rewrites
  .filter((r) => r.destination === "/app.html" && !r.has && /^\/\(.*\)$/.test(r.source))
  .map((r) => new RegExp(`^\\/${r.source.slice(1)}$`));
const aLaAplicacion = (camino) => lista.some((rx) => rx.test(camino));
const a404 = (camino) => !aLaAplicacion(camino);

// Las rutas, con un valor de muestra en cada parámetro.
const muestra = (p) => p.replace(/:fecha/g, "2026-11-17").replace(/:edicion/g, "manana").replace(/:[A-Za-z]+/g, "una-de-prueba");
const caminos = (trozo) => [...trozo.matchAll(/path: "([^"]+)"/g)].map((m) => m[1]).filter((p) => p !== "*");
const publicas = fuente.slice(fuente.indexOf("const rutasPublicas"), fuente.indexOf("export const router"));
const [antesDeCuenta, cuenta] = publicas.split('path: "cuenta",');
const admin = fuente.slice(fuente.indexOf('path: "/admin",'));

const reales = ["/"];
for (const p of caminos(antesDeCuenta)) reales.push(`/${muestra(p)}`);
reales.push("/cuenta");
for (const p of caminos(cuenta)) reales.push(`/cuenta/${muestra(p)}`);
for (const r of [...reales]) reales.push(r === "/" ? "/en" : `/en${r}`);
reales.push("/admin", "/admin/login");
for (const p of caminos(admin)) if (!p.startsWith("/")) reales.push(`/admin/${muestra(p)}`);

console.log("cada ruta de src/routes.jsx va a la aplicación (con barra final, ver más abajo)");
check("se leyeron las rutas", reales.length > 100, `${reales.length}`);
for (const r of reales) {
  check(r, aLaAplicacion(r));
}

console.log("lo inventado no");
for (const r of ["/esta-pagina-no-existe", "/en/esta-pagina-no-existe", "/noticia", "/cuenta/no-existe", "/juegos/otro", "/wp-admin", "/en/en", "/noticias/a/b"]) {
  check(r, a404(r));
}

console.log("lo que va antes de la lista sigue ahí");
const fuentes = config.rewrites.map((r) => r.source);
check("las piezas, por su función", fuentes.includes("/:seccion(noticias|articulos|editorial|entrevistas|informes|podcast)/:slug"));
check("y la 404 al final", config.rewrites.at(-1).destination === "/api/no-encontrada");
// La portada, `/` y `/en`, por su función; con `?_s=1` (la función no pudo leer el shell),
// al archivo. `/` puede ir aquí porque el shell ya no se llama `index.html`: con él, Vercel
// servía el archivo antes de mirar las reescrituras.
const indice = (fuente, destino, conS) =>
  config.rewrites.findIndex((r) => r.source === fuente && r.destination === destino && Boolean(r.has) === conS);
const laLista = config.rewrites.findIndex((r) => r.source === "/((?:en/?)?)");
for (const [fuente, funcion] of [["/", "/api/portada"], ["/en{/}?", "/api/portada?lang=en"]]) {
  check(`${fuente}, por la función de la portada`, indice(fuente, funcion, false) !== -1);
  check(`${fuente}?_s=1, al archivo, antes`, indice(fuente, "/app.html", true) !== -1 && indice(fuente, "/app.html", true) < indice(fuente, funcion, false));
  check(`${fuente}: las dos antes de la lista`, indice(fuente, funcion, false) < laLista);
}
check("ningún destino a /index.html (ya no existe)", !JSON.stringify(config.rewrites).includes('"/index.html"'));
check("/index.html redirige a /", config.redirects.some((r) => r.source === "/index.html" && r.destination === "/"));
check("el build deja app.html", /vite build && node scripts\/shell-como-app\.mjs/.test(leer("../package.json")));
check("el shell viaja con las funciones", config.functions?.["api/*.js"]?.includeFiles === "dist/app.html");
check("/noticias a su listado", config.redirects.some((r) => r.source === "/noticias{/}?" && r.destination === "/articulos?formato=noticias"));

// —— El primer salto de una dirección, como lo da Vercel (25-nov-2026) ——
//
// Un simulador pequeño del borde: primero las redirecciones, en orden; después las
// reescrituras, en orden, mirando `has`. Lee las reglas con nombre de `vercel.json`
// (`/:seccion(noticias|…)/:slug`, `{/}?`) como lo hace Vercel (`path-to-regexp` con
// `strict` y distinguiendo mayúsculas). Devuelve a dónde va la dirección en un salto: una
// redirección (`estado` y `destino`) o lo que la sirve (`sirve`).
const comoRegex = (fuente) =>
  new RegExp(
    `^${fuente
      .replace(/\{\/\}\?/g, "/?")
      .replace(/(?<!\?):(\w+)\(/g, "(?<$1>")
      .replace(/(?<![?\w]):(\w+)(?![\w(])/g, "(?<$1>[^/#?]+?)")}$`
  );
const conParametros = (destino, grupos) =>
  destino.replace(/:(\w+)\*?/g, (todo, nombre) => (grupos && nombre in grupos ? grupos[nombre] ?? "" : todo));
const juntarConsulta = (destino, consulta) => {
  if (!consulta) return destino;
  return destino.includes("?") ? `${destino}&${consulta.slice(1)}` : `${destino}${consulta}`;
};
const primerSalto = (direccion) => {
  const [camino, resto] = direccion.split("?");
  const consulta = resto ? `?${resto}` : "";
  const claves = [...new URLSearchParams(consulta).keys()];
  for (const r of config.redirects) {
    const m = comoRegex(r.source).exec(camino);
    if (!m) continue;
    const estado = r.statusCode ?? (r.permanent ? 308 : 307);
    return { estado, destino: juntarConsulta(conParametros(r.destination, m.groups), consulta) };
  }
  for (const r of config.rewrites) {
    const m = comoRegex(r.source).exec(camino);
    if (!m) continue;
    if (r.has && !r.has.every((h) => h.type === "query" && claves.includes(h.key))) continue;
    return { sirve: juntarConsulta(conParametros(r.destination, m.groups), consulta) };
  }
  return { sirve: "404 de Vercel" };
};

console.log("una pieza en otra dirección llega a su función, que la manda a la buena");
const sirve = (direccion, esperado) => {
  const salto = primerSalto(direccion);
  check(`${direccion} → ${esperado}`, salto.sirve === esperado, JSON.stringify(salto));
};
sirve("/articulos/una-noticia", "/api/pieza?seccion=articulos&slug=una-noticia");
sirve("/en/editorial/una-noticia?utm_source=wa", "/api/pieza?seccion=editorial&slug=una-noticia&lang=en&utm_source=wa");
sirve("/noticias/una-noticia?_s=1", "/app.html?_s=1");
sirve("/articulo/una-pieza-vieja", "/api/pieza?seccion=articulo&slug=una-pieza-vieja");
sirve("/Noticias/una-noticia", "/api/pieza?seccion=Noticias&slug=una-noticia");
sirve("/en/NOTICIAS/una-noticia", "/api/pieza?seccion=NOTICIAS&slug=una-noticia&lang=en");
sirve("/noticias/Una-Noticia", "/api/pieza?seccion=noticias&slug=Una-Noticia");
// Con mayúsculas va a la función, que da la 404 si la sección no existe; sin ellas, la 404.
sirve("/Recetas/una", "/api/pieza?seccion=Recetas&slug=una");
sirve("/recetas/una", "/api/no-encontrada");
sirve("/en/Recetas", "/api/no-encontrada?lang=en");
check("/articulo/ ya no redirige a ciegas a /articulos/ (era una cadena con las noticias)",
  !config.redirects.some((r) => r.source.startsWith("/articulo/")));

// La barra final servía la aplicación vacía con 200: un «404 suave» que se podía indexar.
// Ahora cada ruta con barra va a la misma sin ella con una 301, en un salto; las piezas,
// por su función (`_barra=1`), que de paso corrige la sección si hace falta.
console.log("con barra final: a la misma sin barra, en un salto");
const esPieza = (r) => /^(?:\/en)?\/(?:noticias|articulos|editorial|entrevistas|informes|podcast|articulo)\/[^/]+$/.test(r);
for (const r of reales) {
  if (r === "/") continue;
  const salto = primerSalto(`${r}/`);
  // Si la dirección sin barra ya redirige (`/categoria/x`), con barra va al mismo destino.
  const sinBarra = primerSalto(r);
  const bien = esPieza(r)
    ? /^\/api\/pieza\?.*(_barra=1|seccion=articulo&)/.test(salto.sirve ?? "")
    : sinBarra.estado
      ? salto.estado === sinBarra.estado && salto.destino === sinBarra.destino
      : salto.estado === 301 && salto.destino === r;
  check(`${r}/`, bien, JSON.stringify(salto));
}
const salta = (direccion, estado, destino) => {
  const salto = primerSalto(direccion);
  check(`${direccion} → ${estado} ${destino}`, salto.estado === estado && salto.destino === destino, JSON.stringify(salto));
};
salta("/informes/?pagina=2&utm_source=wa", 301, "/informes?pagina=2&utm_source=wa");
salta("/en/articulos/?formato=noticias", 301, "/en/articulos?formato=noticias");
salta("/en/", 301, "/en");
salta("/cuenta/envios/12/editar/", 301, "/cuenta/envios/12/editar");
salta("/resumen/2026-11-24/manana/", 301, "/resumen/2026-11-24/manana");
// Las que ya redirigían con la barra siguen yendo directas a su destino con 308 permanente.
salta("/noticias/", 308, "/articulos?formato=noticias");
salta("/en/podcast/", 308, "/en/audiovisual?ver=podcast");
salta("/categoria/finanzas/", 308, "/explorar");
sirve("/sitemap-en.xml", "/api/sitemap?tipo=en");
sirve("/noticias/una-noticia/?utm_source=wa", "/api/pieza?seccion=noticias&slug=una-noticia&_barra=1&utm_source=wa");
sirve("/en/informes/un-informe/", "/api/pieza?seccion=informes&slug=un-informe&lang=en&_barra=1");
sirve("/Noticias/una-noticia/", "/api/pieza?seccion=Noticias&slug=una-noticia");
sirve("/articulo/una-pieza-vieja/", "/api/pieza?seccion=articulo&slug=una-pieza-vieja");
sirve("/en/articulo/una-pieza-vieja", "/api/pieza?seccion=articulo&slug=una-pieza-vieja&lang=en");
// Lo que no se toca: la portada, las funciones, los datos, los archivos.
for (const r of ["/", "/api/pieza/", "/datos/posts/", "/media/image/x/", "/assets/", "/.well-known/x/"]) {
  check(`${r}: sin redirección de barra`, !primerSalto(r).estado, JSON.stringify(primerSalto(r)));
}
// Lo que no existe sigue sin existir: con barra, un salto y la 404 (y en un nombre de
// sección inventado con mayúsculas, la 404 de la función sin saltos).
salta("/esta-no-existe/", 301, "/esta-no-existe");
check("/esta-no-existe sin barra: la 404", primerSalto("/esta-no-existe").sirve === "/api/no-encontrada");
sirve("/Recetas/una/", "/api/pieza?seccion=Recetas&slug=una");

// Las páginas fijas en inglés (`/en/informes`) salían con `lang="es"`, sin canónica ni
// `hreflang`: ahora pasan por `api/pagina.js`. Las mismas que su lista `PAGINAS`.
console.log("las páginas fijas en español e inglés, por su función (salvo /entorno, con tarjeta propia)");
const { PAGINAS } = await import("./pagina.js");
const reglaEn = config.rewrites.find((r) => r.destination === "/api/pagina?ruta=:ruta&lang=en");
const reglaEs = config.rewrites.find((r) => r.destination === "/api/pagina?ruta=:ruta&lang=es");
const enLaRegla = new Set((reglaEn?.source.match(/^\/en\/:ruta\(([^)]+)\)$/)?.[1] ?? "").split("|"));
const enLaReglaEs = new Set((reglaEs?.source.match(/^\/:ruta\(([^)]+)\)$/)?.[1] ?? "").split("|"));
check("la regla de vercel.json (/en) y PAGINAS son la misma lista",
  enLaRegla.size === PAGINAS.size && [...PAGINAS].every((p) => enLaRegla.has(p)), [...enLaRegla].join(","));
check("la regla de vercel.json (ES) cubre todas las fijas salvo entorno (que va antes a api/pieza)",
  enLaReglaEs.size === PAGINAS.size - 1 && [...PAGINAS].every((p) => p === "entorno" || enLaReglaEs.has(p)), [...enLaReglaEs].join(","));
for (const p of PAGINAS) {
  sirve(`/en/${p}`, `/api/pagina?ruta=${p}&lang=en`);
  if (p === "entorno") {
    sirve("/entorno", "/api/pieza?seccion=entorno");
  } else {
    sirve(`/${p}`, `/api/pagina?ruta=${p}&lang=es`);
    sirve(`/${p}?_s=1`, `/app.html?_s=1`);
  }
}
sirve("/articulos?formato=noticias", "/api/pagina?ruta=articulos&lang=es&formato=noticias");
sirve("/en/articulos?formato=noticias", "/api/pagina?ruta=articulos&lang=en&formato=noticias");
sirve("/en/informes?_s=1", "/app.html?_s=1");
sirve("/en/cuenta/entrar", "/app.html");
// Última hora no se indexa: lo dice el servidor, y no solo la página al cargar.
sirve("/ultima-hora", "/api/pagina?ruta=ultima-hora&lang=es");
sirve("/articulos?formato=noticias&pagina=2", "/api/pagina?ruta=articulos&lang=es&formato=noticias&pagina=2");
// La consulta privada: solo con una clave de verdad, y solo en español.
sirve("/consulta/k7QmZp2xV9aB", "/app.html");
check("/consulta sin clave no existe", primerSalto("/consulta/x").sirve === "/api/no-encontrada");
check("/en/consulta no existe", primerSalto("/en/consulta/k7QmZp2xV9aB").sirve.startsWith("/api/no-encontrada"));
check("/entorno sigue con su tarjeta (api/pieza)", primerSalto("/entorno").sirve === "/api/pieza?seccion=entorno");

if (fallos) {
  console.log(`\n${fallos} fallo(s)`);
  process.exit(1);
}
console.log("\ntodo bien");
