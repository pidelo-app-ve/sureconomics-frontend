import PropTypes from "prop-types";
import { ErrorState, LoadingState } from "../../../../ui";
import { adminErrorMessage } from "../../../../lib/adminErrorMessage";
import { ancla } from "../../../../lib/guias/guiaEntorno";
import {
  ALCANCES,
  CERTEZAS,
  CONFIANZAS,
  ESTADOS,
  IMPULSO_EXPLICA,
  SENALES,
  capasDe,
  conSigno,
  etiqueta,
  fechaCorta,
  numero,
  peso,
  pesoDeCapa,
} from "../utils";
import { BotonDeAsunto, TipoDeHecho } from "./BotonDeAsunto";
import { Banda, Incertidumbre, METODO, Tendencia } from "./Protagonistas";
import { PublicacionesDeArea } from "./PublicacionesDeArea";

/** Una capa de un componente: su valor (o «sin datos») y cuánto cuenta en la mezcla ese día. */
const Capa = ({ capa }) => (
  <li className={capa.sinDato ? "is-vacia" : ""}>
    <span className="se-ent-capa__nombre">{capa.nombre}</span>
    <strong>{capa.sinDato ? "sin datos" : numero(capa.valor)}</strong>
    <span className="se-ent-capa__peso">{pesoDeCapa(capa)}</span>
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
            <span className="se-ent-dato">pesa {peso(c.peso)} en el área</span>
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
            {c.aportes?.length ? " · lo empujan: " : ""}
            {(c.aportes ?? []).map((a, k) => (
              <span key={a.asunto.slug}>
                {k ? ", " : ""}
                <BotonDeAsunto asunto={a.asunto} onAbrir={onAsunto} /> (impulso {conSigno(a.valor)})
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
    <h3 className="se-ent-subtitulo">Los asuntos que la empujan</h3>
    {asuntos.length ? (
      <>
        <p className="se-ent-nota">{IMPULSO_EXPLICA}</p>
        <ul className="se-ent-asuntos">
          {asuntos.map((a) => (
            <li key={a.slug}>
              <span className={`se-ent-aporte${a.aporte < 0 ? " is-resta" : ""}`}>
                <span className="se-ent-aporte__rotulo">impulso</span> {conSigno(a.aporte)}
              </span>
              <span>
                <BotonDeAsunto asunto={a} onAbrir={onAsunto} />
                <span className="se-ent-dato">
                  {etiqueta(ESTADOS, a.estado)} · <TipoDeHecho codigo={a.tipo?.codigo} nombre={a.tipo?.nombre} puntos={a.tipo?.puntos} /> ·{" "}
                  {etiqueta(ALCANCES, a.alcance)} · certeza {etiqueta(CERTEZAS, a.certeza_nivel).toLowerCase()}
                  {a.ultima_fecha ? ` · último paso: ${fechaCorta(a.ultima_fecha, true)}` : ""}
                </span>
              </span>
            </li>
          ))}
        </ul>
      </>
    ) : (
      <p className="se-ent-nota">Ese día ningún asunto empuja esta área: el número sale solo de los datos.</p>
    )}
  </div>
);

Asuntos.propTypes = { asuntos: PropTypes.arrayOf(PropTypes.object).isRequired, onAsunto: PropTypes.func.isRequired };

/** Un área por dentro (`/areas/{id}`): cabecera, componentes, asuntos y publicaciones. */
export const DetalleDeArea = ({ pedido, metodo, onAsunto }) => {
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
        <Tendencia tendencia={area.tendencia} metodo={metodo} />
        <Incertidumbre valor={area.incertidumbre?.valor} metodo={metodo} />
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
          <PublicacionesDeArea publicaciones={datos.publicaciones ?? []} onAsunto={onAsunto} />
        </div>
      </div>
    </div>
  );
};

DetalleDeArea.propTypes = {
  pedido: PropTypes.shape({ estado: PropTypes.string, datos: PropTypes.object, error: PropTypes.any, recargar: PropTypes.func }).isRequired,
  metodo: METODO,
  onAsunto: PropTypes.func.isRequired,
};

DetalleDeArea.defaultProps = { metodo: null };
