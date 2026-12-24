import { Enlace } from "../../../components/Enlace";
import { BotonGuia, RecorridoVista } from "../../../components/recorrido/RecorridoVista";
import { useIdioma } from "../../../i18n/ProveedorIdioma";
import { recorridoTermometroMetodo } from "../../../lib/guias/guiaTermometro";
import { nivelDe } from "../basico";
import { Marco } from "../components/Marco";
import { LIMITES, META, ROTULOS, nombreDeArea, nombreDeBanda, pasosDelMetodo, porciento, rutaDeArea, tramosDeBandas } from "../frases";

const { ancla } = recorridoTermometroMetodo;

/** `/termometro/metodologia`: el cálculo en llano, los pesos, los niveles y los límites. */
export const MetodologiaDelTermometro = () => {
  const { lang } = useIdioma();
  const r = ROTULOS[lang];
  return (
    <>
      <Marco
        pagina="metodologia"
        titulo={META[lang].metodologia.titulo}
        entrada={META[lang].metodologia.descripcion()}
        guia={<BotonGuia recorrido={recorridoTermometroMetodo} className="se-btn se-btn--secondary se-boton-guia" />}
      >
        {(d) => (
          <>
            <section className="se-termo__bloque" {...ancla("pasos")}>
              <h2>{r.pasos}</h2>
              <ol className="se-termo__pasos">
                {pasosDelMetodo(d, lang).map(([titulo, texto]) => (
                  <li key={titulo}><h3>{titulo}</h3><p>{texto}</p></li>
                ))}
              </ol>
            </section>
            <section className="se-termo__bloque" {...ancla("pesos")}>
              <h2>{r.pesos}</h2>
              <div className="se-termo__pesos">
                {d.areas.map((a) => (
                  <div key={a.id}>
                    <h3><Enlace to={rutaDeArea(a.id)}>{nombreDeArea(a.id, lang)}</Enlace> <span>{porciento(a.peso, lang)}</span></h3>
                    <ul>
                      {a.componentes.map((c) => <li key={c.nombre}>{c.nombre} <span>{porciento(c.peso, lang)}</span></li>)}
                    </ul>
                  </div>
                ))}
              </div>
            </section>
            <div className="se-termo__bloque se-termo__dos">
              <section {...ancla("niveles")}>
                <h2>{r.niveles}</h2>
                <ul className="se-termo__lista">
                  {tramosDeBandas(d.semaforo).map((b) => (
                    <li key={b.banda}><span className="se-termo__muestra" data-nivel={nivelDe(b.banda)} aria-hidden="true" />{nombreDeBanda(b.banda, lang)} <span className="se-termo__nota">{b.desde}–{b.hasta}</span></li>
                  ))}
                </ul>
              </section>
              <section {...ancla("limites")}>
                <h2>{r.limites}</h2>
                <ul className="se-termo__lista">
                  {LIMITES[lang].map((x) => <li key={x}>{x}</li>)}
                </ul>
              </section>
            </div>
          </>
        )}
      </Marco>
      <RecorridoVista recorrido={recorridoTermometroMetodo} />
    </>
  );
};

export default MetodologiaDelTermometro;
