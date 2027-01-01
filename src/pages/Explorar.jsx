import { useCallback, useMemo } from "react";
import { useSearchParams } from "react-router-dom";
import { BRAND } from "../config/sitio";
import { useIdioma } from "../i18n/ProveedorIdioma";
import { useMetaPagina } from "../i18n/useMetaPagina";
import { EmptyState, ErrorState, LoadingState } from "../ui";
import {
  ArticleCardGrid,
  EditorialList,
  FormatSection,
  InterviewGrid,
  NewsList,
  PodcastGrid,
  ReportGrid,
} from "../components/home";
import { ContentExplorer } from "../components/home/ContentExplorer";
import { FORMATO_META, nombreDeFormato, nombreTraducido, rutaDeFormato } from "../lib/pieza";
import { applyFilter } from "../lib/contentFilter";
import { usePieces } from "../hooks/usePieces";
import { useTaxonomy } from "../hooks/useTaxonomy";
import { useDelayedFlag } from "../hooks/useDelayedFlag";
import "../styles/listados.css";

/**
 * Cross-format results — the way in that doesn't start by choosing a format.
 *
 * Selection lives in the query string, not in component state, because this is the
 * page every clickable tag on every piece links to. `?tema=` and `?donde=` repeat
 * for multiple values, so a link can carry a whole selection and a reader can share
 * the result they are looking at.
 *
 * Groups appear in a fixed order and empty ones are dropped.
 *
 * Con algo escrito en el buscador, las piezas las busca el servidor en todo el archivo
 * (`usePieces({ q })`); sin nada, son las quinientas más recientes, y si hay más lo dice
 * (`truncated`). Antes buscaba solo entre esas quinientas y sin avisar: con el techo ya
 * pasado (12-oct-2026), lo anterior no aparecía.
 */

const LAYOUTS = {
  noticia: (items) => <NewsList items={items} />,
  articulo: (items) => <ArticleCardGrid items={items} />,
  editorial: (items) => <EditorialList items={items} />,
  entrevista: (items) => <InterviewGrid items={items} />,
  informe: (items) => <ReportGrid items={items} />,
  podcast: (items) => <PodcastGrid items={items} />,
};

