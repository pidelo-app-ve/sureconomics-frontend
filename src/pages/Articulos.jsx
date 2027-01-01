import { useCallback, useEffect, useRef, useState } from "react";
import PropTypes from "prop-types";
import { useNavigationType, useSearchParams } from "react-router-dom";
import { BRAND } from "../config/sitio";
import { Enlace, Redirigir } from "../components/Enlace";
import { useIdioma } from "../i18n/ProveedorIdioma";
import { useMetaPagina } from "../i18n/useMetaPagina";
import { EmptyState, ErrorState, LoadingState } from "../ui";
import {
  ArticleCardGrid,
  EditorialList,
  InterviewGrid,
  NewsList,
  PodcastGrid,
  ReportGrid,
} from "../components/home";
import { ContentExplorer } from "../components/home/ContentExplorer";
import { FORMATO_META, FORMATO_POR_RUTA, nombreDeFormato, nombreTraducido, rutaDeFormato } from "../lib/pieza";
import { PARAMETRO_DE_PAGINA, numeroDePagina } from "../lib/canonica";
import { useContentFilter } from "../hooks/useContentFilter";
import { usePagedList } from "../hooks/usePagedList";
import { CargarMas } from "../components/comun/CargarMas";
import { enTandas } from "../lib/tandas";
import { TECHO_DE_LA_LISTA, usePieces } from "../hooks/usePieces";
import { useTaxonomy } from "../hooks/useTaxonomy";
import { useDelayedFlag } from "../hooks/useDelayedFlag";
import {
  AnuncioEntreTandas,
  ESPACIOS,
  ESPACIOS_DE_SITIO,
  EspacioPublicitario,
  contextoDeLaSeleccion,
  useEspacios,
} from "../features/publicidad";
import { PaginaDelArchivo } from "./PaginaDelArchivo";
import "../styles/listados.css";

/**
 * Listing page for one content format.
 *
 * The header menu points every format here through `?formato=`. A missing param
 * means Artículos, matching the menu entry that has no param.
 *
 * The two explorer axes narrow *within* the format — a format page never leaves its
 * format. Cross-format results come from `/explorar` instead.
 *
 * Lo escrito en el buscador lo busca el servidor en todo el archivo del formato
 * (`usePieces({ q })`), como en Explorar: «Noticias» pasó de quinientas a mediados de
 * octubre de 2026 y su buscador no encontraba nada anterior.
 */

const LAYOUTS = {
  noticia: (items) => <NewsList items={items} />,
  articulo: (items) => <ArticleCardGrid items={items} />,
  editorial: (items) => <EditorialList items={items} />,
  entrevista: (items) => <InterviewGrid items={items} />,
  informe: (items) => <ReportGrid items={items} />,
  podcast: (items) => <PodcastGrid items={items} />,
};

/** La última página que cabe en la lista que se alarga; las siguientes, `PaginaDelArchivo`. */
const ultimaDeLaLista = (formatoApi) => Math.ceil(TECHO_DE_LA_LISTA / FORMATO_META[formatoApi].porPagina);

/** La dirección de la página `n` del listado de un formato, sin el prefijo de idioma. */
const rutaDeLaPagina = (formatoApi, n) => `${rutaDeFormato(formatoApi)}&${PARAMETRO_DE_PAGINA}=${n}`;

/**
 * One format's view, mounted fresh for each format.
 *
 * Split out of the page so the parent can key it on the format. All six formats
 * share the single `/articulos` route, so switching between them from the menu only
 * changes the query string: React keeps this subtree mounted and reuses the DOM
 * nodes. That had two consequences worth naming, both fixed by the key — the entry
 * animation never replayed, because a CSS animation only starts when its element is
 * created; and the filter selection carried over, so a topic chosen under Noticias
 * silently followed the reader into Editorial.
 */
