/**
 * El video de portada de una pieza, sin pintar nada: qué reproductor se carga al pulsar ▶.
 * Lo usan la tarjeta y la página de la pieza (viaja con el sitio: lo del editor está en
 * `admin/utils.js`).
 *
 * El reproductor de YouTube sale siempre de `youtube-nocookie.com` (`urlReproductor`, el
 * mismo de «Nuestro canal»): el enlace que llega de la API es el de `youtube.com`, pero ese
 * dominio no se carga nunca. Y nada se carga antes de que el lector pulse ▶.
 */
import { enlaceWeb, esDeDominio } from "../../lib/enlaces.js";
import { esShort, idDeYoutube, urlReproductor } from "../../lib/youtube.js";

/**
 * Qué se carga al pulsar ▶: `{ src, youtube, vertical }`, o nulo si el enlace no es de un
 * video que sepamos reproducir aquí (YouTube o nuestro Stream). Con `autoplay`: quien
 * pulsa ▶ ya pidió verlo, y sin él tendría que pulsar dos veces.
 */
export const reproductorDe = (valor) => {
  const url = enlaceWeb(valor);
  if (!url) return null;
  if (esDeDominio(url, "cloudflarestream.com", "videodelivery.net")) {
    const conAutoplay = new URL(url);
    conAutoplay.searchParams.set("autoplay", "true");
    return { src: conAutoplay.toString(), youtube: null, vertical: false };
  }
  const id = idDeYoutube(url);
  return id ? { src: urlReproductor(id), youtube: id, vertical: esShort(url) } : null;
};

/** Si la pieza trae un video que se puede ver en el sitio de su foto (`piezaFromApi`). */
export const tieneVideo = (pieza) => Boolean(reproductorDe(pieza?.videoUrl));
