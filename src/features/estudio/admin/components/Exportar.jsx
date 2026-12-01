import { useState } from "react";
import PropTypes from "prop-types";
import { recorridoEstudio } from "../../../../lib/guias/guiaEstudio";

const { ancla } = recorridoEstudio;

/**
 * Llevarlo a Instagram: descargar el PNG de 1080×1350, copiar el texto, copiar la imagen
 * (si el navegador deja) y la marca «Post hecho». Publicar directo llegará con el permiso
 * de Meta: aquí se dice qué falta.
 */
export const Exportar = ({ hecho, publicar, onDescargar, onCopiarTexto, onCopiarImagen, onMarcar }) => {
  const [ocupado, setOcupado] = useState(null);
  const puedeCopiarImagen = typeof window !== "undefined" && "ClipboardItem" in window && Boolean(navigator.clipboard?.write);

  const con = (que, accion) => async () => {
    setOcupado(que);
    try {
      await accion();
    } finally {
      setOcupado(null);
    }
  };

  return (
    <section className="se-estudio-bloque" aria-labelledby="estudio-exportar-titulo" {...ancla("exportar")}>
      <h2 id="estudio-exportar-titulo" className="se-heading-card">
        5. Llevarlo a Instagram
      </h2>
      <div className="se-estudio-botones">
        <button type="button" className="se-btn se-btn--primary" disabled={Boolean(ocupado)} onClick={con("png", onDescargar)}>
          {ocupado === "png" ? "Preparando…" : "Descargar post (PNG)"}
        </button>
        <button type="button" className="se-btn se-btn--secondary" onClick={onCopiarTexto}>
          Copiar texto
        </button>
        <button
          type="button"
          className="se-btn se-btn--secondary"
          disabled={!puedeCopiarImagen || Boolean(ocupado)}
          title={puedeCopiarImagen ? undefined : "Este navegador no deja copiar imágenes: use «Descargar post»."}
          onClick={con("copiar", onCopiarImagen)}
        >
          Copiar imagen
        </button>
      </div>
      <label className="se-estudio-marca">
        <input type="checkbox" checked={Boolean(hecho)} onChange={(e) => onMarcar(e.target.checked)} /> Post hecho
        {hecho ? <span className="se-admin-meta-hint"> (por {hecho.por})</span> : null}
      </label>
      <p className="se-estudio-aviso se-estudio-aviso--suave">{publicar?.motivo ?? "Publicar directo desde aquí llegará cuando Meta dé el permiso a nuestra cuenta."}</p>
    </section>
  );
};

Exportar.propTypes = {
  hecho: PropTypes.shape({ por: PropTypes.string, en: PropTypes.string }),
  publicar: PropTypes.shape({ activo: PropTypes.bool, motivo: PropTypes.string }),
  onDescargar: PropTypes.func.isRequired,
  onCopiarTexto: PropTypes.func.isRequired,
  onCopiarImagen: PropTypes.func.isRequired,
  onMarcar: PropTypes.func.isRequired,
};

Exportar.defaultProps = { hecho: null, publicar: null };
