import PropTypes from "prop-types";
import { BotonGuia, RecorridoVista } from "../../../components/recorrido/RecorridoVista";
import { useIdioma } from "../../../i18n/ProveedorIdioma";
import { recorridoTermometroTasa } from "../../../lib/guias/guiaTermometro";
import { CurvaPublica } from "../components/CurvaPublica";
import { CierresDeAnio } from "../components/Filas";
import { Marco } from "../components/Marco";
import { ROTULOS, cifra, conSigno, cuentaDeTasa, fraseDeTasa, titularDeTasa } from "../frases";

const { ancla } = recorridoTermometroTasa;

/** De qué color va cada barra: las lecturas, el total, y los ajustes según suban o bajen la tasa. */
const claseDeBarra = ({ clave, aporte }) => {
  if (aporte === null) return " se-termo__suma-barra--nada";
  if (clave !== "entorno" && clave !== "moneda") return "";
  return aporte < 0 ? " se-termo__suma-barra--resta" : " se-termo__suma-barra--sube";
};

/** La tasa sumada a la vista: cada barra empieza donde acaba la anterior. */
const CuentaDeTasa = ({ d }) => {
  const { lang } = useIdioma();
  const filas = cuentaDeTasa(d, lang);
  const tope = Math.max(...filas.map((f) => f.hasta));
  return (
    <ul className="se-termo__filas se-termo__suma">
      {filas.map((f) => (
        <li key={f.clave} className={`se-termo__fila se-termo__fila--suma${f.clave === "total" ? " se-termo__fila--total" : ""}`}>
          <span className="se-termo__fila-nombre">{f.nombre}{f.que ? <small>{f.que}</small> : null}</span>
          <span
            className={`se-termo__suma-barra${claseDeBarra(f)}`}
            style={{ "--desde": f.desde / tope, "--hasta": f.hasta / tope }}
            aria-hidden="true"
          />
          <span className="se-termo__suma-dato">{f.dato}</span>
          <span className="se-termo__fila-valor">{f.aporte === null ? "" : f.clave === "total" ? cifra(f.aporte, lang) : conSigno(f.aporte, lang)}</span>
        </li>
      ))}
    </ul>
  );
};
CuentaDeTasa.propTypes = { d: PropTypes.object.isRequired };

/** `/termometro/tasa-de-riesgo`: la tasa de hoy, de qué lecturas sale y su curva. */
export const TasaDeRiesgo = () => {
  const { lang } = useIdioma();
  const r = ROTULOS[lang];
  return (
    <>
      <Marco
        pagina="tasa"
        titulo={r.tasa}
        entrada={r.tasaEntrada}
        guia={<BotonGuia recorrido={recorridoTermometroTasa} className="se-btn se-btn--secondary se-boton-guia" />}
      >
        {(d) => (
          <>
            <div className="se-termo__cifra" {...ancla("cifra")}>
              <p className="se-termo__numero">{cifra(d.tasa, lang)} <span>{r.puntos}</span></p>
              <div>
                <h2 className="se-termo__noticia">{titularDeTasa(d, lang)}</h2>
                <p className="se-termo__bajada">{fraseDeTasa(d, lang)}</p>
                <p className="se-termo__nota">{r.rango(cifra(d.rango[0], lang), cifra(d.rango[1], lang))}</p>
              </div>
            </div>
            <section className="se-termo__bloque" {...ancla("historia")}>
              <h2>{r.historia}</h2>
              <div className="se-termo__dos se-termo__dos--ancha">
                <CurvaPublica serie={d.serie} etiqueta={r.tasa} unidad={r.puntos} />
                <CierresDeAnio serie={d.serie} columnas={[["valor", r.tasa]]} />
              </div>
            </section>
            <section className="se-termo__bloque" {...ancla("lecturas")}>
              <h2>{r.lecturas}</h2>
              <p className="se-termo__texto">{r.lecturasTexto}</p>
              <CuentaDeTasa d={d} />
            </section>
          </>
        )}
      </Marco>
      <RecorridoVista recorrido={recorridoTermometroTasa} />
    </>
  );
};

export default TasaDeRiesgo;
