/**
 * La guía del editor de piezas (`pages/admin/AdminPostEditor.jsx`). Anclajes:
 * `[data-tour-editor="…"]`. Textos para la redacción: qué es cada cosa y para qué sirve.
 */
import { crearRecorrido } from "../recorridoVista.js";

export const PASOS_EDITOR = [
  {
    titulo: "Qué hay en esta página",
    texto:
      "Aquí se escribe y se publica una pieza. Lo primero es el título, el texto y la foto; lo demás va " +
      "plegado y se abre con un clic. A la derecha, qué falta para publicar y los botones.",
  },
  {
    clave: "formato",
    titulo: "El formato",
    texto:
      "Noticia, artículo, editorial, entrevista, informe o podcast. Decide qué pide el formulario y cómo " +
      "se ve la pieza en el sitio.",
  },
  {
    clave: "pieza",
    titulo: "La pieza",
    puntos: [
      "Título: el que sale en la portada y en la pieza.",
      "Resumen: dos o tres líneas bajo el título y en las tarjetas. Va plegado.",
      "Firma y foto: el nombre con el que se publica; se escribe o se elige del equipo, y se pueden sumar varias personas. Debajo dice quién tendrá su recuadro al final de la noticia. La foto es opcional: sin ella va la de su ficha. Vacía, la pieza sale sin firma. Va plegado.",
      "Fuentes: de dónde sale lo que se cuenta. Va plegado; su cabecera dice cuántas hay.",
    ],
  },
  {
    clave: "cuerpo",
    titulo: "El cuerpo",
    texto:
      "El texto de la pieza, con negrita, subtítulos, listas, citas, enlaces y fotos entre párrafos. " +
      "Debajo, plegada, la versión en inglés: con «Traducir con Claude» se rellena sola para revisarla.",
  },
  {
    clave: "ajustar",
    titulo: "Ajustar a la guía",
    texto:
      "Pone lo que le falte a la pieza para que Google y las IA la entiendan. No cambia sus párrafos ni guarda nada: " +
      "queda en el editor para leerlo, corregirlo o deshacerlo.",
    puntos: [
      "Lo esencial: tres puntos con las cifras de la pieza, al principio.",
      "Subtítulos: dos, si el texto tiene cuatro párrafos o más y no los lleva.",
      "Enlaces: dos piezas del mismo tema y un informe. Necesita que la pieza tenga tema.",
    ],
  },
  {
    clave: "archivos",
    titulo: "Foto y archivos",
    texto:
      "La foto de la pieza (la de la portada y las tarjetas) y, según el formato, el video, el documento o el " +
      "audio. De cada foto el sitio prepara solo versiones más pequeñas para el teléfono.",
    puntos: [
      "SVG (un dibujo vectorial): se convierte solo en una imagen WebP antes de subirlo, aquí y en las fotos " +
        "entre párrafos, porque si no cada lector se lo bajaría entero. Verá «Optimizando la imagen…» y después cuánto pesa.",
      "GIF animado: se sube tal cual para no perder el movimiento; el panel avisa de que cada lector lo bajará entero.",
      "JPG, PNG y WebP: no se tocan, el sitio ya hace sus versiones pequeñas.",
    ],
  },
  {
    clave: "videoPortada",
    titulo: "Video de portada",
    texto:
      "En noticias, artículos, editoriales e informes se puede poner un video arriba, en lugar de la foto. En la " +
      "portada, su tarjeta lleva un ▶ para verlo ahí mismo, sin abrir la pieza. Es opcional.",
    puntos: [
      "Los videos del canal: los últimos de nuestro canal de YouTube, con su imagen, título, fecha y duración. Un toque lo pone; si son muchos, hay buscador.",
      "Pegar un enlace: para un video de YouTube que no esté en la lista. Solo se aceptan enlaces de YouTube.",
      "La imagen del video: se copia sola como foto de la pieza, y es la que se ve antes de darle a ▶ y al compartir en redes. Si la pieza ya tenía su foto, se queda, y se puede cambiar con un toque.",
      "Cambiar o quitar: «Cambiar» abre otra vez la lista; «Quitar el video» deja la pieza solo con su foto.",
      "Subir un video: solo si no puede ir a YouTube, porque nuestro servicio de video se paga por minuto guardado.",
    ],
  },
  {
    clave: "clasificacion",
    titulo: "Temas, lugares y sello",
    texto:
      "Los temas y lugares ordenan la pieza en el sitio; el primero de cada uno es el principal. Arriba salen " +
      "los que el panel propone leyendo el texto: un toque los añade. Sin tema y sin lugar no se puede publicar " +
      "ni programar. El lugar puede ser un país o, si la pieza no es de uno, su región, su continente o «Mundo». " +
      "En «Sello y publicidad» se marca si es educativa o si no debe llevar anuncios.",
  },
  {
    clave: "publicacion",
    titulo: "Publicación",
    texto:
      "Si es borrador o programada (y para cuándo), y si abre la portada y hasta cuándo. Las noticias no se " +
      "programan: se publican cuando pasan.",
  },
  {
    clave: "revision-ia",
    titulo: "Texto escrito por la IA",
    texto:
      "Sale solo en las piezas que escribió la IA (las del motor de noticias y las redactadas desde un aviso). " +
      "Léala entera, con sus cifras, nombres y citas, y marque «Revisé el texto»: sin eso no se puede publicar. " +
      "Bajo la firma saldrá «Elaborado con asistencia de IA y revisado por Redacción SurEconomics».",
  },
  {
    clave: "estado",
    titulo: "Cómo va",
    puntos: [
      "Estado: borrador, programada o publicada, y si abre la portada.",
      "Guardado: dice si hay cambios sin guardar. Mientras tanto se guarda una copia en este equipo, por si se cierra la pestaña.",
      "Antes de publicar: qué falta (con una equis), qué conviene añadir y qué está listo. Con el título de más de 70 caracteres o escrito en mayúsculas no se puede publicar.",
      "Ver en el sitio: abre la pieza publicada en otra pestaña.",
    ],
  },
  {
    clave: "acciones",
    titulo: "Guardar y publicar",
    puntos: [
      "El botón relleno: lo que toca ahora. En un borrador listo es «Publicar»; si no, «Guardar».",
      "Al crear: «Guardar borrador» la deja para después; «Publicar» la saca ya.",
      "Con el teclado: Ctrl+S guarda y Ctrl+Enter publica.",
      "Guardar y publicar: si hay cambios sin guardar, se guardan antes de publicar.",
      "Vista previa: la pieza como saldrá, sin publicarla.",
      "Eliminar la pieza: pide confirmación, con el título. No se puede deshacer.",
    ],
  },
  {
    clave: "guia",
    titulo: "Vuelve aquí cuando quieras",
    texto: "Este botón abre esta guía otra vez.",
  },
];

export const recorridoEditor = crearRecorrido("editor", PASOS_EDITOR);
