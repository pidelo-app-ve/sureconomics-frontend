import PropTypes from "prop-types";
import { useIdioma } from "../../../i18n/ProveedorIdioma";
import { ROTULOS, cifra, nombreDeBanda, tramosDeBandas } from "../frases";
import "./regla.css";

const DECENAS = [0, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100];

/**
 * El termómetro, acostado: una regla graduada de 0 a 100 con la columna llena hasta el
 * valor y el número encima de la punta. Debajo, las bandas en su sitio.
 */
export const Regla = ({ valor, banda, semaforo }) => {
  const { lang } = useIdioma();
  return (
    <div
      className="se-regla"
      style={{ "--valor": valor }}
      role="img"
      aria-label={ROTULOS[lang].regla(cifra(valor, lang), nombreDeBanda(banda, lang))}
    >
      <p className="se-regla__numero">{cifra(valor, lang)}</p>
      <div className="se-regla__tubo">
        <span className="se-regla__columna" />
      </div>
      <div className="se-regla__graduacion" />
      <div className="se-regla__decenas">
        {DECENAS.map((n) => (
          <span key={n} style={{ left: `${n}%` }}>{n}</span>
        ))}
      </div>
      <div className="se-regla__bandas">
        {tramosDeBandas(semaforo).map((b) => (
          <span key={b.banda} className={b.banda === banda ? "se-regla__banda--hoy" : undefined} style={{ width: `${b.hasta - b.desde}%` }}>
            {nombreDeBanda(b.banda, lang)}
          </span>
        ))}
      </div>
    </div>
  );
};

Regla.propTypes = {
  valor: PropTypes.number.isRequired,
  banda: PropTypes.string.isRequired,
  semaforo: PropTypes.arrayOf(PropTypes.shape({ banda: PropTypes.string, desde: PropTypes.number, hasta: PropTypes.number })).isRequired,
};

/** La misma escala en una línea, para las filas: una raya de 0 a 100 llena hasta el valor. */
export const ReglaChica = ({ valor }) => (
  <span className="se-regla-chica" style={{ "--valor": valor }} aria-hidden="true">
    <span />
  </span>
);

ReglaChica.propTypes = { valor: PropTypes.number.isRequired };
