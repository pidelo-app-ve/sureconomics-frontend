/**
 * Google Analytics 4: la segunda medición del sitio, al lado de la propia (`medicion.js`).
 *
 * **Solo existe para quien dijo que sí.** Hasta entonces no se descarga ni el programa de
 * Google: `medicion.js` llama aquí después de comprobar el permiso, y nadie más.
 *
 * Lo que se decide aquí, y por qué:
 *
 * - **Las páginas se cuentan a mano** (`send_page_view: false`). El sitio cambia de página
 *   sin recargar; si además Google las contara solo, cada una saldría dos veces. Por eso, en
 *   la propiedad de Google, la «Medición mejorada» va **apagada**.
 * - **La dirección va limpia**: sin lo que sigue al «?» (lo buscado, un código de un correo).
 *   Solo se dejan las etiquetas de campaña (`utm_*`) de la página con la que se llegó.
 * - **Lo privado no va**: la cuenta del lector, el panel y la consulta privada, cuya clave
 *   está en la dirección. Ahí la medición de Google se pone en pausa.
 * - **Tres avisos, y solo que pasó** (`avisar`): una suscripción al boletín, una cuenta
 *   creada, una inscripción en un curso. Sin quién, ni la página privada donde ocurrió.
 * - **Nada de publicidad**: ni señales de Google, ni anuncios personalizados. Es lo que
 *   promete `/cookies`; si cambia aquí, ese texto deja de ser verdad.
 */

import { BRAND } from "../../config/sitio";
import { SITIO } from "../../lib/seo";

/** El de la propiedad (`G-…`). Es público: va en cada página. Vacío, Google no se carga. */
const ID_DE_GOOGLE = "G-B51Q3Q7EW0";

/** Trece meses. El de Google es de dos años, y el navegador no guarda ninguna más de 400 días. */
const VIDA_DE_LA_COOKIE = 60 * 60 * 24 * 395;

/** Lo que se espera antes de contar una página: a que tenga puesto su título. */
const ESPERA_DEL_TITULO = 1500;

const PRIVADAS = /^\/(?:en\/)?(?:admin|cuenta|consulta|backoffice|boletin\/baja|educacion\/pago)(?:\/|$)/;

/** La dirección que ve Google, o `null` si esa página no se le cuenta. */
export const direccionParaGoogle = (ruta, busqueda = "") => {
  if (PRIVADAS.test(ruta)) return null;
  const campana = [...new URLSearchParams(busqueda)].filter(([clave]) => clave.startsWith("utm_"));
  return `${SITIO}${ruta}${campana.length ? `?${new URLSearchParams(campana)}` : ""}`;
};

/** De la página anterior, solo el sitio: «https://www.google.com/». */
export const sitioAnterior = (direccion) => {
  try {
    return `${new URL(direccion).origin}/`;
  } catch {
    return "";
  }
};

/**
 * @param {string} id        el código de la propiedad; vacío, nada de esto hace nada
 * @param {string} servidor  el único dominio donde se mide: ni local ni las vistas previas
 */
