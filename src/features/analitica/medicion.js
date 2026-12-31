/**
 * La medicion de audiencia propia, y el permiso del lector, que vale tambien para la de
 * Google (`google.js`): se enciende, cuenta y se apaga desde aqui.
 *
 * Cuatro cookies propias -- `user_id`, `session_id`, `last_activity`, `exit_page` --, un
 * latido por minuto (solo si no salio nada en ese minuto, ver `LATIDO`) y un aviso de
 * salida que sobrevive al cierre de la pestana. Nada de esto existe hasta que alguien dice que si; ver `arrancar`.
 *
 * ## Las cinco decisiones que no son obvias
 *
 * **Las cookies no viajan solas.** El sitio esta en `www.sureconomics.com` y la API en
 * `onrender.com`: dominios distintos. Una cookie puesta aqui no se manda en la cabecera
 * `Cookie` de una peticion a la API -- seria contexto cross-site, que Safari y Firefox
 * bloquean de serie --, asi que los valores se leen aqui y se mandan **en el cuerpo**.
 * El efecto secundario es bueno: siguen siendo cookies propias de verdad, que es lo que
 * dice el aviso legal, y no dependen de que el navegador permita cookies de terceros.
 *
 * **El aviso de salida va como texto plano.** `navigator.sendBeacon` es lo unico que
 * sobrevive a que se cierre la pestana, y no sabe hacer la pregunta previa de CORS. Un
 * cuerpo declarado `application/json` hacia otro dominio la exige siempre, asi que el
 * navegador descartaria el evento **sin decir nada**. Declarado `text/plain` la peticion
 * es simple y sale. El contenido sigue siendo JSON.
 *
 * **El tiempo de lectura solo corre con la pestana visible.** Medir a reloj de pared
 * convierte una pestana olvidada toda la tarde en una lectura de cuatro horas, y con eso
 * el promedio de la seccion deja de querer decir nada.
 *
 * **Los treinta minutos de inactividad los cuenta este codigo.** Una "cookie de sesion"
 * del navegador dura lo que dure la ventana abierta, que puede ser una semana. La regla
 * de los treinta minutos se aplica comparando contra `last_activity`: si se paso, se
 * emite un `session_id` nuevo.
 *
 * **De la llegada sale una palabra, no una direccion.** Con cada pagina vista viaja
 * por donde se llego, y de eso solo el nombre del sitio anterior -- nunca la pagina ni
 * lo que se busco --, la zona horaria del aparato y si es movil, tableta o
 * computadora. El servidor lo reduce a un canal, un pais y un aparato, y lo fija una
 * sola vez por visita. Las cuentas estan en `utils.js`, que no toca el navegador y
 * por eso tiene pruebas.
 */

import { aparatoDe, bloqueDeLlegada, etiquetaDeCampana, sitioDeOrigen } from "./utils";
import { tocaLatido, trocearEventos } from "../../lib/lotesDeEnvio";
import { cookiesDeGoogle, google } from "./google";

/**
 * El interruptor general. Encendido el 22/09/2026, con el texto del aviso aprobado.
 *
 * Estuvo en `false` mientras la politica estaba en revision legal: nadie veia la barra,
 * nadie podia aceptar ni rechazar -- ni siquiera desde `/cookies`, que se dejaba
 * visitable para compartir su URL con el cliente -- y la medicion no arrancaba aunque
 * alguien hubiera aceptado antes de esa pausa.
 *
 * Sigue siendo un solo punto de apagado y no una bandera por componente: `arrancar` y
 * `decidir` lo comprueban ademas de `AvisoDeCookies`. Volver a `false` apaga la medicion
 * entera sin tocar nada mas, que es lo que hace falta el dia que haya que pararla.
 *
 * Lo que este interruptor **no** gobierna son los terceros que el sitio carga por otros
 * motivos -- el marco de TradingView en la cinta de mercado, los iframes de video de
 * TikTok, YouTube y Vimeo --, que siguen cargandose se acepte o no. Ver
 * `docs/POLITICA-COOKIES-PENDIENTE.md` de este repositorio.
 */
export const MEDICION_HABILITADA = true;

