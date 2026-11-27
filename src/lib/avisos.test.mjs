/**
 * La lógica de «Avisos de noticias» del panel. `npm run test:avisos`.
 */
import {
  accionesDe, comprobacion, detalleDeLoComprobado, estadoDeAviso, leerAvisos, leerCandidatos, leerRevision, lineaDelDia, nombreDePais,
  estadoDePersona, leerBot, lineaDelBot, lineaDeQuienRecibe, pendientes, vistaInicial, avisosALaVista, diaCorto,
  ESTADOS_DE_AVISO,
} from "./avisos.js";
import { PASOS_AVISOS } from "./guias/guiaAvisos.js";

let fallos = 0;
const check = (nombre, ok, detalle) => {
  console.log(`  ${ok ? "ok " : "X  "} ${nombre}${detalle !== undefined && !ok ? "  → " + JSON.stringify(detalle) : ""}`);
  if (!ok) fallos++;
};

console.log("lo que manda el servidor");
const dia = leerAvisos({
  activos: true, silencio: false, hoy: 2, motivos: ["ya_la_dimos", "poca_cosa"],
  avisos: [
    { id: 1, titulo: "Sube el dólar", pais: "VE", calor: 41.5, medios: 3, estado: "redactado", tomado_por_id: 7,
      tomado_por: "María", post_id: 5, fuentes: [{ medio: "EFE", titulo: "El dólar sube", url: "https://efe.com/x" }] },
    { id: 2, titulo: "Baja el crudo", estado: "pendiente" },
  ],
});
check("lee el estado del día", dia.activos && dia.hoy === 2, dia);
check("lee quién lo tomó", dia.avisos[0].tomadoPorId === 7 && dia.avisos[0].tomadoPor === "María");
check("lee las fuentes", dia.avisos[0].fuentes[0].medio === "EFE");
check("un aviso sin fuentes trae la lista vacía", dia.avisos[1].fuentes.length === 0);
const vacio = leerAvisos(undefined);
check("sin respuesta: apagados y sin avisos", !vacio.activos && vacio.avisos.length === 0 && vacio.hoy === 0, vacio);
check("sin motivos del servidor quedan los tres de siempre", vacio.motivos.length === 3, vacio.motivos);
const ahora = leerCandidatos({ candidatos: [{ cluster_id: 9, titulo: "X", venezuela: true, en_esta_pasada: true, medio_principal: "Reuters" },
  { cluster_id: 10, titulo: "Poupança tem saída líquida", idioma: "pt" }, { cluster_id: 11, titulo: "Sube", idioma: "es" }] });
check("sabe cuál se va a traducir", !ahora.candidatos[0].seTraduce && ahora.candidatos[1].seTraduce && !ahora.candidatos[2].seTraduce);
check("lee un candidato", ahora.candidatos[0].id === 9 && ahora.candidatos[0].venezuela && ahora.candidatos[0].enEstaPasada, ahora);

console.log("cómo está cada aviso");
const [redactado, pendiente] = dia.avisos;
check("con borrador", estadoDeAviso(redactado, 7).texto === "Con borrador" && estadoDeAviso(redactado, 7).tono === "ok");
check("pendiente", estadoDeAviso(pendiente, 7).texto === "Pendiente");
check("vencido: nadie lo redactó",
  estadoDeAviso({ estado: "vencido" }, 7).texto === "Venció sin que nadie lo redactara", estadoDeAviso({ estado: "vencido" }, 7));
check("descartado dice el motivo",
  estadoDeAviso({ estado: "descartado", motivo: "ya_la_dimos" }, 7).texto === "Descartado: ya la dimos");
check("un motivo que no conocemos sale tal cual",
  estadoDeAviso({ estado: "descartado", motivo: "otro" }, 7).texto === "Descartado: otro");

console.log("el país por su nombre");
check("VE es Venezuela", nombreDePais("VE") === "Venezuela", nombreDePais("VE"));
check("en minúsculas también", nombreDePais("br") === "Brasil", nombreDePais("br"));
check("sin país", nombreDePais(null) === "Sin país");
check("lo que no es de un solo país", nombreDePais("GLOBAL") === "Internacional");
check("un código que no es de un país no rompe", typeof nombreDePais("regional") === "string");

console.log("qué se puede hacer");
check("pendiente: redactar, escribirla o descartar", accionesDe(pendiente, 7).join() === "redactar,escribir,descartar",
  accionesDe(pendiente, 7));
check("nadie aparta: lo mismo para todos, sin «lo hago yo» ni «soltar»",
  [7, 3, null].every((yo) => accionesDe(pendiente, yo).join() === "redactar,escribir,descartar"));
check("un aviso «tomado» que quedara de antes: nada",
  accionesDe({ estado: "tomado", tomadoPorId: 7 }, 7).length === 0);
