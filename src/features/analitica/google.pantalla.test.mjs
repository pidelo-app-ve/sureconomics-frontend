/**
 * Google Analytics (`google.js`): qué se le manda, cuándo y qué no sale nunca. Se prueba con
 * una propiedad de mentira y mirando lo que se deja en `dataLayer`, que es lo que lee el
 * programa de Google; el programa no se descarga aquí. `npm test`.
 */
import { test, beforeEach, mock } from "node:test";
import assert from "node:assert/strict";

const { fireEvent } = await import("../../../scripts/pruebas/dom.mjs");
const { crearGoogle, cookiesDeGoogle, direccionParaGoogle, sitioAnterior } = await import("./google.js");

const ID = "G-PRUEBA";
const nuevo = (extra) => crearGoogle({ id: ID, servidor: window.location.hostname, ...extra });
const paginas = () => {
  const vistas = [];
  let puesta = null;
  for (const [orden, a, b] of (window.dataLayer ?? []).map((x) => [...x])) {
    if (orden === "set") puesta = a;
    if (orden === "event" && a === "page_view") vistas.push({ ...puesta, ...b });
  }
  return vistas;
};
const rutas = () => paginas().map((p) => new URL(p.page_location).pathname);
const guiones = () => document.querySelectorAll('script[src*="googletagmanager"]').length;

/** El navegador de las pruebas dice que lo maneja un programa, y a esos no se les mide. */
const conducido = (si) => Object.defineProperty(navigator, "webdriver", { value: si, configurable: true });

beforeEach(() => {
  conducido(false);
  delete window.dataLayer;
  delete window[`ga-disable-${ID}`];
  document.querySelectorAll('script[src*="googletagmanager"]').forEach((g) => g.remove());
  mock.timers.reset();
  mock.timers.enable({ apis: ["setTimeout"] });
  document.title = "Portada";
});

test("la dirección va limpia: sin lo buscado ni los códigos, y con la campaña", () => {
  assert.equal(direccionParaGoogle("/explorar", "?q=dolar"), "https://www.sureconomics.com/explorar");
  assert.equal(
    direccionParaGoogle("/noticias/a", "?utm_source=boletin&codigo=123&utm_medium=correo"),
    "https://www.sureconomics.com/noticias/a?utm_source=boletin&utm_medium=correo"
  );
  assert.equal(sitioAnterior("https://www.google.com/search?q=dolar"), "https://www.google.com/");
  assert.equal(sitioAnterior(""), "");
});

test("lo privado no tiene dirección para Google; lo que solo se le parece, sí", () => {
  for (const ruta of ["/consulta/clave-secreta", "/admin", "/admin/posts/3", "/cuenta/recuperar", "/en/cuenta/perfil", "/boletin/baja", "/educacion/pago/volver"])
    assert.equal(direccionParaGoogle(ruta), null, ruta);
  for (const ruta of ["/", "/en", "/consultoria", "/educacion/curso", "/noticias/admin"])
    assert.ok(direccionParaGoogle(ruta), ruta);
});

test("sin código, en otro dominio o con un programa al volante, no se carga nada", () => {
  crearGoogle({ id: "", servidor: window.location.hostname }).pagina("/");
  nuevo({ servidor: "otro.example" }).pagina("/");
  conducido(true);
  nuevo().pagina("/");
  assert.equal(window.dataLayer, undefined);
  assert.equal(guiones(), 0);
});

test("cada página se cuenta una vez, con su título, y el programa se pide una sola vez", () => {
  const g = nuevo();
  g.pagina("/");
  assert.deepEqual(rutas(), [], "espera a que la página tenga su título");
  mock.timers.tick(1500);
  g.pagina("/");
  g.pagina("/noticias/a");
  document.title = "La noticia";
  mock.timers.tick(1500);
  assert.deepEqual(rutas(), ["/", "/noticias/a"]);
  assert.deepEqual(paginas().map((p) => p.page_title), ["Portada", "La noticia"]);
  assert.equal(paginas()[1].page_referrer, "https://www.sureconomics.com/");
  assert.equal(guiones(), 1);
  const ajustes = [...window.dataLayer.find((x) => x[0] === "config")][2];
  assert.equal(ajustes.send_page_view, false);
  assert.equal(ajustes.allow_google_signals, false);
});

test("los ajustes y la dirección limpia van antes de «js»: detrás, Google no los lee a tiempo", () => {
  const g = nuevo();
  g.pagina("/noticias/a");
  mock.timers.tick(1500);
  const ordenes = window.dataLayer.map((x) => [...x]);
  const js = ordenes.findIndex(([orden]) => orden === "js");
  const antes = Object.assign({}, ...ordenes.slice(0, js).filter(([o]) => o === "set").map(([, a]) => a));
  assert.equal(antes.send_page_view, false);
  assert.equal(antes.allow_google_signals, false);
  assert.equal(antes.cookie_expires, 395 * 24 * 60 * 60);
  assert.equal(antes.page_location, "https://www.sureconomics.com/noticias/a");
  assert.ok(ordenes.slice(0, js).some(([o, a]) => o === "consent" && a === "default"));
  const ajustes = ordenes.find(([o]) => o === "config")[2];
  assert.equal("page_location" in ajustes, false, "ahí mandaría sobre la de las páginas siguientes");
});

