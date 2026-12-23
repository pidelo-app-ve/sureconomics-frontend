import PropTypes from "prop-types";

/**
 * Los iconos de la consulta, dibujados a mano en un solo trazo redondo de 2 px sobre una
 * caja de 24: el reloj y el candado de la portada, los tres servicios de la pregunta 3, la
 * marca de elegido y las flechas de la barra de abajo. Decorativos: `aria-hidden`.
 */
const TRAZOS = {
  reloj: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 7.5V12l3 2" />
    </>
  ),
  candado: (
    <>
      <rect x="5" y="10.5" width="14" height="9.5" rx="3" />
      <path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5" />
      <path d="M12 14.5v2" />
    </>
  ),
  agua: <path d="M12 3.5c3 4 5.5 7.1 5.5 10a5.5 5.5 0 0 1-11 0c0-2.9 2.5-6 5.5-10Z" />,
  luz: <path d="M13 3 6 13.5h5l-1 7.5 7-10.5h-5L13 3Z" />,
  senal: (
    <>
      <path d="M4 9.5a11.5 11.5 0 0 1 16 0" />
      <path d="M7 12.8a7 7 0 0 1 10 0" />
      <path d="M10 16a2.8 2.8 0 0 1 4 0" />
      <circle cx="12" cy="19" r="0.6" />
    </>
  ),
  ojo: (
    <>
      <path d="M2.5 12s3.5-6 9.5-6 9.5 6 9.5 6-3.5 6-9.5 6-9.5-6-9.5-6Z" />
      <circle cx="12" cy="12" r="2.5" />
    </>
  ),
  marca: <path className="cp-icono__marca" d="m6 12.5 4 4 8-9" />,
  atras: <path d="M14.5 6 8.5 12l6 6" />,
  adelante: <path d="M9.5 6l6 6-6 6" />,
  abajo: <path d="m7 10 5 5 5-5" />,
};

export const Icono = ({ nombre, className = "" }) => (
  <svg
    className={`cp-icono ${className}`}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
    focusable="false"
  >
    {TRAZOS[nombre]}
  </svg>
);
Icono.propTypes = { nombre: PropTypes.oneOf(Object.keys(TRAZOS)).isRequired, className: PropTypes.string };

/** El icono de cada fila de la pregunta 3 (la fila de atención no lleva). */
export const ICONO_DE_FILA = { p3b_agua: "agua", p3b_electricidad: "luz", p3b_internet: "senal", p3b_atencion: "ojo" };
