import PropTypes from "prop-types";
import { useState } from "react";
import { ErrorState, LoadingState } from "../../../../ui";
import { adminErrorMessage } from "../../../../lib/adminErrorMessage";
import { ancla } from "../../../../lib/guias/guiaEntorno";
import { bandaDe, curvaDeHistoria, esNumero, fechaCorta, nombreDeTipo, numero } from "../utils";
import { BotonDeAsunto, LeyendaDeRelaciones, Relacion, TipoDeHecho } from "./BotonDeAsunto";
import { Curva } from "./Curva";
import { METODO } from "./Protagonistas";

const HITOS_A_LA_VISTA = 8;

/**
 * Los hitos en lista, el más reciente primero: cada uno abre la ficha de su asunto. El
 * umbral (`hitos_desde`) y el nombre de cada tipo salen del método; sin él, no se dicen.
 */
const ListaDeHitos = ({ hitos, metodo, onAsunto }) => {
  const [todos, setTodos] = useState(false);
  const ordenados = [...hitos].sort((a, b) => (a.fecha < b.fecha ? 1 : -1));
  const vista = todos ? ordenados : ordenados.slice(0, HITOS_A_LA_VISTA);
  const desde = esNumero(metodo?.hitos_desde) ? `los hechos de ±${numero(metodo.hitos_desde, 0)} puntos o más` : "los hechos más grandes";
  if (!hitos.length) return <p className="se-ent-nota">En este periodo no hubo hitos ({desde}).</p>;
  return (
    <>
      <h3 className="se-ent-subtitulo">Hitos: {desde}</h3>
      <ul className="se-ent-hitos">
        {vista.map((h) => (
          <li key={`${h.fecha}|${h.asunto?.slug}|${h.relacion}`}>
            <span className="se-ent-dato">{fechaCorta(h.fecha, true)}</span>
            <span>
              {h.asunto ? <BotonDeAsunto asunto={h.asunto} onAbrir={onAsunto} /> : null}
              <span className="se-ent-dato">
                <TipoDeHecho codigo={h.tipo} nombre={nombreDeTipo(h.tipo, metodo?.catalogo)} puntos={h.puntos} /> ·{" "}
                <Relacion relacion={h.relacion} />
              </span>
            </span>
          </li>
        ))}
      </ul>
      <LeyendaDeRelaciones relaciones={vista.map((h) => h.relacion)} />
      {ordenados.length > HITOS_A_LA_VISTA ? (
        <button type="button" className="se-ent-enlace se-ent-mas" onClick={() => setTodos((t) => !t)} aria-expanded={todos}>
          {todos ? "Ver menos" : `Ver los ${ordenados.length} hitos`}
        </button>
      ) : null}
    </>
  );
};

ListaDeHitos.propTypes = { hitos: PropTypes.arrayOf(PropTypes.object).isRequired, metodo: METODO, onAsunto: PropTypes.func.isRequired };
ListaDeHitos.defaultProps = { metodo: null };

/**
 * La curva histórica: el número general con la lectura propia de fondo y los hitos, o la
 * curva de un área (`curva`, el id; vacío, la general). Tocar un punto lleva a ese día.
 */
export const Historia = ({ pedido, areas, curva, onCurva, metodo, fecha, onFecha, onAsunto }) => {
  const semaforo = metodo?.semaforo ?? null;
  const nombreDe = (id) => areas.find((a) => a.id === id)?.nombre ?? id;
  const datos = pedido.datos ? curvaDeHistoria(pedido.datos) : null;
  const titulo = curva ? `Curva de ${nombreDe(curva)}` : "Curva del número general";
  const describir = (i) => {
    const valor = datos.series[datos.series.length - 1].valores[i];
    const lineas = [`${curva ? nombreDe(curva) : "General"}: ${numero(valor)} · ${bandaDe(valor, semaforo)?.banda ?? ""}`];
    if (!curva && datos.series.length > 1) lineas.push(`Lectura propia: ${numero(datos.series[0].valores[i])}`);
    const delDia = datos.hitos.find((h) => h.i === i);
    if (delDia) lineas.push(...delDia.hitos.map((h) => `◆ ${h.asunto?.nombre ?? h.tipo}`));
    return lineas;
  };

  return (
    <section className="se-ent-bloque" aria-labelledby="se-ent-historia-t" {...ancla("historia")}>
      <div className="se-ent-bloque__cabeza">
        <h2 className="se-ent-bloque__titulo" id="se-ent-historia-t">
          {titulo}
        </h2>
        <label className="se-ent-campo">
          <span>Curva de</span>
          <select className="se-form-control" value={curva} onChange={(e) => onCurva(e.target.value)}>
            <option value="">Número general</option>
            {areas.map((a) => (
              <option key={a.id} value={a.id}>
                {a.nombre}
              </option>
            ))}
          </select>
        </label>
      </div>
      {pedido.estado === "error" ? (
        <ErrorState title="No se pudo cargar la curva." error={adminErrorMessage(pedido.error)} onRetry={pedido.recargar} />
      ) : !datos ? (
        <LoadingState title="Cargando la curva…" />
      ) : (
        <div aria-busy={pedido.estado === "cargando"}>
          <ul className="se-ent-leyenda">
            <li className="se-ent-leyenda__valor">{curva ? nombreDe(curva) : "Número general"}</li>
            {!curva ? <li className="se-ent-leyenda__propia">Lectura propia</li> : null}
            {datos.hitos.length ? <li className="se-ent-leyenda__hito">Hito</li> : null}
            <li className="se-ent-leyenda__elegida">Día elegido</li>
          </ul>
          <Curva
            fechas={datos.fechas}
            series={datos.series}
            franjas={semaforo}
            hitos={datos.hitos}
            fechaElegida={fecha}
            onElegir={onFecha}
            etiqueta={`${titulo}, del ${fechaCorta(datos.fechas[0], true)} al ${fechaCorta(datos.fechas[datos.fechas.length - 1], true)}`}
            describir={describir}
          />
          <ListaDeHitos hitos={pedido.datos.hitos ?? []} metodo={metodo} onAsunto={onAsunto} />
        </div>
      )}
    </section>
  );
};

Historia.propTypes = {
  pedido: PropTypes.shape({ estado: PropTypes.string, datos: PropTypes.object, error: PropTypes.any, recargar: PropTypes.func }).isRequired,
  areas: PropTypes.arrayOf(PropTypes.shape({ id: PropTypes.string, nombre: PropTypes.string })).isRequired,
  curva: PropTypes.string.isRequired,
  onCurva: PropTypes.func.isRequired,
  metodo: METODO,
  fecha: PropTypes.string,
  onFecha: PropTypes.func.isRequired,
  onAsunto: PropTypes.func.isRequired,
};

Historia.defaultProps = { metodo: null, fecha: null };
