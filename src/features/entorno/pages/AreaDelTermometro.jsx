import { useParams } from "react-router-dom";
import { BotonGuia, RecorridoVista } from "../../../components/recorrido/RecorridoVista";
import { useIdioma } from "../../../i18n/ProveedorIdioma";
import { recorridoTermometroArea } from "../../../lib/guias/guiaTermometro";
import { CurvaPublica } from "../components/CurvaPublica";
import { CierresDeAnio, OtrasAreas } from "../components/Filas";
import { Marco, PaginaInexistente } from "../components/Marco";
import { Regla, ReglaChica } from "../components/Regla";
import { ROTULOS, areaPorSlug, cifra, contrasteDeArea, fechaDe, fraseDeArea, fraseDeTendencia, nombreDeArea, nombreDeBanda } from "../frases";

const { ancla } = recorridoTermometroArea;

/** `/termometro/<área>`: una de las seis, con sus componentes, sus asuntos y sus noticias. */
export const AreaDelTermometro = () => {
  const { lang } = useIdioma();
  const { area: slug } = useParams();
  const area = areaPorSlug(slug);
  const r = ROTULOS[lang];
  if (!area) return <PaginaInexistente />;
  return (
    <>
      <Marco
        pagina={area.id}
        titulo={area.titulo[lang]}
        entrada={area.que[lang]}
        guia={<BotonGuia recorrido={recorridoTermometroArea} className="se-btn se-btn--secondary se-boton-guia" />}
      >
        {(d) => (
          <>
            <div {...ancla("regla")}>
              <Regla valor={d.area.valor} banda={d.area.banda} semaforo={d.semaforo} />
            </div>
            <p className="se-termo__frase">{contrasteDeArea(d, lang)}</p>
            <p className="se-termo__nota">{fraseDeArea(d, lang)} {fraseDeTendencia(d.area.tendencia, lang)}.</p>
            <section className="se-termo__bloque" {...ancla("componentes")}>
              <h2>{r.componentes}</h2>
              <ul className="se-termo__filas">
                {d.componentes.map((c) => (
                  <li key={c.id} className="se-termo__fila se-termo__fila--componente">
                    <span className="se-termo__fila-nombre">{c.nombre}<small>{c.que_mide}</small></span>
                    <ReglaChica valor={c.valor} banda={c.banda} semaforo={d.semaforo} />
                    <span className="se-termo__fila-valor">{cifra(c.valor, lang)}</span>
                    <span className="se-termo__fila-banda">{nombreDeBanda(c.banda, lang)}</span>
                  </li>
                ))}
              </ul>
            </section>
            <section className="se-termo__bloque" {...ancla("historia")}>
              <h2>{r.historia}</h2>
              <div className="se-termo__dos se-termo__dos--ancha">
                <CurvaPublica serie={d.serie} etiqueta={nombreDeArea(d.area.id, lang)} semaforo={d.semaforo} />
                <CierresDeAnio serie={d.serie} columnas={[["valor", nombreDeArea(d.area.id, lang)]]} semaforo={d.semaforo} />
              </div>
            </section>
            <div className="se-termo__bloque se-termo__dos">
              <section {...ancla("asuntos")}>
                <h2>{r.asuntos}</h2>
                <ul className="se-termo__lista">
                  {d.asuntos.map((x) => (
                    <li key={x.slug}>{x.nombre} <span className="se-termo__nota">{x.aporte > 0 ? r.sube : r.baja}</span></li>
                  ))}
                </ul>
              </section>
              <section {...ancla("noticias")}>
                <h2>{r.noticias}</h2>
                <ul className="se-termo__lista">
                  {d.publicaciones.map((p) => (
                    <li key={`${p.fecha}${p.titulo}`}>
                      {p.url ? <a href={p.url} target="_blank" rel="noopener noreferrer nofollow">{p.titulo}</a> : p.titulo}{" "}
                      <span className="se-termo__nota">{p.fuente}, {fechaDe(p.fecha, lang, "corta")}</span>
                    </li>
                  ))}
                </ul>
              </section>
            </div>
            <OtrasAreas actual={d.area.id} />
          </>
        )}
      </Marco>
      <RecorridoVista recorrido={recorridoTermometroArea} />
    </>
  );
};

export default AreaDelTermometro;
