import PropTypes from "prop-types";
import { RELACIONES, RELACIONES_EXPLICA, etiqueta, puntosDeTipo } from "../utils";

/*
 * Las piezas pequeñas de un asunto que se repiten en el área, la curva y la ficha: su
 * nombre como botón, el tipo de hecho y cada paso de su historia con su explicación.
 */

/** El nombre de un asunto como botón: abre su ficha. */
export const BotonDeAsunto = ({ asunto, onAbrir, children }) => (
  <button type="button" className="se-ent-enlace" onClick={() => onAbrir(asunto.slug)}>
    {children ?? asunto.nombre}
  </button>
);

BotonDeAsunto.propTypes = {
  asunto: PropTypes.shape({ slug: PropTypes.string.isRequired, nombre: PropTypes.string }).isRequired,
  onAbrir: PropTypes.func.isRequired,
  children: PropTypes.node,
};
BotonDeAsunto.defaultProps = { children: null };

/**
 * Un tipo de hecho para leer: su nombre y sus puntos, con el código en pequeño detrás
 * («Reestructuración de deuda (+7) E06»). Sin nombre (el catálogo no llegó), el código solo.
 */
export const TipoDeHecho = ({ codigo, nombre, puntos }) => {
  const p = puntosDeTipo(puntos);
  return (
    <span className="se-ent-tipo">
      {nombre ?? ""}
      {p ? ` (${p})` : ""}
      {codigo ? (
        <>
          {nombre || p ? " " : ""}
          <span className="se-ent-codigo">{codigo}</span>
        </>
      ) : null}
    </span>
  );
};

TipoDeHecho.propTypes = { codigo: PropTypes.string, nombre: PropTypes.string, puntos: PropTypes.number };
TipoDeHecho.defaultProps = { codigo: null, nombre: null, puntos: null };

/** Un paso de una historia («Continúa») con lo que quiere decir al pasar el ratón. */
export const Relacion = ({ relacion }) => (
  <abbr className="se-ent-relacion" title={RELACIONES_EXPLICA[relacion] ?? undefined}>
    {etiqueta(RELACIONES, relacion)}
  </abbr>
);

Relacion.propTypes = { relacion: PropTypes.string };
Relacion.defaultProps = { relacion: null };

/** La leyenda de los pasos que salen en una lista: «Abre: empieza la historia · …». */
export const LeyendaDeRelaciones = ({ relaciones }) => {
  const vistas = [...new Set(relaciones)].filter((r) => RELACIONES_EXPLICA[r]);
  if (!vistas.length) return null;
  return (
    <p className="se-ent-nota">
      {vistas.map((r, k) => (
        <span key={r}>
          {k ? " · " : ""}
          <strong>{etiqueta(RELACIONES, r)}</strong>: {RELACIONES_EXPLICA[r]}
        </span>
      ))}
    </p>
  );
};

LeyendaDeRelaciones.propTypes = { relaciones: PropTypes.arrayOf(PropTypes.string).isRequired };