const COOKIE_CONSENTIMIENTO = "cookie_consent";
const COOKIE_USUARIO = "user_id";
const COOKIE_SESION = "session_id";
const COOKIE_ACTIVIDAD = "last_activity";
const COOKIE_SALIDA = "exit_page";

/** Las cuatro de medicion. La del consentimiento no esta: sin ella no se sabria que borrar. */
export const COOKIES_DE_MEDICION = [
  COOKIE_USUARIO,
  COOKIE_SESION,
  COOKIE_ACTIVIDAD,
  COOKIE_SALIDA,
];

const DOS_ANOS = 60 * 60 * 24 * 730;
const SEIS_MESES = 60 * 60 * 24 * 183;
const INACTIVIDAD = 30 * 60 * 1000;
/**
 * Cada cuánto, como mucho, se le dice al servidor que la visita sigue viva.
 *
 * Era cada veinte segundos, y el latido era la petición más repetida del sitio: tres por
 * lector y minuto, más que todo lo demás junto (medido en nov-2026, ver
 * `lotesDeEnvio.js`). Lo único que mueve es la última señal de la visita, y de ella sale
 * el contador de lectores en vivo, que cuenta a los vistos en los últimos **cinco**
 * minutos (`VENTANA_EN_VIVO` en el backend): con un minuto, quien sigue leyendo sigue
 * contando exactamente igual. El tiempo de lectura no sale de aquí -- lo mide el
 * navegador y viaja en la salida --, y la salida sigue mandándose al ocultar o cerrar.
 *
 * Además, si algo salió hace menos de un minuto (un cambio de página, una salida), el
 * latido sobra: cualquier envío dice lo mismo (`tocaLatido`).
 */
const LATIDO = 60 * 1000;
/** Cada cuánto se mira si toca latido. Con esto el hueco máximo es LATIDO + REVISION. */
const REVISION = 20 * 1000;

/** Por debajo de esto no es una lectura, es un rebote. No se manda. */
const MINIMO_LEGIBLE = 3;

const RUTA_EVENTOS = "/analitica/eventos";
const RUTA_OLVIDAR = "/analitica/olvidar";
const RUTA_CONSENTIMIENTO = "/analitica/consentimiento";
const RUTA_PAGINA = "/analitica/pagina";

/* ─── Cookies ──────────────────────────────────────────────────────────────── */

const leer = (nombre) => {
  if (typeof document === "undefined") return null;
  const trozo = document.cookie
    .split("; ")
    .find((c) => c.startsWith(`${nombre}=`));
  if (!trozo) return null;
  try {
    return decodeURIComponent(trozo.slice(nombre.length + 1));
  } catch {
    return null;
  }
};

/**
 * `SameSite=Lax` y no `None`: estas cookies no tienen que viajar desde otro sitio, y
 * `None` las convertiria en cookies de contexto cruzado -- justo lo que el aviso
 * promete que no son. `Secure` salvo en local, donde no hay https y el navegador la
 * descartaria. Nunca `HttpOnly`: este codigo tiene que poder leerlas.
 */
const escribir = (nombre, valor, segundos) => {
  if (typeof document === "undefined") return;
  const seguro = window.location.protocol === "https:" ? "; Secure" : "";
  const caduca = segundos ? `; Max-Age=${segundos}` : "";
  document.cookie = `${nombre}=${encodeURIComponent(valor)}; Path=/; SameSite=Lax${seguro}${caduca}`;
};

const borrar = (nombre) => {
  if (typeof document === "undefined") return;
  document.cookie = `${nombre}=; Path=/; Max-Age=0; SameSite=Lax`;
};

/** `crypto.randomUUID` no existe en contexto inseguro; de ahi el respaldo. */
const uuid = () => {
  try {
    if (crypto?.randomUUID) return crypto.randomUUID();
    const b = crypto.getRandomValues(new Uint8Array(16));
    b[6] = (b[6] & 0x0f) | 0x40;
    b[8] = (b[8] & 0x3f) | 0x80;
    const h = [...b].map((n) => n.toString(16).padStart(2, "0")).join("");
    return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
  } catch {
    return null;
  }
};

