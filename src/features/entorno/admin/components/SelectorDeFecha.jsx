import PropTypes from "prop-types";
import { useEffect, useId, useState } from "react";
import { ancla } from "../../../../lib/guias/guiaEntorno";
import { dentroDelPeriodo, fechaLarga, fechaVecina } from "../utils";
import { IconoAnterior, IconoSiguiente } from "./Iconos";

/**
 * El día exacto: un calendario limitado al periodo calculado, con el día anterior, el
 * siguiente y el último. Lo escrito a medias en el campo no se pide al servidor: solo una
 * fecha completa y dentro del periodo.
 */
export const SelectorDeFecha = ({ fecha, periodo, onCambiar }) => {
  const id = useId();
  const [texto, setTexto] = useState(fecha ?? "");
  useEffect(() => setTexto(fecha ?? ""), [fecha]);

  const anterior = fechaVecina(fecha, -1, periodo);
  const siguiente = fechaVecina(fecha, 1, periodo);
  const ir = (otra) => otra && otra !== fecha && onCambiar(otra);

  return (
    <div className="se-ent-fecha" role="group" aria-label="Día exacto" {...ancla("fecha")}>
      <button type="button" className="se-ent-boton se-ent-boton--icono" onClick={() => ir(anterior)} disabled={!anterior} aria-label="Día anterior">
        <IconoAnterior />
      </button>
      <label className="se-ent-fecha__campo" htmlFor={id}>
        <span className="se-ent-oculto">Fecha</span>
        <input
          id={id}
          type="date"
          className="se-form-control"
          value={texto}
          min={periodo.desde}
          max={periodo.hasta}
          onChange={(e) => {
            setTexto(e.target.value);
            if (dentroDelPeriodo(e.target.value, periodo)) ir(e.target.value);
          }}
          aria-describedby={`${id}-periodo`}
        />
      </label>
      <button type="button" className="se-ent-boton se-ent-boton--icono" onClick={() => ir(siguiente)} disabled={!siguiente} aria-label="Día siguiente">
        <IconoSiguiente />
      </button>
      <button type="button" className="se-ent-boton" onClick={() => ir(periodo.hasta)} disabled={fecha === periodo.hasta}>
        Último día
      </button>
      <span className="se-ent-oculto" id={`${id}-periodo`}>
        Hay cálculo del {fechaLarga(periodo.desde)} al {fechaLarga(periodo.hasta)}.
      </span>
    </div>
  );
};

SelectorDeFecha.propTypes = {
  fecha: PropTypes.string,
  periodo: PropTypes.shape({ desde: PropTypes.string.isRequired, hasta: PropTypes.string.isRequired }).isRequired,
  onCambiar: PropTypes.func.isRequired,
};

SelectorDeFecha.defaultProps = { fecha: null };
