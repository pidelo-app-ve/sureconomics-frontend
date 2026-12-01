import PropTypes from "prop-types";
import { useState } from "react";
import { adminErrorMessage } from "../../../lib/adminErrorMessage";
import { recorridoEditor } from "../../../lib/guias/guiaEditor";
import { duracionReloj } from "../../../lib/youtube";
import { ACCEPTED_VIDEO_MIME } from "../../../services/adminMediaService";
import { pareceDeYoutube } from "./utils";
import { elegirVideoDeYoutube } from "./api";
import { SelectorDeVideos } from "./SelectorDeVideos";
import "./videoDePortada.css";

const { ancla } = recorridoEditor;

/**
 * Subir el archivo a nuestro servicio de video (Stream), solo para un video que no puede ir
 * a YouTube: se paga por minuto guardado. Es la misma subida que la de una entrevista.
 */
const SubirAStream = ({ subirVideo, onSubido }) => {
  const [progreso, setProgreso] = useState(null);
  const [aviso, setAviso] = useState("");
  const [error, setError] = useState("");
  const alElegir = async (e) => {
    const archivo = e.target.files?.[0];
    e.target.value = "";
    if (!archivo) return;
    setError("");
    setProgreso(0);
    try {
      onSubido(await subirVideo(archivo, { onProgress: setProgreso, onAviso: setAviso }));
    } catch (err) {
      setError(adminErrorMessage(err, "No se pudo subir el video."));
    } finally {
      setProgreso(null);
      setAviso("");
    }
  };
  return (
    <details className="se-videoportada__stream">
      <summary>Subir un video (solo si no está en YouTube)</summary>
      <p className="se-admin-meta-hint">
        El archivo se guarda en nuestro servicio de video, que se paga por cada minuto guardado. Úselo solo si el video no
        puede ir al canal de YouTube. La foto de la pieza será la imagen que se ve antes de darle a ▶: súbala abajo.
      </p>
      <input type="file" accept={ACCEPTED_VIDEO_MIME} onChange={alElegir} disabled={progreso !== null} aria-label="Archivo de video" />
      {progreso !== null ? <progress value={progreso} max="100" aria-label="Progreso de la subida" /> : null}
      {aviso ? <p className="se-videoportada__nota">{aviso}</p> : null}
      {error ? <p className="se-asset__error" role="alert">{error}</p> : null}
    </details>
  );
};

SubirAStream.propTypes = { subirVideo: PropTypes.func.isRequired, onSubido: PropTypes.func.isRequired };

/**
 * «Video de portada»: un video que va arriba de la pieza en lugar de la foto, y en la
 * portada con un ▶ para verlo ahí mismo. Lo normal es elegirlo del canal de YouTube de la
 * casa; si no está, se pega su enlace; y en casos extremos se sube a nuestro Stream.
 *
 * La foto de la pieza sigue siendo la imagen fija (tarjetas, compartir): al elegir un video
 * de YouTube, su imagen se pone sola, salvo que la pieza ya tenga una foto propia; entonces
 * se respeta y se ofrece cambiarla.
 */
