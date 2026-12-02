import PropTypes from "prop-types";
import { ErrorState, LoadingState } from "../../../../ui";
import { ModalDelPanel } from "../../../../components/admin/ModalDelPanel";
import { adminErrorMessage } from "../../../../lib/adminErrorMessage";
import {
  ALCANCES,
  CERTEZAS,
  ESTADOS,
  RELACIONES,
  conSigno,
  curvaDeContribucion,
  etiqueta,
  fechaLarga,
} from "../utils";
import { Curva } from "./Curva";

const INCERTIDUMBRES = { bajo: "baja", medio: "media", alto: "alta" };
const DURACIONES = { corta: "corta (unas dos semanas)", media: "media (unos dos meses)", larga: "larga (medio año o más)" };

/** Un paso de la historia del asunto: fecha, qué pasó, con qué certeza, nota y fuente. */
const Paso = ({ paso }) => (
  <li className="se-ent-paso">
    <span className="se-ent-paso__fecha">{fechaLarga(paso.fecha)}</span>
    <span className="se-ent-paso__que">
      <strong>{etiqueta(RELACIONES, paso.relacion)}</strong>
      {paso.estado ? ` · queda ${etiqueta(ESTADOS, paso.estado).toLowerCase()}` : ""}
      {paso.certeza_nivel ? ` · certeza ${etiqueta(CERTEZAS, paso.certeza_nivel).toLowerCase()}` : ""}
      {paso.alcance ? ` · alcance ${etiqueta(ALCANCES, paso.alcance).toLowerCase()}` : ""}
      {paso.tipo ? ` · cambia a ${paso.tipo}` : ""}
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

/** Lo de dentro de la ficha, ya cargado. */
const Ficha = ({ datos, fecha, nombresDeArea }) => {
  const { asunto, estados = [], contribucion = [] } = datos;
  const curva = curvaDeContribucion(contribucion);
  const tipo = asunto.tipo ?? {};
  return (
    <div className="se-ent-ficha">
      <dl className="se-ent-pares">
        <div>
          <dt>Tipo de hecho</dt>
          <dd>
            {tipo.codigo} · {tipo.nombre} ({conSigno(tipo.puntos, 0)} puntos)
          </dd>
        </div>
        <div>
          <dt>Ahora</dt>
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
            {DURACIONES[tipo.duracion] ?? tipo.duracion ?? "—"}
            {tipo.incertidumbre ? ` · incertidumbre ${INCERTIDUMBRES[tipo.incertidumbre] ?? tipo.incertidumbre}` : ""}
          </dd>
        </div>
      </dl>
      <h3 className="se-ent-subtitulo">Lo que aportó cada día</h3>
      {curva.fechas.length ? (
        <Curva
          fechas={curva.fechas}
          series={curva.series}
          cero
          fechaElegida={fecha}
          alto={180}
          etiqueta={`Aporte de «${asunto.nombre}» al termómetro, día a día`}
          describir={(i) => [`Aporte: ${conSigno(curva.series[0].valores[i], 2)} puntos`]}
        />
      ) : (
        <p className="se-ent-nota">Todavía no aportó nada en el periodo calculado.</p>
      )}
      <h3 className="se-ent-subtitulo">La historia, paso a paso</h3>
      <ol className="se-ent-pasos">
        {estados.map((p, k) => (
          <Paso key={`${p.fecha}|${k}`} paso={p} />
        ))}
      </ol>
      {asunto.origen === "prototipo" ? <p className="se-ent-nota">Cargado de los datos de prueba del prototipo.</p> : null}
    </div>
  );
};

Ficha.propTypes = {
  datos: PropTypes.shape({ asunto: PropTypes.object.isRequired, estados: PropTypes.array, contribucion: PropTypes.array }).isRequired,
  fecha: PropTypes.string,
  nombresDeArea: PropTypes.object.isRequired,
};
Ficha.defaultProps = { fecha: null };

/**
 * La ficha de un asunto (`/asuntos/{slug}`), en una ventana sobre la página: su línea de
 * tiempo y la curva de lo que aportó. Se abre al tocar un asunto en cualquier sitio.
 */
export const FichaDeAsunto = ({ abierto, pedido, fecha, nombresDeArea, onCerrar }) => {
  // Mientras llega otro asunto, el de antes no se enseña (ni su nombre).
  const nombre = pedido.estado === "listo" ? pedido.datos?.asunto?.nombre : null;
  return (
    <ModalDelPanel
      abierto={abierto}
      titulo={nombre ?? "Asunto"}
      subtitulo={nombre ? "La historia de este asunto y cuánto movió el termómetro." : null}
      onCerrar={onCerrar}
      ancho="ancho"
    >
      {pedido.estado === "error" ? (
        <ErrorState title="No se pudo abrir el asunto." error={adminErrorMessage(pedido.error)} onRetry={pedido.recargar} />
      ) : pedido.estado === "cargando" || !pedido.datos ? (
        <LoadingState title="Abriendo el asunto…" />
      ) : (
        <Ficha datos={pedido.datos} fecha={fecha} nombresDeArea={nombresDeArea} />
      )}
    </ModalDelPanel>
  );
};

FichaDeAsunto.propTypes = {
  abierto: PropTypes.bool.isRequired,
  pedido: PropTypes.shape({ estado: PropTypes.string, datos: PropTypes.object, error: PropTypes.any, recargar: PropTypes.func }).isRequired,
  fecha: PropTypes.string,
  nombresDeArea: PropTypes.object.isRequired,
  onCerrar: PropTypes.func.isRequired,
};

FichaDeAsunto.defaultProps = { fecha: null };
