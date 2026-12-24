import PropTypes from "prop-types";
import { Enlace } from "../../../components/Enlace";
import { useIdioma } from "../../../i18n/ProveedorIdioma";
import { ROTULOS, RUTA, RUTA_TASA, bajadaDelDia, cifra, nombreDeArea, nombreDeBanda, rutaDeArea, titularDelDia } from "../frases";
import { CurvaPublica } from "./CurvaPublica";
import { Regla, ReglaChica } from "./Regla";
import "./moduloDelTermometro.css";

/**
 * El módulo de la portada: el titular del día, la curva desde 2019, las seis áreas y la
 * tasa. El número ya va arriba, junto a la fecha; aquí, su historia. Sin la curva (si su
 * lectura falló), la regla de hoy.
 */
export const ModuloDelTermometro = ({ resumen, historia }) => {
  const { lang } = useIdioma();
  const r = ROTULOS[lang];
  const { general, tasa, areas, semaforo } = resumen;
  return (
    <section className="se-section se-format se-termo-modulo" aria-label={r.termometro}>
      <div className="se-container">
        <div className="se-format__head">
          <h2 className="se-heading-section se-format__title">{r.termometro}</h2>
          <Enlace to={RUTA} className="se-format__more">{r.ver}</Enlace>
        </div>
        <div className="se-termo-modulo__cuerpo">
          <div>
            <h3 className="se-termo-modulo__noticia"><Enlace to={RUTA}>{titularDelDia(resumen, lang)}</Enlace></h3>
            <p className="se-termo-modulo__bajada">{bajadaDelDia(resumen, lang)}</p>
            {historia ? (
              <CurvaPublica serie={historia.serie} etiqueta={r.termometro} semaforo={semaforo} />
            ) : (
              <Regla valor={general.valor} banda={general.banda} semaforo={semaforo} />
            )}
          </div>
          <ul className="se-termo-modulo__areas">
            {areas.map((a) => (
              <li key={a.id}>
                <Enlace to={rutaDeArea(a.id)}>
                  <span>{nombreDeArea(a.id, lang)}<small>{nombreDeBanda(a.banda, lang)}</small></span>
                  <ReglaChica valor={a.valor} banda={a.banda} semaforo={semaforo} />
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
        </div>
      </div>
    </section>
  );
};

ModuloDelTermometro.propTypes = { resumen: PropTypes.object.isRequired, historia: PropTypes.object };
ModuloDelTermometro.defaultProps = { historia: null };
