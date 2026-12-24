import { BotonGuia, RecorridoVista } from "../../../components/recorrido/RecorridoVista";
import { useIdioma } from "../../../i18n/ProveedorIdioma";
import { recorridoTermometroTasa } from "../../../lib/guias/guiaTermometro";
import { CurvaPublica } from "../components/CurvaPublica";
import { CierresDeAnio } from "../components/Filas";
import { Marco } from "../components/Marco";
import { LECTURAS_DE_TASA, ROTULOS, cifra, conSigno, fraseDeTasa, porciento } from "../frases";

const { ancla } = recorridoTermometroTasa;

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
                <p className="se-termo__frase">{fraseDeTasa(d, lang)}</p>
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
              <ul className="se-termo__filas">
                {LECTURAS_DE_TASA.map((l) => {
                  const hay = typeof d.lecturas[l.clave] === "number";
                  return (
                    <li key={l.clave} className="se-termo__fila se-termo__fila--lectura">
                      <span className="se-termo__fila-nombre">{l[lang][0]}<small>{l[lang][1]}</small></span>
                      <span className="se-termo__fila-valor">{hay ? cifra(d.lecturas[l.clave], lang) : <small>{r.sinLectura}</small>}</span>
                      <span className="se-termo__fila-cambio">{hay ? porciento(d.pesos_efectivos[l.clave], lang) : ""}</span>
                    </li>
                  );
                })}
              </ul>
              <p className="se-termo__texto">{r.ajustes}</p>
              <ul className="se-termo__filas">
                {[[r.ajusteEntorno, d.ajuste_entorno], [r.ajusteMoneda, d.ajuste_moneda]].map(([nombre, n]) => (
                  <li key={nombre} className="se-termo__fila se-termo__fila--lectura">
                    <span className="se-termo__fila-nombre">{nombre}</span>
                    <span className="se-termo__fila-valor">{conSigno(n, lang)}</span>
                  </li>
                ))}
              </ul>
            </section>
          </>
        )}
      </Marco>
      <RecorridoVista recorrido={recorridoTermometroTasa} />
    </>
  );
};

export default TasaDeRiesgo;
