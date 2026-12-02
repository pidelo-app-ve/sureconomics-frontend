import PropTypes from "prop-types";
import { ErrorState, LoadingState } from "../../../../ui";
import { ModalDelPanel } from "../../../../components/admin/ModalDelPanel";
import { adminErrorMessage } from "../../../../lib/adminErrorMessage";
import {
  ALCANCES,
  CERTEZAS,
  ESTADOS,
  IMPULSO_EXPLICA,
  INCERTIDUMBRES_DEL_TIPO,
  conSigno,
  curvaDeContribucion,
  duracionLegible,
  etiqueta,
  fechaLarga,
} from "../utils";
import { LeyendaDeRelaciones, Relacion, TipoDeHecho } from "./BotonDeAsunto";
import { Curva } from "./Curva";
import { METODO } from "./Protagonistas";

/** Un paso de la historia del asunto: fecha, qué pasó, con qué certeza, nota y fuente. */
const Paso = ({ paso }) => (
  <li className="se-ent-paso">
    <span className="se-ent-paso__fecha">{fechaLarga(paso.fecha)}</span>
    <span className="se-ent-paso__que">
      <strong>
        <Relacion relacion={paso.relacion} />
      </strong>
      {paso.estado ? ` · queda ${etiqueta(ESTADOS, paso.estado).toLowerCase()}` : ""}
      {paso.certeza_nivel ? ` · certeza ${etiqueta(CERTEZAS, paso.certeza_nivel).toLowerCase()}` : ""}
      {paso.alcance ? ` · alcance ${etiqueta(ALCANCES, paso.alcance).toLowerCase()}` : ""}
      {paso.tipo ? ` · cambia de tipo de hecho (${paso.tipo})` : ""}
    </span>
    {paso.nota ? <span className="se-ent-nota">{paso.nota}</span> : null}
    {paso.publicacion ? (
      <span className="se-ent-dato">
        {paso.publicacion.url ? (
          <a href={paso.publicacion.url} target="_blank" rel="noopener noreferrer">
            {paso.publicacion.titulo}
            <span className="se-ent-oculto"> (se abre en otra pestaña)</span>
          </a>
        ) : (
          paso.publicacion.titulo
        )}
        {paso.publicacion.fuente ? ` · ${paso.publicacion.fuente}` : ""}
      </span>
    ) : (
      <span className="se-ent-dato">Sin publicación enlazada</span>
    )}
  </li>
);

Paso.propTypes = { paso: PropTypes.object.isRequired };

/**
 * Lo de dentro de la ficha, ya cargado. Todo es del día elegido (`?fecha=`): su estado de
 * ese día y su historia hasta entonces. Si no es el último día, se dice cuál es.
 */
const Ficha = ({ datos, fecha, esUltimo, metodo, nombresDeArea }) => {
  const { asunto, estados = [], contribucion = [] } = datos;
  const curva = curvaDeContribucion(contribucion);
  const tipo = asunto.tipo ?? {};
  const duracion = duracionLegible(tipo.duracion, metodo?.duraciones) ?? tipo.duracion ?? "—";
  return (
    <div className="se-ent-ficha">
      <dl className="se-ent-pares">
        <div>
          <dt>Tipo de hecho (y sus puntos en el catálogo)</dt>
          <dd>
            <TipoDeHecho codigo={tipo.codigo} nombre={tipo.nombre} puntos={tipo.puntos} />
          </dd>
        </div>
        <div>
          <dt>{esUltimo || !fecha ? "Ahora" : `El ${fechaLarga(fecha)}`}</dt>
          <dd>
            {etiqueta(ESTADOS, asunto.estado)} · alcance {etiqueta(ALCANCES, asunto.alcance).toLowerCase()} · certeza{" "}
            {etiqueta(CERTEZAS, asunto.certeza_nivel).toLowerCase()}
          </dd>
        </div>
        <div>
          <dt>Áreas</dt>
          <dd>{(asunto.areas ?? []).map((id) => nombresDeArea[id] ?? id).join(", ") || "—"}</dd>
        </div>
        <div>
          <dt>Cuánto dura su efecto</dt>
          <dd>
            {duracion}
            {tipo.incertidumbre ? ` · incertidumbre ${etiqueta(INCERTIDUMBRES_DEL_TIPO, tipo.incertidumbre)}` : ""}
          </dd>
        </div>
      </dl>
      <h3 className="se-ent-subtitulo">Su impulso, día a día (en puntos del catálogo de hechos)</h3>
      <p className="se-ent-nota">{IMPULSO_EXPLICA}</p>
      {curva.fechas.length ? (
        <Curva
          fechas={curva.fechas}
          series={curva.series}
          cero
          fechaElegida={fecha}
          alto={180}
          etiqueta={`Impulso de «${asunto.nombre}», día a día, en puntos del catálogo de hechos`}
          describir={(i) => [`Impulso: ${conSigno(curva.series[0].valores[i], 2)} puntos del catálogo`]}
        />
      ) : (
        <p className="se-ent-nota">Todavía no tenía impulso en el periodo calculado.</p>
      )}
      <h3 className="se-ent-subtitulo">La historia, paso a paso</h3>
      <ol className="se-ent-pasos">
        {estados.map((p, k) => (
          <Paso key={`${p.fecha}|${k}`} paso={p} />
        ))}
      </ol>
      <LeyendaDeRelaciones relaciones={estados.map((p) => p.relacion)} />
      {asunto.origen === "prototipo" ? <p className="se-ent-nota">Cargado de los datos de prueba del prototipo.</p> : null}
    </div>
  );
};

