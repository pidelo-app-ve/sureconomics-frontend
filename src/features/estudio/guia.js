/**
 * Los pasos de la guía del «Estudio de Instagram» (`admin/EstudioInstagram.jsx`).
 * Anclajes: `[data-tour-estudio="…"]`. Siguen el orden de la página: los cuatro pasos de la
 * izquierda y, después, la columna de la derecha (vista previa, salida y plantilla). Los
 * textos son para marketing: qué es cada cosa y para qué sirve, sin jerga.
 *
 * La guía en sí (`crearRecorrido`) está en `lib/guias/guiaEstudio.js`, con las demás. Solo
 * datos, sin importaciones: los lee también la prueba de las guías, en node.
 */
export const PASOS_ESTUDIO = [
  {
    titulo: "Qué hay en esta página",
    texto:
      "Aquí se hace el post de Instagram de cualquier pieza ya publicada en la web, en cuatro pasos: la pieza, el " +
      "titular, la imagen y el texto. A la derecha se ve cómo queda y desde ahí se descarga. Todo lo que propone la " +
      "inteligencia artificial se puede cambiar a mano.",
  },
  {
    clave: "piezas",
    titulo: "1. La pieza",
    texto: "La lista tiene solo lo que ya está publicado en la web, de lo más nuevo a lo más viejo.",
    puntos: [
      "Buscar: escriba unas palabras del título.",
      "Fecha, formato, tema y lugar: para encontrarla más rápido.",
      "Post hecho: la marca verde dice que esa pieza ya tiene su post, quién lo hizo y cuándo.",
      "Cambiar: al elegir una pieza, el paso se recoge; «Cambiar» vuelve a abrir la lista.",
    ],
  },
  {
    clave: "textos",
    titulo: "2. El titular",
    texto:
      "Al abrir una pieza sale su propio titular. «Proponer con IA» trae 5 opciones con su bajada, escritas con las " +
      "reglas de redes de SurE. Antes de enseñarlas, el sistema comprueba que cada cifra y cada frase entre comillas " +
      "estén en la noticia: lo que no está, se descarta y se avisa.",
    puntos: [
      "Elegir una opción: pasa al post al momento.",
      "Corregir: el titular y la bajada se pueden reescribir a mano; el contador dice si se pasa de largo.",
      "Etiqueta: la palabra roja (VENEZUELA, PETRÓLEO…).",
      "Otras opciones: si ninguna convence, vuelva a pedir y saldrán distintas.",
    ],
  },
  {
    clave: "imagen",
    titulo: "3. La imagen",
    texto: "De dónde sale la foto de fondo, en tres pestañas.",
    puntos: [
      "Foto de la pieza: la de la noticia, en su tamaño grande. Es la que sale al empezar.",
      "Subir otra: elija un archivo, arrástrelo encima o péguelo con Ctrl+V.",
      "Crear con IA: la inteligencia artificial escribe el pedido a partir de la noticia (se puede corregir) y «Generar» hace la imagen. «¿Qué cambiarías?» pide retoques como en un chat («más luz», «sin gente»); cada versión queda en miniatura. «Pasar una foto a vertical» rehace en vertical, sin inventar nada, la foto de la pieza, una que suba (también la del iPhone) o la que ya está en el post. Hay un tope de imágenes al mes, y se ve cuántas quedan.",
      "Suavizar la foto: un desenfoque ligero, apagado al empezar; sirve si la foto tiene poca resolución. «Ajustar encuadre» tiene el zoom y la posición.",
      "Si la imagen es de la IA, el texto de la publicación lleva al final la línea «Imagen generada con IA.».",
    ],
  },
  {
    clave: "copy",
    titulo: "4. El texto de la publicación",
    texto:
      "Es el texto que va debajo de la imagen en Instagram: titular en mayúsculas, dos párrafos, el enlace de la " +
      "biografía y la fuente. Se puede editar. Si la inteligencia artificial vio algo dudoso en la noticia, lo dice " +
      "en la nota editorial, que no se copia.",
  },
  {
    clave: "vista",
    titulo: "La vista previa",
    texto:
      "A la derecha, y fija mientras baja por los pasos. «Post» enseña la imagen en su tamaño real de Instagram " +
      "(1080 × 1350); «En Instagram», cómo sale en el feed, con el texto cortado en «… más» como lo corta Instagram.",
  },
  {
    clave: "lienzo",
    titulo: "Mover cada cosa",
    texto:
      "En «Post», el logo, la etiqueta, el titular, la bajada y el recuadro se mueven con el ratón. También se eligen " +
      "con los botones de «Mover» y se ajustan con las flechas del teclado (con Mayúsculas, de 10 en 10). Si algo no " +
      "cabe, debajo sale un aviso.",
  },
  {
    clave: "exportar",
    titulo: "Llevarlo a Instagram",
    puntos: [
      "Descargar post (PNG): la imagen en 1080 × 1350, lista para subir. Al descargar, la pieza se marca como «Post hecho».",
      "Copiar texto: el texto de la publicación, para pegarlo en Instagram.",
      "Copiar imagen: si el navegador lo permite, la imagen va al portapapeles.",
      "Post hecho: también se puede marcar o quitar a mano.",
      "Publicar directo desde aquí llegará cuando Meta dé el permiso a nuestra cuenta.",
    ],
  },
  {
    clave: "plantilla",
    titulo: "La plantilla del equipo",
    texto:
      "Va recogida porque se usa poco y afecta a todos: los tamaños del titular y de la bajada, «Guardar como " +
      "plantilla del equipo» (lo que haya movido queda para todos los posts del equipo), «Volver a la del equipo» y " +
      "el logo, que se sube una vez.",
  },
  {
    clave: "guia",
    titulo: "Vuelva aquí cuando quiera",
    texto: "Este botón abre esta guía otra vez.",
  },
];