/* ─── Consentimiento ───────────────────────────────────────────────────────── */

/**
 * El «si» que cubre lo que se mide hoy, Google Analytics incluido. Hubo dos antes: `si`,
 * cuando el aviso decia que ninguna empresa de terceros media la lectura, y `si-2`, cuando
 * decia que a Google no se le contaba si alguien tenia cuenta. Valen para lo que se acepto
 * entonces -- la medicion propia y las vistas previas de video --, no para Google, y por
 * eso a esa persona se le vuelve a preguntar.
 *
 * Si algun dia se mide algo que este aviso no cuenta, aqui va otro valor.
 */
const SI_DE_HOY = "si-3";

/** `"si"`, `"no"`, o `null` mientras no haya contestado. Un si de antes sigue siendo un si. */
export const consentimiento = () => {
  const valor = leer(COOKIE_CONSENTIMIENTO);
  if (["si", "si-2", SI_DE_HOY].includes(valor)) return "si";
  return valor === "no" ? "no" : null;
};

export const aceptado = () => consentimiento() === "si";

/** Suma la pagina en Google, solo con el permiso de hoy. Ver `google.js`. */
const contarEnGoogle = (ruta) => {
  if (leer(COOKIE_CONSENTIMIENTO) === SI_DE_HOY) google.pagina(ruta);
};

/** Le cuenta a Google que paso algo, nunca a quien. Con el mismo permiso que las paginas. */
const avisarAGoogle = (nombre, datos) => {
  if (MEDICION_HABILITADA && leer(COOKIE_CONSENTIMIENTO) === SI_DE_HOY) google.avisar(nombre, datos);
};

/** Alguien creo su cuenta. `metodo`: «correo» o «google». */
export const registrarCuenta = (metodo) => avisarAGoogle("sign_up", { method: metodo });

/** Alguien se inscribio en un curso. */
export const registrarInscripcion = () => avisarAGoogle("inscripcion_curso");

/** Al salir de las paginas del sitio (al panel, por ejemplo): ahi Google no mide. */
export const pausarGoogle = () => google.pausar();

/**
 * Guarda la decision. Seis meses: pasado ese plazo se vuelve a preguntar, que es lo que
 * las autoridades de proteccion de datos consideran razonable para no dar por eterno un
 * si dicho una vez.
 *
 * La cookie del consentimiento se pone **tambien cuando la respuesta es no**. Es la
 * unica manera de respetar el no: sin ella habria que preguntar en cada pagina. Esa
 * cookie es tecnica necesaria y esta exenta de consentimiento, y aun asi va declarada en
 * el aviso -- omitirla seria el tipico defecto de un documento que nadie contrasto con
 * el codigo.
 */
export const decidir = (respuesta) => {
  // Defensa por si algo llega a llamar a esto con el interruptor apagado -- un boton
  // que se olvido de deshabilitar, una consola abierta. No se escribe nada: se devuelve
  // la decision que ya hubiera, si la hay, sin tocarla.
  if (!MEDICION_HABILITADA) return consentimiento();
  const valor = respuesta === "si" ? "si" : "no";
  escribir(COOKIE_CONSENTIMIENTO, valor === "si" ? SI_DE_HOY : "no", SEIS_MESES);
  if (valor === "si") {
    arrancar();
    // Con un si de antes la medicion propia ya estaba en marcha y `arrancar` no hace nada.
    contarEnGoogle(window.location.pathname);
  } else parar({ borrarCookies: true });
  // Para quien espera a que el lector conteste: la barra publicitaria no sale mientras
  // el aviso esté en pantalla (ver `BarraPublicitaria`).
  try {
    window.dispatchEvent(new Event(EVENTO_CONSENTIMIENTO));
  } catch {
    /* Sin eventos no hay nada que avisar; la decisión ya quedó guardada. */
  }
  return valor;
};

/** Se dispara en `window` cada vez que el lector contesta el aviso de cookies. */
export const EVENTO_CONSENTIMIENTO = "sureconomics:consentimiento";

/**
 * Si el aviso de cookies está esperando respuesta: de quien no ha contestado y de quien
 * dijo que sí a un aviso anterior. Mientras lo esté, nada fijo puede ponerse encima: un
 * aviso tapado no es un aviso.
 */