export const Explorar = () => {
  const { t, lang } = useIdioma();
  const [searchParams, setSearchParams] = useSearchParams();
  const taxonomy = useTaxonomy();
  const temas = useMemo(() => new Set(searchParams.getAll("tema")), [searchParams]);
  const geos = useMemo(() => new Set(searchParams.getAll("donde")), [searchParams]);
  const query = searchParams.get("q") ?? "";
  const { items: pieces, status, error, truncated, buscando } = usePieces({ q: query });

  const tree = useMemo(
    () => ({
      geoTop: taxonomy.geoTop,
      regiones: taxonomy.regiones,
      ancestros: taxonomy.ancestros,
    }),
    [taxonomy.geoTop, taxonomy.regiones, taxonomy.ancestros]
  );

  const results = useMemo(
    () => applyFilter(pieces, { temas, geos, query, tree }),
    [pieces, temas, geos, query, tree]
  );

  const write = useCallback(
    ({ temas: nextTemas, geos: nextGeos, query: nextQuery }) => {
      const params = new URLSearchParams();
      [...nextTemas].forEach((t) => params.append("tema", t));
      [...nextGeos].forEach((g) => params.append("donde", g));
      if (nextQuery.trim()) params.set("q", nextQuery);
      setSearchParams(params, { replace: true });
    },
    [setSearchParams]
  );

  const handleSelection = useCallback((next) => write({ ...next, query }), [write, query]);

  const handleQuery = useCallback(
    (nextQuery) => write({ temas, geos, query: nextQuery }),
    [write, temas, geos]
  );

  // "Energía y Minería · en Venezuela".
  const titulo = useMemo(() => {
    const union = t("listados.explorar.union");
    const partes = [];
    if (temas.size) partes.push([...temas].join(union));
    if (geos.size) partes.push(t("listados.explorar.enLugar", { lugares: [...geos].join(union) }));
    return partes.length ? partes.join(" · ") : t("listados.explorar.todoElContenido");
  }, [temas, geos, t]);

  // Sin filtros, el archivo entero, con el título que escribe el servidor.
  const conSeleccion = temas.size > 0 || geos.size > 0;
  useMetaPagina({
    title: conSeleccion
      ? t("listados.explorar.meta.titulo", { titulo, marca: BRAND.name })
      : t("listados.explorar.portada.titulo", { marca: BRAND.name }),
    description: conSeleccion
      ? t("listados.explorar.meta.descripcion", { marca: BRAND.name, titulo: titulo.toLowerCase() })
      : t("listados.explorar.portada.descripcion"),
  });

  const isFiltered = conSeleccion || query.trim().length > 0;
  const cargando = useDelayedFlag(status === "loading" || buscando);
  // El buscador se queda aunque una búsqueda no encuentre nada o falle: es donde se
  // corrige lo escrito.
  const conBuscador = taxonomy.ready && (pieces.length > 0 || query.trim() !== "");

  // En español manda el nombre que la redacción puso en el panel; en inglés, el del
  // diccionario, que es el único que existe en ese idioma.
  const nombrePlural = (formatoApi) =>
    (lang === "es" && taxonomy.formats.find((f) => f.slug === formatoApi)?.name_plural) ||
    nombreDeFormato(formatoApi);

  const grupos = Object.keys(FORMATO_META)
    .map((formatoApi) => {
      const todos = results.filter((p) => p.formatoApi === formatoApi);
      // Each group caps at that format's page size and links out for the rest, so
      // one popular topic cannot bury the other four formats below it.
      const tope = FORMATO_META[formatoApi].porPagina;
      return { formatoApi, items: todos.slice(0, tope), total: todos.length };
    })
    .filter((g) => g.items.length > 0);

  return (
    <main className={`se-blog se-articles${status === "loading" ? " se-cargando-pantalla" : ""}`} role="main">
      <section className="se-section se-articles__hero" aria-label={titulo}>
        <div className="se-container">
          <div className="se-articles__head">
            <h1 className="se-articles__title">{titulo}</h1>
            {status === "success" && !buscando ? (
              <p className="se-text-body se-articles__lead">
                {t("listados.explorar.conteo", { n: results.length })}
              </p>
            ) : null}
            {status === "success" && !buscando && truncated ? (
              <p className="se-text-body se-listing__note">
                {query.trim()
                  ? t("listados.listado.soloRecientesBusqueda")
                  : t("listados.explorar.soloRecientes")}
              </p>
            ) : null}
          </div>
        </div>

        {conBuscador ? (
          <div className="se-container">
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
              scopeLabel={t("listados.explorar.alcance")}
            />
          </div>
        ) : null}
        {/* Su sitio, mientras llegan temas y países (como en `FormatListing`). */}
        {taxonomy.status === "loading" && pieces.length ? (
          <div className="se-container">
            <div className="se-explorer-hueco" aria-hidden="true" />
          </div>
        ) : null}
      </section>

      {status === "error" ? (
        <section className="se-section">
          <div className="se-container">
            <ErrorState title={t("listados.explorar.errorCarga")} error={error} />
          </div>
        </section>
      ) : null}

      {cargando ? (
        <section className="se-section">
          <div className="se-container">
            <LoadingState title={t("listados.explorar.buscando")} />
          </div>
        </section>
      ) : null}

      {status === "success" && !buscando && grupos.length === 0 ? (
        <section className="se-section">
          <div className="se-container">
            <EmptyState
              title={isFiltered ? t("comun.sinResultados") : t("listados.explorar.vacioTitulo")}
              description={
                isFiltered
                  ? t("listados.explorar.sinResultadosTexto")
                  : t("listados.explorar.vacioTexto")
              }
            />
          </div>
        </section>
      ) : null}

      {grupos.map(({ formatoApi, items, total }) => (
        <FormatSection
          key={formatoApi}
          title={`${nombrePlural(formatoApi)} (${total})`}
          to={rutaDeFormato(formatoApi)}
          linkLabel={
            total > items.length
              ? t("listados.explorar.verLasN", { n: total })
              : t("listados.explorar.verSeccion")
          }
        >
          {LAYOUTS[formatoApi](items)}
        </FormatSection>
      ))}
    </main>
  );
};
