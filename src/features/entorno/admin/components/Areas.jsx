import PropTypes from "prop-types";
import { ancla } from "../../../../lib/guias/guiaEntorno";
import { CONFIANZAS, claseDeColor, etiqueta, numero, peso } from "../utils";
import { Banda, Incertidumbre, METODO, Tendencia } from "./Protagonistas";

export const ID_DETALLE_DE_AREA = "se-ent-detalle-area";

/** Una tarjeta de área: es un botón que despliega el área debajo de la fila. */
const TarjetaDeArea = ({ area, abierta, onAlternar, metodo }) => (
  <li>
    <button
      type="button"
      className={`se-ent-area ${claseDeColor(area.color)}${abierta ? " is-abierta" : ""}`}
      aria-expanded={abierta}
      aria-controls={ID_DETALLE_DE_AREA}
      onClick={() => onAlternar(area.id)}
    >
      <span className="se-ent-area__cabeza">
        <span className="se-ent-area__nombre">{area.nombre}</span>
        <span className="se-ent-area__peso">pesa {peso(area.peso)}</span>
      </span>
      <span className="se-ent-area__valor">{numero(area.valor)}</span>
      <Banda banda={area.banda} color={area.color} />
      <Tendencia tendencia={area.tendencia} metodo={metodo} />
      <Incertidumbre valor={area.incertidumbre} metodo={metodo} corta />
      <span className="se-ent-dato">Confianza {etiqueta(CONFIANZAS, area.confianza).toLowerCase()}</span>
      <span className="se-ent-area__abrir" aria-hidden="true">
        {abierta ? "Cerrar" : "Ver por dentro"}
      </span>
    </button>
  </li>
);

TarjetaDeArea.propTypes = {
  area: PropTypes.shape({
    id: PropTypes.string.isRequired,
    nombre: PropTypes.string.isRequired,
    peso: PropTypes.number,
    valor: PropTypes.number,
    banda: PropTypes.string,
    color: PropTypes.string,
    tendencia: PropTypes.object,
    incertidumbre: PropTypes.number,
    confianza: PropTypes.string,
  }).isRequired,
  abierta: PropTypes.bool.isRequired,
  onAlternar: PropTypes.func.isRequired,
  metodo: METODO,
};

TarjetaDeArea.defaultProps = { metodo: null };

/**
 * Las seis áreas en fila (2 × 3 en el teléfono). Al tocar una se despliega debajo de la
 * fila (`children`, el detalle), en la misma página; al tocarla otra vez, se cierra.
 */
export const Areas = ({ areas, abierta, onAlternar, metodo, children }) => (
  <section className="se-ent-bloque" aria-labelledby="se-ent-areas-t">
    <h2 className="se-ent-bloque__titulo" id="se-ent-areas-t">
      Las seis áreas
    </h2>
    <ul className="se-ent-areas" {...ancla("areas")}>
      {areas.map((a) => (
        <TarjetaDeArea key={a.id} area={a} abierta={abierta === a.id} onAlternar={onAlternar} metodo={metodo} />
      ))}
    </ul>
    <div id={ID_DETALLE_DE_AREA}>{abierta ? children : null}</div>
  </section>
);

Areas.propTypes = {
  areas: PropTypes.arrayOf(PropTypes.object).isRequired,
  abierta: PropTypes.string,
  onAlternar: PropTypes.func.isRequired,
  metodo: METODO,
  children: PropTypes.node,
};

Areas.defaultProps = { abierta: null, metodo: null, children: null };
