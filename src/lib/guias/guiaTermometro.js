/**
 * Las guías de las páginas públicas del Termómetro (`features/entorno/pages/`), una por
 * página, en el idioma del lector: los textos son claves de `termometro.guia.*`.
 *
 * Sus pasos van aquí y no en `features/entorno/guia.js`: ese lo carga el panel, que no
 * descarga los textos de estas páginas (lo vigila `npm run i18n`).
 */
import { crearRecorrido } from "../recorridoVista.js";

export const PASOS_TERMOMETRO = [
  { titulo: "termometro.guia.portada.inicioTitulo", texto: "termometro.guia.portada.inicioTexto" },
  { clave: "regla", titulo: "termometro.guia.portada.reglaTitulo", texto: "termometro.guia.portada.reglaTexto" },
  { clave: "frase", titulo: "termometro.guia.portada.fraseTitulo", texto: "termometro.guia.portada.fraseTexto" },
  { clave: "tasa", titulo: "termometro.guia.portada.tasaTitulo", texto: "termometro.guia.portada.tasaTexto" },
  { clave: "areas", titulo: "termometro.guia.portada.areasTitulo", texto: "termometro.guia.portada.areasTexto", puntos: ["termometro.guia.portada.areasCuenta"] },
  { clave: "historia", titulo: "termometro.guia.portada.historiaTitulo", texto: "termometro.guia.portada.historiaTexto", puntos: ["termometro.guia.portada.historiaTramos", "termometro.guia.portada.historiaHitos"] },
  { clave: "empuja", titulo: "termometro.guia.portada.empujaTitulo", texto: "termometro.guia.portada.empujaTexto" },
  { clave: "preguntas", titulo: "termometro.guia.portada.preguntasTitulo", texto: "termometro.guia.portada.preguntasTexto" },
  { clave: "guia", titulo: "termometro.guia.aquiTitulo", texto: "termometro.guia.aquiTexto" },
];

export const PASOS_TERMOMETRO_AREA = [
  { titulo: "termometro.guia.area.inicioTitulo", texto: "termometro.guia.area.inicioTexto" },
  { clave: "regla", titulo: "termometro.guia.area.reglaTitulo", texto: "termometro.guia.area.reglaTexto" },
  { clave: "componentes", titulo: "termometro.guia.area.componentesTitulo", texto: "termometro.guia.area.componentesTexto" },
  { clave: "historia", titulo: "termometro.guia.area.historiaTitulo", texto: "termometro.guia.area.historiaTexto" },
  { clave: "asuntos", titulo: "termometro.guia.area.asuntosTitulo", texto: "termometro.guia.area.asuntosTexto" },
  { clave: "noticias", titulo: "termometro.guia.area.noticiasTitulo", texto: "termometro.guia.area.noticiasTexto" },
  { clave: "guia", titulo: "termometro.guia.aquiTitulo", texto: "termometro.guia.aquiTexto" },
];

export const PASOS_TERMOMETRO_TASA = [
  { titulo: "termometro.guia.tasa.inicioTitulo", texto: "termometro.guia.tasa.inicioTexto" },
  { clave: "cifra", titulo: "termometro.guia.tasa.cifraTitulo", texto: "termometro.guia.tasa.cifraTexto" },
  { clave: "historia", titulo: "termometro.guia.tasa.historiaTitulo", texto: "termometro.guia.tasa.historiaTexto" },
  { clave: "lecturas", titulo: "termometro.guia.tasa.lecturasTitulo", texto: "termometro.guia.tasa.lecturasTexto" },
  { clave: "guia", titulo: "termometro.guia.aquiTitulo", texto: "termometro.guia.aquiTexto" },
];

export const PASOS_TERMOMETRO_METODO = [
  { titulo: "termometro.guia.metodo.inicioTitulo", texto: "termometro.guia.metodo.inicioTexto" },
  { clave: "pasos", titulo: "termometro.guia.metodo.pasosTitulo", texto: "termometro.guia.metodo.pasosTexto" },
  { clave: "pesos", titulo: "termometro.guia.metodo.pesosTitulo", texto: "termometro.guia.metodo.pesosTexto" },
  { clave: "niveles", titulo: "termometro.guia.metodo.nivelesTitulo", texto: "termometro.guia.metodo.nivelesTexto" },
  { clave: "limites", titulo: "termometro.guia.metodo.limitesTitulo", texto: "termometro.guia.metodo.limitesTexto" },
  { clave: "guia", titulo: "termometro.guia.aquiTitulo", texto: "termometro.guia.aquiTexto" },
];

const EN_SU_IDIOMA = { traducir: true };

export const recorridoTermometro = crearRecorrido("termometro", PASOS_TERMOMETRO, EN_SU_IDIOMA);
export const recorridoTermometroArea = crearRecorrido("termometro-area", PASOS_TERMOMETRO_AREA, EN_SU_IDIOMA);
export const recorridoTermometroTasa = crearRecorrido("termometro-tasa", PASOS_TERMOMETRO_TASA, EN_SU_IDIOMA);
export const recorridoTermometroMetodo = crearRecorrido("termometro-metodo", PASOS_TERMOMETRO_METODO, EN_SU_IDIOMA);
