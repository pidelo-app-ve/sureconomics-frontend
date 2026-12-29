/**
 * Lo que el editor de piezas le dice a quien escribe antes de publicar
 * (`derivadosDeLaPieza.js`): qué falta, la lista «Antes de publicar» y cómo va el
 * inglés. `npm test`.
 */
import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { emptyForm } from "./formulario.js";
import { AVISO_IA_SIN_REVISAR, AVISO_SIN_LUGAR, estadoDeLaPieza, estadoDelIngles, lugarQueFalta } from "./derivadosDeLaPieza.js";

const TEMAS = [{ id: 1, name: "Economía" }, { id: 2, name: "Petróleo" }];
const LUGARES = [
  // Lo que no es un país (`gruposDelSelector`): también vale como lugar.
  { children: [{ id: 1, name: "Mundo" }, { id: 3, name: "Europa" }] },
  { children: [{ id: 10, name: "Venezuela" }, { id: 11, name: "Colombia" }] },
];

const lista = (extra = {}) => ({
  ...emptyForm(),
  format: "noticia",
  title: "Titular",
  content: "<p>Uno dos tres</p>",
  topic_ids: [1],
  place_ids: [10],
  ...extra,
});
const estado = (form, opciones = {}) =>
  estadoDeLaPieza({
    form,
    requiredMedia: "none",
    canPublish: true,
    programada: form.status === "scheduled",
    legacyImage: false,
    topics: TEMAS,
    placeGroups: LUGARES,
    ...opciones,
  });
const nivel = (chequeo, texto) => chequeo.find((c) => c.texto === texto)?.nivel;

describe("la fila «Inglés» de «Antes de publicar»", () => {
  const conIngles = (extra) => lista({ title_en: "Title", content_en: "<p>One two</p>", ...extra });
  test("sin versión en inglés, no sale", () => {
    assert.equal(nivel(estado(lista({ title_en: "", content_en: "" })).chequeo, "Inglés"), undefined);
  });
  test("traducción automática sin revisar: conviene revisarla, y dice que no sale en Google", () => {
    const fila = estado(conIngles({ traduccion_automatica: true })).chequeo.find((c) => c.texto === "Inglés");
    assert.equal(fila.nivel, "conviene");
    assert.match(fila.detalle, /no sale en Google/);
  });
  test("revisada: bien", () => {
    assert.equal(nivel(estado(conIngles({ traduccion_automatica: false })).chequeo, "Inglés"), "bien");
  });
  test("a medias: conviene, con el aviso de lo que falta", () => {
    assert.equal(nivel(estado(conIngles({ content_en: "" })).chequeo, "Inglés"), "conviene");
  });
  test("no frena publicar", () => {
    assert.deepEqual(estado(conIngles({ traduccion_automatica: true })).faltas, []);
  });
});

describe("lo que escribió la IA: «Revisé el texto»", () => {
  const SIN = { con_ia: true, revisada: false };
  test("un borrador de la IA sin revisar no se publica, y lo dice", () => {
    const s = estado(lista(), { ia: SIN });
    assert.ok(s.faltas.includes("revisar el texto de la IA"));
    assert.equal(nivel(s.chequeo, "Revisión"), "falta");
    assert.equal(s.bloqueos.publicar, AVISO_IA_SIN_REVISAR);
    assert.equal(s.bloqueos.guardar, null); // guardar el borrador sí
  });
  test("revisada: bien, con quién", () => {
    const s = estado(lista(), { ia: { con_ia: true, revisada: true, revisada_por: "Ana" } });
    assert.equal(nivel(s.chequeo, "Revisión"), "bien");
    assert.match(s.chequeo.find((c) => c.texto === "Revisión").detalle, /Ana/);
    assert.equal(s.bloqueos.publicar, null);
  });
  test("la que ya salió se corrige sin pedir la casilla", () => {
    const s = estado(lista({ status: "published" }), { ia: SIN, base: { status: "published", title: "Titular" } });
    assert.equal(s.bloqueos.guardar, null);
    assert.equal(nivel(s.chequeo, "Revisión"), "conviene");
  });
  test("lo que escribió una persona no lleva fila", () => {
    assert.equal(nivel(estado(lista(), { ia: { con_ia: false } }).chequeo, "Revisión"), undefined);
    assert.equal(nivel(estado(lista()).chequeo, "Revisión"), undefined);
  });
});