export const avisoPendiente = () =>
  MEDICION_HABILITADA && !["no", SI_DE_HOY].includes(leer(COOKIE_CONSENTIMIENTO));

/**
 * Revoca y borra. Devuelve la promesa del borrado en el servidor para que la pantalla
 * pueda decir "hecho" cuando este hecho de verdad y no cuando se pidio.
 */
export const revocar = () => {
  if (!MEDICION_HABILITADA) return Promise.resolve();
  const id = leer(COOKIE_USUARIO);
  const peticion = id ? olvidarEnServidor(id) : Promise.resolve();
  decidir("no");
  return peticion;
};

/* ─── Estado del modulo ────────────────────────────────────────────────────── */

let encendido = false;
let temporizador = null;
let rutaActual = null;
/** Milisegundos visibles acumulados en la ruta actual. */
let acumulado = 0;
/** Cuando empezo a contar el tramo visible en curso; `null` si esta pausado. */
let desde = null;
let quitarOyentes = null;
/** Cuándo salió el último envío de la medición (ms). Ver `tocaLatido`. */
let ultimoEnvio = 0;

const base = () => (import.meta.env.VITE_API_URL || "").replace(/\/$/, "");

/* ─── Envio ────────────────────────────────────────────────────────────────── */

/**
 * Suelta un cuerpo hacia la API sin esperar respuesta. Lo usan la medicion y los dos
 * contadores sin identificador.
 *
 * Con `conBeacon` va por `sendBeacon`, que encola el envio en el navegador y lo suelta
 * aunque la pagina ya no exista. Sin el -- o si el navegador no lo admite --, `fetch`
 * con `keepalive`. Los dos van como `text/plain` por lo del preflight; el servidor lo
 * espera asi.
 */
const soltar = (url, cuerpo, { conBeacon = false } = {}) => {
  if (conBeacon && navigator.sendBeacon) {
    try {
      // El tipo del Blob es el Content-Type de la peticion. `text/plain` la mantiene
      // simple; con `application/json` el navegador la descartaria sin avisar.
      const ok = navigator.sendBeacon(url, new Blob([cuerpo], { type: "text/plain;charset=UTF-8" }));
      if (ok) return;
    } catch {
      // Cae al fetch de abajo.
    }
  }

  try {
    fetch(url, {
      method: "POST",
      headers: { "Content-Type": "text/plain;charset=UTF-8" },
      body: cuerpo,
      keepalive: true,
      // Ni cookies ni credenciales: los identificadores van en el cuerpo. Mandar
      // `credentials` obligaria a `SameSite=None` y las convertiria en cookies de
      // contexto cruzado.
      credentials: "omit",
    }).catch(() => {});
  } catch {
    // Medir nunca puede romper una pagina.
  }
};

/**
 * Manda uno o varios eventos de la medicion, juntos: en un solo envio todo lo que el
 * servidor acepta en un lote (`trocearEventos`: misma visita, una salida, veinte
 * eventos y lo que cabe en un beacon). Lo normal es un envio; mas solo si algo de eso
 * no cabe.
 */
const enviar = (eventos, { conBeacon = false } = {}) => {
  if (!base() || !eventos.length) return;
  for (const cuerpo of trocearEventos(eventos)) {
    soltar(base() + RUTA_EVENTOS, cuerpo, { conBeacon });
  }
  ultimoEnvio = Date.now();
};

/**
 * Suma uno al contador del dia de «aceptaron» o «rechazaron». Con `contarPagina`, lo
 * unico que un «no» manda al servidor, y por eso el cuerpo es exactamente
 * `{"decision":"si"|"no"}`: ni identificador, ni ruta, ni nada que `identidad()` pueda
 * haber puesto. No lee cookies ni las escribe; la del consentimiento la pone `decidir`,
 * que es otra cosa.
 *
 * No vive dentro de `decidir` a proposito. `decidir` se llama tambien desde `/cookies`
 * -- al aceptar desde la pagina, al revocar -- y desde `revocar`, y contar esas veces
 * mezclaria «cuantos aceptan cuando se les pregunta» con «cuantos cambian de idea
 * despues», que son dos preguntas distintas. Esto cuenta solo la primera: la llama la
 * barra, una vez por clic, y nadie mas.
 *
 * Beacon y `text/plain` por lo mismo que `enviar`: la peticion es simple, sale sin
 * preflight y llega aunque la persona pulse y se vaya.
 */
