import PropTypes from "prop-types";
import { ancla } from "../../../../lib/guias/guiaEntorno";
import { diferencia, dominioComun, miniCurva } from "../comparar";
import { useDecimales } from "../decimales";
import { CONFIANZAS, claseDeColor, etiqueta, peso } from "../utils";
import { Cifra, Diferencia } from "./Cifra";
import { Banda, Incertidumbre, METODO, Tendencia } from "./Protagonistas";

export const ID_DETALLE_DE_AREA = "se-ent-detalle-area";

/**
 * La curva de un área en todo el periodo, pequeña: el trazo con el eje común a las seis
 * (así se ve cuál se mueve más), el día elegido como un punto y el comparado como un aro.
 */
const MiniCurva = ({ valores, dominio, i, j, color, guia }) => {
  if (!valores?.length) return <span className="se-ent-mini" aria-hidden="true" {...ancla(guia && "minicurvas")} />;
  const c = miniCurva(valores, dominio);
  const punto = i >= 0 ? c.en(i) : null;
  const otro = j >= 0 ? c.en(j) : null;
  return (
    <span className={`se-ent-mini ${claseDeColor(color)}`} aria-hidden="true" {...ancla(guia && "minicurvas")}>
      <svg viewBox={`0 0 ${c.ancho} ${c.alto}`} preserveAspectRatio="none">
        <path d={c.d} />
      </svg>
      {otro ? <span className="se-ent-mini__otro" style={{ left: `${otro.x}%`, top: `${otro.y}%` }} /> : null}
      {punto ? <span className="se-ent-mini__punto" style={{ left: `${punto.x}%`, top: `${punto.y}%` }} /> : null}
    </span>
  );
};

MiniCurva.propTypes = { valores: PropTypes.array, dominio: PropTypes.object.isRequired, i: PropTypes.number, j: PropTypes.number, color: PropTypes.string, guia: PropTypes.bool };
MiniCurva.defaultProps = { valores: null, i: -1, j: -1, color: null, guia: false };

/** Una tarjeta de área: es un botón que despliega el área debajo de la fila. */
const TarjetaDeArea = ({ area, antes, curva, abierta, onAlternar, metodo, pendiente, comparada, primera }) => {
  const dec = useDecimales();
  return (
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
        <span className="se-ent-area__cifra">
          <Cifra valor={area.valor} className="se-ent-area__valor" />
          <Diferencia dif={diferencia(area.valor, antes?.valor, { dec })} fecha={comparada} />
        </span>
        <Banda banda={area.banda} color={area.color} />
        <MiniCurva {...curva} color={area.color} guia={primera} />
        <Tendencia tendencia={area.tendencia} metodo={metodo} corta />
        <span className={pendiente ? "se-ent-area__resto is-pendiente" : "se-ent-area__resto"}>
          <Incertidumbre valor={area.incertidumbre} metodo={metodo} corta />
          {area.confianza ? <span className="se-ent-dato">Confianza {etiqueta(CONFIANZAS, area.confianza).toLowerCase()}</span> : null}
        </span>
        <span className="se-ent-area__abrir" aria-hidden="true">
          {abierta ? "Cerrar" : "Ver por dentro"}
        </span>
      </button>
    </li>
  );
};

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
  antes: PropTypes.object,
  curva: PropTypes.object.isRequired,
  abierta: PropTypes.bool.isRequired,
  onAlternar: PropTypes.func.isRequired,
  metodo: METODO,
  pendiente: PropTypes.bool,
  comparada: PropTypes.string,
  primera: PropTypes.bool,
};
TarjetaDeArea.defaultProps = { antes: null, metodo: null, pendiente: false, comparada: null, primera: false };

/**
 * Las seis áreas en fila (3 × 2 en pantallas medianas, 2 × 3 en el teléfono), cada una
 * con su mini curva de todo el periodo. Al tocar una se despliega debajo (`children`, el
 * detalle); al tocarla otra vez, se cierra.
 */
export const Areas = ({ dia, antes, series, abierta, onAlternar, metodo, comparada, children }) => {
  const dominio = dominioComun(Object.values(series?.areas ?? {}));
  const i = series?.indice.get(dia.fecha) ?? -1;
  const j = comparada ? series?.indice.get(comparada) ?? -1 : -1;
  const previas = new Map((antes?.areas ?? []).map((a) => [a.id, a]));
  return (
    <section className="se-ent-bloque" aria-labelledby="se-ent-areas-t">
      <div className="se-ent-bloque__cabeza">
        <h2 className="se-ent-bloque__titulo" id="se-ent-areas-t">
          Las seis áreas
        </h2>
        <p className="se-ent-dato">La lectura propia es su promedio, cada una con su peso. Las curvas comparten escala.</p>
      </div>
      <ul className="se-ent-areas" {...ancla("areas")}>
        {(dia.areas ?? []).map((a, k) => (
          <TarjetaDeArea
            key={a.id}
            area={a}
            antes={previas.get(a.id)}
            curva={{ valores: series?.areas[a.id], dominio, i, j }}
            abierta={abierta === a.id}
            onAlternar={onAlternar}
            metodo={metodo}
            pendiente={dia.pendiente}
            comparada={comparada}
            primera={k === 0}
          />
        ))}
      </ul>
      <div id={ID_DETALLE_DE_AREA}>{abierta ? children : null}</div>
    </section>
  );
};

Areas.propTypes = {
  dia: PropTypes.shape({ fecha: PropTypes.string, areas: PropTypes.array, pendiente: PropTypes.bool }).isRequired,
  antes: PropTypes.object,
  series: PropTypes.object,
  abierta: PropTypes.string,
  onAlternar: PropTypes.func.isRequired,
  metodo: METODO,
  comparada: PropTypes.string,
  children: PropTypes.node,
};

Areas.defaultProps = { antes: null, series: null, abierta: null, metodo: null, comparada: null, children: null };