export const crearGoogle = ({ id = ID_DE_GOOGLE, servidor = new URL(SITIO).hostname } = {}) => {
  let cargado = false;
  let ultima = null;
  let anterior = "";
  let pendiente = null;
  let reloj = null;
  /** Avisos dados en una página privada que Google aún no ha mandado: hasta entonces, sin pausa. */
  let porSalir = 0;

  // Google lee `arguments`, no una lista: con `(...a) => push(a)` no hace caso.
  function gtag() {
    window.dataLayer.push(arguments);
  }

  const activo = () =>
    Boolean(id) && typeof document !== "undefined" && window.location.hostname === servidor && !navigator.webdriver;

  /** El programa se pide con la página ya cargada: no compite con la foto ni con el texto. */
  const pedirPrograma = () => {
    const pedir = () => {
      const guion = document.createElement("script");
      guion.async = true;
      guion.src = `https://www.googletagmanager.com/gtag/js?id=${id}`;
      document.head.appendChild(guion);
    };
    if (document.readyState === "complete") pedir();
    else window.addEventListener("load", pedir, { once: true });
  };

  const cargar = ({ direccion, titulo, desde }) => {
    cargado = true;
    anterior = desde;
    const ajustes = {
      send_page_view: false,
      allow_google_signals: false,
      allow_ad_personalization_signals: false,
      cookie_expires: VIDA_DE_LA_COOKIE,
    };
    window.dataLayer = window.dataLayer || [];
    gtag("consent", "default", {
      analytics_storage: "granted",
      ad_storage: "denied",
      ad_user_data: "denied",
      ad_personalization: "denied",
    });
    // Antes de `js`, y no solo en `config`: el programa arranca al leer `js`, y lo que viene
    // detrás le llega tarde. Contaba él la primera página, con la dirección sin limpiar.
    gtag("set", { ...ajustes, page_location: direccion, page_title: titulo, page_referrer: anterior });
    gtag("js", new Date());
    // Sin la dirección: puesta aquí, mandaría sobre la de cada página siguiente.
    gtag("config", id, ajustes);
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "hidden") soltar();
    });
    pedirPrograma();
  };

  /** Cuenta la página que estaba esperando su título. */
  const soltar = () => {
    clearTimeout(reloj);
    if (!pendiente) return;
    const direccion = pendiente;
    pendiente = null;
    // `set` y no solo en el evento: lo que Google manda por su cuenta (el tiempo de lectura)
    // lleva también esta dirección, y no la de la barra del navegador.
    gtag("set", { page_location: direccion, page_title: document.title, page_referrer: anterior });
    gtag("event", "page_view");
    anterior = direccion;
  };

  const pausar = () => {
    if (!cargado) return;
    soltar();
    ultima = null;
    if (!porSalir) window[`ga-disable-${id}`] = true;
  };

  /** Cuenta una página. Repetir la misma no la cuenta dos veces. */
  const pagina = (ruta) => {
    if (!activo()) return;
    const direccion = direccionParaGoogle(ruta, cargado ? "" : window.location.search);
    if (!direccion) {
      pausar();
      return;
    }
    if (ruta === ultima) return;
    window[`ga-disable-${id}`] = false;
    if (cargado) soltar();
    else cargar({ direccion, titulo: document.title, desde: sitioAnterior(document.referrer) });
    ultima = ruta;
    pendiente = direccion;
    reloj = setTimeout(soltar, ESPERA_DEL_TITULO);
  };

  /**
   * Avisa de algo que hizo el lector: solo que pasó, sin quién.
   *
   * Crear la cuenta y volver de pagar ocurren en páginas que a Google no se le cuentan. El
   * aviso sale igual, pero con la dirección de la última página pública que leyó -- el
   * informe que le hizo registrarse, por ejemplo --, y al salir Google vuelve a la pausa. A
   * quien entró directo a una página privada se le pone la portada, y sin decir de dónde
   * venía: al volver de pagar, sería la pasarela.
   */
  const avisar = (nombre, datos = {}) => {
    if (!activo()) return;
    if (ultima !== null) {
      soltar();
      gtag("event", nombre, datos);
      return;
    }
    window[`ga-disable-${id}`] = false;
    if (!cargado) cargar({ direccion: direccionParaGoogle("/", window.location.search), titulo: BRAND.name, desde: "" });
    porSalir += 1;
    const alSalir = () => {
      porSalir = Math.max(0, porSalir - 1);
      // Si mientras tanto volvió a una página pública, ahí Google ya mide.
      if (ultima === null && !porSalir) window[`ga-disable-${id}`] = true;
    };
    gtag("event", nombre, { ...datos, event_callback: alSalir });
  };

  /** El lector retiró el permiso: Google deja de medir y sus cookies se borran. */
  const apagar = () => {
    if (!id || typeof document === "undefined") return;
    clearTimeout(reloj);
    pendiente = null;
    ultima = null;
    porSalir = 0;
    window[`ga-disable-${id}`] = true;
    const dominio = servidor.replace(/^www\./, "");
    for (const nombre of cookiesDeGoogle()) {
      // Google las pone en el dominio entero (`.sureconomics.com`): sin decirlo no se borran.
      document.cookie = `${nombre}=; Path=/; Max-Age=0; Domain=.${dominio}`;
      document.cookie = `${nombre}=; Path=/; Max-Age=0`;
    }
  };

  return { pagina, pausar, avisar, apagar };
};

/** Las de Google que hay puestas ahora: `_ga` y `_ga_<propiedad>`. */
export const cookiesDeGoogle = () =>
  document.cookie
    .split("; ")
    .map((c) => c.split("=")[0])
    .filter((nombre) => /^_ga(_|$)/.test(nombre));

export const google = crearGoogle();
