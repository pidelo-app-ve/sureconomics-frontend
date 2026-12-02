import PropTypes from "prop-types";
import { useDecimales } from "../decimales";
import { claseDeColor, esNumero, numero, tramosDelSemaforo } from "../utils";

const en = (v) => `${Math.min(100, Math.max(0, v))}%`;

/**
 * Dónde cae el número general en la escala de 0 a 100, sobre los tramos del semáforo (con
 * su nombre debajo en la computadora), y dónde caen las dos partes que lo forman: la
 * lectura propia (L) y el ancla de riesgo país (A). Con la comparación, una aguja hueca
 * marca dónde estaba. La aguja se desliza al cambiar de día (no con movimiento reducido).
 *
 * Es un dibujo: los números van escritos al lado y el lector de pantalla los lee allí.
 */
export const Escala = ({ semaforo, general, antes, propia, anclaRiesgo }) => {
  const dec = useDecimales();
  const tramos = tramosDelSemaforo(semaforo);
  return (
    <div className="se-ent-escala" aria-hidden="true">
      <div className="se-ent-escala__pista">
        {tramos.map((t) => (
          <span key={t.color} className={`se-ent-escala__tramo ${claseDeColor(t.color)}`} style={{ left: en(t.desde), width: en(t.hasta - t.desde) }} />
        ))}
        {esNumero(antes) ? <span className="se-ent-escala__aguja se-ent-escala__aguja--antes" style={{ left: en(antes) }} /> : null}
        {esNumero(general) ? <span className="se-ent-escala__aguja" style={{ left: en(general) }} /> : null}
      </div>
      <div className="se-ent-escala__nombres">
        {tramos.map((t) => (
          <span key={t.color} style={{ left: en(t.desde), width: en(t.hasta - t.desde) }}>
            {t.banda}
          </span>
        ))}
      </div>
      <div className="se-ent-escala__partes">
        {esNumero(propia) ? (
          <span className="se-ent-escala__parte" style={{ left: en(propia) }}>
            <b>L</b> {numero(propia, dec)}
          </span>
        ) : null}
        {esNumero(anclaRiesgo) ? (
          <span className="se-ent-escala__parte se-ent-escala__parte--abajo" style={{ left: en(anclaRiesgo) }}>
            <b>A</b> {numero(anclaRiesgo, dec)}
          </span>
        ) : null}
        <span className="se-ent-escala__fin">0</span>
        <span className="se-ent-escala__fin se-ent-escala__fin--alto">100</span>
      </div>
    </div>
  );
};

Escala.propTypes = {
  semaforo: PropTypes.array,
  general: PropTypes.number,
  antes: PropTypes.number,
  propia: PropTypes.number,
  anclaRiesgo: PropTypes.number,
};

Escala.defaultProps = { semaforo: null, general: null, antes: null, propia: null, anclaRiesgo: null };