export const FormatListing = ({ formatoApi }) => {
  const { t, lang } = useIdioma();
  const meta = FORMATO_META[formatoApi];
  const taxonomy = useTaxonomy();
  // Lo escrito, para el servidor. Copia de `query` (`useContentFilter`), que filtra
  // además aquí lo que se ve mientras llega la respuesta.
  const [buscado, setBuscado] = useState("");
  const { items: pieces, status, error, truncated, buscando, entera } = usePieces({ format: formatoApi, q: buscado });

  const tree = {
    geoTop: taxonomy.geoTop,
    regiones: taxonomy.regiones,
    ancestros: taxonomy.ancestros,
  };
  const { temas, geos, query, results, setSelection, setQuery, isFiltered } =
    useContentFilter(pieces, tree);

  const listingRef = useRef(null);
  const { visible, cargarMas, rutaSiguiente, resetPage, to, total } = usePagedList(results, meta.porPagina, {
    scrollTo: listingRef,
    acumulado: true,
    entera,
  });

  // Every format shares the `/articulos` path, so the app's ScrollToTop — which
  // watches the pathname — never fires when the reader moves between them. This
  // subtree is keyed by format, so its mount *is* "a new view was entered", and a
  // new view starts at the top. Salvo al volver con «atrás»: ahí ScrollToTop ya la dejó
  // donde estaba el lector.
  const tipoDeNavegacion = useNavigationType();
  useEffect(() => {
    if (tipoDeNavegacion !== "POP") window.scrollTo(0, 0);
    // Al montar y no más: es la entrada en la vista.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Page four of the old result set means nothing in the new one, so any change to
  // the filters sends the reader back to the first page.
  const handleSelection = useCallback(
    (next) => {
      setSelection(next);
      resetPage();
    },
    [setSelection, resetPage]
  );

  const handleQuery = useCallback(
    (next) => {
      setQuery(next);
      setBuscado(next);
      resetPage();
    },
    [setQuery, resetPage]
  );

  // En español manda el nombre que la redacción puso en el panel (`name_plural`); en
  // inglés, el del diccionario, que es el único que existe en ese idioma.
  const titulo =
    (lang === "es" && taxonomy.formats.find((f) => f.slug === formatoApi)?.name_plural) ||
    nombreDeFormato(formatoApi);
  // Only announced when the wait is long enough to be worth announcing.
  const cargando = useDelayedFlag(status === "loading" || buscando);

  // El patrocinio de tema/pais (formato C) solo tiene sentido con el filtro puesto:
  // lo que se vende es aparecer delante de quien ya dijo que le interesa ese tema.
  // Por eso los temas y paises del contexto salen de la seleccion y no del listado.
  // Van por slug, como los de una pieza: la seleccion guarda nombres y las campanas,
  // slugs (ver `contextoDeLaSeleccion`).
  const { tema, pais } = contextoDeLaSeleccion({ temas, geos }, taxonomy);
  useEspacios({
    espacios: [...ESPACIOS_DE_SITIO, ESPACIOS.LISTADO_PATROCINIO, ESPACIOS.LISTADO_NATIVO],
    contexto: { seccion: formatoApi, formato: formatoApi, tema, pais },
    listo: status === "success",
  });

  return (
    // Mientras carga, una pantalla de alto: sin ella el pie nace arriba y baja de golpe.
    <section className={`se-section se-articles__hero${status === "loading" ? " se-cargando-pantalla" : ""}`} aria-label={titulo}>
      <div className="se-container">
        <div className="se-articles__head">
          <h1 className="se-articles__title">{titulo}</h1>
        </div>
      </div>

      <div className="se-container">
        {status === "error" ? (
          <ErrorState title={t("listados.listado.errorSeccion")} error={error} />
        ) : null}

        {cargando ? (
          <LoadingState title={t("listados.formato.cargando", { titulo: titulo.toLowerCase() })} />
        ) : null}

        {status === "success" ? (
          <>
            {/* The filters only mean something once the geography tree has loaded,
                and they are only worth showing when there is something to narrow. */}
            {taxonomy.ready && (pieces.length || query.trim()) ? (
              <ContentExplorer
                pieces={pieces}
                // `nombreTraducido` y no `name`: las piezas ya traen sus temas en el
                // idioma de la página, y las opciones tienen que casar con ellos.
                temasDisponibles={taxonomy.topics.map((tema) => nombreTraducido(tema))}
                geoTop={taxonomy.geoTop}
                continentes={taxonomy.continentes}
                regiones={taxonomy.regiones}
                ancestros={taxonomy.ancestros}
                temas={temas}
                geos={geos}
                query={query}
                onChange={handleSelection}
                onQueryChange={handleQuery}
                total={results.length}
                scopeLabel={t("listados.listado.alcance", { ambito: titulo })}
              />
            ) : null}
            {/* Su sitio, mientras llegan temas y países: la barra no empuja la lista al entrar. */}
            {taxonomy.status === "loading" && pieces.length ? <div className="se-explorer-hueco" aria-hidden="true" /> : null}

            {/* Formato C: la franja de patrocinio, en la cabecera del listado ya
                filtrado y **encima** de las piezas, que es donde la maqueta la
                pone. Es la unica pieza publicitaria que va antes del contenido,
                y se lo gana porque es una linea de texto con un logotipo. */}
            <EspacioPublicitario espacio={ESPACIOS.LISTADO_PATROCINIO} />

            <div className="se-listing" ref={listingRef}>
              {/* El nivel que faltaba entre el h1 y los h3 de las tarjetas. */}
              <h2 className="se-sr-only">
                {t("listados.formato.todasLasPiezas", { titulo: titulo.toLowerCase() })}
              </h2>
              {visible.length || buscando ? (
                // Cada tanda de «Cargar más» con su anuncio delante.
                enTandas(visible, meta.porPagina, meta.porPagina).map((tanda, i) => (
                  <div key={tanda[0].id} className={i ? "se-tanda" : undefined}>
                    {i ? <AnuncioEntreTandas espacio={ESPACIOS.LISTADO_NATIVO} desde={i} /> : null}
                    {LAYOUTS[formatoApi](tanda)}
                  </div>
                ))
              ) : (
                <EmptyState
                  title={
                    isFiltered
                      ? t("comun.sinResultados")
                      : t("listados.formato.vacioTitulo", { titulo: titulo.toLowerCase() })
                  }
                  description={
                    isFiltered
                      ? t("listados.listado.sinResultadosSeccion")
                      : t("listados.listado.seccionVacia")
                  }
                />
              )}
            </div>

            {/* Formato A: la tarjeta nativa, entre el listado y la paginacion.
                La maqueta la intercala cada seis u ocho piezas; aqui va en una
                fila propia porque el listado lo pinta cada formato a su manera
                -- seis rejillas distintas -- y colarla dentro obligaria a tocar
                las seis para que ninguna se descuadrara. */}
            <EspacioPublicitario espacio={ESPACIOS.LISTADO_NATIVO} variante="lista" />

            {truncated && !buscando ? (
              <p className="se-text-body se-listing__note">
                {query.trim()
                  ? t("listados.listado.soloRecientesBusqueda")
                  : t("listados.listado.soloRecientes")}
                {/* Al final de la lista, la puerta a lo anterior: sin ella no había por dónde. */}
                {to >= total && !isFiltered ? (
                  <>
                    {" "}
                    <Enlace to={rutaDeLaPagina(formatoApi, ultimaDeLaLista(formatoApi) + 1)}>
                      {t("listados.archivo.anteriores")}
                    </Enlace>
                  </>
                ) : null}
              </p>
            ) : null}

            <CargarMas
              mostradas={to}
              total={total}
              unidad={titulo.toLowerCase()}
              onCargar={cargarMas}
              // Con un filtro puesto, no: la dirección no lo lleva y daría otra lista.
              href={isFiltered ? null : rutaSiguiente}
            />
          </>
        ) : null}
      </div>
    </section>
  );
};

FormatListing.propTypes = {
  formatoApi: PropTypes.oneOf(Object.keys(FORMATO_META)).isRequired,
};

export const Articulos = () => {
  const { t } = useIdioma();
  const [searchParams] = useSearchParams();

  const formato = searchParams.get("formato") ?? "";

  // An unknown slug falls back to Artículos rather than rendering an error — a
  // stale link should still land the reader somewhere useful.
  const formatoApi = FORMATO_POR_RUTA[formato] ?? "articulo";

  // Entrevistas y podcast ya no se listan aquí sino juntos en «Al punto». Los enlaces
  // viejos -- el menú de antes, las piezas compartidas, los buscadores -- siguen
  // llegando a esta dirección, así que se reenvían a la vista que corresponde.
  const reenvia = formato === "podcast" || formato === "entrevistas";

  // Los dos formatos que se van a «Al punto» no ponen título: lo pone su página. El de los
  // demás es el mismo que escribe el servidor (`META_POR_RUTA`, en `api/pagina.js`).
  useMetaPagina(
    reenvia
      ? {}
      : {
          title: t(`listados.formato.meta.${formatoApi}.titulo`, { marca: BRAND.name }),
          description: t(`listados.formato.meta.${formatoApi}.descripcion`),
        }
  );

  if (reenvia) {
    return (
      <Redirigir
        to={`/audiovisual${formato === "podcast" ? "?ver=podcast" : "?ver=entrevistas"}`}
        replace
      />
    );
  }

  const pagina = numeroDePagina(searchParams.get(PARAMETRO_DE_PAGINA));
  const ultima = ultimaDeLaLista(formatoApi);

  return (
    <main className="se-blog se-articles" role="main">
      {pagina > ultima ? (
        <PaginaDelArchivo
          key={`${formatoApi}-${pagina}`}
          formatoApi={formatoApi}
          pagina={pagina}
          pintar={LAYOUTS[formatoApi]}
          rutaDe={(n) => rutaDeLaPagina(formatoApi, n)}
        />
      ) : (
        <FormatListing formatoApi={formatoApi} key={formatoApi} />
      )}
    </main>
  );
};
