import PropTypes from "prop-types";
import { useState } from "react";
import { Enlace } from "../../../components/Enlace";
import { BotonGuia, RecorridoVista } from "../../../components/recorrido/RecorridoVista";
import { useIdioma } from "../../../i18n/ProveedorIdioma";
import { recorridoTermometro } from "../../../lib/guias/guiaTermometro";
import { CurvaPublica } from "../components/CurvaPublica";
import { Cambio, CierresDeAnio, FilasDeAreas, ListaDeHitos } from "../components/Filas";
import { Marco } from "../components/Marco";
import { Regla } from "../components/Regla";
import { ROTULOS, RUTA_TASA, bajadaDelDia, cambiosDelDia, cifra, hitosEnSerie, nombreDeArea, preguntas, titularDelDia } from "../frases";

const { ancla } = recorridoTermometro;

/** Hoy: la regla con el número, el titular del día con sus cambios y, al lado, la tasa. */
const Hoy = ({ resumen }) => {
  const { lang } = useIdioma();
  const r = ROTULOS[lang];
  const { general, tasa, semaforo, comparacion } = resumen;
  return (
    <>
      <div {...ancla("regla")}>
        <Regla valor={general.valor} banda={general.banda} semaforo={semaforo} antes={comparacion?.anio?.valor} />
      </div>
      <div className="se-termo__hoy">
        <div {...ancla("frase")}>
          <h2 className="se-termo__noticia">{titularDelDia(resumen, lang)}</h2>
          <p className="se-termo__bajada">{bajadaDelDia(resumen, lang)}</p>
          <ul className="se-termo__cambios">
            {cambiosDelDia(resumen, lang).map(([rotulo, n]) => (
              <li key={rotulo}><Cambio n={n} /> {rotulo}</li>
            ))}
          </ul>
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

/** La curva con sus hechos: la lista es siempre la de los que se ven en ella. */
const Historia = ({ historia, semaforo }) => {
  const { lang } = useIdioma();
  const r = ROTULOS[lang];
  const [desde, setDesde] = useState(null);
  const hitos = hitosEnSerie(historia.hitos, historia.serie).filter((h) => !desde || h.fecha >= desde);
  return (
    <section className="se-termo__bloque" {...ancla("historia")}>
      <h2>{r.historia}</h2>
      <CurvaPublica serie={historia.serie} hitos={historia.hitos} etiqueta={r.termometro} semaforo={semaforo} alCambiar={setDesde} />
      <div className="se-termo__dos se-termo__dos--ancha">
        <div>
          <h3>{r.hitos}</h3>
          <p className="se-termo__nota">{r.hitosNota}</p>
          <ListaDeHitos hitos={hitos} />
        </div>
        <CierresDeAnio serie={historia.serie} columnas={[["valor", r.termometro], ["tasa", r.tasa]]} semaforo={semaforo} />
      </div>
    </section>
  );
};
Historia.propTypes = { historia: PropTypes.object.isRequired, semaforo: PropTypes.array.isRequired };

/** Lo que tira del número: a un lado del eje lo que lo baja, al otro lo que lo sube. */
const LoQueEmpuja = ({ empuja }) => {
  const { lang } = useIdioma();
  const r = ROTULOS[lang];
  return (
    <section className="se-termo__bloque" {...ancla("empuja")}>
      <h2>{r.empuja}</h2>
      <p className="se-termo__nota">{r.fuerza}</p>
      <div className="se-termo__empuja">
        {[["suben", r.suben], ["bajan", r.bajan]].map(([cual, titulo]) => (
          <div key={cual} className={`se-termo__empuja-lado se-termo__empuja-lado--${cual}`}>
            <h3>{titulo}</h3>
            <ul>
              {empuja[cual].map((x) => (
                <li key={x.nombre}>
                  <span className="se-termo__empuja-barra" style={{ "--fuerza": x.fuerza ?? 0 }} aria-hidden="true" />
                  {x.nombre} <span className="se-termo__nota">{nombreDeArea(x.area, lang)}</span>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </section>
  );
};
LoQueEmpuja.propTypes = { empuja: PropTypes.object.isRequired };

/** `/termometro`: el número de hoy, las seis áreas, su historia y lo que lo mueve. */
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
            <section className="se-termo__bloque" {...ancla("areas")}>
              <h2>{r.areas}</h2>
              <FilasDeAreas resumen={resumen} />
            </section>
            <Historia historia={historia} semaforo={resumen.semaforo} />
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
