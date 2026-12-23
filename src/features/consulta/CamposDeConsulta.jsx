import PropTypes from "prop-types";
import { opcionesDe } from "./flujo";
import { ICONO_DE_FILA, Icono } from "./Iconos";

/**
 * Cómo se contesta cada tipo de campo: una lista (estado y municipio), una opción, varias
 * o una matriz (una tarjeta por servicio). Las opciones son tarjetas grandes para el
 * pulgar; al elegir una, el color la llena desde donde cayó el dedo y la marca se dibuja
 * (`consulta.css`). Con el teclado, el color sale del centro.
 */
const desdeElDedo = (e) => {
  const caja = e.currentTarget.getBoundingClientRect();
  e.currentTarget.style.setProperty("--cp-x", `${e.clientX - caja.left}px`);
  e.currentTarget.style.setProperty("--cp-y", `${e.clientY - caja.top}px`);
};

const Opcion = ({ tipo, nombre, texto, elegida, onCambiar }) => (
  <label className={`cp-opcion${elegida ? " cp-opcion--elegida" : ""}`} onPointerDown={desdeElDedo}>
    <input type={tipo} name={nombre} checked={elegida} onChange={onCambiar} />
    <span className={`cp-opcion__marca cp-opcion__marca--${tipo}`}>
      <Icono nombre="marca" />
    </span>
    <span className="cp-opcion__texto">{texto}</span>
  </label>
);
Opcion.propTypes = {
  tipo: PropTypes.oneOf(["radio", "checkbox"]).isRequired,
  nombre: PropTypes.string.isRequired,
  texto: PropTypes.string.isRequired,
  elegida: PropTypes.bool.isRequired,
  onCambiar: PropTypes.func.isRequired,
};

const Unica = ({ nombre, opciones, valor, onElegir }) => (
  <div className="cp-opciones" role="radiogroup">
    {opciones.map((o) => (
      <Opcion key={o} tipo="radio" nombre={nombre} texto={o} elegida={valor === o} onCambiar={() => onElegir(o)} />
    ))}
  </div>
);
Unica.propTypes = {
  nombre: PropTypes.string.isRequired,
  opciones: PropTypes.arrayOf(PropTypes.string).isRequired,
  valor: PropTypes.string,
  onElegir: PropTypes.func.isRequired,
};

const Varias = ({ nombre, opciones, valor, onElegir }) => {
  const elegidas = valor ?? [];
  const cambiar = (o) => onElegir(elegidas.includes(o) ? elegidas.filter((x) => x !== o) : [...elegidas, o]);
  return (
    <div className="cp-opciones">
      {opciones.map((o) => (
        <Opcion key={o} tipo="checkbox" nombre={nombre} texto={o} elegida={elegidas.includes(o)} onCambiar={() => cambiar(o)} />
      ))}
    </div>
  );
};
Varias.propTypes = {
  nombre: PropTypes.string.isRequired,
  opciones: PropTypes.arrayOf(PropTypes.string).isRequired,
  valor: PropTypes.arrayOf(PropTypes.string),
  onElegir: PropTypes.func.isRequired,
};

const Matriz = ({ campo, r, onCambiar }) => (
  <div className="cp-matriz">
    {campo.filas.map((f) => (
      <fieldset key={f.clave} className={`cp-servicio${r[f.clave] ? " cp-servicio--listo" : ""}`}>
        <legend className="cp-servicio__nombre">
          <span className="cp-servicio__icono">
            <Icono nombre={ICONO_DE_FILA[f.clave] ?? "ojo"} />
          </span>
          {f.texto}
        </legend>
        <div className="cp-pildoras">
          {campo.columnas.map((col) => (
            <label
              key={col}
              className={`cp-pildora${r[f.clave] === col ? " cp-pildora--elegida" : ""}`}
              onPointerDown={desdeElDedo}
            >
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

const Lista = ({ campo, opciones, r, onCambiar }) => {
  const sinEstado = campo.tipo === "municipio" && !r[campo.de];
  return (
    <div className={`cp-lista${r[campo.clave] ? " cp-lista--elegida" : ""}`}>
      <select
        aria-label={campo.etiqueta}
        value={r[campo.clave] ?? ""}
        disabled={sinEstado}
        onChange={(e) => onCambiar(campo.clave, e.target.value || undefined)}
      >
        <option value="">{sinEstado ? "Primero elija el estado" : "Elija una opción"}</option>
        {opciones.map((o) => (
          <option key={o} value={o}>
            {o}
          </option>
        ))}
      </select>
      <Icono nombre="abajo" className="cp-lista__flecha" />
    </div>
  );
};
Lista.propTypes = {
  campo: PropTypes.shape({ clave: PropTypes.string, tipo: PropTypes.string, de: PropTypes.string, etiqueta: PropTypes.string }).isRequired,
  opciones: PropTypes.arrayOf(PropTypes.string).isRequired,
  r: PropTypes.object.isRequired,
  onCambiar: PropTypes.func.isRequired,
};

/** Un campo de la pregunta, con su etiqueta si la tiene. */
export const CampoDeConsulta = ({ campo, definicion, r, onCambiar }) => {
  const opciones = opcionesDe(campo, definicion, r);
  const elegir = (v) => onCambiar(campo.clave, v);
  let control;
  if (campo.tipo === "estado" || campo.tipo === "municipio") control = <Lista campo={campo} opciones={opciones} r={r} onCambiar={onCambiar} />;
  else if (campo.tipo === "multiple") control = <Varias nombre={campo.clave} opciones={opciones} valor={r[campo.clave]} onElegir={elegir} />;
  else if (campo.tipo === "matriz") control = <Matriz campo={campo} r={r} onCambiar={onCambiar} />;
  else control = <Unica nombre={campo.clave} opciones={opciones} valor={r[campo.clave]} onElegir={elegir} />;
  return (
    <div className="cp-campo">
      {campo.etiqueta ? <p className="cp-campo__etiqueta">{campo.etiqueta}</p> : null}
      {control}
    </div>
  );
};
CampoDeConsulta.propTypes = {
  campo: PropTypes.shape({ clave: PropTypes.string, tipo: PropTypes.string, etiqueta: PropTypes.string, de: PropTypes.string }).isRequired,
  definicion: PropTypes.object.isRequired,
  r: PropTypes.object.isRequired,
  onCambiar: PropTypes.func.isRequired,
};