export const CampoVideoDePortada = ({ form, setForm, assets, setAsset, subirVideo }) => {
  const video = form.video_asset_id ? assets.video : null;
  const [cambiando, setCambiando] = useState(false);
  const [enlace, setEnlace] = useState("");
  const [ocupado, setOcupado] = useState(false);
  const [error, setError] = useState("");
  const [aviso, setAviso] = useState("");
  const [imagenDelVideo, setImagenDelVideo] = useState(null);
  // La imagen del último video puesto, aunque se haya quitado: si la pieza la sigue
  // llevando de foto, es del video (no una foto propia) y el siguiente la reemplaza.
  const [caratula, setCaratula] = useState(video?.poster_url ?? null);

  const ponerImagen = (imagen) => {
    setAsset("image_asset_id", "image")(imagen.id, imagen);
    // El encuadre era de la foto de antes.
    setForm((prev) => ({ ...prev, imagen_foco: "" }));
    setImagenDelVideo(null);
  };

  const usar = (fila, imagen) => {
    // Foto propia: una que no es la imagen del video de antes (ni la de antes de la biblioteca).
    const foto = assets.image?.url;
    const fotoDelVideo = Boolean(foto) && (foto === video?.poster_url || foto === caratula);
    const fotoPropia = form.image_asset_id ? !fotoDelVideo : Boolean(form.featured_image_url);
    setAsset("video_asset_id", "video")(fila.id, fila);
    setCaratula(imagen?.url ?? fila.poster_url ?? null);
    if (imagen && !fotoPropia) ponerImagen(imagen);
    else setImagenDelVideo(imagen ?? null);
    setCambiando(false);
    setEnlace("");
  };

  const elegir = async (texto) => {
    setError("");
    setAviso("");
    if (!pareceDeYoutube(texto)) {
      setError("Ese enlace no es de YouTube. Copie el enlace del video desde YouTube (botón «Compartir»).");
      return;
    }
    setOcupado(true);
    try {
      const hecho = await elegirVideoDeYoutube(texto.trim());
      usar(hecho.video, hecho.imagen);
      setAviso(hecho.aviso || "");
    } catch (err) {
      setError(adminErrorMessage(err, "No se pudo usar ese video."));
    } finally {
      setOcupado(false);
    }
  };

  // El título va en `original_filename`; `label` guarda la fecha del video en YouTube.
  const nombre = video?.original_filename || "Video";
  const dura = duracionReloj(video?.duration_seconds);

  return (
    <div className="se-videoportada" {...ancla("videoPortada")}>
      <p className="se-admin-meta-hint">
        Opcional. Con video, la pieza lo enseña arriba en lugar de la foto, y en la portada su tarjeta lleva un ▶ para
        verlo ahí mismo. La foto de la pieza es la imagen que se ve antes de darle a ▶ y al compartir en redes.
      </p>

      {video ? (
        <div className="se-videoportada__puesto">
          {video.poster_url ? <img src={video.poster_url} alt="" className="se-videoportada__puesto-img" /> : null}
          <div className="se-videoportada__texto">
            <span className="se-videoportada__titulo">{nombre}</span>
            <span className="se-videoportada__meta">
              {[dura, video.storage === "stream" ? "En nuestro servicio de video" : "En YouTube"].filter(Boolean).join(" · ")}
              {video.storage !== "stream" && video.url ? (
                <>
                  {" · "}
                  <a className="se-link" href={video.url} target="_blank" rel="noreferrer">
                    Verlo en YouTube
                  </a>
                </>
              ) : null}
            </span>
          </div>
          <div className="se-videoportada__botones">
            <button type="button" className="se-btn se-btn--secondary se-btn--small" onClick={() => setCambiando((v) => !v)} aria-expanded={cambiando}>
              {cambiando ? "No cambiar" : "Cambiar"}
            </button>
            <button
              type="button"
              className="se-btn se-btn--secondary se-btn--small"
              onClick={() => {
                setAsset("video_asset_id", "video")(null, null);
                setImagenDelVideo(null);
                setAviso("Video quitado. La foto se queda: quítela abajo si no la quiere.");
              }}
            >
              Quitar el video
            </button>
          </div>
        </div>
      ) : null}

      {!video || cambiando ? (
        <>
          <SelectorDeVideos elegido={video?.url ?? null} ocupado={ocupado} onElegir={(v) => elegir(v.enlace)} />
          <div className="se-videoportada__pegar">
            <label className="se-form-label" htmlFor="post-video-enlace">
              ¿No está en la lista? Pegue el enlace de YouTube
            </label>
            <div className="se-asset__way-row">
              <input
                id="post-video-enlace"
                className="se-form-control"
                value={enlace}
                onChange={(e) => setEnlace(e.target.value)}
                placeholder="https://www.youtube.com/watch?v=…"
                disabled={ocupado}
              />
              <button type="button" className="se-btn se-btn--secondary se-btn--small" onClick={() => elegir(enlace)} disabled={ocupado || !enlace.trim()}>
                {ocupado ? "Trayendo…" : "Usar este enlace"}
              </button>
            </div>
          </div>
          <SubirAStream subirVideo={subirVideo} onSubido={(fila) => usar(fila, null)} />
        </>
      ) : null}

      {error ? <p className="se-asset__error" role="alert">{error}</p> : null}
      {aviso ? <p className="se-videoportada__nota" role="status">{aviso}</p> : null}
      {imagenDelVideo ? (
        <p className="se-videoportada__nota">
          La pieza ya tenía su propia foto y se queda.{" "}
          <button type="button" className="se-link se-header__nav-link--button" onClick={() => ponerImagen(imagenDelVideo)}>
            Usar la imagen del video
          </button>
        </p>
      ) : null}
    </div>
  );
};

CampoVideoDePortada.propTypes = {
  form: PropTypes.object.isRequired,
  setForm: PropTypes.func.isRequired,
  assets: PropTypes.object.isRequired,
  setAsset: PropTypes.func.isRequired,
  subirVideo: PropTypes.func.isRequired,
};
