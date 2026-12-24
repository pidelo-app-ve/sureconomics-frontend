import PropTypes from "prop-types";
import { Enlace } from "../../../components/Enlace";
import { useIdioma } from "../../../i18n/ProveedorIdioma";
import { ROTULOS, RUTA, RUTA_TASA, cifra, fechaDe, fraseDelDia, nombreDeArea, rutaDeArea } from "../frases";
import { Regla, ReglaChica } from "./Regla";
import "./moduloDelTermometro.css";

/** El módulo de la portada: la regla de hoy, lo que quiere decir, la tasa y las seis áreas. */
export const ModuloDelTermometro = ({ resumen }) => {
  const { lang } = useIdioma();
  const r = ROTULOS[lang];
  const { general, tasa, areas, semaforo, fecha } = resumen;
  return (
    <section className="se-section se-format se-termo-modulo" aria-label={r.termometro}>
      <div className="se-container">
        <div className="se-format__head">
          <h2 className="se-heading-section se-format__title">{r.termometro}</h2>
          <Enlace to={RUTA} className="se-format__more">{r.ver}</Enlace>
        </div>
        <div className="se-termo-modulo__cuerpo">
          <div>
            <Regla valor={general.valor} banda={general.banda} semaforo={semaforo} />
            <p className="se-termo-modulo__frase">{fraseDelDia(resumen, lang)}</p>
          </div>
          <div>
            <ul className="se-termo-modulo__areas">
              {areas.map((a) => (
                <li key={a.id}>
                  <Enlace to={rutaDeArea(a.id)}>
                    <span>{nombreDeArea(a.id, lang)}</span>
                    <ReglaChica valor={a.valor} />
                    <span className="se-termo-modulo__valor">{cifra(a.valor, lang)}</span>
                  </Enlace>
                </li>
              ))}
              {tasa ? (
                <li className="se-termo-modulo__tasa">
                  <Enlace to={RUTA_TASA}>
                    <span>{r.tasa}</span>
                    <span className="se-termo-modulo__valor">{cifra(tasa.valor, lang)} {r.puntos}</span>
                  </Enlace>
                </li>
              ) : null}
            </ul>
            <p className="se-termo-modulo__fecha"><time dateTime={fecha}>{fechaDe(fecha, lang)}</time></p>
          </div>
        </div>
      </div>
    </section>
  );
};

ModuloDelTermometro.propTypes = { resumen: PropTypes.object.isRequired };
