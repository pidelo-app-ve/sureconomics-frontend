import PropTypes from "prop-types";

/*
 * Los iconos de la página, dibujados aquí con un mismo trazo (1,7 en una caja de 16) para
 * no depender de flechas de texto, que cada fuente pinta a su manera. Todos decorativos:
 * el botón o el texto de al lado dicen lo que son.
 */

const Icono = ({ children, tam }) => (
  <svg className="se-ent-icono" viewBox="0 0 16 16" width={tam} height={tam} aria-hidden="true" focusable="false">
    {children}
  </svg>
);

Icono.propTypes = { children: PropTypes.node.isRequired, tam: PropTypes.number };
Icono.defaultProps = { tam: 16 };

const trazo = { fill: "none", stroke: "currentColor", strokeWidth: 1.7, strokeLinecap: "round", strokeLinejoin: "round" };

export const IconoReproducir = (p) => (
  <Icono {...p}>
    <path d="M5 3.2v9.6L12.6 8z" fill="currentColor" />
  </Icono>
);

export const IconoPausa = (p) => (
  <Icono {...p}>
    <path d="M5.2 3.5v9M10.8 3.5v9" {...trazo} strokeWidth="2.2" />
  </Icono>
);

export const IconoAnterior = (p) => (
  <Icono {...p}>
    <path d="M10 3.5L5.5 8l4.5 4.5" {...trazo} />
  </Icono>
);

export const IconoSiguiente = (p) => (
  <Icono {...p}>
    <path d="M6 3.5L10.5 8 6 12.5" {...trazo} />
  </Icono>
);

export const IconoCopiar = (p) => (
  <Icono {...p}>
    <rect x="5.5" y="5.5" width="7.5" height="7.5" rx="1.2" {...trazo} />
    <path d="M3 10.5V4.2C3 3.5 3.5 3 4.2 3h6.3" {...trazo} />
  </Icono>
);

/** La dirección de un cambio: sube, baja o se queda («estable», una raya). */
export const IconoDireccion = ({ direccion, tam }) => (
  <Icono tam={tam}>
    {direccion === "sube" ? <path d="M8 12.5v-9M4.2 7.3L8 3.5l3.8 3.8" {...trazo} /> : null}
    {direccion === "baja" ? <path d="M8 3.5v9M4.2 8.7L8 12.5l3.8-3.8" {...trazo} /> : null}
    {direccion !== "sube" && direccion !== "baja" ? <path d="M3.5 8h9M9.3 4.8L12.5 8l-3.2 3.2" {...trazo} /> : null}
  </Icono>
);

IconoDireccion.propTypes = { direccion: PropTypes.string, tam: PropTypes.number };
IconoDireccion.defaultProps = { direccion: "estable", tam: 14 };