export const contarDecision = (respuesta) => {
  if (!MEDICION_HABILITADA || !base()) return;
  const cuerpo = JSON.stringify({ decision: respuesta === "si" ? "si" : "no" });
  soltar(base() + RUTA_CONSENTIMIENTO, cuerpo, { conBeacon: true });
};

/** Si esta carga del sitio ya sumo su primera pagina, y cual fue la ultima que se conto. */
let cargaContada = false;
let paginaContada = null;

/**
 * Suma una pagina vista al contador del dia de quien **no** esta siendo medido: quien
 * dijo que no y quien aun no ha contestado. A quien acepto no lo cuenta esto; ya lo
 * cuenta la medicion.
 *
 * Existe porque la medicion solo ve a quien acepta, y eso es un suelo: no dice cuanta
 * gente hay, dice cuanta se deja contar. Con este numero -- cuantas paginas se ven sin
 * medir, y cuantas de ellas son la primera de una carga del sitio -- el panel estima
 * cuanta audiencia hay de verdad.
 *
 * El cuerpo es exactamente `{"estado":"no"|"pendiente","primera":true|false}`. Ni
 * identificador, ni la pagina, ni nada que sea de alguien: no lee ni escribe cookies de
 * medicion, y por eso puede sumar tambien de quien rechazo. Es la misma promesa que
 * `contarDecision`, y lo que el texto de `/cookies` dice que pasa. Si algun dia hace
 * falta mandar aqui algo mas, ese texto deja de ser verdad.
 *
 * La pagina se mira aqui, para no contar dos veces seguidas la misma, y no sale del
 * navegador.
 */
export const contarPagina = (ruta) => {
  if (!MEDICION_HABILITADA || !base() || typeof document === "undefined") return;
  if (aceptado()) return;
  // Un navegador manejado por un programa no es un lector.
  if (navigator.webdriver) return;
  const destino = ruta || window.location.pathname;
  if (destino === paginaContada) return;
  paginaContada = destino;

  const cuerpo = JSON.stringify({
    estado: consentimiento() === "no" ? "no" : "pendiente",
    primera: !cargaContada,
  });
  cargaContada = true;
  soltar(base() + RUTA_PAGINA, cuerpo, { conBeacon: true });
};

const olvidarEnServidor = (userId) => {
  if (!base()) return Promise.resolve();
  return fetch(base() + RUTA_OLVIDAR, {
    method: "POST",
    headers: { "Content-Type": "text/plain;charset=UTF-8" },
    body: JSON.stringify({ user_id: userId }),
    credentials: "omit",
  }).catch(() => {});
};

/* ─── Llegada ──────────────────────────────────────────────────────────────── */

/**
 * Por donde llego **esta carga** del sitio. Se lee una vez, al cargar el modulo: despues
 * la aplicacion cambia de pagina sin recargar y la direccion ya no lleva las etiquetas
 * de campana (`?utm_source=boletin`) con las que se entro.
 */
const ORIGEN =
  typeof document === "undefined"
    ? {}
    : {
        ref: sitioDeOrigen(document.referrer, window.location.hostname),
        utm_source: etiquetaDeCampana(window.location.search, "utm_source"),
        utm_medium: etiquetaDeCampana(window.location.search, "utm_medium"),
      };

/** «America/Caracas». De ella el servidor saca el pais, y no la guarda. */
const zonaHoraria = () => {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || null;
  } catch {
    return null;
  }
};

const aparato = () => {
  try {
    return aparatoDe({
      agente: navigator.userAgent,
      toques: navigator.maxTouchPoints,
      movil: navigator.userAgentData?.mobile === true,
    });
  } catch {
    return null;
  }
};

/** La visita con la que se llego: la primera que cuenta una pagina tras cargar el sitio. */
let sesionDeLlegada = null;

