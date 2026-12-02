import PropTypes from "prop-types";
import { ancla } from "../../../../lib/guias/guiaDatos";
import { destinoDe, estadoDelDato, valorConUnidad } from "../datosUtils";
import { fechaCorta, numero } from "../utils";

/** Las últimas lecturas de un indicador, de la más nueva a la más vieja. */
const Recientes = ({ indicador }) => (
  <details className="se-dat-recientes">
    <summary>
      Ver sus {indicador.recientes.length} lecturas más recientes (de {indicador.lecturas})
    </summary>
    <ul>
      {indicador.recientes.map((l) => (
        <li key={l.id}>
          <strong className="se-ent-num">{valorConUnidad(l.valor, indicador.unidad)}</strong> · dato del {fechaCorta(l.fecha_dato, true)} · se supo el{" "}
          {fechaCorta(l.fecha_publicacion, true)}
          {l.corrige ? " · corrige uno anterior" : ""}
          {l.nota ? ` · ${l.nota}` : ""}
          {l.url && /^https?:\/\//i.test(l.url) && (
            <>
              {" · "}
              <a className="se-ent-enlace" href={l.url} target="_blank" rel="noopener noreferrer">
                fuente
              </a>
            </>
          )}
        </li>
      ))}
    </ul>
  </details>
);

Recientes.propTypes = { indicador: PropTypes.object.isRequired };

/**
 * Un indicador en «Datos»: qué es y a dónde va, su último dato con su estado (vigente,
 * vencido o sin dato), los puntos que da de 0 a 100 si entra a un área, de dónde viene y
 * el botón de cargar uno a mano. `primero` marca el de arriba, donde se para la guía.
 */
export const IndicadorDeDatos = ({ indicador, primero, onCargar }) => {
  const estado = estadoDelDato(indicador);
  const { ultima } = indicador;
  return (
    <article className={`se-dat-ind se-dat-ind--${estado.clave}`} {...ancla(primero && "indicador")}>
      <div className="se-dat-ind__que">
        <h4 className="se-dat-ind__nombre">{indicador.nombre}</h4>
        <p className="se-ent-dato">{destinoDe(indicador)}</p>
        <p className="se-ent-dato">
          {indicador.fuente ?? "Sin fuente fija"} · {indicador.automatico ? "se trae solo" : "se carga a mano o llega con las noticias"}
        </p>
      </div>
      <div className="se-dat-ind__dato">
        <p className="se-dat-ind__valor se-ent-num">{ultima ? valorConUnidad(ultima.valor, indicador.unidad) : "—"}</p>
        {ultima && (
          <p className="se-ent-dato">
            Dato del {fechaCorta(ultima.fecha_dato, true)} · se supo el {fechaCorta(ultima.fecha_publicacion, true)}
          </p>
        )}
        <p className="se-dat-ind__estado">
          <span className="se-dat-chip">{estado.texto}</span>
          {indicador.puntos !== null && indicador.puntos !== undefined && !indicador.vencida && (
            <span className="se-ent-dato"> da {numero(indicador.puntos, 0)} puntos de 100</span>
          )}
        </p>
      </div>
      <div className="se-dat-ind__accion">
        <button type="button" className="se-btn se-btn--small se-btn--secondary" onClick={() => onCargar(indicador)}>
          Cargar un dato
        </button>
      </div>
      {indicador.recientes.length > 0 && <Recientes indicador={indicador} />}
    </article>
  );
};

IndicadorDeDatos.propTypes = {
  indicador: PropTypes.shape({
    id: PropTypes.string.isRequired,
    nombre: PropTypes.string.isRequired,
    unidad: PropTypes.string,
    fuente: PropTypes.string,
    automatico: PropTypes.bool,
    ultima: PropTypes.object,
    vencida: PropTypes.bool,
    puntos: PropTypes.number,
    lecturas: PropTypes.number,
    recientes: PropTypes.array.isRequired,
  }).isRequired,
  primero: PropTypes.bool,
  onCargar: PropTypes.func.isRequired,
};
