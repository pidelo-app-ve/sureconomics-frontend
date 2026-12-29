import PropTypes from "prop-types";
import { useIdioma } from "../../../i18n/ProveedorIdioma";
import { PieceByline } from "../../../ui/PieceByline";

/**
 * La firma de la pieza y, si la escribió la IA, la línea que lo dice: «Elaborado con
 * asistencia de IA y revisado por Redacción SurEconomics» (playbook 2027, láminas 17 y
 * 26). El servidor dice qué escribió la IA (`con_ia`) y no deja publicarla sin que una
 * persona la lea (`app/domains/revision`), así que «revisado» siempre es verdad. La misma
 * línea sale en el HTML del servidor (`api/pieza.js`), para Google.
 */
export const FirmaDeLaPieza = ({ pieza, minutos }) => {
  const { t } = useIdioma();
  return (
    <div className="se-piece__firma">
      <PieceByline
        autor={pieza.autor}
        autorFoto={pieza.autorFoto}
        autorFotoAncho={pieza.autorFotoAncho}
        fecha={pieza.fecha}
        fechaIso={pieza.fechaIso}
        minutos={minutos}
        unidad={pieza.unidad}
        esEditorial={pieza.formatoApi === "editorial"}
        deLector={pieza.deLector}
      />
      {pieza.conIa ? <p className="se-piece__ia">{t("piezas.pieza.conIa")}</p> : null}
    </div>
  );
};
FirmaDeLaPieza.propTypes = {
  pieza: PropTypes.shape({
    autor: PropTypes.string,
    autorFoto: PropTypes.string,
    autorFotoAncho: PropTypes.number,
    fecha: PropTypes.string,
    fechaIso: PropTypes.string,
    unidad: PropTypes.string,
    formatoApi: PropTypes.string,
    conIa: PropTypes.bool,
    deLector: PropTypes.bool,
  }).isRequired,
  minutos: PropTypes.number,
};
