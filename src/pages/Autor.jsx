import { useParams } from "react-router-dom";
import "../styles/autor.css";
import { Enlace } from "../components/Enlace";
import { FichaDeAutor } from "../components/institutional/FichaDeAutor";
import { ObraDeAutor } from "../components/institutional/ObraDeAutor";
import { useEquipo } from "../features/autores";
import { useIdioma } from "../i18n/ProveedorIdioma";
import { useMetaPagina } from "../i18n/useMetaPagina";
import { esDelEquipo, metaDeAutor } from "../lib/autores";
import { ErrorState, LoadingState } from "../ui";

/**
 * La página de quien firma: quién es, qué hace aquí, de qué escribe y lo que ha publicado.
 * Llega ya escrita en el HTML (`api/equipo.js`), que es lo que lee Google; aquí se pinta
 * igual. La ficha se escribe en el panel («Equipo y autores»).
 */
export const Autor = () => {
  const { slug } = useParams();
  const { t, lang } = useIdioma();
  const { personas, error, reintentar } = useEquipo();
  // Quien no tiene biografía ni piezas no tiene página: sería una hoja en blanco.
  const autor = personas?.find((p) => p.slug === slug && p.con_pagina) ?? null;
  const noExiste = Boolean(personas) && !autor;
  const meta = autor
    ? metaDeAutor(autor, lang)
    : { titulo: noExiste ? t("paginas.autor.noExiste") : t("nav.quienesSomos"), descripcion: "" };
  useMetaPagina({ title: meta.titulo, description: meta.descripcion, noEncontrada: noExiste, noindex: lang === "en" });

  return (
    <main className="se-blog se-autor" role="main">
      <div className="se-container">
        {autor ? (
          <>
            <nav className="se-autor__migas" aria-label={t("paginas.autor.ubicacion")}>
              <Enlace to="/">{t("nav.inicio")}</Enlace>
              {esDelEquipo(autor) ? (
                <>
                  <span aria-hidden="true"> › </span>
                  <Enlace to="/quienes-somos">{t("nav.quienesSomos")}</Enlace>
                </>
              ) : null}
            </nav>
            <FichaDeAutor autor={autor} />
            <ObraDeAutor key={autor.slug} autor={autor} />
          </>
        ) : null}
        {error ? <ErrorState error={error} onRetry={reintentar} /> : null}
        {!autor && !error && !noExiste ? <LoadingState /> : null}
        {noExiste ? (
          <>
            <h1 className="se-autor__nombre">{t("paginas.autor.noExiste")}</h1>
            <p className="se-autor__migas">
              <Enlace to="/quienes-somos">{t("nav.quienesSomos")}</Enlace>
            </p>
          </>
        ) : null}
      </div>
    </main>
  );
};
