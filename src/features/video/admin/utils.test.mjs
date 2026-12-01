/**
 * Lo que decide el campo «Video de portada» del editor (`admin/utils.js`). `npm test`.
 *
 * En qué formatos se ofrece, que el buscador no distinga tildes, y qué enlaces se
 * rechazan antes de preguntarle al servidor.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { FORMATOS_CON_VIDEO_DE_PORTADA, HOSTS_DE_YOUTUBE, admiteVideoDePortada, pareceDeYoutube, sinTildes } from "./utils.js";

/** La lista que comparten el panel y el servidor (`HOSTS` en `app/domains/videos/rules.py`). */
const LOS_DE_YOUTUBE = ["youtube.com", "www.youtube.com", "m.youtube.com", "youtu.be", "youtube-nocookie.com", "www.youtube-nocookie.com"];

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

test("el panel acepta exactamente los sitios que acepta el servidor", () => {
  assert.deepEqual([...HOSTS_DE_YOUTUBE], LOS_DE_YOUTUBE);
  for (const host of HOSTS_DE_YOUTUBE) assert.equal(pareceDeYoutube(`https://${host}/embed/AbCdEfGhIj0`), true, host);
  // Lo que el servidor rechaza, el panel también.
  for (const malo of ["https://www.youtu.be/AbCdEfGhIj0", "https://m.youtube-nocookie.com/embed/x", "https://www.youtube.com:8443/watch?v=x", "https://www.youtube.com@otro.com/watch?v=x", "ftp://youtube.com/watch?v=x"]) {
    assert.equal(pareceDeYoutube(malo), false, malo);
  }
});

test("y si el backend está al lado, su lista es la misma", (t) => {
  const raiz = path.resolve(fileURLToPath(new URL("../../../../", import.meta.url)));
  const candidatas = [process.env.BACKEND_DIR, path.join(raiz, "..", "..", "backend", "sureconomics-backend")].filter(Boolean);
  const reglas = candidatas.map((c) => path.join(c, "app", "domains", "videos", "rules.py")).find((r) => existsSync(r));
  if (!reglas) {
    t.skip("sin el repositorio del backend al lado (BACKEND_DIR)");
    return;
  }
  const bloque = /HOSTS = \(([^)]*)\)/.exec(readFileSync(reglas, "utf8"));
  assert.ok(bloque, "no se encontró HOSTS en el servidor");
  assert.deepEqual([...bloque[1].matchAll(/"([^"]+)"/g)].map((m) => m[1]), [...HOSTS_DE_YOUTUBE]);
});
