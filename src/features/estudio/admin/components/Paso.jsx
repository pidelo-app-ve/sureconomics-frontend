import PropTypes from "prop-types";

/**
 * Un paso del estudio: su número, su título, a la derecha su acción (si tiene una) y lo
 * de dentro. Lo demás que llegue (el anclaje de la guía, `data-tour-estudio`) va a la caja.
 */
export const Paso = ({ n, id, titulo, accion, children, className, ...resto }) => (
  <section className={`se-estudio-paso${className ? ` ${className}` : ""}`} aria-labelledby={id} {...resto}>
    <header className="se-estudio-paso__cabeza">
      <h2 id={id} className="se-estudio-paso__titulo">
        <span className="se-estudio-paso__n" aria-hidden="true">
          {n}
        </span>
        {titulo}
      </h2>
      {accion}
    </header>
    {children}
  </section>
);

Paso.propTypes = {
  n: PropTypes.number.isRequired,
  id: PropTypes.string.isRequired,
  titulo: PropTypes.string.isRequired,
  accion: PropTypes.node,
  children: PropTypes.node,
  className: PropTypes.string,
};

Paso.defaultProps = { accion: null, children: null, className: "" };

/** Un control segmentado: botones de una sola elección, como pestañas. */
export const Segmentado = ({ etiqueta, opciones, valor, onCambiar, pequeno }) => (
  <div className={`se-estudio-segmentado${pequeno ? " se-estudio-segmentado--pequeno" : ""}`} role="tablist" aria-label={etiqueta}>
    {opciones.map(([clave, nombre, desactivada]) => (
      <button
        key={clave}
        type="button"
        role="tab"
        aria-selected={valor === clave}
        className={`se-estudio-segmentado__opcion${valor === clave ? " is-on" : ""}`}
        disabled={Boolean(desactivada)}
        onClick={() => onCambiar(clave)}
      >
        {nombre}
      </button>
    ))}
  </div>
);

Segmentado.propTypes = {
  etiqueta: PropTypes.string.isRequired,
  opciones: PropTypes.arrayOf(PropTypes.array).isRequired,
  valor: PropTypes.string,
  onCambiar: PropTypes.func.isRequired,
  pequeno: PropTypes.bool,
};

Segmentado.defaultProps = { valor: null, pequeno: false };
