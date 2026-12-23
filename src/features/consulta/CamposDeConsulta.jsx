import PropTypes from "prop-types";
import { opcionesDe } from "./flujo";

/**
 * Cómo se contesta cada tipo de campo de la consulta: una lista desplegable (estado y
 * municipio), una sola opción, varias, o una matriz (una fila por servicio). Opciones
 * grandes, fáciles de tocar en el teléfono, que es desde donde se abrirá casi siempre.
 */
const Unica = ({ nombre, opciones, valor, onElegir }) => (
  <div className="cp-opciones" role="radiogroup">
    {opciones.map((o) => (
      <label key={o} className={`cp-opcion${valor === o ? " cp-opcion--elegida" : ""}`}>
        <input type="radio" name={nombre} value={o} checked={valor === o} onChange={() => onElegir(o)} />
        <span>{o}</span>
      </label>
    ))}
  </div>
);
Unica.propTypes = {
  nombre: PropTypes.string.isRequired,
  opciones: PropTypes.arrayOf(PropTypes.string).isRequired,
  valor: PropTypes.string,
  onElegir: PropTypes.func.isRequired,
};

const Varias = ({ opciones, valor, onElegir }) => {
  const elegidas = valor ?? [];
  const cambiar = (o) => onElegir(elegidas.includes(o) ? elegidas.filter((x) => x !== o) : [...elegidas, o]);
  return (
    <div className="cp-opciones">
      {opciones.map((o) => (
        <label key={o} className={`cp-opcion${elegidas.includes(o) ? " cp-opcion--elegida" : ""}`}>
          <input type="checkbox" checked={elegidas.includes(o)} onChange={() => cambiar(o)} />
          <span>{o}</span>
        </label>
      ))}
    </div>
  );
};
Varias.propTypes = {
  opciones: PropTypes.arrayOf(PropTypes.string).isRequired,
  valor: PropTypes.arrayOf(PropTypes.string),
  onElegir: PropTypes.func.isRequired,
};

const Matriz = ({ campo, r, onCambiar }) => (
  <div className="cp-matriz">
    {campo.filas.map((f) => (
      <fieldset key={f.clave} className="cp-matriz__fila">
        <legend className="cp-matriz__texto">{f.texto}</legend>
        <div className="cp-matriz__opciones">
          {campo.columnas.map((col) => (
            <label key={col} className={`cp-chip${r[f.clave] === col ? " cp-chip--elegido" : ""}`}>
              <input type="radio" name={f.clave} checked={r[f.clave] === col} onChange={() => onCambiar(f.clave, col)} />
              <span>{col}</span>
            </label>
          ))}
        </div>
      </fieldset>
    ))}
  </div>
);
Matriz.propTypes = {
  campo: PropTypes.shape({ filas: PropTypes.array, columnas: PropTypes.array }).isRequired,
  r: PropTypes.object.isRequired,
  onCambiar: PropTypes.func.isRequired,
};

/** Un campo de la pregunta, con su etiqueta si la tiene. */
export const CampoDeConsulta = ({ campo, definicion, r, onCambiar }) => {
  const opciones = opcionesDe(campo, definicion, r);
  let control;
  if (campo.tipo === "estado" || campo.tipo === "municipio") {
    const sinEstado = campo.tipo === "municipio" && !r[campo.de];
    control = (
      <select
        className="cp-lista"
        value={r[campo.clave] ?? ""}
        disabled={sinEstado}
        onChange={(e) => onCambiar(campo.clave, e.target.value || undefined)}
      >
        <option value="">{sinEstado ? "Elija primero el estado" : "Elija una opción"}</option>
        {opciones.map((o) => (
          <option key={o} value={o}>
            {o}
          </option>
        ))}
      </select>
    );
  } else if (campo.tipo === "multiple") {
    control = <Varias opciones={opciones} valor={r[campo.clave]} onElegir={(v) => onCambiar(campo.clave, v)} />;
  } else if (campo.tipo === "matriz") {
    control = <Matriz campo={campo} r={r} onCambiar={onCambiar} />;
  } else {
    control = <Unica nombre={campo.clave} opciones={opciones} valor={r[campo.clave]} onElegir={(v) => onCambiar(campo.clave, v)} />;
  }
  return (
    <div className="cp-campo">
      {campo.etiqueta ? <p className="cp-campo__etiqueta">{campo.etiqueta}</p> : null}
      {control}
    </div>
  );
};
CampoDeConsulta.propTypes = {
  campo: PropTypes.shape({ clave: PropTypes.string, tipo: PropTypes.string, etiqueta: PropTypes.string, de: PropTypes.string })
    .isRequired,
  definicion: PropTypes.object.isRequired,
  r: PropTypes.object.isRequired,
  onCambiar: PropTypes.func.isRequired,
};
