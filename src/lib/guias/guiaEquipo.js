/**
 * La guía de «Equipo y autores» (`features/autores/admin/AdminAutores.jsx`). Anclajes:
 * `[data-tour-equipo="…"]`. Los pasos del formulario se leen también con la lista delante.
 */
import { crearRecorrido } from "../recorridoVista.js";

export const PASOS_EQUIPO = [
  {
    titulo: "Qué hay en esta página",
    texto:
      "Quién hace SurEconomics y quién firma. De la ficha de cada persona salen el recuadro del autor al final " +
      "de sus noticias, su página y su sitio en «Quiénes somos».",
  },
  {
    clave: "filtros",
    titulo: "Encontrar a alguien",
    puntos: [
      "Buscar: por nombre, cargo o forma de firmar.",
      "Bloque: solo los de la Junta Directiva, el Equipo, los Colaboradores…",
      "Biografía: a quién le falta, cuáles esperan aprobación y cuáles ya salen.",
      "En el sitio: las fichas ocultas no se ven fuera del panel; aquí se encuentran.",
    ],
  },
  {
    clave: "lista",
    titulo: "Las fichas",
    puntos: [
      "Cada fila: su cargo, en qué bloques sale, cómo va su biografía y cuántas piezas publicadas firma.",
      "Editar: abre su ficha.",
      "Las flechas ↑ ↓: el orden en «Quiénes somos». Salen al elegir un bloque y «Todas» en «En el sitio».",
    ],
  },
  {
    clave: "nueva",
    titulo: "Añadir persona",
    texto: "Abre una ficha en blanco. Al guardarla ya puede firmar noticias con su recuadro, sin esperar a nadie.",
  },
  {
    clave: "sinFicha",
    titulo: "Firmas sin ficha",
    texto:
      "Quién ha firmado noticias publicadas y todavía no tiene ficha, con cuántas. «Crear ficha» abre una con el " +
      "nombre y la foto puestos: tendrá recuadro y página, y no sale en «Quiénes somos» si no le marca un bloque. " +
      "Si se parece a alguien, pregunta si es la misma persona y las junta.",
  },
  {
    clave: "quien",
    titulo: "En la ficha: quién es",
    puntos: [
      "Foto: el recuadro es el botón. Se encuadra la cara antes de subirla. Sin foto, en el sitio sale solo el nombre.",
      "Cargo: qué hace aquí. Profesión y ciudad: una línea, para mientras no haya biografía.",
      "LinkedIn: Google lo usa para saber que es una persona de verdad.",
    ],
  },
  {
    clave: "bio",
    titulo: "En la ficha: la biografía",
    texto:
      "Dos o tres frases con datos comprobables. No sale en el sitio hasta marcar «Aprobada»; si después cambia " +
      "el texto, la marca se quita y hay que volver a aprobarla.",
  },
  {
    clave: "sitio",
    titulo: "En la ficha: dónde sale",
    puntos: [
      "Bloques: puede estar en varios a la vez.",
      "Otras formas en que ha firmado: para que también cuenten las noticias viejas firmadas de otra manera.",
      "Ocultar del sitio: para quien ya no está. No se borra nada, y sus noticias siguen firmadas.",
    ],
  },
  {
    clave: "guardar",
    titulo: "En la ficha: guardar",
    texto: "Nada cambia en el sitio hasta pulsar «Guardar ficha». Después se ve en unos minutos.",
  },
  {
    clave: "guia",
    titulo: "Vuelva aquí cuando quiera",
    texto: "Este botón abre esta guía otra vez.",
  },
];

export const recorridoEquipo = crearRecorrido("equipo", PASOS_EQUIPO);