/**
 * El bloque que acompana a cada pagina vista. Va en todas y no solo en la primera: el
 * servidor lo usa una sola vez por visita, y si esa primera peticion se pierde la
 * siguiente lo trae.
 */
const llegada = (sessionId) => {
  if (sesionDeLlegada === null) sesionDeLlegada = sessionId;
  return bloqueDeLlegada({
    origen: ORIGEN,
    esLaDeLlegada: sessionId === sesionDeLlegada,
    zona: zonaHoraria(),
    dispositivo: aparato(),
  });
};

/* ─── Identidad ────────────────────────────────────────────────────────────── */

const identidad = () => {
  let userId = leer(COOKIE_USUARIO);
  if (!userId) {
    userId = uuid();
    if (!userId) return null;
  }
  // Se reescribe en cada visita para que los dos anos cuenten desde la ultima y no
  // desde la primera: es lo que mide "audiencia recurrente".
  escribir(COOKIE_USUARIO, userId, DOS_ANOS);

  const ultima = Number(leer(COOKIE_ACTIVIDAD)) || 0;
  const caducada = !ultima || Date.now() - ultima > INACTIVIDAD;
  let sessionId = leer(COOKIE_SESION);
  if (!sessionId || caducada) {
    sessionId = uuid();
    if (!sessionId) return null;
    escribir(COOKIE_SESION, sessionId);
  }
  escribir(COOKIE_ACTIVIDAD, String(Date.now()));

  return { user_id: userId, session_id: sessionId };
};

const evento = (tipo, extra = {}) => {
  const quien = identidad();
  if (!quien) return null;
  const e = { tipo, ruta: rutaActual ?? window.location.pathname, ...quien, ...extra };
  if (tipo === "vista") e.llegada = llegada(quien.session_id);
  return e;
};

/* ─── Tiempo visible ───────────────────────────────────────────────────────── */

const pausar = () => {
  if (desde != null) {
    acumulado += Date.now() - desde;
    desde = null;
  }
};

const reanudar = () => {
  if (desde == null) desde = Date.now();
};

const segundosLeidos = () => {
  const total = acumulado + (desde != null ? Date.now() - desde : 0);
  return Math.round(total / 1000);
};

/** Cierra la ruta en curso y devuelve su evento de salida, o `null` si no hubo lectura. */
const cerrarRuta = () => {
  if (!rutaActual) return null;
  pausar();
  const segundos = segundosLeidos();
  const ruta = rutaActual;
  acumulado = 0;
  desde = null;
  if (segundos < MINIMO_LEGIBLE) return null;
  return evento("salida", { ruta, segundos });
};

/* ─── Ciclo de vida ────────────────────────────────────────────────────────── */

const latir = () => {
  if (!encendido || document.visibilityState !== "visible") return;
  if (!tocaLatido({ ahora: Date.now(), ultimoEnvio, cada: LATIDO })) return;
  const e = evento("latido");
  if (e) enviar([e]);
};

/**
 * Irse a otra pestana no es salir del sitio, pero puede ser lo ultimo que ocurra antes
 * de cerrarla -- y entonces ya no corre nada. Asi que se manda lo leido **ahora**, con
 * beacon, y si la persona vuelve se sigue contando desde cero sobre la misma ruta. El
 * servidor suma las dos lecturas de esa ruta; lo que no hace es perder la primera.
 */
const alCambiarVisibilidad = () => {
  if (document.visibilityState === "hidden") {
    const salida = cerrarRuta();
    if (salida) enviar([salida], { conBeacon: true });
  } else {
    reanudar();
    latir();
  }
};

const alSalir = () => {
  if (!encendido) return;
  // Si no da ni el minimo legible se manda un latido igual: renueva la sesion y deja
  // `exit_page` al dia en el servidor, que es la mitad de lo que se vino a medir.
  const ultimo = cerrarRuta() ?? evento("latido");
  if (ultimo) enviar([ultimo], { conBeacon: true });
};

/**
 * Enciende la medicion. Idempotente: llamarla dos veces no duplica latidos ni oyentes,
 * que es justo lo que pasaria en desarrollo, donde React monta cada efecto dos veces.
 */
