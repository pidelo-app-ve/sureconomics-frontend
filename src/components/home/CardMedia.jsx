import PropTypes from "prop-types";
import { useState } from "react";
import { temaPrincipal } from "../../lib/contentFilter";
import { estiloDeFoto, imagenAncho, imagenSrcSet } from "../../lib/pieza";
import { ANCHOS_DE_TARJETA } from "../../lib/fotoDePieza";
import { fondoDeTema } from "../../lib/tarjeta";
import { SelloEducativo } from "./SelloEducativo";
import { IconoPlay } from "../canal/VistaPrevia";
import { duracionReloj } from "../../lib/youtube";
import { fotoPrincipalLista } from "../../lib/trasLaFoto";
import { piezaShape } from "./piezaShape";
import { FORMATOS_CON_VIDEO } from "../../features/video";

/**
 * The image area of a card, for every format.
 *
 * The one thing the four listing layouts genuinely share. Their bodies do not —
 * a noticia leads with its country, an informe says the download needs an
 * account, an editorial carries a lead paragraph — so only this is extracted, and
 * each grid keeps the copy that belongs to it.
 *
 * When the piece has no photograph the area is filled with a colour derived from
 * the topic. That matters more than it sounds: the newsroom is being asked for a
 * picture per note at a volume of roughly 350 a month, so pieces without one are
 * not an edge case -- the fallback is what most of the grid will look like on any
 * given week.
 *
 * The fill carries no text unless a caller asks for it, because only the caller
 * knows what its own card body already prints. Earlier versions wrote the place
 * and the topic here regardless, and the cards ended up saying the same thing
 * twice -- "PARAGUAY" over the colour and again under it, "Empresas y Negocios"
 * on the field and again as a pill in the footer.
 *
 * In practice only the news card asks: its body carries the place, so the topic on
 * the field adds something. Every other card already says both.
 *
 * *El mismo relleno cubre la imagen que se cae.* Auditando produccion salio que dos
 * piezas apuntan a imagenes alojadas en Wikimedia y Wikimedia nos contesto 429: esas
 * fotos van a fallar de vez en cuando para el lector, y sin esto la tarjeta se queda
 * con el recuadro roto del navegador. El color del tema ya existia para las piezas
 * sin foto; sirve igual para la foto que no llega, y la maqueta no se mueve.
 *
 * *La foto llena siempre la caja.* La caja de todas las rejillas es 16:9 y recorta con
 * `cover`. Hubo un tiempo en que la foto que no era 16:9 se mostraba entera sobre ella
 * misma desenfocada, para no cortar cabezas; dejaba dos bandas borrosas a los lados y
 * Ramón no las quiere (10-nov-2026). Para eso está el encuadre: el editor elige qué
 * parte de la foto se ve (`EncuadreDeFoto`, `estiloDeFoto`) y la tarjeta recorta por
 * ahí. Sin encuadre, por el centro.
 */
/** Anchos que se le ofrecen al navegador. Cubren la caja de una tarjeta de 1x a 3x.
 *  Viven en `fotoDePieza.js`: la portada servida (`api/portada.js`) precarga con ellos. */
export const ANCHOS = ANCHOS_DE_TARJETA;
/** Una columna en telefono, dos en tablet, tres en escritorio. En el telefono, el ancho
 *  menos los 24 px de margen a cada lado (`--se-content-gutter`), y no un 92 % que se pasaba:
 *  a 412 px y 1,75x pedia 663 y bajaba la de 1100 cuando la de 640 llenaba la caja (364 px). */
const SIZES = "(max-width: 640px) calc(100vw - 48px), (max-width: 1024px) 46vw, 33vw";

/**
 * Que la pieza tiene video: ▶ y su duración («3:08») en la esquina de abajo a la derecha,
 * como un reproductor. Arriba a la izquierda va el sello educativo y abajo a la izquierda
 * el tema del relleno: las tres esquinas no se pisan. Solo se ve; quien lee con lector de
 * pantalla ya oye el formato en la tarjeta.
 */
const MarcaDeVideo = ({ pieza }) =>
  pieza.videoUrl && FORMATOS_CON_VIDEO.includes(pieza.formatoApi) ? (
    <span className={`se-marca-video${pieza.duracionSegundos == null ? " se-marca-video--sin-duracion" : ""}`} aria-hidden="true">
      <IconoPlay tamano={20} />
      {duracionReloj(pieza.duracionSegundos)}
    </span>
  ) : null;

MarcaDeVideo.propTypes = { pieza: PropTypes.object.isRequired };

