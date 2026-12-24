import PropTypes from "prop-types";
import { useIdioma } from "../../../i18n/ProveedorIdioma";
import { nivelDe } from "../basico";
import { ROTULOS, bandaDe, cifra, nombreDeBanda, tramosDeBandas } from "../frases";
import "../niveles.css";
import "./regla.css";

const DECENAS = [0, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100];

/** A menos de esto del número de hoy, la marca de hace un año quedaría debajo de él. */
const CERCA = 10;

/**
 * El termómetro, acostado: una regla graduada de 0 a 100 con la columna llena hasta el
 * valor, del color de su nivel, y el número encima de la punta. Debajo, los niveles en su sitio. Con `antes`, la
 * marca de hace un año, y la columna sube (o baja) desde ella al llegar.
 */
export const Regla = ({ valor, banda, semaforo, antes }) => {
  const { lang } = useIdioma();
  const conMarca = antes !== null && Math.abs(valor - antes) >= CERCA;
  return (
    <div
      className={`se-regla${antes === null ? "" : " se-regla--llega"}`}
      data-nivel={nivelDe(banda)}
      style={{ "--valor": valor, "--antes": antes ?? 0, "--nivel-antes": antes === null ? undefined : `var(--nivel-${nivelDe(bandaDe(antes, semaforo))})` }}
      role="img"
      aria-label={ROTULOS[lang].regla(cifra(valor, lang), nombreDeBanda(banda, lang))}
    >
      <p className="se-regla__numero">{cifra(valor, lang)}</p>
      {conMarca ? (
        <p className={`se-regla__antes se-regla__antes--${antes < valor ? "izquierda" : "derecha"}`}>
          {ROTULOS[lang].haceUnAnio} <strong>{cifra(antes, lang)}</strong>
        </p>
      ) : null}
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
          <span key={b.banda} data-nivel={nivelDe(b.banda)} className={b.banda === banda ? "se-regla__banda--hoy" : undefined} style={{ width: `${b.hasta - b.desde}%` }}>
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
  antes: PropTypes.number,
};
Regla.defaultProps = { antes: null };

/** La misma escala en una línea, para las filas: llena hasta el valor, del color de su nivel, y
 *  con un corte donde empieza cada uno. */
export const ReglaChica = ({ valor, banda, semaforo }) => (
  <span className="se-regla-chica" data-nivel={nivelDe(banda)} style={{ "--valor": valor }} aria-hidden="true">
    <span className="se-regla-chica__columna" />
    {semaforo.slice(1).map((b) => <span key={b.desde} className="se-regla-chica__corte" style={{ left: `${b.desde}%` }} />)}
  </span>
);

ReglaChica.propTypes = {
  valor: PropTypes.number.isRequired,
  banda: PropTypes.string.isRequired,
  semaforo: PropTypes.arrayOf(PropTypes.shape({ desde: PropTypes.number })).isRequired,
};