Ficha.propTypes = {
  datos: PropTypes.shape({ asunto: PropTypes.object.isRequired, estados: PropTypes.array, contribucion: PropTypes.array }).isRequired,
  fecha: PropTypes.string,
  esUltimo: PropTypes.bool.isRequired,
  metodo: METODO,
  nombresDeArea: PropTypes.object.isRequired,
};
Ficha.defaultProps = { fecha: null, metodo: null };

/** Lo que va en la ventana según cómo fue el pedido. Un 404: ese día el asunto aún no existía. */
const Contenido = ({ pedido, fecha, ...resto }) => {
  if (pedido.estado === "error" && pedido.error?.status === 404) {
    return <p className="se-ent-nota">El {fechaLarga(fecha)} este asunto todavía no había empezado.</p>;
  }
  if (pedido.estado === "error") {
    return <ErrorState title="No se pudo abrir el asunto." error={adminErrorMessage(pedido.error)} onRetry={pedido.recargar} />;
  }
  if (pedido.estado === "cargando" || !pedido.datos) return <LoadingState title="Abriendo el asunto…" />;
  return <Ficha datos={pedido.datos} fecha={fecha} {...resto} />;
};

Contenido.propTypes = { pedido: PropTypes.object.isRequired, fecha: PropTypes.string };
Contenido.defaultProps = { fecha: null };

/**
 * La ficha de un asunto (`/asuntos/{slug}?fecha=`), en una ventana sobre la página: su línea
 * de tiempo hasta el día elegido y la curva de su impulso. Se abre al tocar un asunto.
 */
export const FichaDeAsunto = ({ abierto, pedido, fecha, esUltimo, metodo, nombresDeArea, onCerrar }) => {
  // Mientras llega otro asunto, el de antes no se enseña (ni su nombre).
  const nombre = pedido.estado === "listo" ? pedido.datos?.asunto?.nombre : null;
  return (
    <ModalDelPanel
      abierto={abierto}
      titulo={nombre ?? "Asunto"}
      subtitulo={nombre ? "La historia de este asunto y la fuerza con que empujó, día a día." : null}
      onCerrar={onCerrar}
      ancho="ancho"
    >
      <Contenido pedido={pedido} fecha={fecha} esUltimo={esUltimo} metodo={metodo} nombresDeArea={nombresDeArea} />
    </ModalDelPanel>
  );
};

FichaDeAsunto.propTypes = {
  abierto: PropTypes.bool.isRequired,
  pedido: PropTypes.shape({ estado: PropTypes.string, datos: PropTypes.object, error: PropTypes.any, recargar: PropTypes.func }).isRequired,
  fecha: PropTypes.string,
  esUltimo: PropTypes.bool,
  metodo: METODO,
  nombresDeArea: PropTypes.object.isRequired,
  onCerrar: PropTypes.func.isRequired,
};

FichaDeAsunto.defaultProps = { fecha: null, esUltimo: true, metodo: null };
