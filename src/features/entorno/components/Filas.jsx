import PropTypes from "prop-types";
import { Enlace } from "../../../components/Enlace";
import { useIdioma } from "../../../i18n/ProveedorIdioma";
import { nivelDe } from "../basico";
import { AREAS, ROTULOS, bandaDe, cifra, cierresPorAnio, conSigno, cuentaDelTotal, fechaDe, nombreDeArea, nombreDeBanda, rutaDeArea } from "../frases";
import { ReglaChica } from "./Regla";

/** Un cambio, con su signo y su color; «0,0» va en gris. */
export const Cambio = ({ n }) => {
  const { lang } = useIdioma();
  if (typeof n !== "number") return null;
  const texto = conSigno(n, lang);
  const sentido = texto.startsWith("+") ? "sube" : texto.startsWith("−") ? "baja" : "igual";
  return <span className={`se-termo__cambio se-termo__cambio--${sentido}`}>{texto}</span>;
};
Cambio.propTypes = { n: PropTypes.number };
Cambio.defaultProps = { n: null };

/**
 * Las seis áreas, una por fila: su nombre (que lleva a su página), la regla, el valor y lo
 * que cambió en un año. Debajo, la cuenta: las áreas juntas, el riesgo país y el total. Sin
 * ella no se entiende que seis áreas por encima de 44 den un número más bajo que su media.
 */
export const FilasDeAreas = ({ resumen }) => {
  const { lang } = useIdioma();
  const { areas, semaforo, comparacion } = resumen;
  const hace = comparacion?.anio?.areas;
  return (
    <>
      <ul className="se-termo__filas">
        {areas.map((a) => {
          const cambio = hace ? a.valor - hace[a.id] : a.tendencia?.cambio_7d;
          return (
            <li key={a.id}>
              <Enlace to={rutaDeArea(a.id)} className="se-termo__fila">
                <span className="se-termo__fila-nombre">{nombreDeArea(a.id, lang)}</span>
                <ReglaChica valor={a.valor} banda={a.banda} semaforo={semaforo} />
                <span className="se-termo__fila-valor">{cifra(a.valor, lang)}</span>
                <span className="se-termo__fila-banda">{nombreDeBanda(a.banda, lang)}</span>
                <span className="se-termo__fila-cambio">
                  <Cambio n={cambio} /> <span>{hace ? ROTULOS[lang].enUnAnio : ROTULOS[lang].enUnaSemana}</span>
                </span>
              </Enlace>
            </li>
          );
        })}
      </ul>
      <ul className="se-termo__filas se-termo__cuenta">
        {cuentaDelTotal(resumen, lang).map((f) => (
          <li key={f.clave} className={`se-termo__fila se-termo__fila--${f.clave}`}>
            <span className="se-termo__fila-nombre">{f.nombre}<small>{f.nota}</small></span>
            <ReglaChica valor={f.valor} banda={f.banda} semaforo={semaforo} />
            <span className="se-termo__fila-valor">{cifra(f.valor, lang)}</span>
            <span className="se-termo__fila-banda">{nombreDeBanda(f.banda, lang)}</span>
          </li>
        ))}
      </ul>
    </>
  );
};
FilasDeAreas.propTypes = { resumen: PropTypes.object.isRequired };

/** Las otras áreas, para pasar de una a otra sin volver arriba. */
export const OtrasAreas = ({ actual }) => {
  const { lang } = useIdioma();
  return (
    <nav className="se-termo__otras" aria-label={ROTULOS[lang].otrasAreas}>
      <h2>{ROTULOS[lang].otrasAreas}</h2>
      <ul>
        {AREAS.filter((a) => a.id !== actual).map((a) => (
          <li key={a.id}><Enlace to={rutaDeArea(a.id)}>{a[lang]}</Enlace></li>
        ))}
      </ul>
    </nav>
  );
};
OtrasAreas.propTypes = { actual: PropTypes.string.isRequired };

/** Los hitos que se ven en la curva, con su mismo número, y qué marcaba antes y después de
 *  cada uno. `hitos`: los de `hitosEnSerie`. */
export const ListaDeHitos = ({ hitos }) => {
  const { lang } = useIdioma();
  return (
    <ol className="se-termo__hitos">
      {hitos.map((h) => (
        <li key={h.n} value={h.n}>
          <span className="se-termo__hito-n" aria-hidden="true">{h.n}</span>
          <span className="se-termo__hito-nombre">{h.nombre}</span>
          <span className="se-termo__hito-dato">
            <time dateTime={h.fecha}>{fechaDe(h.fecha, lang, "corta")}</time>
            {h.antes !== null && h.despues !== null ? <>, {ROTULOS[lang].antesYDespues(cifra(h.antes, lang), cifra(h.despues, lang))}</> : null}
          </span>
        </li>
      ))}
    </ol>
  );
};
ListaDeHitos.propTypes = { hitos: PropTypes.arrayOf(PropTypes.object).isRequired };

/** Cómo cerró cada año; `columnas`: `[[clave, título]]` de la serie. Con `semaforo`, el valor
 *  lleva al lado el color de su nivel. */
export const CierresDeAnio = ({ serie, columnas, semaforo }) => {
  const { lang } = useIdioma();
  const r = ROTULOS[lang];
  return (
    <table className="se-termo__cierres">
      <caption>{r.cierres}</caption>
      <thead>
        <tr>
          <th scope="col">{r.anio}</th>
          {columnas.map(([clave, nombre]) => <th key={clave} scope="col">{nombre}</th>)}
        </tr>
      </thead>
      <tbody>
        {cierresPorAnio(serie).map((p, k) => (
          <tr key={p.anio}>
            <th scope="row">{p.anio}{k === 0 ? ` (${r.hoy})` : ""}</th>
            {columnas.map(([clave]) => (
              <td key={clave}>
                {semaforo && clave === "valor" ? <span className="se-termo__muestra" data-nivel={nivelDe(bandaDe(p.valor, semaforo))} aria-hidden="true" /> : null}
                {cifra(p[clave], lang)}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
};
CierresDeAnio.propTypes = {
  serie: PropTypes.arrayOf(PropTypes.object).isRequired,
  columnas: PropTypes.arrayOf(PropTypes.arrayOf(PropTypes.string)).isRequired,
  semaforo: PropTypes.array,
};
CierresDeAnio.defaultProps = { semaforo: null };
