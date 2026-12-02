import PropTypes from "prop-types";
import { ancla } from "../../../../lib/guias/guiaLectura";
import { CONFIANZAS_DE_LA_IA, DECISIONES, nombreDeArea, porCiento, puntosDelHecho } from "../lecturaUtils";
import { ALCANCES, CERTEZAS, ESTADOS, RELACIONES, RELACIONES_EXPLICA, etiqueta, fechaCorta } from "../utils";

/** Qué se decidió y quién, en una línea. */
const Decision = ({ evidencia }) => {
  const d = DECISIONES[evidencia.decision] ?? { nombre: evidencia.decision, clase: "espera" };
  return (
    <p className={`se-lec-decision se-lec-decision--${d.clase}`}>
      <span className="se-lec-decision__marca">{d.nombre}</span>
      {evidencia.revisado_por ? ` por ${evidencia.revisado_por}` : ""}
      {evidencia.decision === "descartada" && evidencia.nota ? `: ${evidencia.nota}` : ""}
    </p>
  );
};

Decision.propTypes = { evidencia: PropTypes.object.isRequired };

/** De qué está segura la IA: tres barras con su porcentaje. */
const Confianza = ({ confianza }) => (
  <dl className="se-lec-confianza" aria-label="Confianza de la IA">
    {CONFIANZAS_DE_LA_IA.map(([clave, nombre]) => (
      <div key={clave} className="se-lec-confianza__fila">
        <dt>Segura {nombre}</dt>
        <dd>
          <span className="se-lec-barra" aria-hidden="true">
            <span style={{ width: `${Math.round((confianza?.[clave] ?? 0) * 100)}%` }} />
          </span>
          <span className="se-ent-num">{porCiento(confianza?.[clave])}</span>
        </dd>
      </div>
    ))}
  </dl>
);

Confianza.propTypes = { confianza: PropTypes.object };

/**
 * Lo que la IA encontró en una noticia. Si no trae un hecho, de qué área es contexto. Si lo
 * trae: qué tipo de hecho es y cuántos puntos vale, en qué asunto va, en qué estado está,
 * qué tan segura está la IA, y lo que se decidió. Uno pendiente lleva sus tres botones.
 */
export const HechoLeido = ({ evidencia, areas, primero, ocupado, onAprobar, onCorregir, onDescartar }) => {
  if (evidencia.sin_hecho) {
    return (
      <div className="se-lec-hecho se-lec-hecho--contexto">
        <p>
          <strong>Contexto de {nombreDeArea(evidencia.area, areas)}.</strong> No trae un hecho nuevo: se guarda, pero no mueve los números.
        </p>
        {evidencia.nota && <p className="se-ent-dato">Lo que se dejó fuera: {evidencia.nota}</p>}
      </div>
    );
  }
  const pendiente = evidencia.decision === "en_revision";
  const puntos = puntosDelHecho(evidencia.puntos);
  return (
    <div className={`se-lec-hecho${pendiente ? " se-lec-hecho--pendiente" : ""}`} {...ancla(primero && "hecho")}>
      <p className="se-lec-hecho__tipo">
        {evidencia.tipo ? evidencia.tipo.nombre : "Hecho fuera del catálogo, valorado por parecido"}
        {puntos && <span className="se-lec-puntos se-ent-num">{puntos}</span>}
        {evidencia.tipo && <span className="se-ent-etiqueta">{evidencia.tipo.codigo}</span>}
      </p>
      <p className="se-lec-hecho__asunto">
        {evidencia.asunto ? (
          <>
            Asunto: <strong>{evidencia.asunto.nombre}</strong>
          </>
        ) : (
          <>
            Asunto nuevo propuesto: <strong>{evidencia.asunto_propuesto}</strong>
          </>
        )}
      </p>
      <ul className="se-lec-rasgos">
        <li title={RELACIONES_EXPLICA[evidencia.relacion]}>{etiqueta(RELACIONES, evidencia.relacion)}</li>
        <li>{etiqueta(ESTADOS, evidencia.estado)}</li>
        <li>Alcance {etiqueta(ALCANCES, evidencia.alcance).toLowerCase()}</li>
        <li>Certeza: {etiqueta(CERTEZAS, evidencia.certeza_nivel).toLowerCase()}</li>
        {evidencia.fecha && <li>Ocurrió el {fechaCorta(evidencia.fecha, true)}</li>}
      </ul>
      {evidencia.confianza && <Confianza confianza={evidencia.confianza} />}
      <Decision evidencia={evidencia} />
      {evidencia.motivos.length > 0 && (
        <div className="se-lec-motivos">
          <p>Por qué no se aplicó solo:</p>
          <ul>
            {evidencia.motivos.map((m) => (
              <li key={m}>{m}</li>
            ))}
          </ul>
        </div>
      )}
      {pendiente && (
        <div className="se-lec-acciones" {...ancla(primero && "acciones")}>
          <button type="button" className="se-btn se-btn--primary se-btn--small" disabled={ocupado} onClick={() => onAprobar(evidencia)}>
            {ocupado ? "Un momento…" : "Aprobar"}
          </button>
          <button type="button" className="se-btn se-btn--secondary se-btn--small" disabled={ocupado} onClick={() => onCorregir(evidencia)}>
            Corregir y aprobar
          </button>
          <button type="button" className="se-btn se-btn--secondary se-btn--small" disabled={ocupado} onClick={() => onDescartar(evidencia)}>
            Descartar
          </button>
        </div>
      )}
    </div>
  );
};

HechoLeido.propTypes = {
  evidencia: PropTypes.object.isRequired,
  areas: PropTypes.array,
  primero: PropTypes.bool,
  ocupado: PropTypes.bool,
  onAprobar: PropTypes.func.isRequired,
  onCorregir: PropTypes.func.isRequired,
  onDescartar: PropTypes.func.isRequired,
};