describe("qué falta para publicar", () => {
  test("una pieza lista no tiene faltas", () => {
    assert.deepEqual(estado(lista()).faltas, []);
  });

  test("el formulario recién abierto: título, texto, tema y lugar", () => {
    assert.deepEqual(estado({ ...emptyForm(), format: "noticia" }).faltas, ["título", "texto", "tema", "lugar"]);
  });

  test("un título de solo espacios es un título vacío", () => {
    assert.deepEqual(estado(lista({ title: "    " })).faltas, ["título"]);
  });

  test("un cuerpo con párrafos vacíos o solo &nbsp; es un texto vacío", () => {
    assert.deepEqual(estado(lista({ content: "<p></p><p>&nbsp;</p>" })).faltas, ["texto"]);
  });

  test("una entrevista sin video: falta el video, no el texto", () => {
    const s = estado(lista({ content: "" }), { requiredMedia: "video" });
    assert.deepEqual(s.faltas, ["video"]);
    assert.equal(s.missingMedia, true);
    assert.deepEqual(estado(lista({ video_asset_id: 3 }), { requiredMedia: "video" }).faltas, []);
  });

  test("audio y documento, cada uno con su nombre", () => {
    assert.deepEqual(estado(lista(), { requiredMedia: "audio" }).faltas, ["audio"]);
    assert.deepEqual(estado(lista(), { requiredMedia: "document" }).faltas, ["documento"]);
  });

  test("programada sin fecha: falta la fecha", () => {
    assert.deepEqual(estado(lista({ status: "scheduled", published_at: "" })).faltas, ["fecha"]);
    assert.deepEqual(estado(lista({ status: "scheduled", published_at: "2026-12-01T09:00" })).faltas, []);
  });

  test("programada sin fecha: el resumen lo dice, sin inventarse el 1 de enero", () => {
    assert.equal(estado(lista({ status: "scheduled", published_at: "" })).resumenDeEstado, "Programado · falta la fecha");
  });

  test("abrir la portada «hasta una fecha» sin fecha: falta hasta cuándo", () => {
    const s = estado(lista({ portada: true, portada_durante: "fecha", portada_hasta: "" }));
    assert.deepEqual(s.faltas, ["hasta cuándo abre la portada"]);
    assert.equal(s.faltaFechaDePortada, true);
  });

  test("todo a la vez, en el orden en que se lee", () => {
    const s = estado(
      { ...emptyForm(), format: "entrevista", status: "scheduled", portada: true, portada_durante: "fecha" },
      { requiredMedia: "video" }
    );
    assert.deepEqual(s.faltas, ["título", "tema", "lugar", "video", "fecha", "hasta cuándo abre la portada"]);
  });

  test("un tema que ya no existe en la lista sigue contando como tema puesto", () => {
    const s = estado(lista({ topic_ids: [99] }));
    assert.deepEqual(s.faltas, []);
    assert.deepEqual(s.temasElegidos, []);
  });
});

