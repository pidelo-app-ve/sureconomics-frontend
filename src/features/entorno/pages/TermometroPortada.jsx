import PropTypes from "prop-types";
import { Enlace } from "../../../components/Enlace";
import { BotonGuia, RecorridoVista } from "../../../components/recorrido/RecorridoVista";
import { useIdioma } from "../../../i18n/ProveedorIdioma";
import { recorridoTermometro } from "../../../lib/guias/guiaTermometro";
import { CurvaPublica } from "../components/CurvaPublica";
import { CierresDeAnio, FilasDeAreas, ListaDeHitos } from "../components/Filas";
import { Marco } from "../components/Marco";
import { Regla } from "../components/Regla";
import { ROTULOS, RUTA_TASA, cifra, fraseDeTendencia, fraseDelDia, nombreDeArea, preguntas } from "../frases";

const { ancla } = recorridoTermometro;

/** Hoy: la regla con el número, lo que quiere decir y, al lado, la tasa. */
const Hoy = ({ resumen }) => {
  const { lang } = useIdioma();
  const r = ROTULOS[lang];
  const { general, tasa, semaforo } = resumen;
  return (
    <>
      <div {...ancla("regla")}>
        <Regla valor={general.valor} banda={general.banda} semaforo={semaforo} />
      </div>
      <div className="se-termo__hoy">
        <div {...ancla("frase")}>
          <p className="se-termo__frase">{fraseDelDia(resumen, lang)}</p>
          <p className="se-termo__nota">{fraseDeTendencia(general.tendencia, lang)}</p>
        </div>
        {tasa ? (
          <section className="se-termo__tasa" {...ancla("tasa")}>
            <h2>{r.tasa}</h2>
            <p><strong>{cifra(tasa.valor, lang)}</strong> {r.puntos}</p>
            <p className="se-termo__nota">{r.tasaEntrada}</p>
            <Enlace to={RUTA_TASA}>{r.verTasa}</Enlace>
          </section>
        ) : null}
      </div>
    </>
  );
};
Hoy.propTypes = { resumen: PropTypes.object.isRequired };

const LoQueEmpuja = ({ empuja }) => {
  const { lang } = useIdioma();
  const r = ROTULOS[lang];
  return (
    <section className="se-termo__bloque" {...ancla("empuja")}>
      <h2>{r.empuja}</h2>
      <div className="se-termo__dos">
        {[[r.suben, empuja.suben], [r.bajan, empuja.bajan]].map(([titulo, lista]) => (
          <div key={titulo}>
            <h3>{titulo}</h3>
            <ul className="se-termo__lista">
              {lista.map((x) => (
                <li key={x.nombre}>{x.nombre} <span className="se-termo__nota">{nombreDeArea(x.area, lang)}</span></li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </section>
  );
};
LoQueEmpuja.propTypes = { empuja: PropTypes.object.isRequired };

/** `/termometro`: el número de hoy, su historia, las seis áreas y lo que lo mueve. */
export const TermometroPortada = () => {
  const { lang } = useIdioma();
  const r = ROTULOS[lang];
  return (
    <>
      <Marco
        pagina="portada"
        titulo={r.termometro}
        entrada={r.entrada}
        guia={<BotonGuia recorrido={recorridoTermometro} className="se-btn se-btn--secondary se-boton-guia" />}
      >
        {({ resumen, historia }) => (
          <>
            <Hoy resumen={resumen} />
            <section className="se-termo__bloque" {...ancla("historia")}>
              <h2>{r.historia}</h2>
              <CurvaPublica serie={historia.serie} hitos={historia.hitos} etiqueta={r.termometro} />
              <div className="se-termo__dos se-termo__dos--ancha">
                <div>
                  <h3>{r.hitos}</h3>
                  <ListaDeHitos hitos={historia.hitos} />
                </div>
                <CierresDeAnio serie={historia.serie} columnas={[["valor", r.termometro], ["tasa", r.tasa]]} />
              </div>
            </section>
            <section className="se-termo__bloque" {...ancla("areas")}>
              <h2>{r.areas}</h2>
              <FilasDeAreas areas={resumen.areas} />
            </section>
            <LoQueEmpuja empuja={resumen.empuja} />
            <section className="se-termo__bloque" {...ancla("preguntas")}>
              <h2>{r.preguntas}</h2>
              <div className="se-termo__preguntas">
                {preguntas(resumen, lang).map(([q, a]) => (
                  <div key={q}><h3>{q}</h3><p>{a}</p></div>
                ))}
              </div>
            </section>
          </>
        )}
      </Marco>
      <RecorridoVista recorrido={recorridoTermometro} />
    </>
  );
};

export default TermometroPortada;
