import PropTypes from "prop-types";
import { useEffect, useState } from "react";
import { adminErrorMessage } from "../../../lib/adminErrorMessage";
import { duracionReloj } from "../../../lib/youtube";
import { sinTildes } from "./utils";
import { videosDelCanal } from "./api";

/** Con más de estos, el selector trae buscador. */
const CON_BUSCADOR = 6;

const fechaCorta = (iso) => {
  const fecha = iso ? new Date(iso) : null;
  if (!fecha || Number.isNaN(fecha.getTime())) return "";
  return fecha.toLocaleDateString("es", { day: "numeric", month: "short", year: "numeric" });
};

/**
 * Los videos del canal de YouTube de la casa, para elegir el de portada: los mismos que
 * la portada enseña en «Nuestro canal» y «En la calle», que el reloj trae cada hora. Cada
 * uno con su miniatura (la copia nuestra, no la de YouTube), título, fecha y duración.
 */
export const SelectorDeVideos = ({ elegido, ocupado, onElegir }) => {
  const [estado, setEstado] = useState({ cargando: true, error: "", canal: null, videos: [] });
  const [buscar, setBuscar] = useState("");

  useEffect(() => {
    let vigente = true;
    videosDelCanal()
      .then((datos) => {
        if (vigente) setEstado({ cargando: false, error: "", canal: datos?.canal ?? null, videos: datos?.videos ?? [] });
      })
      .catch((err) => {
        if (vigente) setEstado({ cargando: false, error: adminErrorMessage(err, "No se pudieron traer los videos del canal."), canal: null, videos: [] });
      });
    return () => {
      vigente = false;
    };
  }, []);

  if (estado.cargando) return <p className="se-videoportada__nota">Cargando los videos del canal…</p>;
  if (estado.error) return <p className="se-asset__error" role="alert">{estado.error}</p>;
  if (!estado.canal) {
    return (
      <p className="se-videoportada__nota">
        Todavía no hay un canal de YouTube elegido (se elige en «Canal de YouTube»). Mientras tanto, pegue el enlace del video aquí debajo.
      </p>
    );
  }
  if (!estado.videos.length) {
    return <p className="se-videoportada__nota">El canal aún no tiene videos guardados. Pegue el enlace del video aquí debajo.</p>;
  }

  const aguja = sinTildes(buscar.trim());
  const lista = aguja ? estado.videos.filter((v) => sinTildes(v.titulo).includes(aguja)) : estado.videos;

  return (
    <div className="se-videoportada__selector">
      <p className="se-videoportada__nota">
        Los últimos videos de <strong>{estado.canal.nombre}</strong>. Toque uno para ponerlo de portada.
      </p>
      {estado.videos.length > CON_BUSCADOR ? (
        <input
          type="search"
          className="se-form-control se-videoportada__buscar"
          value={buscar}
          onChange={(e) => setBuscar(e.target.value)}
          placeholder="Buscar por título"
          aria-label="Buscar un video del canal por su título"
        />
      ) : null}
      {lista.length ? (
        <ul className="se-videoportada__lista">
          {lista.map((v) => {
            const dura = duracionReloj(v.duracion);
            const puesto = elegido === v.enlace;
            return (
              <li key={v.id}>
                <button
                  type="button"
                  className={`se-videoportada__video${puesto ? " is-puesto" : ""}`}
                  onClick={() => onElegir(v)}
                  disabled={ocupado}
                  aria-pressed={puesto}
                >
                  <span className="se-videoportada__mini">
                    <img src={v.portada} srcSet={v.portada_srcset || undefined} sizes="160px" alt="" loading="lazy" decoding="async" />
                    {dura ? <span className="se-videoportada__dura">{dura}</span> : null}
                  </span>
                  <span className="se-videoportada__texto">
                    <span className="se-videoportada__titulo">{v.titulo || "Sin título"}</span>
                    <span className="se-videoportada__meta">
                      {[fechaCorta(v.publicado), v.tipo === "short" ? "Short (vertical)" : null, puesto ? "Es el de ahora" : null]
                        .filter(Boolean)
                        .join(" · ")}
                    </span>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="se-videoportada__nota">Ningún video del canal tiene «{buscar.trim()}» en el título.</p>
      )}
    </div>
  );
};

SelectorDeVideos.propTypes = {
  /** El enlace del video que la pieza ya tiene, para marcarlo en la lista. */
  elegido: PropTypes.string,
  ocupado: PropTypes.bool,
  onElegir: PropTypes.func.isRequired,
};