check("mientras se redacta: nada", accionesDe({ estado: "pendiente", redactando: true }, 7).length === 0);
check("lee si se está redactando", leerAvisos({ avisos: [{ id: 1, redactando: true }] }).avisos[0].redactando === true && dia.avisos[0].redactando === false);
check("con borrador: abrirlo", accionesDe({ estado: "redactado", piezaId: 5 }, 7).join() === "abrir");
check("publicado con pieza: abrirla", accionesDe({ estado: "publicado", piezaId: 5 }, 3).join() === "abrir");
check("uno publicado sin pieza: nada", accionesDe({ estado: "publicado" }, 7).length === 0);
check("uno vencido: nada", accionesDe({ estado: "vencido" }, 7).length === 0);
check("cuenta los pendientes", pendientes(dia.avisos) === 1);

console.log("lo comprobado al redactar");
check("un aviso sin informe no lo trae", dia.avisos[0].revision === null && leerRevision(undefined) === null);
const limpia = leerRevision({
  con_ia: true, fuentes: 3, palabras: 240, cifras: [{ texto: "11,25 %", medios: ["EFE"] }],
  leidos: [{ medio: "EFE", palabras: 400 }, { medio: "Reuters", palabras: 350 }],
  sin_leer: [{ medio: "El Pitazo", motivo: "bloqueado" }],
});
check("lee las cifras con sus medios", limpia.cifras[0].texto === "11,25 %" && limpia.cifras[0].medios[0] === "EFE");
check("lee qué artículos se leyeron y cuáles no",
  limpia.leidos.length === 2 && limpia.sinLeer[0].motivo === "bloqueado", limpia);
check("todo en las fuentes: no pide atención",
  !comprobacion(limpia).ojo &&
    comprobacion(limpia).linea === "Escrita por la IA leyendo los artículos de 2 medios: 240 palabras. Todas las cifras y las citas están en las fuentes.",
  comprobacion(limpia));
check("lo que salió bien, en pocas palabras",
  detalleDeLoComprobado(limpia) === "2 de 3 artículos leídos · 1 cifra comprobada", detalleDeLoComprobado(limpia));
const dudosa = leerRevision({
  con_ia: true, fuentes: 3, palabras: 90, nombres: ["Goldman"],
  quitadas: ["Invertirá 5.000 millones.", { frase: "«Es histórico», dijo.", motivo: "cita" }],
  copiadas: [{ frase: "La empresa prevé producir más.", medio: "EFE" }],
});
check("un informe viejo (solo la frase) cuenta como quitada por una cifra",
  dudosa.quitadas[0].motivo === "cifra" && dudosa.quitadas[1].motivo === "cita", dudosa.quitadas);
check("dos frases quitadas, una copiada y un nombre: cuatro cosas que mirar",
  comprobacion(dudosa).ojo && comprobacion(dudosa).linea.includes("Hay 4 cosas que mirar"), comprobacion(dudosa));
check("sin artículos leídos lo dice",
  comprobacion(dudosa).linea.startsWith("Escrita por la IA solo con los titulares: 90 palabras."), comprobacion(dudosa));
check("sin IA: borrador vacío",
  comprobacion(leerRevision({ con_ia: false, fuentes: 2 })).linea.startsWith("Borrador vacío, con el título y las 2 fuentes puestas"));
check("sin informe no hay nada que decir", comprobacion(null) === null);

console.log("el bot de Telegram");
check("sin token", lineaDelBot(leerBot({ configurado: false })).startsWith("Sin configurar"));
check("sin conectar", lineaDelBot(leerBot({ configurado: true })).startsWith("Configurado, pero sin conectar"));
const bot = leerBot({ configurado: true, conectado: true, usuario: "SurRedaccionBot", vinculados: [
  { id: 1, nombre: "Ana", activo: true, recibe_avisos: false }, { id: 2, nombre: "Beto", activo: false }] });
check("conectado, con su enlace y quién está", bot.enlace === "https://t.me/SurRedaccionBot" &&
  lineaDelBot(bot) === "@SurRedaccionBot · 1 persona vinculada" && bot.vinculados[0].recibeAvisos === false, lineaDelBot(bot));
check("sin respuesta del servidor: sin configurar y sin nadie", leerBot(undefined).vinculados.length === 0 && !leerBot(null).configurado);