export const arrancar = () => {
  if (!MEDICION_HABILITADA) return;
  if (encendido || typeof document === "undefined") return;
  if (!aceptado()) return;
  encendido = true;

  rutaActual = window.location.pathname;
  acumulado = 0;
  desde = document.visibilityState === "visible" ? Date.now() : null;
  escribir(COOKIE_SALIDA, rutaActual);

  const primera = evento("vista");
  if (primera) enviar([primera]);
  contarEnGoogle(rutaActual);

  // Se mira cada REVISION y se late solo si hace LATIDO que no sale nada (`latir`).
  temporizador = window.setInterval(latir, REVISION);
  document.addEventListener("visibilitychange", alCambiarVisibilidad);
  // `pagehide` y no `beforeunload`: es el unico que se dispara de verdad en iOS, y no
  // impide que el navegador guarde la pagina en su cache de atras/adelante.
  window.addEventListener("pagehide", alSalir);

  quitarOyentes = () => {
    document.removeEventListener("visibilitychange", alCambiarVisibilidad);
    window.removeEventListener("pagehide", alSalir);
  };
};

export const parar = ({ borrarCookies = false } = {}) => {
  if (temporizador) window.clearInterval(temporizador);
  temporizador = null;
  if (quitarOyentes) quitarOyentes();
  quitarOyentes = null;
  encendido = false;
  rutaActual = null;
  acumulado = 0;
  desde = null;
  ultimoEnvio = 0;
  if (borrarCookies) {
    COOKIES_DE_MEDICION.forEach(borrar);
    google.apagar();
  }
};

/**
 * Cambio de pagina dentro del sitio. Cierra la anterior -- con su tiempo -- y abre la
 * nueva, en una sola peticion.
 */
export const registrarVista = (ruta) => {
  if (!encendido) return;
  const destino = ruta || window.location.pathname;
  // Antes de mirar si se repite: al volver del panel a la misma pagina, Google sigue en pausa.
  contarEnGoogle(destino);
  if (destino === rutaActual) return;

  const eventos = [];
  const salida = cerrarRuta();
  if (salida) eventos.push(salida);

  rutaActual = destino;
  acumulado = 0;
  desde = document.visibilityState === "visible" ? Date.now() : null;
  escribir(COOKIE_SALIDA, destino);

  const vista = evento("vista");
  if (vista) eventos.push(vista);
  if (eventos.length) enviar(eventos);
};

/**
 * Avisa de que en esta visita alguien se apunto al boletin. No lleva el correo ni marca
 * la visita: el servidor suma uno al contador del dia del canal por el que se llego,
 * que es lo que deja saber de donde vienen los suscriptores.
 *
 * Solo con la medicion encendida. De quien no acepto no se sabe por donde llego, asi que
 * no hay nada que sumar; las altas de verdad se cuentan aparte, en la lista.
 *
 * Va con la visita que esta en la cookie tal cual, sin pasar por `identidad()`: quien
 * tarda mas de media hora en rellenar el formulario con la pestana quieta estrenaria
 * ahi una visita nueva, que el servidor no conoce, y el alta se perderia.
 *
 * A Google se le avisa tambien, y con su propio permiso (`avisarAGoogle`).
 */
export const registrarAlta = () => {
  avisarAGoogle("suscripcion_boletin");
  if (!encendido) return;
  const userId = leer(COOKIE_USUARIO);
  const sessionId = leer(COOKIE_SESION);
  if (!userId || !sessionId) return;
  const ruta = rutaActual ?? window.location.pathname;
  enviar([{ tipo: "alta", ruta, user_id: userId, session_id: sessionId }]);
};

/** Lo que la pagina de cookies ensena: que hay puesto ahora mismo, sin inventar nada. */
export const estado = () => ({
  decision: consentimiento(),
  user_id: leer(COOKIE_USUARIO),
  session_id: leer(COOKIE_SESION),
  last_activity: leer(COOKIE_ACTIVIDAD),
  exit_page: leer(COOKIE_SALIDA),
  google: Object.fromEntries(cookiesDeGoogle().map((nombre) => [nombre, leer(nombre)])),
});
