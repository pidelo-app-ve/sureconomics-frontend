import PropTypes from "prop-types";
import { Suspense, lazy, useState } from "react";
import { Enlace } from "../../../components/Enlace";
import { IconoPlay } from "../../../components/canal/VistaPrevia";
import { useIdioma } from "../../../i18n/ProveedorIdioma";
import { rutaDePieza } from "../../../lib/pieza";
import { duracionReloj } from "../../../lib/youtube";
import { reproductorDe } from "../utils";
import "./video.css";

/**
 * El video de una pieza donde iría su foto, con el patrón «fachada»: hasta que el lector
 * pulsa ▶ solo hay nuestra imagen y un botón. Ni el reproductor ni nada de YouTube se
 * pide antes (ni rastreo, ni cookies, ni peso que le quite el LCP a la foto); al pulsar,
 * el reproductor baja aparte (`ReproductorDeVideo`, con `import()`) y suena ahí mismo.
 *
 * - `MediaDeTarjeta`: la foto de una tarjeta. Sin video es el enlace de siempre a la pieza;
 *   con video, el enlace sigue siendo la foto entera y el ▶ va encima, aparte: el ▶
 *   reproduce y el resto de la foto (y el titular) abre la pieza.
 * - `VideoDeCabecera`: la foto de arriba de la página de la pieza.
 */
const ReproductorDeVideo = lazy(() => import("./ReproductorDeVideo.jsx"));

/** Baja el reproductor en cuanto el ratón o el foco llegan al ▶: al pulsar ya está. */
const precargar = () => {
  import("./ReproductorDeVideo.jsx").catch(() => {});
};

const Fachada = ({ pieza, video, className, alReproducir, children }) => {
  const { t } = useIdioma();
  const [sonando, setSonando] = useState(false);
  const dura = duracionReloj(pieza.duracionSegundos);
  const nombre = dura
    ? t("piezas.video.reproducirConDuracion", { titulo: pieza.titulo, duracion: dura })
    : t("piezas.video.reproducir", { titulo: pieza.titulo });
  return (
    <div className={`${className} se-fachada${video.vertical ? " se-fachada--vertical" : ""}`}>
      {sonando ? (
        // Mientras baja el reproductor, la foto sigue donde estaba.
        <Suspense fallback={children}>
          <ReproductorDeVideo video={video} titulo={pieza.titulo} />
        </Suspense>
      ) : (
        <>
          {children}
          <button
            type="button"
            className="se-fachada__play"
            aria-label={nombre}
            title={nombre}
            onPointerEnter={precargar}
            onFocus={precargar}
            onClick={() => {
              setSonando(true);
              alReproducir?.();
            }}
          >
            <IconoPlay tamano={30} />
          </button>
        </>
      )}
    </div>
  );
};

Fachada.propTypes = {
  pieza: PropTypes.shape({ titulo: PropTypes.string, duracionSegundos: PropTypes.number }).isRequired,
  video: PropTypes.shape({ src: PropTypes.string.isRequired, vertical: PropTypes.bool }).isRequired,
  className: PropTypes.string.isRequired,
  alReproducir: PropTypes.func,
  children: PropTypes.node.isRequired,
};

/**
 * La foto de una tarjeta, enlazada a la pieza, y su ▶ si la pieza trae video. `className`
 * es la caja de la rejilla (`se-artcard__media`, `se-plana__media`…): sin video la lleva
 * el enlace, como siempre; con video, la caja y el enlace dentro, a todo lo que mide.
 * `enlace`: lo demás del enlace (`aria-label`, o `aria-hidden` y `tabIndex` donde el titular
 * ya es el enlace que se anuncia). `alReproducir`: la apertura de la portada deja de rotar.
 */
export const MediaDeTarjeta = ({ pieza, className, enlace, alReproducir, children }) => {
  const video = reproductorDe(pieza.videoUrl);
  if (!video) {
    return (
      <Enlace to={rutaDePieza(pieza)} className={className} {...enlace}>
        {children}
      </Enlace>
    );
  }
  return (
    <Fachada pieza={pieza} video={video} className={className} alReproducir={alReproducir}>
      <Enlace to={rutaDePieza(pieza)} className="se-fachada__enlace" {...enlace}>
        {children}
      </Enlace>
    </Fachada>
  );
};

MediaDeTarjeta.propTypes = {
  pieza: PropTypes.shape({ videoUrl: PropTypes.string }).isRequired,
  className: PropTypes.string.isRequired,
  enlace: PropTypes.object,
  alReproducir: PropTypes.func,
  children: PropTypes.node.isRequired,
};

/** La foto de arriba de la página de la pieza (`Media`), y su ▶ si la pieza trae video. */
export const VideoDeCabecera = ({ pieza, children }) => {
  const video = reproductorDe(pieza.videoUrl);
  if (!video) return children;
  return (
    <Fachada pieza={pieza} video={video} className="se-piece__video">
      {children}
    </Fachada>
  );
};

VideoDeCabecera.propTypes = {
  pieza: PropTypes.shape({ videoUrl: PropTypes.string }).isRequired,
  children: PropTypes.node.isRequired,
};