/**
 * Qué pide la foto de una tarjeta, y su cadena de planes B (cada `alFallar` baja un paso):
 *
 * 1. con `pequena` (se ve a menos de 320 px, la miniatura de una noticia), también las
 *    tallas pequeñas y la original; una foto de antes de esas tallas no las tiene, así que
 *    si la elegida no carga se vuelve a
 * 2. las tallas de siempre, con una talla en `src` (`imagenAncho`: un rastreador o quien no
 *    entiende `srcset` baja el `src` tal cual); si tampoco cargan (a la foto le faltan),
 * 3. la original, sola, sin `srcset`; y si tampoco,
 * 4. `fallo`: la tarjeta pinta el relleno de color.
 *
 * Un paso que no cambiaría nada se salta (sin pequeñas, o una foto cuya talla es ella misma).
 */
export const useFotoDeTarjeta = ({ url, ancho, anchoOriginal, pequena }) => {
  const [paso, setPaso] = useState(pequena ? 1 : 2);
  const talla = imagenAncho(url, ancho, anchoOriginal);
  const fallo = paso >= 4;
  const soloOriginal = paso === 3;
  const conPequenas = paso === 1;
  const alFallar = () => setPaso((p) => (p === 2 && talla === url ? 4 : p + 1));
  return {
    fallo,
    src: soloOriginal ? url : talla,
    // El ancho original decide qué tallas existen en nuestro bucket. Para Cloudinary se
    // ignora: allí los anchos los calcula el servidor.
    srcSet: soloOriginal
      ? undefined
      : (imagenSrcSet(url, ANCHOS, anchoOriginal, { pequenas: conPequenas, original: conPequenas }) ?? undefined),
    alFallar,
  };
};

export const CardMedia = ({ pieza, ancho, etiqueta, sizes, prioridad, pequena }) => {
  const foto = useFotoDeTarjeta({
    url: pieza.imagenUrl,
    ancho,
    anchoOriginal: pieza.imagenAnchoOriginal,
    pequena: Boolean(pequena),
  });

  // El sello va aquí y no en cada rejilla porque cinco de las seis pintan su imagen
  // a través de este componente. La que falta es la de entrevistas, que tiene su
  // propia miniatura con el botón de reproducir, y lo pinta por su cuenta.
  //
  // Sale como hermano de la imagen, no envuelto con ella: el contenedor de la
  // tarjeta ya es la caja 16/9 que recorta, y meter un envoltorio de por medio
  // habría movido la maqueta de las cinco rejillas.
  if (pieza.imagenUrl && !foto.fallo) {
    return (
      <>
        <img
          className="se-artcard__img"
          // Una talla y no la original, y sus planes B (ver `useFotoDeTarjeta`).
          src={foto.src}
          style={estiloDeFoto(pieza)}
          srcSet={foto.srcSet}
          sizes={sizes}
          alt=""
          // Con `prioridad`, ya y antes que lo demás: es la foto que abre la portada, lo
          // primero que se ve y lo que Google mide como LCP. Con `lazy` salía con
          // prioridad baja. Las demás, cuando se acerquen.
          loading={prioridad ? "eager" : "lazy"}
          // En minúsculas: React 18.2 no conoce `fetchPriority` (ver `PieceBody.jsx`).
          // eslint-disable-next-line react/no-unknown-property
          fetchpriority={prioridad ? "high" : undefined}
          decoding="async"
          // La foto que abre la portada avisa al llegar (o al fallar): lo de debajo del
          // pliegue la esperaba para no quitarle ancho de banda (ver `trasLaFoto`).
          onLoad={prioridad ? fotoPrincipalLista : undefined}
          onError={() => {
            if (prioridad) fotoPrincipalLista();
            foto.alFallar();
          }}
        />
        <SelloEducativo pieza={pieza} />
        <MarcaDeVideo pieza={pieza} />
      </>
    );
  }

  return (
    <>
      <div
        className="se-cardfill"
        style={{ background: fondoDeTema(temaPrincipal(pieza)) }}
        aria-hidden={etiqueta ? undefined : "true"}
      >
        {etiqueta ? <span className="se-cardfill__tema">{etiqueta}</span> : null}
      </div>
      {/* Fuera del relleno, que puede llevar `aria-hidden`: el sello sí se anuncia. */}
      <SelloEducativo pieza={pieza} />
      <MarcaDeVideo pieza={pieza} />
    </>
  );
};

CardMedia.propTypes = {
  pieza: piezaShape({ imagenUrl: PropTypes.string, educativo: PropTypes.bool }).isRequired,
  ancho: PropTypes.number,
  etiqueta: PropTypes.string,
  /** El `sizes` de la imagen: el de una tarjeta de rejilla salvo que quien llama ocupe otra cosa. */
  sizes: PropTypes.string,
  /** La foto que abre la página: se pide ya y con prioridad alta. Solo una por página. */
  prioridad: PropTypes.bool,
  /** Se ve pequeña (menos de 320 px): ofrece también las tallas pequeñas. */
  pequena: PropTypes.bool,
};

CardMedia.defaultProps = { ancho: 800, etiqueta: null, sizes: SIZES, prioridad: false, pequena: false };