console.log("quién recibe las noticias y marketing");
check("sin el dato, nadie está en el flujo", bot.vinculados.every((p) => p.enElFlujo === false) && bot.marketing.length === 0);
check("nadie marcado: lo dice", lineaDeQuienRecibe(bot).startsWith("Ahora mismo no le llegan a nadie"), lineaDeQuienRecibe(bot));
check("nadie vinculado", lineaDeQuienRecibe(leerBot({ configurado: true, conectado: true })) === "Todavía no se ha vinculado nadie.");
const conPablo = leerBot({ configurado: true, conectado: true, usuario: "SurRedaccionBot",
  vinculados: [
    { id: 1, nombre: "Pablo", activo: true, recibe_avisos: true, en_el_flujo: true },
    { id: 2, nombre: "Ana", activo: true, recibe_avisos: false, en_el_flujo: true },
    { id: 3, nombre: "Beto", activo: false, en_el_flujo: true },
    { id: 4, nombre: "Carla", activo: true, en_el_flujo: false }],
  marketing: [{ id: 7, nombre: "Marta", telefono: "584149990001", vinculada: true }, { id: 8, telefono: 5 }] });
check("los marcados, por su nombre; quien no tiene acceso no cuenta",
  lineaDeQuienRecibe(conPablo).startsWith("Le llegan a Pablo y Ana, para elegir"), lineaDeQuienRecibe(conPablo));
check("lo que hay que saber de cada persona",
  estadoDePersona(conPablo.vinculados[0]) === null && estadoDePersona(conPablo.vinculados[1]) === "los pausó desde el bot" &&
  estadoDePersona(conPablo.vinculados[2]) === "sin acceso al panel" && estadoDePersona(conPablo.vinculados[3]) === null);
check("marketing: nombre, celular y si se vinculó", conPablo.marketing[0].vinculada === true &&
  conPablo.marketing[0].telefono === "584149990001" && conPablo.marketing[1].nombre === "Sin nombre" &&
  conPablo.marketing[1].telefono === "" && conPablo.marketing[1].vinculada === false);

console.log("la línea de la cabecera");
check("apagados", lineaDelDia(vacio) === "Apagados: no se crea ningún aviso");
check("encendidos", lineaDelDia(dia) === "2 avisos hoy", lineaDelDia(dia));
check("uno", lineaDelDia({ ...dia, hoy: 1 }) === "1 aviso hoy");
check("de noche", lineaDelDia({ ...dia, silencio: true }) === "2 avisos hoy · En silencio hasta las 6:00");
check("sin ninguno", lineaDelDia({ ...dia, hoy: 0 }) === "Ninguno todavía hoy");

console.log("en qué vista se abre");
check("con avisos de hoy: hoy", vistaInicial(dia) === "hoy");
check("sin avisos: lo que se avisaría", vistaInicial(vacio) === "ahora");

console.log("la lista del día: estado y páginas");
check("lee la fecha del día que trae", leerAvisos({ fecha: "2026-11-22" }).fecha === "2026-11-22" && vacio.fecha === null);
const muchos = Array.from({ length: 45 }, (_, i) => ({
  id: i + 1,
  estado: ["pendiente", "vencido", "redactado", "publicado", "descartado"][i % 5],
}));
let v = avisosALaVista(muchos);
check("más de 30: de 20 en 20", v.filas.length === 20 && v.paginas === 3 && v.total === 45, v);
v = avisosALaVista(muchos, { pagina: 3 });
check("la última página trae lo que queda", v.filas.length === 5 && v.filas[0].id === 41, v);
v = avisosALaVista(muchos, { pagina: 99 });
check("una página que ya no existe da la última", v.pagina === 3, v);
v = avisosALaVista(muchos, { estado: "pendientes", pagina: 2 });
check("30 o menos: todos a la vista, en una página", v.filas.length === 9 && v.paginas === 1 && v.pagina === 1, v);
check("ya no hay «Tomados por mí» entre los estados",
  Object.keys(ESTADOS_DE_AVISO).join() === "todos,pendientes,redactados,publicados,descartados", Object.keys(ESTADOS_DE_AVISO));
check("un estado raro enseña todos", avisosALaVista(muchos, { estado: "raro" }).total === 45);
check("el día corto", /22/.test(diaCorto("2026-11-22")) && diaCorto("") === "", diaCorto("2026-11-22"));

console.log("la guía de la página");
const guia = JSON.stringify(PASOS_AVISOS);
const viejo = ["Lo hago yo", "Soltar", "lo tomó", "los que tomó usted", "Si en dos horas no avanza", "lo tome"]
  .filter((frase) => guia.includes(frase));
check("ya no habla de apartar ni de soltar", viejo.length === 0, viejo);
const paso = (clave) => JSON.stringify(PASOS_AVISOS.find((p) => p.clave === clave));
check("el bot: Redactar, Escribirla yo, Ver fuentes y No interesa",
  paso("bot").includes("Redactar, Escribirla yo, Ver fuentes y No interesa"));
check("cada noticia: Redactar, Escribirla yo y Descartar",
  ["Redactar:", "Escribirla yo:", "Descartar:"].every((b) => paso("lista").includes(b)));

console.log(fallos ? `\n${fallos} fallo(s)` : "\ntodo bien");
process.exit(fallos ? 1 : 0);
