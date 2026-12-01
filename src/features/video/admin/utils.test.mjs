/**
 * Lo que decide el campo «Video de portada» del editor (`admin/utils.js`). `npm test`.
 *
 * En qué formatos se ofrece, que el buscador no distinga tildes, y qué enlaces se
 * rechazan antes de preguntarle al servidor.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { FORMATOS_CON_VIDEO_DE_PORTADA, admiteVideoDePortada, pareceDeYoutube, sinTildes } from "./utils.js";

test("el video sustituye a la foto en los formatos con foto de portada", () => {
  assert.deepEqual([...FORMATOS_CON_VIDEO_DE_PORTADA], ["noticia", "articulo", "editorial", "informe"]);
  assert.equal(admiteVideoDePortada("noticia"), true);
  // La entrevista ya tiene su video (es la pieza) y el podcast es audio.
  assert.equal(admiteVideoDePortada("entrevista"), false);
  assert.equal(admiteVideoDePortada("podcast"), false);
  assert.equal(admiteVideoDePortada(undefined), false);
});

test("el buscador del editor no distingue tildes ni mayúsculas", () => {
  assert.equal(sinTildes("El BCV y el DÓLAR en Mérida"), "el bcv y el dolar en merida");
  assert.equal(sinTildes(null), "");
});

test("el editor reconoce lo que parece un enlace de YouTube antes de preguntar", () => {
  for (const bueno of ["https://www.youtube.com/watch?v=AbCdEfGhIj0", "youtu.be/AbCdEfGhIj0", " https://m.youtube.com/shorts/x "]) {
    assert.equal(pareceDeYoutube(bueno), true, bueno);
  }
  for (const malo of ["", "https://vimeo.com/1", "https://youtube.com.ejemplo.com/watch?v=x", "youtube.com", "hola youtube.com/watch"]) {
    assert.equal(pareceDeYoutube(malo), false, malo);
  }
});
