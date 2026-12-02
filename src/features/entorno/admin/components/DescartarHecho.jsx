import PropTypes from "prop-types";
import { useEffect, useState } from "react";
import { ModalDelPanel } from "../../../../components/admin/ModalDelPanel";

/**
 * Descartar un hecho que propuso la IA: no entra a ningún asunto. El motivo es opcional,
 * pero ayuda a afinar lo que la IA lee después.
 */
export const DescartarHecho = ({ evidencia, ocupado, onDescartar, onCerrar }) => {
  const [motivo, setMotivo] = useState("");
  useEffect(() => setMotivo(""), [evidencia]);
  if (!evidencia) return null;
  return (
    <ModalDelPanel
      abierto
      titulo="Descartar este hecho"
      subtitulo={evidencia.tipo ? evidencia.tipo.nombre : "Hecho fuera del catálogo"}
      ocupado={ocupado}
      onCerrar={onCerrar}
      pie={
        <>
          <button type="button" className="se-btn se-btn--secondary" disabled={ocupado} onClick={onCerrar}>
            Cancelar
          </button>
          <button type="button" className="se-btn se-btn--primary" disabled={ocupado} onClick={() => onDescartar(evidencia, motivo)}>
            {ocupado ? "Descartando…" : "Descartar"}
          </button>
        </>
      }
    >
      <label className="se-lec-campo">
        <span className="se-form-label">Por qué se descarta (opcional)</span>
        <textarea className="se-form-control" rows={3} maxLength={500} value={motivo} onChange={(e) => setMotivo(e.target.value)} placeholder="Ej.: es una opinión, no un hecho; ya estaba contado; el dato es de otro país…" />
        <span className="se-ent-dato">No mueve el termómetro y deja de salir en «Por revisar». Queda guardado en «Descartados».</span>
      </label>
    </ModalDelPanel>
  );
};

DescartarHecho.propTypes = {
  evidencia: PropTypes.object,
  ocupado: PropTypes.bool,
  onDescartar: PropTypes.func.isRequired,
  onCerrar: PropTypes.func.isRequired,
};
