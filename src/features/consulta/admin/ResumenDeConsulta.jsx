import PropTypes from "prop-types";
import { ancla } from "../../../lib/guias/guiaConsultas";

/**
 * El resumen por pregunta de una consulta: cuántos eligieron cada opción y qué parte es
 * del total que respondió esa pregunta, con una barra para leerlo de un vistazo.
 */
export const ResumenDeConsulta = ({ resumen }) => {
  if (!resumen) return null;
  if (!resumen.completas) {
    return (
      <section className="se-admin-card" {...ancla("resumen")}>
        <h2 className="se-admin-card__title">Resumen por pregunta</h2>
        <p className="se-admin-meta-hint">Todavía no hay respuestas completas con estos filtros.</p>
      </section>
    );
  }
  return (
    <section className="se-admin-card" {...ancla("resumen")}>
      <h2 className="se-admin-card__title">Resumen por pregunta</h2>
      <p className="se-admin-meta-hint">
        {resumen.completas} respuestas completas de {resumen.respuestas} con estos filtros.
      </p>
      <div className="cpa-resumen">
        {resumen.preguntas.map((p) => (
          <div key={p.clave} className="cpa-pregunta">
            <p className="cpa-pregunta__texto">
              <strong>{p.pregunta.toUpperCase()}</strong> · {p.texto}{" "}
              <span className="se-admin-meta-hint">({p.respondieron} respondieron)</span>
            </p>
            <ul className="cpa-opciones">
              {p.opciones.map((o) => {
                const parte = p.respondieron ? Math.round((o.cuenta / p.respondieron) * 100) : 0;
                return (
                  <li key={o.opcion} className="cpa-opcion">
                    <span className="cpa-opcion__texto">{o.opcion}</span>
                    <span className="cpa-opcion__barra" aria-hidden="true">
                      <span style={{ width: `${parte}%` }} />
                    </span>
                    <span className="cpa-opcion__cifra">
                      {o.cuenta} · {parte} %
                    </span>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </div>
    </section>
  );
};
ResumenDeConsulta.propTypes = {
  resumen: PropTypes.shape({ respuestas: PropTypes.number, completas: PropTypes.number, preguntas: PropTypes.array }),
};
