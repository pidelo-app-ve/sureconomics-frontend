import { useCallback, useMemo, useRef } from "react";
import { useSearchParams } from "react-router-dom";
import { BRAND } from "../config/sitio";
import { useIdioma } from "../i18n/ProveedorIdioma";
import { useMetaPagina } from "../i18n/useMetaPagina";
import { EmptyState, ErrorState, LoadingState } from "../ui";
import { ContentExplorer } from "../components/home/ContentExplorer";
import { CargarMas } from "../components/comun/CargarMas";
import { enTandas } from "../lib/tandas";
import { AudiovisualGrid, AudiovisualHero } from "../components/home/AudiovisualGrid";
import { nombreTraducido } from "../lib/pieza";
import { useContentFilter } from "../hooks/useContentFilter";
import { usePagedList } from "../hooks/usePagedList";
import { usePieces } from "../hooks/usePieces";
import { useTaxonomy } from "../hooks/useTaxonomy";
import { useDelayedFlag } from "../hooks/useDelayedFlag";
import { useCanal } from "../hooks/useCanal";
import { VideosDelCanal } from "../components/canal/VideosDelCanal";
import { EnLaCalle } from "../components/canal/EnLaCalle";
import {
  AnuncioEntreTandas,
  ESPACIOS,
  ESPACIOS_DE_SITIO,
  EspacioPublicitario,
  contextoDeLaSeleccion,
  useEspacios,
} from "../features/publicidad";
import "../styles/listados.css";

/**
 * «Al punto»: los videos del canal de YouTube (nov-2026) y, si la redacción publica
 * alguna, las entrevistas y los podcast del panel debajo.
 *
 * Lo que se sube al canal es lo que sale aquí, igual que en la portada: el último video
 * en grande, todos los videos debajo (`VideosDelCanal`) y la fila de shorts
 * (`EnLaCalle`). Sin piezas del panel no salen ni las pestañas ni el «todavía no hay».
 *
 * Lo que sigue es de cuando la página eran solo entrevistas y podcast:
 *
 * Hasta ahora ninguno de los dos tenía página propia -- el menú los mandaba al
 * listado genérico de `/articulos?formato=` -- y son los dos formatos que se ven o se
 * escuchan en vez de leerse, así que van juntos: quien viene a ver un video está más
 * cerca de escuchar un episodio que de leer un informe.
 *
 * La vista (`?ver=`) va en la dirección y no en el estado, para que «los podcast» sea
 * un enlace que se pueda compartir y poner en el menú. La página (`?pagina=`) ya lo
 * hace por su cuenta a través de `usePagedList`.
 */

/**
 * Las tres vistas del control segmentado. Sus textos (etiqueta, lateral, lista, unidad
 * y vacío) viven en el diccionario, en `listados.alPunto.vistas.<clave>.*`.
 */
const VISTAS = {
  todo: { formatoApi: null },
  entrevistas: { formatoApi: "entrevista" },
  podcast: { formatoApi: "podcast" },
};

const PARAM_VISTA = "ver";

/** Doce y no seis: la rejilla es de tres, y con dos formatos mezclados hay el doble. */
const POR_PAGINA = 12;

/** Cuántas piezas caben en la columna de «Lo último» sin pasar el alto del video. */
const EN_LA_COLUMNA = 5;

/** Más reciente primero. Sin fecha va al final: una pieza sin publicar no compite. */
const porFechaDesc = (a, b) => {
  const ta = Date.parse(a.fechaIso ?? "") || 0;
  const tb = Date.parse(b.fechaIso ?? "") || 0;
  return tb - ta;
};

