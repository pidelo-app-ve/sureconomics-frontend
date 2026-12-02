import PropTypes from "prop-types";
import { useState } from "react";
import { ancla } from "../../../../lib/guias/guiaEntorno";
import { fechaCorta } from "../utils";
import { BotonDeAsunto } from "./BotonDeAsunto";

const A_LA_VISTA = 8;

/**
 * Las publicaciones de un área hasta ese día, la más reciente primero; las ocho primeras a
 * la vista. Las de contexto no mueven el número; las demás nombran el asunto que sostienen.
 */
export const PublicacionesDeArea = ({ publicaciones, onAsunto }) => {
  const [todas, setTodas] = useState(false);
  const vista = todas ? publicaciones : publicaciones.slice(0, A_LA_VISTA);
  return (
    <div className="se-ent-subbloque" {...ancla("publicaciones")}>
      <h3 className="se-ent-subtitulo">Publicaciones</h3>
      {publicaciones.length ? (
        <ul className="se-ent-publicaciones">
          {vista.map((p) => (
            <li key={`${p.fecha}|${p.url ?? p.titulo}`}>
              <span className="se-ent-dato">{fechaCorta(p.fecha, true)}</span>
              <span>
                {p.url ? (
                  <a href={p.url} target="_blank" rel="noopener noreferrer">
                    {p.titulo}
                    <span className="se-ent-oculto"> (se abre en otra pestaña)</span>
                  </a>
                ) : (
                  p.titulo
                )}
                <span className="se-ent-dato">
                  {p.fuente}
                  {p.contexto ? <span className="se-ent-etiqueta">Contexto: no mueve el número</span> : null}
                  {!p.contexto && p.asunto ? (
                    <>
                      {" · "}
                      <BotonDeAsunto asunto={p.asunto} onAbrir={onAsunto} />
                    </>
                  ) : null}
                </span>
              </span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="se-ent-nota">Todavía no hay publicaciones de esta área hasta ese día.</p>
      )}
      {publicaciones.length > A_LA_VISTA ? (
        <button type="button" className="se-ent-enlace se-ent-mas" onClick={() => setTodas((t) => !t)} aria-expanded={todas}>
          {todas ? "Ver menos" : `Ver las ${publicaciones.length} publicaciones`}
        </button>
      ) : null}
    </div>
  );
};

PublicacionesDeArea.propTypes = { publicaciones: PropTypes.arrayOf(PropTypes.object).isRequired, onAsunto: PropTypes.func.isRequired };
