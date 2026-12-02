import PropTypes from "prop-types";
import { ancla } from "../../../../lib/guias/guiaLectura";
import { FORMATO_META } from "../../../../lib/pieza";
import { CIFRAS, enlaceDePublicacion, firmaDePublicacion } from "../lecturaUtils";
import { fechaCorta, numero } from "../utils";
import { HechoLeido } from "./HechoLeido";

/** La sección del sitio donde vive cada formato («noticia» → «noticias»). */
const seccionDe = (formato) => FORMATO_META[formato]?.slug;

const ESTADOS_DE_LECTURA = { ajena: "No trata de Venezuela: no entra al termómetro.", error: "La IA no pudo leerla." };

/** Los datos que trae la noticia y la IA anotó (todavía no entran al cálculo). */
const Cifras = ({ cifras }) => (
  <div className="se-lec-cifras">
    <p>Cifras que anotó la IA:</p>
    <ul>
      {cifras.map((c) => (
        <li key={`${c.indicador}|${c.fecha}|${c.valor}`}>
          {CIFRAS[c.indicador] ?? c.indicador}: <strong className="se-ent-num">{numero(c.valor, Number.isInteger(c.valor) ? 0 : 2)}</strong>
          {c.fecha ? ` · ${fechaCorta(c.fecha, true)}` : ""}
          {c.fuente_citada ? ` · ${c.fuente_citada}` : ""}
        </li>
      ))}
    </ul>
  </div>
);

Cifras.propTypes = { cifras: PropTypes.array.isRequired };

/**
 * Una noticia leída: su título (enlazado si su dirección es de fiar), cómo la resumió la
 * IA y cada cosa que encontró en ella (`HechoLeido`). `primera` marca la de arriba de la
 * lista, donde se para la guía.
 */
export const PublicacionLeida = ({ publicacion, areas, primera, ocupado, onAprobar, onCorregir, onDescartar }) => {
  const enlace = enlaceDePublicacion(publicacion, seccionDe);
  const firma = firmaDePublicacion(publicacion);
  const primerHecho = publicacion.evidencias.find((e) => !e.sin_hecho)?.id;
  return (
    <article className="se-ent-bloque se-lec-pub" {...ancla(primera && "noticia")}>
      <header className="se-lec-pub__cabeza">
        <p className="se-ent-dato">
          {fechaCorta(publicacion.fecha, true)}
          {publicacion.formato && publicacion.formato !== "titular" ? ` · ${publicacion.formato}` : ""}
          {firma ? ` · ${firma}` : ""}
          {publicacion.fuentes > 0 ? ` · cita ${publicacion.fuentes} fuente${publicacion.fuentes === 1 ? "" : "s"}` : ""}
        </p>
        <h3 className="se-lec-pub__titulo">
          {enlace ? (
            <a className="se-ent-enlace" href={enlace} target="_blank" rel="noopener noreferrer">
              {publicacion.titulo}
            </a>
          ) : (
            publicacion.titulo
          )}
        </h3>
        {publicacion.resumen && <p className="se-lec-pub__resumen">La IA la resumió así: {publicacion.resumen}</p>}
      </header>
      {ESTADOS_DE_LECTURA[publicacion.estado] && (
        <p className="se-lec-hecho se-lec-hecho--contexto">
          {ESTADOS_DE_LECTURA[publicacion.estado]}
          {publicacion.error ? ` (${publicacion.error})` : ""}
        </p>
      )}
      {publicacion.evidencias.map((evidencia) => (
        <HechoLeido
          key={evidencia.id}
          evidencia={evidencia}
          areas={areas}
          primero={primera && evidencia.id === primerHecho}
          ocupado={ocupado === evidencia.id}
          onAprobar={onAprobar}
          onCorregir={onCorregir}
          onDescartar={onDescartar}
        />
      ))}
      {publicacion.cifras.length > 0 && <Cifras cifras={publicacion.cifras} />}
    </article>
  );
};

PublicacionLeida.propTypes = {
  publicacion: PropTypes.object.isRequired,
  areas: PropTypes.array,
  primera: PropTypes.bool,
  ocupado: PropTypes.oneOfType([PropTypes.number, PropTypes.string]),
  onAprobar: PropTypes.func.isRequired,
  onCorregir: PropTypes.func.isRequired,
  onDescartar: PropTypes.func.isRequired,
};
