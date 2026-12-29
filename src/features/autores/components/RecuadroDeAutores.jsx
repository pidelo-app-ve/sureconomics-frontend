import PropTypes from "prop-types";
import { Enlace } from "../../../components/Enlace";
import { useIdioma } from "../../../i18n/ProveedorIdioma";
import { cargoDe, presentacionDe, rutaDeAutor } from "../../../lib/autores";
import { LoUltimo } from "./LoUltimo";
import { NombreDeAutor } from "./NombreDeAutor";
import { RetratoDeAutor } from "./RetratoDeAutor";
import "../autores.css";

/**
 * Quién firma la noticia, al final del texto: a la izquierda quién es y a la derecha lo último
 * que publicó. Uno por persona con ficha; quien firma junto a ella sin tenerla se nombra
 * debajo. El mismo recuadro va en el HTML que lee Google (`api/pieza.js`).
 */
export const RecuadroDeAutores = ({ autores }) => {
  const { t, lang } = useIdioma();
  const conFicha = autores.filter((a) => a.slug);
  if (!conFicha.length) return null;
  const sinFicha = autores.filter((a) => !a.slug).map((a) => a.nombre);
  return (
    // `role`: no es la noticia; el modo lectura del navegador lo deja fuera (ver `Pieza.jsx`).
    <section className="se-autores" role="complementary" aria-labelledby="quien-firma">
      <h2 id="quien-firma" className="se-autores__rotulo">
        {autores.length > 1 ? t("piezas.autor.quienesFirman") : t("piezas.autor.quienFirma")}
      </h2>
      {conFicha.map((a) => {
        const cargo = cargoDe(a, lang);
        const presentacion = presentacionDe(a, lang);
        return (
          <article key={a.slug} className="se-autores__ficha">
            <div className="se-autores__quien">
              <RetratoDeAutor autor={a} ancho={96} alto={a.organizacion ? 96 : 120} className="se-autores__foto" />
              <div className="se-autores__datos">
                <h3 className="se-autores__nombre">
                  <NombreDeAutor autor={a} conPagina />
                </h3>
                {cargo ? <p className="se-autores__cargo">{cargo}</p> : null}
                {presentacion ? <p className="se-autores__bio">{presentacion}</p> : null}
                <p className="se-autores__enlaces">
                  <Enlace to={rutaDeAutor(a)}>{t("piezas.autor.suPagina")}</Enlace>
                  {a.linkedin ? (
                    <a
                      href={a.linkedin}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={t("piezas.autor.linkedin", { nombre: a.nombre })}
                    >
                      LinkedIn
                    </a>
                  ) : null}
                </p>
              </div>
            </div>
            <LoUltimo rotulo={t("piezas.autor.loUltimo", { nombre: a.nombre })} filas={a.ultimas ?? []} />
          </article>
        );
      })}
      {sinFicha.length ? (
        <p className="se-autores__con">
          {t("piezas.autor.con", { nombres: new Intl.ListFormat(lang, { type: "conjunction" }).format(sinFicha) })}
        </p>
      ) : null}
    </section>
  );
};

RecuadroDeAutores.propTypes = {
  /** Las fichas tal como las da el servidor (`autores` de la pieza). */
  autores: PropTypes.arrayOf(PropTypes.shape({ slug: PropTypes.string, nombre: PropTypes.string })).isRequired,
};
