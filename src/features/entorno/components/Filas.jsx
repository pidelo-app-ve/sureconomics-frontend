import PropTypes from "prop-types";
import { Enlace } from "../../../components/Enlace";
import { useIdioma } from "../../../i18n/ProveedorIdioma";
import { ROTULOS, cifra, cierresPorAnio, conSigno, fechaDe, nombreDeArea, nombreDeBanda, rutaDeArea } from "../frases";
import { ReglaChica } from "./Regla";

/** El cambio de la semana, con su signo y su color; «0,0» va en gris. */
const Cambio = ({ n }) => {
  const { lang } = useIdioma();
  if (typeof n !== "number") return null;
  const texto = conSigno(n, lang);
  const sentido = texto.startsWith("+") ? "sube" : texto.startsWith("−") ? "baja" : "igual";
  return <span className={`se-termo__cambio se-termo__cambio--${sentido}`}>{texto}</span>;
};
Cambio.propTypes = { n: PropTypes.number };
Cambio.defaultProps = { n: null };

/** Las seis áreas, una por fila: su nombre (que lleva a su página), la regla, el valor y el cambio. */
export const FilasDeAreas = ({ areas }) => {
  const { lang } = useIdioma();
  return (
    <ul className="se-termo__filas">
      {areas.map((a) => (
        <li key={a.id}>
          <Enlace to={rutaDeArea(a.id)} className="se-termo__fila">
            <span className="se-termo__fila-nombre">{nombreDeArea(a.id, lang)}</span>
            <ReglaChica valor={a.valor} />
            <span className="se-termo__fila-valor">{cifra(a.valor, lang)}</span>
            <span className="se-termo__fila-banda">{nombreDeBanda(a.banda, lang)}</span>
            <span className="se-termo__fila-cambio">
              <Cambio n={a.tendencia?.cambio_7d} /> <span>{ROTULOS[lang].enUnaSemana}</span>
            </span>
          </Enlace>
        </li>
      ))}
    </ul>
  );
};
FilasDeAreas.propTypes = { areas: PropTypes.arrayOf(PropTypes.object).isRequired };

/** Los hitos de la curva, con su mismo número. */
export const ListaDeHitos = ({ hitos }) => {
  const { lang } = useIdioma();
  const r = ROTULOS[lang];
  return (
    <ol className="se-termo__hitos">
      {hitos.map((h) => (
        <li key={`${h.fecha}${h.nombre}`}>
          <span className="se-termo__hito-nombre">{h.nombre}</span>
          <span className="se-termo__hito-dato">
            <time dateTime={h.fecha}>{fechaDe(h.fecha, lang, "corta")}</time> · {h.sube ? r.sube : r.baja}
          </span>
        </li>
      ))}
    </ol>
  );
};
ListaDeHitos.propTypes = { hitos: PropTypes.arrayOf(PropTypes.object).isRequired };

/** Cómo cerró cada año; `columnas`: `[[clave, título]]` de la serie. */
export const CierresDeAnio = ({ serie, columnas }) => {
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
            {columnas.map(([clave]) => <td key={clave}>{cifra(p[clave], lang)}</td>)}
          </tr>
        ))}
      </tbody>
    </table>
  );
};
CierresDeAnio.propTypes = {
  serie: PropTypes.arrayOf(PropTypes.object).isRequired,
  columnas: PropTypes.arrayOf(PropTypes.arrayOf(PropTypes.string)).isRequired,
};