describe("la lista «Antes de publicar»", () => {
  test("lo que falta, lo que conviene y lo que está", () => {
    const { chequeo } = estado(lista());
    assert.equal(nivel(chequeo, "Título"), "bien");
    assert.equal(nivel(chequeo, "Texto"), "conviene"); // tres palabras no son una noticia
    assert.equal(nivel(chequeo, "Lo esencial"), "conviene");
    assert.equal(nivel(chequeo, "Tema"), "bien");
    assert.equal(nivel(chequeo, "Lugar"), "bien");
    assert.equal(nivel(chequeo, "Foto"), "conviene");
    assert.equal(nivel(chequeo, "Fuente"), "conviene");
    // Sin archivo obligatorio, no hay fila de archivo.
    assert.equal(nivel(chequeo, "Video"), undefined);
  });

  test("un título de 66 a 70 caracteres se avisa (Google lo corta), sin bloquear", () => {
    const s = estado(lista({ title: "a".repeat(66) }));
    const fila = s.chequeo.find((c) => c.texto === "Título");
    assert.equal(fila.nivel, "conviene");
    assert.match(fila.detalle, /66 caracteres: Google corta/);
    assert.deepEqual(s.faltas, []);
    assert.equal(s.bloqueos.publicar, null);
    assert.equal(nivel(estado(lista({ title: "a".repeat(65) })).chequeo, "Título"), "bien");
  });

  test("con más de 70 caracteres o en mayúsculas, el título falta y «Publicar» se apaga", () => {
    const largo = estado(lista({ title: "a".repeat(71) }));
    assert.equal(nivel(largo.chequeo, "Título"), "falta");
    assert.deepEqual(largo.faltas, ["titular de 70 caracteres o menos"]);
    assert.match(largo.bloqueos.publicar, /71 caracteres/);
    assert.equal(largo.bloqueos.guardar, null); // un borrador se guarda igual

    const gritado = estado(lista({ title: "EL BANCO CENTRAL SUBE LA TASA DE INTERÉS" }));
    assert.equal(nivel(gritado.chequeo, "Título"), "falta");
    assert.deepEqual(gritado.faltas, ["titular sin mayúsculas"]);
    assert.match(gritado.bloqueos.publicar, /mayúsculas/);
  });

  test("a una publicada vieja con el titular largo no se le frena el guardado, solo se le apunta", () => {
    const vieja = lista({ status: "published", title: "a".repeat(91) });
    const s = estadoDeLaPieza({ form: vieja, base: vieja, requiredMedia: "none", topics: TEMAS, placeGroups: LUGARES });
    assert.equal(nivel(s.chequeo, "Título"), "conviene");
    assert.deepEqual(s.faltas, []);
    assert.equal(s.bloqueos.guardar, null);
  });

  test("una foto de menos de 1200 px se apunta, sin bloquear", () => {
    const con = (imagen) =>
      estadoDeLaPieza({ form: lista({ image_asset_id: 7 }), requiredMedia: "none", topics: TEMAS, placeGroups: LUGARES, imagen });
    const chica = con({ width: 750 }).chequeo.find((c) => c.texto === "Foto");
    assert.equal(chica.nivel, "conviene");
    assert.match(chica.detalle, /750 px de ancho/);
    assert.equal(nivel(con({ width: 1600 }).chequeo, "Foto"), "bien");
    assert.equal(nivel(con(null).chequeo, "Foto"), "bien"); // sin medida, no se inventa
  });

  test("un título enorme se cuenta sin espacios de los bordes", () => {
    const fila = estado(lista({ title: `  ${"x".repeat(5000)}  ` })).chequeo.find((c) => c.texto === "Título");
    assert.match(fila.detalle, / 5000 caracteres/);
  });

  test("las palabras y los minutos (a 200 por minuto)", () => {
    const filaDe = (n, format) =>
      estado(lista({ format, content: `<p>${"palabra ".repeat(n)}</p>` })).chequeo.find((c) => c.texto === "Texto");
    assert.equal(filaDe(1000, "articulo").detalle, " 1000 palabras · 5 min de lectura. Análisis (clase C): de 800 a 2000 palabras.");
    assert.equal(filaDe(1000, "articulo").nivel, "bien");
    assert.match(filaDe(240, "noticia").detalle, /clase A/);
    assert.equal(filaDe(600, "noticia").nivel, "conviene"); // pasa de lo que toca a una noticia
    assert.equal(filaDe(200, "podcast").detalle, " 200 palabras · 1 min de lectura");
  });

  test("«Lo esencial»: se pide en noticias y artículos, y no frena publicar", () => {
    const con = { content: "<h2>Lo esencial</h2><ul><li>Uno</li><li>Dos</li></ul><p>Texto</p>" };
    assert.equal(nivel(estado(lista({ format: "noticia", ...con })).chequeo, "Lo esencial"), "bien");
    assert.equal(nivel(estado(lista({ format: "editorial" })).chequeo, "Lo esencial"), undefined);
    assert.deepEqual(estado(lista({ format: "noticia" })).faltas, []);
  });

  test("temas y lugares por su nombre", () => {
    const { chequeo, temasElegidos, lugaresElegidos } = estado(lista({ topic_ids: [2, 1], place_ids: ["11"] }));
    assert.deepEqual(temasElegidos, ["Petróleo", "Economía"]);
    assert.deepEqual(lugaresElegidos, ["Colombia"]);
    assert.equal(chequeo.find((c) => c.texto === "Lugar").detalle, " Colombia");
  });

  test("la foto vale también si es una dirección de antes", () => {
    assert.equal(nivel(estado(lista(), { legacyImage: true }).chequeo, "Foto"), "bien");
    assert.equal(nivel(estado(lista({ image_asset_id: 4 })).chequeo, "Foto"), "bien");
  });

  test("solo cuentan las fuentes con nombre", () => {
    assert.equal(estado(lista({ sources: [{ name: "  ", url: "https://x" }] })).nFuentes, 0);
    assert.equal(estado(lista({ sources: [{ name: "BCV", url: "" }] })).nFuentes, 1);
  });
});

