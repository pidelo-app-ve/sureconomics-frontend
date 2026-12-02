import PropTypes from "prop-types";
import { useEffect, useState } from "react";
import { ModalDelPanel } from "../../../../components/admin/ModalDelPanel";
import { cuerpoDelDato, faltaEnElDato, formularioDeDato } from "../datosUtils";

const hoy = () => new Date().toISOString().slice(0, 10);

const Campo = ({ etiqueta, ayuda, children }) => (
  <label className="se-lec-campo">
    <span className="se-form-label">{etiqueta}</span>
    {children}
    {ayuda && <span className="se-ent-dato">{ayuda}</span>}
  </label>
);

Campo.propTypes = { etiqueta: PropTypes.string.isRequired, ayuda: PropTypes.string, children: PropTypes.node.isRequired };

/**
 * Cargar a mano un dato de un indicador: su valor, a qué fecha corresponde, cuándo se
 * supo (por omisión, hoy), el enlace de donde salió y una nota. Si ya había un dato de
 * esa fecha, este lo corrige: el anterior queda guardado, no se borra.
 */
export const CargarDato = ({ indicador, ocupado, onGuardar, onCerrar }) => {
  const [f, setF] = useState(() => formularioDeDato(hoy()));
  const [falta, setFalta] = useState(null);
  useEffect(() => {
    setF(formularioDeDato(hoy()));
    setFalta(null);
  }, [indicador]);
  if (!indicador) return null;
  const poner = (campo) => (e) => setF((antes) => ({ ...antes, [campo]: e.target.value }));
  const guardar = () => {
    const queFalta = faltaEnElDato(f, hoy());
    setFalta(queFalta);
    if (!queFalta) onGuardar(indicador, cuerpoDelDato(f));
  };
  return (
    <ModalDelPanel
      abierto
      titulo="Cargar un dato"
      subtitulo={indicador.nombre}
      ocupado={ocupado}
      onCerrar={onCerrar}
      pie={
        <>
          <button type="button" className="se-btn se-btn--secondary" disabled={ocupado} onClick={onCerrar}>
            Cancelar
          </button>
          <button type="button" className="se-btn se-btn--primary" disabled={ocupado} onClick={guardar}>
            {ocupado ? "Guardando…" : "Guardar el dato"}
          </button>
        </>
      }
    >
      <div className="se-lec-formulario">
        <Campo etiqueta={`Valor (${indicador.unidad})`} ayuda="Solo el número, con coma o punto para los decimales.">
          <input className="se-form-control" inputMode="decimal" value={f.valor} onChange={poner("valor")} placeholder="Ej.: 8,4" />
        </Campo>
        <div className="se-lec-formulario__par">
          <Campo etiqueta="Fecha del dato" ayuda="El día o el fin del mes al que corresponde.">
            <input className="se-form-control" type="date" max={hoy()} value={f.fecha_dato} onChange={poner("fecha_dato")} />
          </Campo>
          <Campo etiqueta="Se supo el" ayuda="El día en que se publicó. El termómetro no lo cuenta antes de esa fecha.">
            <input className="se-form-control" type="date" max={hoy()} value={f.fecha_publicacion} onChange={poner("fecha_publicacion")} />
          </Campo>
        </div>
        <Campo etiqueta="Enlace de la fuente (opcional)">
          <input className="se-form-control" type="url" maxLength={1000} value={f.url} onChange={poner("url")} placeholder="https://…" />
        </Campo>
        <Campo etiqueta="Nota (opcional)" ayuda="De dónde salió o qué mide exactamente. Queda guardada con el dato y con su nombre.">
          <textarea className="se-form-control" rows={2} maxLength={500} value={f.nota} onChange={poner("nota")} />
        </Campo>
        {falta && (
          <p className="se-lec-alerta" role="alert">
            {falta}
          </p>
        )}
      </div>
    </ModalDelPanel>
  );
};

CargarDato.propTypes = {
  indicador: PropTypes.object,
  ocupado: PropTypes.bool,
  onGuardar: PropTypes.func.isRequired,
  onCerrar: PropTypes.func.isRequired,
};
