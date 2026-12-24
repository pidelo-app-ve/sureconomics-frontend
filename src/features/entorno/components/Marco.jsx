import PropTypes from "prop-types";
import { Enlace } from "../../../components/Enlace";
import { useIdioma } from "../../../i18n/ProveedorIdioma";
import { useMetaPagina } from "../../../i18n/useMetaPagina";
import { EmptyState, ErrorState, LoadingState } from "../../../ui";
import { AVISO, ROTULOS, RUTA, RUTA_METODO, fechaDe, metaDe } from "../frases";
import { usePagina } from "../usePagina";
import "../termometro.css";

/** Lo de arriba de cada página: dónde está, el título, la fecha del dato y el botón «Guía». */
const Cabecera = ({ titulo, entrada, fecha, guia, enPortada }) => {
  const { lang } = useIdioma();
  return (
    <header className="se-termo__cabeza">
      {enPortada ? null : (
        <p className="se-termo__miga">
          <Enlace to={RUTA}>{ROTULOS[lang].termometro}</Enlace>
        </p>
      )}
      <div className="se-termo__titular">
        <h1>{titulo}</h1>
        {guia}
      </div>
      <p className="se-termo__entrada">{entrada}</p>
      <p className="se-termo__fecha">{fecha ? <time dateTime={fecha}>{fechaDe(fecha, lang)}</time> : "\u00a0"}</p>
    </header>
  );
};

Cabecera.propTypes = {
  titulo: PropTypes.string.isRequired,
  entrada: PropTypes.string.isRequired,
  fecha: PropTypes.string,
  guia: PropTypes.node.isRequired,
  enPortada: PropTypes.bool.isRequired,
};
Cabecera.defaultProps = { fecha: null };

/**
 * El marco de las páginas del Termómetro: pide los datos, pone el título para Google y los
 * estados de carga y error, y deja el contenido a `children(datos)`.
 *
 * En inglés van sin índice (`soloEspanol`): los nombres de los asuntos están en español.
 */
export const Marco = ({ pagina, titulo, entrada, guia, children }) => {
  const { t, lang } = useIdioma();
  const p = usePagina(pagina);
  const enPortada = pagina === "portada";
  const delDia = enPortada ? p.datos?.resumen : p.datos;
  const meta = p.noExiste ? { titulo: t("termometro.noDisponible"), descripcion: "" } : metaDe(pagina, delDia, lang);
  useMetaPagina({ title: meta.titulo, description: meta.descripcion, noEncontrada: p.noExiste, soloEspanol: true });

  return (
    <main className="se-blog se-termo">
      <section className="se-section">
        <div className="se-container">
          {p.noExiste ? (
            <EmptyState title={t("termometro.noDisponible")} description={t("termometro.noDisponibleTexto")} />
          ) : (
            <>
              <Cabecera titulo={titulo} entrada={entrada} fecha={delDia?.fecha} guia={guia} enPortada={enPortada} />
              {p.estado === "cargando" ? <div className="se-termo__espera"><LoadingState /></div> : null}
              {p.estado === "error" ? <ErrorState title={t("termometro.fallo")} onRetry={p.recargar} /> : null}
              {p.datos ? children(p.datos) : null}
              <footer className="se-termo__pie">
                <p>{AVISO[lang]}</p>
                {pagina === "metodologia" ? null : <Enlace to={RUTA_METODO}>{ROTULOS[lang].metodologia}</Enlace>}
              </footer>
            </>
          )}
        </div>
      </section>
    </main>
  );
};

/** Una dirección que no es ninguna de las páginas (`/termometro/x`): no hay nada que pedir. */
export const PaginaInexistente = () => {
  const { t } = useIdioma();
  useMetaPagina({ title: t("termometro.noExiste"), description: "", noEncontrada: true, soloEspanol: true });
  return (
    <main className="se-blog se-termo">
      <section className="se-section">
        <div className="se-container">
          <EmptyState title={t("termometro.noExiste")} description={t("termometro.noExisteTexto")} />
        </div>
      </section>
    </main>
  );
};

Marco.propTypes = {
  pagina: PropTypes.string.isRequired,
  titulo: PropTypes.string.isRequired,
  entrada: PropTypes.string.isRequired,
  guia: PropTypes.node.isRequired,
  children: PropTypes.func.isRequired,
};
