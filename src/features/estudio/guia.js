/**
 * Los pasos de la guía del «Estudio de Instagram» (`admin/EstudioInstagram.jsx`).
 * Anclajes: `[data-tour-estudio="…"]`. Los textos son para marketing: qué es cada cosa y
 * para qué sirve, sin jerga.
 *
 * La guía en sí (`crearRecorrido`) está en `lib/guias/guiaEstudio.js`, con las demás. Solo
 * datos, sin importaciones: los lee también la prueba de las guías, en node.
 */
export const PASOS_ESTUDIO = [
  {
    titulo: "Qué hay en esta página",
    texto:
      "Aquí se hace el post de Instagram de cualquier pieza ya publicada en la web: se elige la pieza, " +
      "se escoge el titular, se ajusta la imagen con la plantilla del equipo y se descarga lista para subir. " +
      "Todo lo que propone la inteligencia artificial se puede cambiar a mano.",
  },
  {
    clave: "piezas",
    titulo: "Elegir la pieza",
    texto: "La lista tiene solo lo que ya está publicado en la web, de lo más nuevo a lo más viejo.",
    puntos: [
      "Buscar: escriba unas palabras del título.",
      "Fecha: hoy, ayer o los últimos 7 días.",
      "Formato, tema y lugar: para encontrarla más rápido.",
      "Post hecho: la marca verde dice que esa pieza ya tiene su post, quién lo hizo y cuándo.",
    ],
  },
  {
    clave: "textos",
    titulo: "Los titulares",
    texto:
      "Al abrir una pieza sale su propio titular. «Proponer con IA» trae 5 opciones de titular con su bajada, " +
      "escritas con las reglas de redes de SurE. Antes de enseñarlas, el sistema comprueba que cada cifra y cada " +
      "frase entre comillas estén en la noticia: lo que no está, se descarta y se avisa.",
    puntos: [
      "Elegir una opción: pasa al post al momento.",
      "Corregir: el titular y la bajada se pueden reescribir a mano.",
      "Etiqueta: la palabra roja (VENEZUELA, PETRÓLEO…).",
      "Otras opciones: si ninguna convence, vuelva a pedir y saldrán distintas.",
    ],
  },
  {
    clave: "copy",
    titulo: "El texto de la publicación",
    texto:
      "Es el texto que va debajo de la imagen en Instagram: titular en mayúsculas, dos párrafos, el enlace de la " +
      "biografía y la fuente. Se puede editar. Si la inteligencia artificial vio algo dudoso en la noticia, lo dice " +
      "en la nota editorial, que no se copia.",
  },
  {
    clave: "lienzo",
    titulo: "El post",
    texto:
      "Así queda la imagen, en su tamaño real de Instagram (1080 × 1350). Cada cosa se puede mover con el ratón: " +
      "el logo, la etiqueta, el titular, la bajada y el recuadro. También se elige con los botones de «Mover» y se " +
      "ajusta con las flechas del teclado (con Mayúsculas, de 10 en 10).",
  },
  {
    clave: "ajustes",
    titulo: "Tamaños y plantilla del equipo",
    puntos: [
      "Tamaño y ancho del titular, ancho de la bajada: si un titular largo no cabe, el tamaño baja solo y aquí se avisa.",
      "Guardar posición como plantilla: lo que haya movido queda para todo el equipo, en todos los posts.",
      "Volver a la del equipo: deshace lo que movió en este post.",
      "Logo: se sube una vez y lo usa todo el equipo.",
    ],
  },
  {
    clave: "foto",
    titulo: "La foto de fondo",
    texto: "Por defecto es la foto de la pieza. Se puede cambiar por otra: subiéndola, arrastrándola encima o pegándola.",
    puntos: [
      "Recorte: la foto llena todo el post; con posición y zoom se elige qué parte se ve.",
      "Foto completa con fondo desenfocado: para fotos apaisadas que no conviene cortar.",
    ],
  },
  {
    clave: "imagen-ia",
    titulo: "Imagen con inteligencia artificial",
    texto:
      "Si la foto no sirve, la inteligencia artificial puede hacer otra. Primero escribe el pedido a partir de la " +
      "noticia (se puede corregir) y luego «Generar» hace la imagen. Debajo, «¿Qué cambiarías?» sirve para pedir " +
      "retoques como en un chat («más luz», «sin gente»); cada versión queda en miniatura para volver a ella.",
    puntos: [
      "Pasar la foto a vertical: rehace la foto de la pieza en formato vertical, sin inventar nada.",
      "Copiar pedido: para pegarlo en ChatGPT si prefiere hacerla allí.",
      "Cuántas quedan: hay un tope de imágenes al mes; cada imagen y cada retoque cuentan.",
      "Si la imagen es de la IA, el post lleva el rótulo «Imagen generada con IA» y el texto, una línea al final.",
    ],
  },
  {
    clave: "vista",
    titulo: "Así se verá en Instagram",
    texto:
      "Una vista del post como sale en el feed: la cabecera con la cuenta, la imagen, los botones y el texto cortado " +
      "con «… más», como lo corta Instagram. Sirve para ver si el comienzo del texto engancha.",
  },
  {
    clave: "exportar",
    titulo: "Llevarlo a Instagram",
    puntos: [
      "Descargar post (PNG): la imagen en 1080 × 1350, lista para subir.",
      "Copiar texto: el texto de la publicación, para pegarlo en Instagram.",
      "Copiar imagen: si el navegador lo permite, la imagen va al portapapeles.",
      "Post hecho: al descargar se marca solo; también se puede marcar o quitar a mano.",
      "Publicar directo desde aquí llegará cuando Meta dé el permiso a nuestra cuenta.",
    ],
  },
  {
    clave: "guia",
    titulo: "Vuelva aquí cuando quiera",
    texto: "Este botón abre esta guía otra vez.",
  },
];
