import PropTypes from "prop-types";
import { useState } from "react";
import { ErrorState, LoadingState } from "../../../../ui";
import { adminErrorMessage } from "../../../../lib/adminErrorMessage";
import { ancla } from "../../../../lib/guias/guiaEntorno";
import {
  ALCANCES,
  CERTEZAS,
  CONFIANZAS,
  ESTADOS,
  SENALES,
  capasDe,
  conSigno,
  etiqueta,
  fechaCorta,
  numero,
  peso,
} from "../utils";
import { Banda, Incertidumbre, Tendencia } from "./Protagonistas";

/** El nombre de un asunto como botón: abre su ficha. */
export const BotonDeAsunto = ({ asunto, onAbrir, children }) => (
  <button type="button" className="se-ent-enlace" onClick={() => onAbrir(asunto.slug)}>
    {children ?? asunto.nombre}
  </button>
);

BotonDeAsunto.propTypes = {
  asunto: PropTypes.shape({ slug: PropTypes.string.isRequired, nombre: PropTypes.string }).isRequired,
  onAbrir: PropTypes.func.isRequired,
  children: PropTypes.node,
};
BotonDeAsunto.defaultProps = { children: null };

/** Una capa de un componente: su valor (o «sin datos») y cuánto pesa en la mezcla. */
const Capa = ({ capa }) => (
  <li className={capa.sinDato ? "is-vacia" : ""}>
    <span className="se-ent-capa__nombre">{capa.nombre}</span>
    <strong>{capa.sinDato ? "sin datos" : numero(capa.valor)}</strong>
    <span className="se-ent-capa__peso">
      {capa.sinDato
        ? capa.peso > 0
          ? `su ${peso(capa.peso)} se reparte`
          : "no entra"
        : `${peso(capa.peso)}${Math.abs(capa.efectivo - capa.peso) > 0.0005 ? ` → ${peso(capa.efectivo)}` : ""} de la mezcla`}
    </span>
  </li>
);

Capa.propTypes = { capa: PropTypes.object.isRequired };

const Componentes = ({ componentes, onAsunto }) => (
  <div className="se-ent-subbloque" {...ancla("componentes")}>
    <h3 className="se-ent-subtitulo">Componentes</h3>
    <ul className="se-ent-componentes">
      {componentes.map((c) => (
        <li key={c.id} className="se-ent-componente">
          <div className="se-ent-componente__cabeza">
            <strong>{c.nombre}</strong>
            <span className="se-ent-dato">pesa {peso(c.peso)}</span>
            <span className="se-ent-componente__valor">{numero(c.valor)}</span>
          </div>
          {c.que_mide ? <p className="se-ent-nota">{c.que_mide}</p> : null}
          <ul className="se-ent-capas">
            {capasDe(c).map((capa) => (
              <Capa key={capa.clave} capa={capa} />
            ))}
          </ul>
          <p className="se-ent-dato">
            Confianza {etiqueta(CONFIANZAS, c.confianza).toLowerCase()}
            {c.aportes?.length ? " · lo mueven: " : ""}
            {(c.aportes ?? []).map((a, k) => (
              <span key={a.asunto.slug}>
                {k ? ", " : ""}
                <BotonDeAsunto asunto={a.asunto} onAbrir={onAsunto} /> ({conSigno(a.valor)})
              </span>
            ))}
          </p>
        </li>
      ))}
    </ul>
  </div>
);

Componentes.propTypes = { componentes: PropTypes.arrayOf(PropTypes.object).isRequired, onAsunto: PropTypes.func.isRequired };

const Asuntos = ({ asuntos, onAsunto }) => (
  <div className="se-ent-subbloque" {...ancla("asuntos")}>
    <h3 className="se-ent-subtitulo">Los asuntos que la mueven</h3>
    {asuntos.length ? (
      <ul className="se-ent-asuntos">
        {asuntos.map((a) => (
          <li key={a.slug}>
            <span className={`se-ent-aporte${a.aporte < 0 ? " is-resta" : ""}`}>{conSigno(a.aporte)}</span>
            <span>
              <BotonDeAsunto asunto={a} onAbrir={onAsunto} />
              <span className="se-ent-dato">
                {etiqueta(ESTADOS, a.estado)} · {a.tipo?.codigo} {a.tipo?.nombre} ({conSigno(a.tipo?.puntos, 0)}) ·{" "}
                {etiqueta(ALCANCES, a.alcance)} · certeza {etiqueta(CERTEZAS, a.certeza_nivel).toLowerCase()}
                {a.ultima_fecha ? ` · último paso: ${fechaCorta(a.ultima_fecha, true)}` : ""}
              </span>
            </span>
          </li>
        ))}
      </ul>
    ) : (
      <p className="se-ent-nota">Ese día ningún asunto mueve esta área: el número sale solo de los datos.</p>
    )}
  </div>
);

