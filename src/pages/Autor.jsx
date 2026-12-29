import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import "../styles/autor.css";
import { Enlace } from "../components/Enlace";
import { autorPorSlug, firmasDe, metaDeAutor } from "../config/autores";
import { useIdioma } from "../i18n/ProveedorIdioma";
import { useMetaPagina } from "../i18n/useMetaPagina";
import { geoPrincipal } from "../lib/contentFilter";
import { piezasFromApi, rutaDePieza } from "../lib/pieza";
import { getFotosDelEquipo, getPieces } from "../services/publicContentService";
import { TituloDePieza } from "../ui/TituloDePieza";

/** Las mismas que manda el HTML del servidor (`api/equipo.js`). */
const CUANTAS = 30;

/**
 * La página de quien firma: quién es, su cargo, su LinkedIn y lo que ha publicado. Llega ya
 * escrita en el HTML (`api/equipo.js`), que es lo que lee Google; aquí se pinta igual y con
 * su foto. La ficha de cada persona vive en `src/config/autores.js`.
 */
export const Autor = () => {
  const { slug } = useParams();
  const { t, lang } = useIdioma();
  const autor = autorPorSlug(slug);
  const [filas, setFilas] = useState(null);
  const [foto, setFoto] = useState("");
  const meta = autor ? metaDeAutor(autor, lang) : { titulo: t("paginas.autor.noExiste"), descripcion: "" };
  useMetaPagina({ title: meta.titulo, description: meta.descripcion, noEncontrada: !autor, noindex: lang === "en" });

  useEffect(() => {
    if (!autor) return undefined;
    let vivo = true;
    setFilas(null);
    setFoto("");
    getPieces({ firma: firmasDe(autor), limit: CUANTAS })
      .then((r) => vivo && setFilas(r.filas))
      .catch(() => vivo && setFilas([]));
    if (autor.fotoId) getFotosDelEquipo().then((fotos) => vivo && setFoto(fotos[autor.fotoId] || ""));
    return () => {
      vivo = false;
    };
  }, [autor]);

  if (!autor) {
    return (
      <main className="se-blog se-autor" role="main">
        <div className="se-container">
          <h1 className="se-autor__nombre">{t("paginas.autor.noExiste")}</h1>
          <p>
            <Enlace to="/quienes-somos">{t("nav.quienesSomos")}</Enlace>
          </p>
        </div>
      </main>
    );
  }
  const piezas = filas ? piezasFromApi(filas) : null;
  return (
    <main className="se-blog se-autor" role="main">
      <div className="se-container">
        <nav className="se-autor__migas" aria-label={t("nav.quienesSomos")}>
          <Enlace to="/quienes-somos">{t("nav.quienesSomos")}</Enlace>
        </nav>
        <header className="se-autor__cabeza">
          {foto ? <img className="se-autor__foto" src={foto} alt="" width="120" height="120" /> : null}
          <div>
            <h1 className="se-autor__nombre">{autor.nombre}</h1>
            <p className="se-autor__cargo">{autor.cargo[lang]}</p>
            <p className="se-autor__bio">{autor.bio?.[lang] ?? autor.linea[lang]}</p>
            {autor.linkedin ? (
              <p>
                <a className="se-autor__perfil" href={autor.linkedin} target="_blank" rel="noopener noreferrer me">
                  {t("paginas.autor.perfil")}
                </a>
              </p>
            ) : null}
          </div>
        </header>
        <section aria-labelledby="autor-piezas">
          <h2 id="autor-piezas" className="se-autor__titulo">
            {t("paginas.autor.piezas")}
          </h2>
          {piezas?.length ? (
            <ul className="se-newslist">
              {piezas.map((p) => (
                <li key={p.slug} className="se-newslist__row">
                  <Enlace to={rutaDePieza(p)} className="se-newslist__title">
                    <TituloDePieza pieza={p} />
                  </Enlace>
                  <span className="se-newslist__meta">
                    <span className="se-newslist__geo">{geoPrincipal(p)}</span>
                    <span aria-hidden="true"> · </span>
                    <time className="se-newslist__date" dateTime={p.fechaIso ?? undefined}>{p.fecha}</time>
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="se-autor__vacio" aria-busy={piezas === null}>
              {piezas ? t("paginas.autor.sinPiezas") : null}
            </p>
          )}
          <p>
            <Enlace to="/articulos?formato=noticias">{t("paginas.autor.verTodo")}</Enlace>
          </p>
        </section>
      </div>
    </main>
  );
};
