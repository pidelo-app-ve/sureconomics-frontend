/**
 * Lo que decide el campo «Video de portada» del editor, sin pintar nada. Aquí y no en
 * `../utils.js` a propósito: lo de allí viaja con el sitio (la tarjeta lo usa), y Vite
 * metería también esto en el paquete de cada lector.
 */

/**
 * Los formatos en los que el video va arriba, en lugar de la foto: los que llevan foto de
 * portada. La entrevista ya tiene su video (es la pieza) y el podcast es audio.
 */
export const FORMATOS_CON_VIDEO_DE_PORTADA = Object.freeze(["noticia", "articulo", "editorial", "informe"]);

export const admiteVideoDePortada = (formato) => FORMATOS_CON_VIDEO_DE_PORTADA.includes(formato);

/** Lo que el buscador del editor compara: el título sin mayúsculas ni tildes. */
export const sinTildes = (texto) =>
  String(texto ?? "")
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase();

/**
 * Los sitios de YouTube que se aceptan. **La misma lista que el servidor** (`HOSTS` en
 * `app/domains/videos/rules.py` del backend): si cambia una, cambia la otra. Lo vigilan las
 * pruebas de los dos lados.
 */
export const HOSTS_DE_YOUTUBE = Object.freeze([
  "youtube.com",
  "www.youtube.com",
  "m.youtube.com",
  "youtu.be",
  "youtube-nocookie.com",
  "www.youtube-nocookie.com",
]);

/**
 * Si lo pegado en el editor tiene pinta de enlace de YouTube: `http(s)://` o sin esquema, y
 * su sitio, exactamente uno de `HOSTS_DE_YOUTUBE`. Lo de dentro lo comprueba el servidor.
 */
export const pareceDeYoutube = (texto) => {
  const partes = /^(?:(https?):\/\/)?([^/?#\s]+)(\/\S*)$/i.exec(String(texto ?? "").trim());
  return Boolean(partes) && HOSTS_DE_YOUTUBE.includes(partes[2].toLowerCase()) && partes[3].length > 1;
};
