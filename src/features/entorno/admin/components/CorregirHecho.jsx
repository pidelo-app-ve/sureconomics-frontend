import PropTypes from "prop-types";
import { useEffect, useState } from "react";
import { ModalDelPanel } from "../../../../components/admin/ModalDelPanel";
import { NUEVO, cambiosDe, estadosDe, faltaEnElFormulario, formularioDe, puntosDelHecho, tiposPorArea } from "../lecturaUtils";
import { ALCANCES, CERTEZAS, ESTADOS, RELACIONES, RELACIONES_EXPLICA, etiqueta } from "../utils";

const Campo = ({ etiqueta: nombre, ayuda, children }) => (
  <label className="se-lec-campo">
    <span className="se-form-label">{nombre}</span>
    {children}
    {ayuda && <span className="se-ent-dato">{ayuda}</span>}
  </label>
);

Campo.propTypes = { etiqueta: PropTypes.string.isRequired, ayuda: PropTypes.string, children: PropTypes.node.isRequired };

/**
 * Corregir lo que propuso la IA antes de aprobarlo: el tipo de hecho, el asunto (uno que
 * ya existe o uno nuevo con su nombre), la relación, el estado, el alcance, la certeza y el
 * día. Al guardar viaja solo lo que cambió (`cambiosDe`); sin cambios es aprobar tal cual.
 */
export const CorregirHecho = ({ evidencia, opciones, ocupado, onGuardar, onCerrar }) => {
  const [f, setF] = useState(() => formularioDe(evidencia));
  const [falta, setFalta] = useState(null);
  useEffect(() => {
    setF(formularioDe(evidencia));
    setFalta(null);
  }, [evidencia]);
  if (!evidencia) return null;

  const poner = (campo) => (evento) => {
    const valor = evento.target.value;
    setFalta(null);
    setF((antes) => {
      const despues = { ...antes, [campo]: valor };
      // Un asunto que ya existe no se abre: al elegirlo, la relación pasa a «continúa».
      if (campo === "asunto" && valor !== NUEVO && antes.relacion === "abre") despues.relacion = "continua";
      return despues;
    });
  };
  const guardar = () => {
    const mal = faltaEnElFormulario(f, { interpretado: evidencia.interpretado });
    if (mal) return setFalta(mal);
    return onGuardar(evidencia, cambiosDe(evidencia, f));
  };
  const asuntoNuevo = f.asunto === NUEVO;

  return (
    <ModalDelPanel
      abierto
      titulo="Corregir y aprobar"
      subtitulo="Cambie solo lo que la IA puso mal. Al guardar, el hecho entra a su asunto y mueve el termómetro."
      ocupado={ocupado}
      onCerrar={onCerrar}
      pie={
        <>
          <button type="button" className="se-btn se-btn--secondary" disabled={ocupado} onClick={onCerrar}>
            Cancelar
          </button>
          <button type="button" className="se-btn se-btn--primary" disabled={ocupado} onClick={guardar}>
            {ocupado ? "Guardando…" : "Guardar y aprobar"}
          </button>
        </>
      }
    >
      <div className="se-lec-formulario">
        <Campo etiqueta="Tipo de hecho" ayuda={evidencia.interpretado ? "La IA no encontró un tipo en el catálogo. Si elige uno, valdrá sus puntos." : undefined}>
          <select className="se-form-control" value={f.tipo_hecho} onChange={poner("tipo_hecho")}>
            {evidencia.interpretado && <option value="">Fuera del catálogo ({puntosDelHecho(evidencia.puntos)})</option>}
            {tiposPorArea(opciones).map(({ area, tipos }) => (
              <optgroup key={area.id} label={area.nombre}>
                {tipos.map((t) => (
                  <option key={t.codigo} value={t.codigo}>
                    {t.nombre} ({puntosDelHecho(t.puntos)})
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
        </Campo>
        <Campo etiqueta="Asunto" ayuda="La historia a la que pertenece el hecho.">
          <select className="se-form-control" value={f.asunto} onChange={poner("asunto")}>
            <option value={NUEVO}>Un asunto nuevo</option>
            {(opciones?.asuntos ?? []).map((a) => (
              <option key={a.id} value={String(a.id)}>
                {a.nombre}
              </option>
            ))}
          </select>
        </Campo>
        {asuntoNuevo && (
          <Campo etiqueta="Nombre del asunto nuevo" ayuda="Corto y neutral: «Paro de docentes», no «Grave crisis en las escuelas».">
            <input className="se-form-control" type="text" maxLength={200} value={f.asunto_nombre} onChange={poner("asunto_nombre")} />
          </Campo>
        )}
        <Campo etiqueta="Relación con el asunto" ayuda={asuntoNuevo ? "Un asunto nuevo siempre se abre." : RELACIONES_EXPLICA[f.relacion]}>
          <select className="se-form-control" value={asuntoNuevo ? "abre" : f.relacion} disabled={asuntoNuevo} onChange={poner("relacion")}>
            {(opciones?.relaciones ?? []).map((r) => (
              <option key={r} value={r} disabled={!asuntoNuevo && r === "abre"}>
                {etiqueta(RELACIONES, r)}
              </option>
            ))}
          </select>
        </Campo>
        <div className="se-lec-formulario__par">
          <Campo etiqueta="Estado">
            <select className="se-form-control" value={f.estado} onChange={poner("estado")}>
              {estadosDe(opciones).map((e) => (
                <option key={e} value={e}>
                  {etiqueta(ESTADOS, e)}
                </option>
              ))}
            </select>
          </Campo>
          <Campo etiqueta="Alcance">
            <select className="se-form-control" value={f.alcance} onChange={poner("alcance")}>
              {(opciones?.alcances ?? []).map((a) => (
                <option key={a} value={a}>
                  {etiqueta(ALCANCES, a)}
                </option>
              ))}
            </select>
          </Campo>
        </div>
        <div className="se-lec-formulario__par">
          <Campo etiqueta="Certeza">
            <select className="se-form-control" value={f.certeza_nivel} onChange={poner("certeza_nivel")}>
              {(opciones?.certezas ?? []).map((c) => (
                <option key={c} value={c}>
                  {etiqueta(CERTEZAS, c)}
                </option>
              ))}
            </select>
          </Campo>
          <Campo etiqueta="Día del hecho">
            <input className="se-form-control" type="date" value={f.fecha} onChange={poner("fecha")} />
          </Campo>
        </div>
        {falta && (
          <p className="se-lec-alerta" role="alert">
            {falta}
          </p>
        )}
      </div>
    </ModalDelPanel>
  );
};

CorregirHecho.propTypes = {
  evidencia: PropTypes.object,
  opciones: PropTypes.object,
  ocupado: PropTypes.bool,
  onGuardar: PropTypes.func.isRequired,
  onCerrar: PropTypes.func.isRequired,
};
