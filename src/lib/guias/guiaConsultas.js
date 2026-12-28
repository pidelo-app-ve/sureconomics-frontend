/**
 * La guía de la página «Consultas» del panel: los cuestionarios privados (aparte de
 * SurEconomics) y la descarga de sus respuestas.
 */
import { crearRecorrido } from "../recorridoVista.js";

export const PASOS_CONSULTAS = [
  {
    titulo: "Consultas privadas",
    texto:
      "Cuestionarios que solo se responden con su enlace: no salen en el sitio ni en Google, y no llevan la marca de SurEconomics. Las respuestas son anónimas.",
  },
  {
    clave: "filtros",
    titulo: "Filtrar antes de mirar o descargar",
    puntos: [
      "Desde y hasta: las respuestas de esos días (hora de Caracas).",
      "Versión del cuestionario: aparece cuando hay respuestas de antes y de después de cambiar las preguntas, para no mezclarlas.",
      "Solo válidas: deja fuera a quien no terminó (menores de edad o quien no vive en Venezuela) y a quien falló la pregunta de atención.",
    ],
  },
  {
    clave: "consulta",
    titulo: "La consulta",
    puntos: [
      "Enlace: el que se reparte. Cópielo y páselo solo a quien deba responder.",
      "Abierta o cerrada: al cerrarla, el enlace deja de funcionar y no entran más respuestas.",
      "Cifras: respuestas en total, completas, fuera del público buscado y con la atención fallada.",
    ],
  },
  {
    clave: "descargas",
    titulo: "Descargar las respuestas",
    puntos: [
      "Excel: una fila por persona y una columna por respuesta, con una hoja que explica cada columna.",
      "CSV: lo mismo en texto, para otras herramientas. Las dos descargas respetan los filtros.",
    ],
  },
  {
    clave: "resumen",
    titulo: "Resumen por pregunta",
    texto: "Cuántas personas eligieron cada opción y qué parte del total es, con los filtros de arriba.",
  },
  { clave: "guia", titulo: "Vuelve aquí cuando quieras", texto: "Este botón abre esta guía otra vez." },
];

export const recorridoConsultas = crearRecorrido("consultas", PASOS_CONSULTAS);
export const { ancla } = recorridoConsultas;
