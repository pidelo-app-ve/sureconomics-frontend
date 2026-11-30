/**
 * Las tallas que se piden de una foto de nuestro bucket. `node src/lib/fotoDePieza.test.mjs`.
 *
 * Lo que se vigila: que nunca se pida una talla que el backend no genera (un 404 deja la
 * tarjeta sin foto), que las pequeñas solo salgan donde se piden y de un JPEG, y que con
 * ellas vaya la original para quien necesite más.
 */
import {
  cuerpoConTallas,
  fotoDePortada,
  fotoPequena,
  imagenAncho,
  imagenSrcSet,
  miniatura,
  tallasHastaLaOriginal,
  tallasPequenas,
} from "./fotoDePieza.js";

let fallos = 0;
const check = (nombre, ok, detalle) => {
  console.log(`  ${ok ? "ok " : "X  "} ${nombre}${detalle !== undefined && !ok ? "  → " + JSON.stringify(detalle) : ""}`);
  if (!ok) fallos++;
};

const FOTO = "/media/image/2026/11/foto-abc.jpg";

console.log("imagenSrcSet");
check("las de siempre, sin cambios",
  imagenSrcSet(FOTO, [400], 1920) ===
    "/media/image/2026/11/foto-abc-640.jpg 640w, /media/image/2026/11/foto-abc-1100.jpg 1100w, /media/image/2026/11/foto-abc-1400.jpg 1400w",
  imagenSrcSet(FOTO, [400], 1920));
check("una foto de menos de 640 no tiene tallas", imagenSrcSet(FOTO, [400], 600) === null);
check("con las pequeñas y la original, la de 600 se sirve a 160, 320 o entera",
  imagenSrcSet(FOTO, [400], 600, { pequenas: true, original: true }) ===
    "/media/image/2026/11/foto-abc-160.jpg 160w, /media/image/2026/11/foto-abc-320.jpg 320w, /media/image/2026/11/foto-abc.jpg 600w",
  imagenSrcSet(FOTO, [400], 600, { pequenas: true, original: true }));
check("las pequeñas solo de un JPEG (un PNG o un WebP de antes no las tiene)",
  imagenSrcSet("/media/image/2026/10/portada.png", [400], 1536, { pequenas: true }) ===
    imagenSrcSet("/media/image/2026/10/portada.png", [400], 1536));
check("la tira de un anuncio lleva la original al final",
  imagenSrcSet("/media/image/2026/09/tira.jpg", null, 2912, { original: true })
    .endsWith(", /media/image/2026/09/tira.jpg 2912w"));
check("un SVG no tiene tallas", imagenSrcSet("/media/image/2026/11/banner.svg", null, 2912, { original: true }) === null);
check("un GIF tampoco: si es animado no se le hacen", imagenSrcSet("/media/image/2026/11/anim.gif", [400], 1200) === null);
check("Cloudinary sigue como estaba",
  imagenSrcSet("https://res.cloudinary.com/x/image/upload/v1/a.jpg", [400], null, { pequenas: true, original: true }) ===
    "https://res.cloudinary.com/x/image/upload/f_auto,q_auto,c_fill,w_400/v1/a.jpg 400w");

console.log("fotoPequena");
check("el retrato de 553 px pide su talla de 320 (a 56 px en una pantalla 3x, la de 160 no llega)",
  fotoPequena("/media/image/2026/11/leonardo-abc.jpg", 553) === "/media/image/2026/11/leonardo-abc-320.jpg");
check("uno de 300 px, la de 160, que es la que tiene", fotoPequena(FOTO, 300) === "/media/image/2026/11/foto-abc-160.jpg");
check("sin ancho, o de 160 o menos, la original", fotoPequena(FOTO, null) === null && fotoPequena(FOTO, 160) === null);
check("de fuera o de otro formato, nada",
  fotoPequena("https://otro.example/a.jpg", 900) === null && fotoPequena("/media/image/a.png", 900) === null);

console.log("tallasPequenas");
check("el retrato de 553 px ofrece la de 160 y la de 320, y el navegador elige",
  tallasPequenas("/media/image/2026/11/leonardo-abc.jpg", 553) ===
    "/media/image/2026/11/leonardo-abc-160.jpg 160w, /media/image/2026/11/leonardo-abc-320.jpg 320w");