test("quien pasa deprisa o cambia de pestaña no pierde la página que esperaba", () => {
  const g = nuevo();
  g.pagina("/a");
  g.pagina("/b");
  assert.deepEqual(rutas(), ["/a"]);
  Object.defineProperty(document, "visibilityState", { value: "hidden", configurable: true });
  try {
    fireEvent(document, new Event("visibilitychange"));
  } finally {
    delete document.visibilityState;
  }
  assert.deepEqual(rutas(), ["/a", "/b"]);
});

test("en lo privado Google queda en pausa, y al volver sigue", () => {
  const g = nuevo();
  g.pagina("/a");
  g.pagina("/cuenta/entrar");
  assert.equal(window[`ga-disable-${ID}`], true);
  g.pagina("/a");
  assert.equal(window[`ga-disable-${ID}`], false);
  mock.timers.tick(1500);
  assert.deepEqual(rutas(), ["/a", "/a"]);
});

const avisos = () =>
  (window.dataLayer ?? []).map((x) => [...x]).filter(([o, a]) => o === "event" && a !== "page_view");
/** Lo que lleva puesto un aviso: lo último que se dejó con `set` antes de él. */
const direccionDelAviso = (nombre) => {
  const ordenes = window.dataLayer.map((x) => [...x]);
  const donde = ordenes.findIndex(([o, a]) => o === "event" && a === nombre);
  return Object.assign({}, ...ordenes.slice(0, donde).filter(([o]) => o === "set").map(([, a]) => a));
};

test("un aviso en una página pública sale después de contarla", () => {
  const g = nuevo();
  g.pagina("/informes/a");
  g.avisar("suscripcion_boletin");
  assert.deepEqual(rutas(), ["/informes/a"]);
  assert.deepEqual(avisos(), [["event", "suscripcion_boletin", {}]]);
  assert.equal(direccionDelAviso("suscripcion_boletin").page_location, "https://www.sureconomics.com/informes/a");
});

test("un registro dice qué informe se leyó antes, no la página de la cuenta, y luego vuelve la pausa", () => {
  const g = nuevo();
  g.pagina("/informes/a");
  g.pagina("/cuenta/registro");
  g.avisar("sign_up", { method: "correo" });
  assert.equal(window[`ga-disable-${ID}`], false, "en pausa, Google no lo mandaría");
  const [, , datos] = avisos()[0];
  assert.equal(datos.method, "correo");
  assert.equal(direccionDelAviso("sign_up").page_location, "https://www.sureconomics.com/informes/a");
  datos.event_callback();
  assert.equal(window[`ga-disable-${ID}`], true);
  assert.deepEqual(rutas(), ["/informes/a"], "la página de la cuenta sigue sin contarse");
});

test("si al salir el aviso ya se está en una página pública, Google no se pausa", () => {
  const g = nuevo();
  g.pagina("/informes/a");
  g.pagina("/cuenta/registro");
  g.avisar("sign_up");
  g.pagina("/informes/a");
  avisos()[0][2].event_callback();
  assert.equal(window[`ga-disable-${ID}`], false);
});

test("pasar a otra página privada no corta el aviso que aún no ha salido", () => {
  const g = nuevo();
  g.pagina("/cuenta/registro");
  g.avisar("sign_up");
  g.pagina("/cuenta/verificar-email");
  assert.equal(window[`ga-disable-${ID}`], false, "el programa de Google puede estar aún bajando");
  avisos()[0][2].event_callback();
  assert.equal(window[`ga-disable-${ID}`], true);
});

test("quien entró directo a una página privada avisa como portada, sin decir de dónde venía", () => {
  document.title = "Crear una cuenta";
  const g = nuevo();
  g.pagina("/cuenta/registro");
  assert.equal(guiones(), 0);
  g.avisar("sign_up", { method: "google" });
  assert.equal(guiones(), 1);
  const puesto = direccionDelAviso("sign_up");
  assert.equal(puesto.page_location, "https://www.sureconomics.com/");
  assert.equal(puesto.page_title, "SurEconomics");
  assert.equal(puesto.page_referrer, "");
  assert.deepEqual(rutas(), []);
});

test("al retirar el permiso se deja de medir y se borran sus cookies", () => {
  document.cookie = "_ga=GA1.1.1.1; path=/";
  document.cookie = "_ga_PRUEBA=GS1.1; path=/";
  document.cookie = "_gana=no-es-de-google; path=/";
  assert.deepEqual(cookiesDeGoogle().sort(), ["_ga", "_ga_PRUEBA"]);
  const g = nuevo();
  g.pagina("/a");
  g.apagar();
  mock.timers.tick(5000);
  assert.deepEqual(rutas(), [], "lo que esperaba tampoco sale");
  assert.equal(window[`ga-disable-${ID}`], true);
  // happy-dom no quita una cookie caducada: la deja sin valor.
  assert.doesNotMatch(document.cookie, /_ga(_PRUEBA)?=[^;]/);
  assert.match(document.cookie, /_gana=no-es-de-google/);
});
