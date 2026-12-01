import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import PropTypes from "prop-types";

const MODOS = { nueva: "Imagen nueva", vertical: "Foto de la pieza en vertical" };

/**
 * Las versiones de la IA a pantalla completa. Escape o tocar fuera cierra; las flechas
 * (del teclado o de la pantalla) pasan de una a otra; «Usar esta» la pone en el post. Al
 * cerrar, el foco vuelve a donde estaba. Va en `body` (encima de todo, también del menú) con
 * el envoltorio de los portales del panel (`se-admin-app se-adm-portal`, como el buscador),
 * que trae los colores del panel (`--adm-*`).
 */
export const VisorDeVersiones = ({ versiones, indice, enUso, onCambiar, onUsar, onCerrar }) => {
  const cerrar = useRef(null);
  const v = versiones[indice];
  const hay = versiones.length;

  useEffect(() => {
    const antes = document.activeElement;
    cerrar.current?.focus();
    return () => antes?.focus?.();
  }, []);

  useEffect(() => {
    const tecla = (e) => {
      if (e.key === "Escape") onCerrar();
      else if (e.key === "ArrowRight") onCambiar((indice + 1) % hay);
      else if (e.key === "ArrowLeft") onCambiar((indice - 1 + hay) % hay);
      else return;
      e.preventDefault();
    };
    window.addEventListener("keydown", tecla);
    return () => window.removeEventListener("keydown", tecla);
  }, [indice, hay, onCambiar, onCerrar]);

  if (!v) return null;
  const usada = enUso === v.id;
  return createPortal(
    <div className="se-admin-app se-adm-portal">
    <div className="se-estudio-visor" role="dialog" aria-modal="true" aria-label={`Versión ${indice + 1} de ${hay}`} onClick={(e) => e.target === e.currentTarget && onCerrar()}>
      <figure className="se-estudio-visor__marco">
        <img src={v.url} alt={`Versión ${indice + 1} (${MODOS[v.modo] ?? "IA"})`} />
        <figcaption className="se-estudio-visor__pie">
          <span>
            Versión {indice + 1} de {hay} · {MODOS[v.modo] ?? "IA"}
          </span>
          <span className="se-estudio-botones">
            {hay > 1 ? (
              <>
                <button type="button" className="se-btn se-btn--secondary se-btn--small" onClick={() => onCambiar((indice - 1 + hay) % hay)} aria-label="Versión anterior">
                  ←
                </button>
                <button type="button" className="se-btn se-btn--secondary se-btn--small" onClick={() => onCambiar((indice + 1) % hay)} aria-label="Versión siguiente">
                  →
                </button>
              </>
            ) : null}
            <button type="button" className="se-btn se-btn--primary se-btn--small" disabled={usada} onClick={() => onUsar(v)}>
              {usada ? "Es la del post" : "Usar esta"}
            </button>
            <button ref={cerrar} type="button" className="se-btn se-btn--secondary se-btn--small" onClick={onCerrar}>
              Cerrar
            </button>
          </span>
        </figcaption>
      </figure>
    </div>
    </div>,
    document.body,
  );
};

VisorDeVersiones.propTypes = {
  versiones: PropTypes.arrayOf(PropTypes.shape({ id: PropTypes.number, url: PropTypes.string, modo: PropTypes.string })).isRequired,
  indice: PropTypes.number.isRequired,
  enUso: PropTypes.number,
  onCambiar: PropTypes.func.isRequired,
  onUsar: PropTypes.func.isRequired,
  onCerrar: PropTypes.func.isRequired,
};

VisorDeVersiones.defaultProps = { enUso: null };
