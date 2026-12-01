/**
 * Qué reproductor se carga al pulsar ▶ en una pieza con video (`utils.js`). `npm test`.
 *
 * Lo que se vigila: que un video de YouTube se reproduzca siempre desde
 * `youtube-nocookie.com` (nunca `youtube.com`), que el de nuestro Stream se cargue tal cual
 * con `autoplay`, y que lo que no es un video conocido no se incruste.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { FORMATOS_CON_VIDEO, reproductorDe, tieneVideo, videoDeLaPieza } from "./utils.js";

test("un video de YouTube se reproduce desde youtube-nocookie, con autoplay", () => {
  for (const enlace of [
    "https://www.youtube.com/watch?v=AbCdEfGhIj0",
    "https://youtu.be/AbCdEfGhIj0",
    "https://www.youtube.com/embed/AbCdEfGhIj0",
  ]) {
    const r = reproductorDe(enlace);
    assert.equal(r.youtube, "AbCdEfGhIj0", enlace);
    assert.ok(r.src.startsWith("https://www.youtube-nocookie.com/embed/AbCdEfGhIj0?"), r.src);
    assert.match(r.src, /[?&]autoplay=1(&|$)/);
    assert.doesNotMatch(r.src, /\/\/(www\.)?youtube\.com/);
    assert.equal(r.vertical, false);
  }
  assert.equal(reproductorDe("https://www.youtube.com/shorts/S0123456789").vertical, true);
});

test("el video de nuestro Stream se carga tal cual, con autoplay", () => {
  const r = reproductorDe("https://customer-abc.cloudflarestream.com/0123456789abcdef0123456789abcdef/iframe");
  assert.equal(r.src, "https://customer-abc.cloudflarestream.com/0123456789abcdef0123456789abcdef/iframe?autoplay=true");
  assert.equal(r.youtube, null);
  // Un enlace firmado ya trae su consulta: se le añade, no se pisa.
  const firmado = reproductorDe("https://iframe.videodelivery.net/token123?poster=x");
  assert.equal(firmado.src, "https://iframe.videodelivery.net/token123?poster=x&autoplay=true");
});

test("lo que no es un video que sepamos reproducir no se incrusta", () => {
  for (const malo of [
    null,
    "",
    "https://vimeo.com/123",
    "https://ejemplo.com/video.mp4",
    "javascript:alert(1)",
    "http://customer-abc.cloudflarestream.com/uid/iframe", // sin https
    "https://cloudflarestream.com.ejemplo.com/uid/iframe",
  ]) {
    assert.equal(reproductorDe(malo), null, String(malo));
  }
});

test("una pieza tiene video si su formato lo enseña y su enlace se puede reproducir aquí", () => {
  const yt = "https://youtu.be/AbCdEfGhIj0";
  assert.deepEqual([...FORMATOS_CON_VIDEO], ["noticia", "articulo", "editorial", "informe", "entrevista"]);
  for (const formatoApi of FORMATOS_CON_VIDEO) assert.equal(tieneVideo({ formatoApi, videoUrl: yt }), true, formatoApi);
  // Un podcast con un video que quedó de cuando era noticia: nada.
  assert.equal(tieneVideo({ formatoApi: "podcast", videoUrl: yt }), false);
  assert.equal(videoDeLaPieza({ formatoApi: "podcast", videoUrl: yt }), null);
  assert.equal(tieneVideo({ formatoApi: "noticia", videoUrl: "https://vimeo.com/1" }), false);
  assert.equal(tieneVideo({ formatoApi: "noticia", videoUrl: null }), false);
  assert.equal(tieneVideo(null), false);
});