check("uno de 300 px, solo la de 160 (la de 320 no existe)",
  tallasPequenas(FOTO, 300) === "/media/image/2026/11/foto-abc-160.jpg 160w");
check("sin ancho, de fuera o de otro formato, nada (va la original, como en fotoPequena)",
  tallasPequenas(FOTO, null) === null && tallasPequenas("https://otro.example/a.jpg", 900) === null &&
    tallasPequenas("/media/image/a.png", 900) === null);

console.log("tallasHastaLaOriginal");
check("una de 900: la de 640 y la original, para quien necesite más",
  tallasHastaLaOriginal(FOTO, 900) === "/media/image/2026/11/foto-abc-640.jpg 640w, /media/image/2026/11/foto-abc.jpg 900w");
check("una de 1400: hasta la de 1100 y la original",
  tallasHastaLaOriginal(FOTO, 1400) ===
    "/media/image/2026/11/foto-abc-640.jpg 640w, /media/image/2026/11/foto-abc-1100.jpg 1100w, /media/image/2026/11/foto-abc.jpg 1400w");
check("el PNG de 1.536 de la redacción: sin la original (la de 1400 basta)",
  tallasHastaLaOriginal("/media/image/2026/11/p.png", 1536) ===
    "/media/image/2026/11/p-640.png 640w, /media/image/2026/11/p-1100.png 1100w, /media/image/2026/11/p-1400.png 1400w");
check("sin ancho guardado (pieza vieja): nada, la original como antes",
  tallasHastaLaOriginal(FOTO, null) === null && tallasHastaLaOriginal(FOTO, undefined) === null && tallasHastaLaOriginal(FOTO, 0) === null);
check("de menos de 640, SVG, GIF o de fuera: nada",
  tallasHastaLaOriginal(FOTO, 599) === null && tallasHastaLaOriginal("/media/image/2026/11/g.svg", 1200) === null &&
    tallasHastaLaOriginal("/media/image/2026/11/a.gif", 1200) === null && tallasHastaLaOriginal("https://otro.example/a.jpg", 1200) === null);
check("sin URL: nada", tallasHastaLaOriginal(null, 900) === null && tallasHastaLaOriginal("", 900) === null);

console.log("imagenAncho (el src): una talla, no la original");
const GRANDE = "/media/image/2026/11/t22b6-98039ed74c3d.jpg"; // la de 7.457 px y 4 MB del 30-nov
check("una tarjeta (800) pide la de 640", imagenAncho(GRANDE, 800, 7457) === "/media/image/2026/11/t22b6-98039ed74c3d-640.jpg");
check("la apertura (1200) pide la de 1100", imagenAncho(GRANDE, 1200, 7457) === "/media/image/2026/11/t22b6-98039ed74c3d-1100.jpg");
check("la cabecera (1400) pide la de 1400", imagenAncho(GRANDE, 1400, 7457) === "/media/image/2026/11/t22b6-98039ed74c3d-1400.jpg");
check("una miniatura (320) pide la menor de las de siempre, 640",
  imagenAncho(GRANDE, 320, 7457) === "/media/image/2026/11/t22b6-98039ed74c3d-640.jpg");
check("nunca una que no existe: una de 1200 a 1400 da la de 1100",
  imagenAncho("/media/image/2026/11/p.png", 1400, 1200) === "/media/image/2026/11/p-1100.png");
check("una de 1400 justa no tiene la de 1400 (solo menores que la original)",
  imagenAncho(FOTO, 1400, 1400) === "/media/image/2026/11/foto-abc-1100.jpg");
check("sin ancho conocido, de 640 o menos, SVG o GIF: la original, como antes",
  imagenAncho(FOTO, 800, null) === FOTO && imagenAncho(FOTO, 800) === FOTO && imagenAncho(FOTO, 800, 640) === FOTO &&
    imagenAncho("/media/image/2026/11/g.svg", 800, 2000) === "/media/image/2026/11/g.svg" &&
    imagenAncho("/media/image/2026/11/a.gif", 800, 2000) === "/media/image/2026/11/a.gif");
check("de fuera, tal cual; Cloudinary, como siempre",
  imagenAncho("https://otro.example/a.jpg", 800, 2000) === "https://otro.example/a.jpg" &&
    imagenAncho("https://res.cloudinary.com/x/image/upload/v1/a.jpg", 800, 2000) ===
      "https://res.cloudinary.com/x/image/upload/f_auto,q_auto,c_fill,w_800/v1/a.jpg");
