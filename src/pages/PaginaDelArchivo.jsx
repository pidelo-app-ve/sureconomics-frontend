import { useEffect, useState } from "react";
import PropTypes from "prop-types";
import { useNavigationType } from "react-router-dom";
import { Enlace, Redirigir } from "../components/Enlace";
import { useIdioma } from "../i18n/ProveedorIdioma";
import { ErrorState, LoadingState } from "../ui";
import { useDelayedFlag } from "../hooks/useDelayedFlag";
import { FORMATO_META, nombreDeFormato, piezasFromApi, rutaDeFormato } from "../lib/pieza";
import { getPieces } from "../services/publicContentService";

/**
 * Lo más antiguo de un listado: de la pieza quinientas en adelante, una página cada vez.
 *
 * La lista que se alarga con «Cargar más» (`FormatListing`) tiene un techo
 * (`TECHO_DE_LA_LISTA`), porque baja todas sus piezas para poder contarlas por tema y por
 * país. Lo que queda detrás solo se encontraba buscándolo por su título, y Google, que no
 * escribe en un buscador, no tenía ningún listado que lo enlazara. Aquí se pide solo la
 * página que dice la dirección (`?pagina=60`), sin filtros: doce piezas y el paso a la
 * anterior y a la siguiente.
 */
export const PaginaDelArchivo = ({ formatoApi, pagina, pintar, rutaDe }) => {
  const { t, lang } = useIdioma();
  const titulo = nombreDeFormato(formatoApi);
  const { porPagina } = FORMATO_META[formatoApi];
  const [estado, setEstado] = useState({ status: "loading", filas: [], paginas: 0, error: null });
  const cargando = useDelayedFlag(estado.status === "loading");

  // Cada página entra por arriba, salvo al volver con «atrás» (como `FormatListing`).
  const tipoDeNavegacion = useNavigationType();
  useEffect(() => {
    if (tipoDeNavegacion !== "POP") window.scrollTo(0, 0);
    // Al montar y no más: se monta una vez por página.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    let vivo = true;
    getPieces({ format: formatoApi, page: pagina, limit: porPagina })
      .then((r) => vivo && setEstado({ status: "success", filas: r.filas, paginas: r.pages, error: null }))
      .catch((error) => vivo && setEstado({ status: "error", filas: [], paginas: 0, error }));
    return () => {
      vivo = false;
    };
  }, [formatoApi, pagina, porPagina]);

  // Una página que no existe (un enlace viejo, un número inventado): al principio.
  if (estado.status === "success" && !estado.filas.length) return <Redirigir to={rutaDeFormato(formatoApi)} replace />;

  return (
    <section className={`se-section se-articles__hero${estado.status === "loading" ? " se-cargando-pantalla" : ""}`} aria-label={titulo}>
      <div className="se-container">
        <div className="se-articles__head">
          <h1 className="se-articles__title">{titulo}</h1>
        </div>
      </div>
      <div className="se-container">
        {estado.status === "error" ? <ErrorState title={t("listados.listado.errorSeccion")} error={estado.error} /> : null}
        {cargando ? <LoadingState title={t("listados.formato.cargando", { titulo: titulo.toLowerCase() })} /> : null}
        {estado.status === "success" ? (
          <>
            <div className="se-listing">
              <h2 className="se-sr-only">{t("listados.formato.todasLasPiezas", { titulo: titulo.toLowerCase() })}</h2>
              {/* `lang`: las piezas se convierten al pintar, en el idioma de la página. */}
              <div key={lang}>{pintar(piezasFromApi(estado.filas))}</div>
            </div>
            <nav className="se-archivo" aria-label={t("comun.paginacion")}>
              <Enlace to={rutaDe(pagina - 1)} rel="prev" className="se-cargar-mas__boton">
                {t("comun.paginaAnterior")}
              </Enlace>
              <p className="se-cargar-mas__cuenta">{t("listados.archivo.pagina", { n: pagina, total: estado.paginas })}</p>
              {pagina < estado.paginas ? (
                <Enlace to={rutaDe(pagina + 1)} rel="next" className="se-cargar-mas__boton">
                  {t("comun.paginaSiguiente")}
                </Enlace>
              ) : null}
            </nav>
          </>
        ) : null}
      </div>
    </section>
  );
};

PaginaDelArchivo.propTypes = {
  formatoApi: PropTypes.oneOf(Object.keys(FORMATO_META)).isRequired,
  pagina: PropTypes.number.isRequired,
  /** Cómo se pintan las piezas de este formato (`LAYOUTS`, en `Articulos.jsx`). */
  pintar: PropTypes.func.isRequired,
  /** La dirección de la página `n`, sin el prefijo de idioma. */
  rutaDe: PropTypes.func.isRequired,
};
