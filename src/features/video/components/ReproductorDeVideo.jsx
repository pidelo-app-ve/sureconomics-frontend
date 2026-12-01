import PropTypes from "prop-types";
import { useEffect, useRef } from "react";
import { useIdioma } from "../../../i18n/ProveedorIdioma";
import { EVENTO_MEDIO, avisarMedio, pausar } from "../../../lib/youtube";

/**
 * El reproductor del video de portada, en el sitio de la foto. Se descarga aparte, al
 * pulsar ▶ (`FachadaDeVideo`, con `import()`): ni la portada ni la pieza lo bajan antes.
 *
 * Arranca solo (quien pulsó ▶ ya pidió verlo), se lleva el foco para que quien usa el
 * teclado siga dentro del reproductor, y respeta «un video a la vez»: al arrancar calla a
 * los demás («Nuestro canal», «En la calle», otra tarjeta) y si arranca otro, este se pausa.
 */
const ReproductorDeVideo = ({ video, titulo }) => {
  const { t } = useIdioma();
  const marco = useRef(null);

  useEffect(() => {
    const quien = `video-de-portada:${video.src}`;
    avisarMedio(quien);
    marco.current?.focus();
    // Pausar se le pide a YouTube por mensaje; el de Stream no lo entiende.
    if (!video.youtube) return undefined;
    const alOtro = (e) => {
      if (e.detail !== quien) pausar(marco.current);
    };
    window.addEventListener(EVENTO_MEDIO, alOtro);
    return () => window.removeEventListener(EVENTO_MEDIO, alOtro);
  }, [video.src, video.youtube]);

  return (
    <iframe
      ref={marco}
      className="se-fachada__marco"
      src={video.src}
      title={t("piezas.video.tituloConNombre", { titulo: titulo || "" })}
      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
      allowFullScreen
      referrerPolicy="strict-origin-when-cross-origin"
    />
  );
};

ReproductorDeVideo.propTypes = {
  video: PropTypes.shape({ src: PropTypes.string.isRequired, youtube: PropTypes.string }).isRequired,
  titulo: PropTypes.string,
};

export default ReproductorDeVideo;