describe("el lugar, obligatorio como el tema", () => {
  test("sin lugar no se publica: falta, y la lista lo dice", () => {
    const s = estado(lista({ place_ids: [] }));
    assert.deepEqual(s.faltas, ["lugar"]);
    const fila = s.chequeo.find((c) => c.texto === "Lugar");
    assert.equal(fila.nivel, "falta");
    assert.equal(fila.detalle, " Falta el lugar: elija un país o una región.");
    assert.equal(s.bloqueos.publicar, AVISO_SIN_LUGAR);
  });

  test("con un país, nada que decir", () => {
    const s = estado(lista({ place_ids: [10] }));
    assert.deepEqual(s.faltas, []);
    assert.equal(nivel(s.chequeo, "Lugar"), "bien");
    assert.deepEqual(s.bloqueos, { guardar: null, publicar: null });
  });

  test("una región, un continente o «Mundo» cuentan como lugar, con su nombre (y sin nada, falta)", () => {
    assert.deepEqual(estado(lista({ place_ids: [] })).faltas, ["lugar"]);
    for (const [id, nombre] of [[3, "Europa"], [1, "Mundo"]]) {
      const s = estado(lista({ place_ids: [id] }));
      assert.deepEqual(s.faltas, [], nombre);
      assert.deepEqual(s.lugaresElegidos, [nombre]);
      assert.equal(s.chequeo.find((c) => c.texto === "Lugar").detalle, ` ${nombre}`);
      assert.equal(lugarQueFalta({ form: lista({ place_ids: [id], status: "scheduled" }), base: lista(), publicar: true }), null);
    }
  });

  test("el tema sigue igual: sin tema falta el tema, con su aviso, y el lugar no lo cambia", () => {
    const s = estado(lista({ topic_ids: [] }));
    assert.deepEqual(s.faltas, ["tema"]);
    assert.equal(s.chequeo.find((c) => c.texto === "Tema").detalle, " Sin tema no se puede publicar.");
    // El tema lo frena el servidor; estos bloqueos son solo del lugar.
    assert.deepEqual(s.bloqueos, { guardar: null, publicar: null });
    assert.deepEqual(estado(lista({ topic_ids: [], place_ids: [] })).faltas, ["tema", "lugar"]);
  });
});

