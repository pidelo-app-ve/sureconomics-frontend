/**
 * El video de portada de una pieza: un video del canal de YouTube (o pegado, o, en casos
 * extremos, subido a nuestro Stream) que va donde iría la foto.
 *
 * **Esta es la puerta del sitio.** Sale solo lo que se pinta antes de pulsar ▶:
 * - `MediaDeTarjeta`: la foto de una tarjeta (portada y listados), con su ▶ si hay video.
 * - `VideoDeCabecera`: la foto de arriba de la página de la pieza, con su ▶.
 * - `tieneVideo`: si la pieza trae un video que se pueda ver ahí (la cabecera lo pinta
 *   aunque la pieza no tenga foto), y `FORMATOS_CON_VIDEO`, los formatos que lo enseñan:
 *   noticia, artículo, editorial, informe y entrevista.
 *
 * Lo que hay dentro:
 * - `utils.js`: qué reproductor se carga (siempre `youtube-nocookie.com`). Lógica pura,
 *   con su prueba al lado.
 * - `components/`: la fachada (`FachadaDeVideo.jsx`, con su hoja `video.css`) y el
 *   reproductor (`ReproductorDeVideo.jsx`), que **no** sale por aquí: se descarga con
 *   `import()` al pulsar ▶, y por la puerta viajaría con el sitio.
 * - `admin/`: el campo «Video de portada» del editor de piezas, con su propia puerta; en qué
 *   formatos se ofrece (noticia, artículo, editorial e informe) está en `admin/utils.js`.
 *
 * La imagen fija del video es la foto de la pieza (`image_asset`): el servidor la copia de
 * YouTube a R2 al elegir el video, así que la tarjeta, `og:image` y la vista previa al
 * compartir salen de una foto nuestra, como cualquier otra.
 */

export { MediaDeTarjeta, VideoDeCabecera } from "./components/FachadaDeVideo";
export { FORMATOS_CON_VIDEO, tieneVideo } from "./utils";