check("la cabecera de la pieza: src en la de 1400, el srcset de siempre",
  fotoDePortada(GRANDE, 7457, 4974).src === "/media/image/2026/11/t22b6-98039ed74c3d-1400.jpg" &&
    fotoDePortada(GRANDE, 7457, 4974).srcSet === imagenSrcSet(GRANDE, null, 7457));

console.log("cuerpoConTallas");
const CUERPO_IMG =
  '<p>a</p><figure><img src="/media/image/2026/11/g-abc.jpg" srcset="/media/image/2026/11/g-abc-640.jpg 640w, ' +
  '/media/image/2026/11/g-abc-1100.jpg 1100w, /media/image/2026/11/g-abc-1400.jpg 1400w" sizes="612px" alt="x"></figure>';
check("la foto del cuerpo pide en src la mayor talla de su srcset",
  cuerpoConTallas(CUERPO_IMG) === CUERPO_IMG.replace('src="/media/image/2026/11/g-abc.jpg"', 'src="/media/image/2026/11/g-abc-1400.jpg"'),
  cuerpoConTallas(CUERPO_IMG));
const SIN_SRCSET = '<img src="/media/image/2026/11/g-abc.jpg" alt="">';
const DE_FUERA = '<img src="https://otro.example/a.jpg" srcset="https://otro.example/a-640.jpg 640w">';
const AJENA = '<img src="/media/image/2026/11/g-abc.jpg" srcset="/media/image/2026/11/otra-640.jpg 640w">';
check("sin srcset, de fuera o con un srcset que no es suyo: tal cual",
  cuerpoConTallas(SIN_SRCSET) === SIN_SRCSET && cuerpoConTallas(DE_FUERA) === DE_FUERA && cuerpoConTallas(AJENA) === AJENA);
check("sin HTML, nada", cuerpoConTallas(null) === "" && cuerpoConTallas("<p>hola</p>") === "<p>hola</p>");
// Los patrones de `String.replace` ($' $` $&) dentro de una dirección: el saneador del
// backend los deja pasar, y con un reemplazo de texto metían un `onerror` de verdad (revisión
// del 30-nov-2026). Ahora solo se toca una dirección limpia (`/media/` y nombre sencillo).
for (const patron of ["$'", "$`", "$&", "$$", "$1"]) {
  const malicioso =
    `<figure><img src="/media/a${patron}.jpg" srcset="/media/a${patron}-640.jpg 640w, ` +
    'x/onerror=document.title=String.fromCharCode(80,87,78)// 1w" alt="x"></figure>';
  const salida = cuerpoConTallas(malicioso);
  check(`una dirección con ${patron} se deja tal cual, sin onerror nuevo`,
    salida === malicioso && !/<img[^>]*\sonerror=/i.test(salida.replace(/srcset="[^"]*"/, "")), salida);
}
const PELIGROSA = '<img src="/media/a.jpg" srcset="/media/a-640.jpg" onerror="x" 640w">';
check("un srcset que no se puede leer no cambia nada", cuerpoConTallas(PELIGROSA) === PELIGROSA, cuerpoConTallas(PELIGROSA));

console.log("miniatura (el panel)");
const m = miniatura(GRANDE, 7457);
check("una talla, con plan B", m.src === "/media/image/2026/11/t22b6-98039ed74c3d-640.jpg" && typeof m.onError === "function");
// Una <img> de mentira que cuenta cuántas veces se le cambia el `src`: si la original
// también fallara, otro cambio sería otro intento, y así sin fin.
let cambios = 0;
let actual = m.src;
const img = { dataset: {}, get src() { return actual; }, set src(v) { cambios += 1; actual = v; } };
m.onError({ currentTarget: img });
m.onError({ currentTarget: img });
m.onError({ currentTarget: img });
check("si falla, la original una sola vez (un solo cambio de src en tres fallos)",
  img.src === GRANDE && img.dataset.original === "1" && cambios === 1, { cambios, src: img.src });
check("sin talla que dar, la original sin plan B", miniatura(FOTO, 500).src === FOTO && !miniatura(FOTO, 500).onError);

if (fallos) {
  console.log(`\n${fallos} fallo(s)`);
  process.exit(1);
}
console.log("\ntodo bien");