describe("cuándo frena el lugar (`lugarQueFalta`)", () => {
  const sinLugar = (extra = {}) => lista({ place_ids: [], ...extra });

  test("publicar sin lugar: frena; con lugar, no", () => {
    assert.equal(lugarQueFalta({ form: sinLugar(), base: sinLugar(), publicar: true }), AVISO_SIN_LUGAR);
    assert.equal(lugarQueFalta({ form: lista(), base: lista(), publicar: true }), null);
  });

  test("guardar un borrador sin lugar se puede; programarlo (o crearlo ya publicado), no", () => {
    assert.equal(lugarQueFalta({ form: sinLugar(), base: sinLugar() }), null);
    assert.equal(lugarQueFalta({ form: sinLugar({ status: "scheduled" }), base: sinLugar() }), AVISO_SIN_LUGAR);
    assert.equal(lugarQueFalta({ form: sinLugar({ status: "published" }), base: sinLugar() }), AVISO_SIN_LUGAR);
  });

  test("una publicada sin lugar desde antes: se le corrige una errata (solo se señala)", () => {
    const vieja = sinLugar({ status: "published" });
    assert.equal(lugarQueFalta({ form: { ...vieja, title: "Titular corregido" }, base: vieja }), null);
    assert.deepEqual(estado(vieja).faltas, ["lugar"]);
    assert.equal(nivel(estado(vieja).chequeo, "Lugar"), "falta");
  });

  test("quitarle todos los lugares a una publicada o programada: frena", () => {
    for (const status of ["published", "scheduled"]) {
      assert.equal(lugarQueFalta({ form: sinLugar({ status }), base: lista({ status }) }), AVISO_SIN_LUGAR, status);
    }
  });

  test("la errata solo vale en una que ya salió: una programada sin lugar no se guarda, ni cambiándole la fecha", () => {
    const programada = sinLugar({ status: "scheduled", published_at: "2026-12-24T09:00" });
    assert.equal(lugarQueFalta({ form: programada, base: programada }), AVISO_SIN_LUGAR);
    assert.equal(lugarQueFalta({ form: { ...programada, published_at: "2026-12-25T09:00" }, base: programada }), AVISO_SIN_LUGAR);
  });

  test("pasar a «Programada» una publicada sin lugar también pide lugar", () => {
    const publicada = sinLugar({ status: "published" });
    assert.equal(lugarQueFalta({ form: { ...publicada, status: "scheduled" }, base: publicada }), AVISO_SIN_LUGAR);
    // Y con lugar, sí.
    assert.equal(lugarQueFalta({ form: { ...publicada, status: "scheduled", place_ids: [3] }, base: publicada }), null);
  });
});

describe("el resumen del estado", () => {
  test("borrador, publicado, programado y en portada", () => {
    assert.equal(estado(lista()).resumenDeEstado, "Borrador");
    assert.equal(estado(lista({ status: "published" })).resumenDeEstado, "Publicado");
    assert.match(estado(lista({ status: "scheduled", published_at: "2026-12-01T09:00" })).resumenDeEstado, /^Programado · martes, 1 de diciembre, 9:00/);
    assert.equal(estado(lista({ portada: true })).resumenDeEstado, "Borrador · Abre la portada");
  });

  test("la portada solo se ofrece a quien puede publicar, salvo que ya esté fijada", () => {
    assert.equal(estado(lista(), { canPublish: false }).muestraPortada, false);
    assert.equal(estado(lista({ portada: true }), { canPublish: false }).muestraPortada, true);
  });
});

describe("cómo va el inglés", () => {
  const ingles = (extra) => estadoDelIngles({ ...emptyForm(), ...extra });

  test("sin nada: sin versión en inglés", () => {
    assert.deepEqual(ingles({}), { resumen: "Sin versión en inglés", estado: undefined, aviso: null });
  });

  test("título y cuerpo: lista (o automática sin revisar)", () => {
    assert.equal(ingles({ title_en: "T", content_en: "<p>B</p>" }).estado, "ok");
    assert.equal(ingles({ title_en: "T", content_en: "<p>B</p>" }).resumen, "Lista");
    assert.equal(ingles({ title_en: "T", content_en: "<p>B</p>", traduccion_automatica: true }).resumen, "Traducción automática, sin revisar");
  });

  test("a medias: dice qué falta, porque en /en sale en español", () => {
    assert.match(ingles({ title_en: "T" }).aviso, /^Falta el cuerpo/);
    assert.match(ingles({ content_en: "<p>B</p>" }).aviso, /^Falta el título/);
    // Un cuerpo de párrafos vacíos no es un cuerpo.
    assert.equal(ingles({ title_en: "T", content_en: "<p></p>" }).estado, "falta");
    // Un título de espacios no es un título.
    assert.equal(ingles({ title_en: "   ", content_en: "" }).estado, undefined);
  });
});
