import PropTypes from "prop-types";
import { useIdioma } from "../../i18n/ProveedorIdioma";

/**
 * «Cargar más»: añade la tanda siguiente debajo, sin salir de donde se está. Lo usan las
 * secciones de la portada y los listados. Dice cuántas hay a la vista de cuántas, con
 * una regla que se llena. El botón no promete un número: dice lo que hace. Sin nada
 * más que cargar, no se pinta.
 *
 * La cuenta es una región viva: quien usa lector de pantalla oye que llegaron más.
 *
 * Con `href` (la dirección de la tanda siguiente), es un enlace que se ve y se usa igual: un
 * clic carga debajo, y quien no pulsa botones, como Google, tiene por dónde seguir. Abrirlo
 * en otra pestaña también funciona.
 */
export const CargarMas = ({ mostradas, total, onCargar, unidad = "", href = null }) => {
  const { t } = useIdioma();
  if (mostradas >= total) return null;
  const alPulsar = (e) => {
    if (e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    onCargar();
  };
  return (
    <div className="se-cargar-mas">
      <p className="se-cargar-mas__cuenta" aria-live="polite">
        {t("comun.cargarMas.cuenta", {
          mostradas: <strong key="m">{mostradas}</strong>,
          total: <strong key="t">{total}</strong>,
          unidad,
        })}
      </p>
      <span className="se-cargar-mas__regla" aria-hidden="true">
        <span style={{ transform: `scaleX(${mostradas / total})` }} />
      </span>
      {href ? (
        <a href={href} className="se-cargar-mas__boton" onClick={alPulsar}>
          {t("comun.cargarMas.boton")}
        </a>
      ) : (
        <button type="button" className="se-cargar-mas__boton" onClick={onCargar}>
          {t("comun.cargarMas.boton")}
        </button>
      )}
    </div>
  );
};

CargarMas.propTypes = {
  mostradas: PropTypes.number.isRequired,
  total: PropTypes.number.isRequired,
  onCargar: PropTypes.func.isRequired,
  /** Qué se cuenta, en minúscula y plural: «artículos», «noticias». */
  unidad: PropTypes.string,
  /** La dirección de la tanda siguiente, si la tiene. */
  href: PropTypes.string,
};

export default CargarMas;