Asuntos.propTypes = { asuntos: PropTypes.arrayOf(PropTypes.object).isRequired, onAsunto: PropTypes.func.isRequired };

const PUBLICACIONES_A_LA_VISTA = 8;

/** Las publicaciones del área, la más reciente primero; las ocho primeras a la vista. */
const Publicaciones = ({ publicaciones, onAsunto }) => {
  const [todas, setTodas] = useState(false);
  const vista = todas ? publicaciones : publicaciones.slice(0, PUBLICACIONES_A_LA_VISTA);
  return (
    <div className="se-ent-subbloque" {...ancla("publicaciones")}>
      <h3 className="se-ent-subtitulo">Publicaciones</h3>
      {publicaciones.length ? (
        <ul className="se-ent-publicaciones">
          {vista.map((p, k) => (
            // Una misma noticia puede sostener dos asuntos: va dos veces, una con cada uno.
            <li key={`${p.fecha}|${p.url ?? p.titulo}|${p.asunto?.slug ?? k}`}>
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
      {publicaciones.length > PUBLICACIONES_A_LA_VISTA ? (
        <button type="button" className="se-ent-enlace se-ent-mas" onClick={() => setTodas((t) => !t)} aria-expanded={todas}>
          {todas ? "Ver menos" : `Ver las ${publicaciones.length} publicaciones`}
        </button>
      ) : null}
    </div>
  );
};

Publicaciones.propTypes = { publicaciones: PropTypes.arrayOf(PropTypes.object).isRequired, onAsunto: PropTypes.func.isRequired };

/** Un área por dentro (`/areas/{id}`): cabecera, componentes, asuntos y publicaciones. */
export const DetalleDeArea = ({ pedido, onAsunto }) => {
  const datos = pedido.datos;
  if (pedido.estado === "error") {
    return <ErrorState title="No se pudo abrir el área." error={adminErrorMessage(pedido.error)} onRetry={pedido.recargar} />;
  }
  if (!datos) return <LoadingState title="Abriendo el área…" />;
  const { area } = datos;
  return (
    <div className="se-ent-detalle" aria-busy={pedido.estado === "cargando"}>
      <div className="se-ent-detalle__cabeza">
        <h3 className="se-ent-detalle__titulo">
          {area.nombre} <span className="se-ent-detalle__valor">{numero(area.valor)}</span>
        </h3>
        <Banda banda={area.banda} color={area.color} />
        <Tendencia tendencia={area.tendencia} />
        <Incertidumbre valor={area.incertidumbre?.valor} />
        <span className="se-ent-dato">Confianza {etiqueta(CONFIANZAS, area.confianza).toLowerCase()}</span>
      </div>
      {area.incertidumbre?.senales ? (
        <p className="se-ent-dato se-ent-senales">
          De qué sale la incertidumbre (cada señal, de 0 a 100):{" "}
          {Object.entries(area.incertidumbre.senales)
            .map(([k, v]) => `${etiqueta(SENALES, k).toLowerCase()} ${numero(v, 0)}`)
            .join(" · ")}
        </p>
      ) : null}
      <div className="se-ent-detalle__cuerpo">
        <Componentes componentes={datos.componentes ?? []} onAsunto={onAsunto} />
        <div>
          <Asuntos asuntos={datos.asuntos ?? []} onAsunto={onAsunto} />
          <Publicaciones publicaciones={datos.publicaciones ?? []} onAsunto={onAsunto} />
        </div>
      </div>
    </div>
  );
};

DetalleDeArea.propTypes = {
  pedido: PropTypes.shape({ estado: PropTypes.string, datos: PropTypes.object, error: PropTypes.any, recargar: PropTypes.func }).isRequired,
  onAsunto: PropTypes.func.isRequired,
};
