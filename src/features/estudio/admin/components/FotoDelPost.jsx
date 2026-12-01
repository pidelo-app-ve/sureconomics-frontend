import { useEffect, useRef } from "react";
import PropTypes from "prop-types";
import { recorridoEstudio } from "../../../../lib/guias/guiaEstudio";

const { ancla } = recorridoEstudio;

const ORIGEN = { pieza: "la foto de la pieza", archivo: "una foto subida", ia: "una imagen de la IA" };

/**
 * La foto de fondo: de dónde sale (la de la pieza, una subida, arrastrada o pegada, o una
 * de la IA), el modo (recorte o foto completa con fondo desenfocado), la posición y el zoom.
 * Pegar (Ctrl+V) funciona en toda la página mientras no se esté escribiendo.
 */
export const FotoDelPost = ({ foto, ajustes, onAjustes, onArchivo, onFotoDeLaPieza, hayFotoDePieza, error }) => {
  const archivo = useRef(null);

  useEffect(() => {
    const pegar = (e) => {
      const destino = e.target;
      if (destino?.closest?.("input, textarea, [contenteditable='true']")) return;
      const imagen = [...(e.clipboardData?.files ?? [])].find((f) => f.type.startsWith("image/"));
      if (imagen) {
        e.preventDefault();
        onArchivo(imagen);
      }
    };
    window.addEventListener("paste", pegar);
    return () => window.removeEventListener("paste", pegar);
  }, [onArchivo]);

  const cambiar = (campo) => (e) => onAjustes((a) => ({ ...a, [campo]: e.target.type === "range" ? Number(e.target.value) : e.target.value }));

  return (
    <section className="se-estudio-bloque" aria-labelledby="estudio-foto-titulo" {...ancla("foto")}>
      <h2 id="estudio-foto-titulo" className="se-heading-card">
        Foto de fondo
      </h2>
      <p className="se-admin-meta-hint" aria-live="polite">
        {foto ? `Ahora: ${ORIGEN[foto.origen] ?? "una foto"}.` : "La pieza no tiene foto: suba una, arrástrela al post o péguela (Ctrl+V)."}
      </p>
      {error ? (
        <p className="se-admin-form-feedback" role="alert">
          {error}
        </p>
      ) : null}
      <div className="se-estudio-botones">
        <input
          ref={archivo}
          type="file"
          accept="image/*"
          hidden
          onChange={(e) => {
            const f = e.target.files?.[0];
            e.target.value = "";
            if (f) onArchivo(f);
          }}
        />
        <button type="button" className="se-btn se-btn--secondary se-btn--small" onClick={() => archivo.current?.click()}>
          Subir otra foto
        </button>
        {hayFotoDePieza && foto?.origen !== "pieza" ? (
          <button type="button" className="se-btn se-btn--secondary se-btn--small" onClick={onFotoDeLaPieza}>
            Volver a la foto de la pieza
          </button>
        ) : null}
      </div>
      <fieldset className="se-estudio-modos">
        <legend className="se-form-label">Modo</legend>
        <label>
          <input type="radio" name="estudio-modo" value="recorte" checked={ajustes.modo === "recorte"} onChange={cambiar("modo")} /> Recorte
        </label>
        <label>
          <input type="radio" name="estudio-modo" value="desenfoque" checked={ajustes.modo === "desenfoque"} onChange={cambiar("modo")} /> Foto completa con fondo
          desenfocado
        </label>
      </fieldset>
      <label className="se-estudio-deslizador">
        <span className="se-form-label">
          Zoom: <output>{Number(ajustes.zoom).toFixed(2)}</output>
        </span>
        <input type="range" min={1} max={3} step={0.01} value={ajustes.zoom} onChange={cambiar("zoom")} />
      </label>
      {ajustes.modo === "recorte" ? (
        <label className="se-estudio-deslizador">
          <span className="se-form-label">Posición horizontal</span>
          <input type="range" min={0} max={100} step={1} value={ajustes.posX} onChange={cambiar("posX")} />
        </label>
      ) : null}
      <label className="se-estudio-deslizador">
        <span className="se-form-label">Posición vertical</span>
        <input type="range" min={0} max={100} step={1} value={ajustes.posY} onChange={cambiar("posY")} />
      </label>
    </section>
  );
};

FotoDelPost.propTypes = {
  foto: PropTypes.shape({ origen: PropTypes.string }),
  ajustes: PropTypes.shape({ modo: PropTypes.string, zoom: PropTypes.number, posX: PropTypes.number, posY: PropTypes.number }).isRequired,
  onAjustes: PropTypes.func.isRequired,
  onArchivo: PropTypes.func.isRequired,
  onFotoDeLaPieza: PropTypes.func.isRequired,
  hayFotoDePieza: PropTypes.bool.isRequired,
  error: PropTypes.string,
};

FotoDelPost.defaultProps = { foto: null, error: null };
