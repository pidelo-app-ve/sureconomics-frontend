import { useRef, useState } from "react";
import PropTypes from "prop-types";
import { subirFoto } from "../api";
import { adminErrorMessage } from "../../../../lib/adminErrorMessage";
import { Segmentado } from "./Paso";

/**
 * Qué foto se pasa a vertical: «La de la pieza» (si la tiene), «Subir una foto» (se sube al
 * servidor por el camino de las fotos; vale la HEIC del iPhone) o «La que está en el post»
 * (la de «Subir otra» o una versión de la IA). La IA solo puede usar fotos del servidor: la
 * del post se sube al generar, si hace falta (`idDeLaFoto` en `CrearConIa`).
 */
export const FotoParaVertical = ({ fuente, onFuente, propia, onPropia, hayFotoDePieza, hayEnElPost }) => {
  const archivo = useRef(null);
  const [subiendo, setSubiendo] = useState(false);
  const [error, setError] = useState(null);

  const subir = async (f) => {
    setSubiendo(true);
    setError(null);
    try {
      onPropia(await subirFoto(f));
    } catch (err) {
      setError(adminErrorMessage(err, "No se pudo subir la foto."));
    } finally {
      setSubiendo(false);
    }
  };

  return (
    <div className="se-estudio-foto-vertical">
      <span className="se-form-label">Qué foto</span>
      <Segmentado
        etiqueta="Qué foto se pasa a vertical"
        pequeno
        opciones={[
          ["pieza", "La de la pieza", !hayFotoDePieza],
          ["subir", "Subir una foto"],
          ["post", "La que está en el post", !hayEnElPost],
        ]}
        valor={fuente}
        onCambiar={onFuente}
      />
      {fuente === "subir" ? (
        <div className="se-estudio-botones">
          <input
            ref={archivo}
            type="file"
            accept="image/*,.heic,.heif"
            hidden
            onChange={(e) => {
              const f = e.target.files?.[0];
              e.target.value = "";
              if (f) subir(f);
            }}
          />
          <button type="button" className="se-btn se-btn--secondary se-btn--small" disabled={subiendo} onClick={() => archivo.current?.click()}>
            {subiendo ? "Subiendo…" : propia ? "Elegir otra" : "Elegir una foto"}
          </button>
          {propia ? <img className="se-estudio-foto-vertical__mini" src={propia.url} alt="La foto que se pasará a vertical" width="40" height="50" /> : null}
          <span className="se-estudio-nota-chica">JPG, PNG o la del iPhone (HEIC).</span>
        </div>
      ) : null}
      {error ? (
        <p className="se-admin-form-feedback" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
};

FotoParaVertical.propTypes = {
  fuente: PropTypes.string.isRequired,
  onFuente: PropTypes.func.isRequired,
  propia: PropTypes.shape({ id: PropTypes.number, url: PropTypes.string }),
  onPropia: PropTypes.func.isRequired,
  hayFotoDePieza: PropTypes.bool.isRequired,
  hayEnElPost: PropTypes.bool.isRequired,
};

FotoParaVertical.defaultProps = { propia: null };