export const Audiovisual = () => {
  const { t } = useIdioma();
  const [searchParams, setSearchParams] = useSearchParams();
  // Un valor desconocido en `?ver=` cae en «Todo»: un enlace viejo tiene que seguir
  // llevando a alguna parte útil.
  const verParam = searchParams.get(PARAM_VISTA) ?? "";
  const ver = VISTAS[verParam] ? verParam : "todo";
  const vista = VISTAS[ver];
  /** Un texto de la vista actual (o de la que se indique): etiqueta, lateral, lista, unidad, vacio. */
  const textoDeVista = (campo, clave = ver) => t(`listados.alPunto.vistas.${clave}.${campo}`);

  const taxonomy = useTaxonomy();

  // El canal de YouTube: lo primero de la página. `null` mientras llega.
  const datosCanal = useCanal();
  const videos = datosCanal?.canal ? datosCanal.largos : [];
  const hayCanal = videos.length > 0;

  // `usePieces` trae un formato; aquí hacen falta dos. Dos peticiones en paralelo y
  // se juntan: es más simple que pedir todo el sitio y tirar cuatro formatos de seis.
  const entrevistas = usePieces({ format: "entrevista" });
  const podcasts = usePieces({ format: "podcast" });

  // La página no está lista hasta que respondan las dos y el canal: el orden por fecha
  // mezcla las listas, y los videos, al llegar tarde, empujaban «En la calle» hacia abajo.
  let status = "loading";
  if (entrevistas.status === "error" || podcasts.status === "error") status = "error";
  else if (entrevistas.status === "success" && podcasts.status === "success" && datosCanal) status = "success";
  const error = entrevistas.error ?? podcasts.error;
  const truncated = entrevistas.truncated || podcasts.truncated;

  const todas = useMemo(
    () => [...entrevistas.items, ...podcasts.items].sort(porFechaDesc),
    [entrevistas.items, podcasts.items]
  );

  // El alcance de la vista: lo que el filtro cuenta y lo que la rejilla pinta.
  const alcance = useMemo(
    () => (vista.formatoApi ? todas.filter((p) => p.formatoApi === vista.formatoApi) : todas),
    [todas, vista.formatoApi]
  );

  const tree = useMemo(
    () => ({
      geoTop: taxonomy.geoTop,
      regiones: taxonomy.regiones,
      ancestros: taxonomy.ancestros,
    }),
    [taxonomy.geoTop, taxonomy.regiones, taxonomy.ancestros]
  );

  const { temas, geos, query, results, setSelection, setQuery, isFiltered } =
    useContentFilter(alcance, tree);

  // «Lo último» es una posición, no un resultado: la entrevista más reciente en grande
  // y, a su lado, la columna de los últimos episodios del podcast -- como la portada
  // de un diario, con la noticia del día y la lista de lo recién llegado. En la vista
  // de un solo formato la columna sigue a la principal con lo siguiente de ese formato.
  // Con un filtro puesto todo esto se retira: entonces el lector busca, y lo que pide
  // es la lista de lo que coincide, no una portada.
  const { principal, laterales } = useMemo(() => {
    // Con el canal arriba, las piezas del panel van solo en rejilla: dos «Lo último»
    // en la misma página no dicen cuál es lo último.
    if (hayCanal || isFiltered || !alcance.length) return { principal: null, laterales: [] };
    const primera =
      alcance.find((p) => p.formatoApi === (vista.formatoApi ?? "entrevista")) ?? alcance[0];
    const columna = vista.formatoApi
      ? alcance.filter((p) => p.id !== primera.id)
      : alcance.filter((p) => p.formatoApi === "podcast" && p.id !== primera.id);
    return { principal: primera, laterales: columna.slice(0, EN_LA_COLUMNA) };
  }, [alcance, isFiltered, vista.formatoApi, hayCanal]);

  // Lo que ya está arriba no se repite en la rejilla.
  const resto = useMemo(() => {
    if (!principal) return results;
    const arriba = new Set([principal.id, ...laterales.map((p) => p.id)]);
    return results.filter((p) => !arriba.has(p.id));
  }, [results, principal, laterales]);

  const listingRef = useRef(null);
  const { visible, cargarMas, resetPage, to, total } = usePagedList(resto, POR_PAGINA, {
    scrollTo: listingRef,
    acumulado: true, entera: entrevistas.entera && podcasts.entera,
  });

  useMetaPagina({
    title: t("listados.alPunto.meta.titulo", { marca: BRAND.name }),
    description: t("listados.alPunto.meta.descripcion"),
  });

  // Cambiar de vista cambia el conjunto, así que la página vuelve a la primera. Se
  // reemplaza la entrada del historial en vez de apilar una: el control es una pestaña,
  // y volver atrás debería salir de la página, no deshacer pestaña a pestaña.
  const cambiarVista = useCallback(
    (clave) => {
      const next = new URLSearchParams(searchParams);
      if (clave === "todo") next.delete(PARAM_VISTA);
      else next.set(PARAM_VISTA, clave);
      next.delete("pagina");
      setSearchParams(next, { replace: true });
    },
    [searchParams, setSearchParams]
  );

  // Igual que en los listados por formato: la página cuatro del conjunto anterior no
  // significa nada en el nuevo.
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
      resetPage();
    },
    [setQuery, resetPage]
  );

  // Sólo se anuncia cuando la espera es lo bastante larga para merecerlo.
  const cargando = useDelayedFlag(status === "loading");

  // Los mismos huecos que un listado por formato, con el mismo criterio: el contexto
  // sale de la vista y de la selección, así que se espera al contenido. Los temas y
  // países van por slug, igual que en los listados (`contextoDeLaSeleccion`).
  useEspacios({
    espacios: [...ESPACIOS_DE_SITIO, ESPACIOS.LISTADO_PATROCINIO, ESPACIOS.LISTADO_NATIVO],
    contexto: {
      seccion: "audiovisual",
      formato: vista.formatoApi ?? undefined,
      ...contextoDeLaSeleccion({ temas, geos }, taxonomy),
    },
    listo: status === "success",
  });

  const tituloLista = isFiltered ? t("listados.alPunto.resultados") : textoDeVista("lista");
  // Piezas del panel (entrevistas o podcast) publicadas: sin ellas, ni pestañas ni lista.
  const hayPiezas = todas.length > 0;

  return (
    <main className={`se-blog se-articles se-alpunto${status === "loading" ? " se-cargando-pantalla" : ""}`} role="main">
      <section className="se-section se-articles__hero" aria-labelledby="alpunto-titulo">
        <div className="se-container">
          <div className="se-articles__head">
            {/* El mismo rótulo que el botón de la cabecera, en grande: el punto rojo de
                grabación titilando delante del nombre. Así la página se reconoce como
                el sitio al que lleva ese botón. Debajo, qué es. */}
            <h1 id="alpunto-titulo" className="se-articles__title se-alpunto__titulo">
              <span className="se-alpunto__rec" aria-hidden="true" />
              {t("nav.alPunto")}
            </h1>
            <p className="se-text-body se-articles__lead">{t("listados.alPunto.kicker")}</p>
          </div>

          {hayPiezas ? (
          <div className="se-alpunto__seg" role="group" aria-label={t("listados.alPunto.queVer")}>
            {Object.keys(VISTAS).map((clave) => (
              <button
                key={clave}
                type="button"
                className={`se-alpunto__seg-btn${clave === ver ? " se-alpunto__seg-btn--on" : ""}`}
                aria-pressed={clave === ver}
                onClick={() => cambiarVista(clave)}
              >
                {textoDeVista("etiqueta", clave)}
              </button>
            ))}
          </div>
          ) : null}
        </div>

        <div className="se-container">
          {status === "error" ? (
            <ErrorState title={t("listados.listado.errorSeccion")} error={error} />
          ) : null}

          {cargando ? <LoadingState title={t("listados.alPunto.cargando")} /> : null}

          {status === "success" ? (
            <>
              {/* Los filtros sólo significan algo con el árbol geográfico cargado, y
                  sólo vale la pena mostrarlos cuando hay algo que estrechar. */}
              {taxonomy.ready && alcance.length ? (
                <ContentExplorer
                  pieces={alcance}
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
                  scopeLabel={t("listados.listado.alcance", {
                    ambito: ver === "todo" ? "Al punto" : textoDeVista("etiqueta"),
                  })}
                />
              ) : null}

              {/* Formato C: la franja de patrocinio, encima del contenido, como en
                  los listados por formato. */}
              <EspacioPublicitario espacio={ESPACIOS.LISTADO_PATROCINIO} />

              {hayCanal ? <VideosDelCanal canal={datosCanal.canal} videos={videos} /> : null}

              {principal ? (
                <section className="se-alpunto__ultimo" aria-labelledby="alpunto-ultimo">
                  <h2 id="alpunto-ultimo" className="se-alpunto__h2">
                    {t("listados.alPunto.loUltimo")}
                  </h2>
                  <AudiovisualHero
                    principal={principal}
                    laterales={laterales}
                    tituloLateral={textoDeVista("lateral")}
                    // Sólo en «Todo»: en la vista de un formato la rejilla de abajo ya
                    // es esa lista completa.
                    enlaceLateral={
                      vista.formatoApi
                        ? undefined
                        : { to: "/audiovisual?ver=podcast", texto: t("listados.alPunto.verTodosEpisodios") }
                    }
                  />
                </section>
              ) : null}

              {hayPiezas || !hayCanal ? (
              <section
                className="se-listing se-alpunto__lista"
                aria-labelledby="alpunto-lista"
                ref={listingRef}
              >
                <h2 id="alpunto-lista" className="se-alpunto__h2">
                  {tituloLista}
                </h2>
                {visible.length ? (
                  // Cada tanda de «Cargar más» con su anuncio delante.
                  enTandas(visible, POR_PAGINA, POR_PAGINA).map((tanda, i) => (
                    <div key={tanda[0].id} className={i ? "se-tanda" : undefined}>
                      {i ? <AnuncioEntreTandas espacio={ESPACIOS.LISTADO_NATIVO} desde={i} /> : null}
                      <AudiovisualGrid items={tanda} />
                    </div>
                  ))
                ) : principal ? (
                  // Hay hero pero nada más debajo: no es un vacío, es que sólo hay
                  // una pieza de cada.
                  <p className="se-text-body se-listing__note">{t("listados.alPunto.esoEsTodo")}</p>
                ) : (
                  <EmptyState
                    title={isFiltered ? t("comun.sinResultados") : textoDeVista("vacio")}
                    description={
                      isFiltered
                        ? t("listados.listado.sinResultadosSeccion")
                        : t("listados.listado.seccionVacia")
                    }
                  />
                )}
              </section>
              ) : null}

              {/* Formato A: la tarjeta nativa, entre la rejilla y la paginación. */}
              <EspacioPublicitario espacio={ESPACIOS.LISTADO_NATIVO} variante="lista" />

              {truncated ? (
                <p className="se-text-body se-listing__note">{t("listados.listado.soloRecientes")}</p>
              ) : null}

              {hayPiezas ? (
                <CargarMas
                  mostradas={to}
                  total={total}
                  unidad={textoDeVista("unidad")}
                  onCargar={cargarMas}
                />
              ) : null}
            </>
          ) : null}
        </div>
      </section>

      {/* Los shorts del canal, como en la portada; después de los videos, que la empujaban. */}
      {hayCanal && status !== "loading" ? <EnLaCalle /> : null}
    </main>
  );
};
