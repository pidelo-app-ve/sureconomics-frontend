import PropTypes from "prop-types";
import { AxisPicker } from "./AxisPicker";

/**
 * El tema y el lugar de la pieza, bajo «Estado del flujo» cuando se va a aceptar una
 * propuesta (`AdminSubmissionDetail`). `clasificacion` es lo que devuelve
 * `useClasificacionAlAceptar` (`clasificacionDeLaPropuesta.js`). El lugar, con el mismo
 * selector del editor de piezas: país, región, continente o «Mundo».
 */
export const ClasificacionAlAceptar = ({ clasificacion }) => {
  const { opciones, temaId, setTemaId, lugarIds, setLugarIds } = clasificacion;
  const cargando = opciones.status === "loading";
  return (
    <>
      <label className="se-form-field" htmlFor="rev-tema">
        <span className="se-form-label">Tema de la pieza</span>
        <select
          id="rev-tema"
          className="se-form-control"
          value={temaId}
          onChange={(e) => setTemaId(e.target.value)}
          disabled={cargando}
          required
        >
          <option value="">{cargando ? "Cargando temas…" : "Elija un tema"}</option>
          {opciones.temas.map((t) => (
            <option key={t.id} value={String(t.id)}>
              {t.name}
            </option>
          ))}
        </select>
      </label>
      <AxisPicker
        buscar
        id="rev-lugar"
        legend="Lugar de la pieza"
        hint="Un país o, si la pieza no es de uno, su región, su continente o «Mundo». El primero es el principal."
        groups={opciones.lugares}
        value={lugarIds}
        onChange={setLugarIds}
      />
      {opciones.status === "error" ? (
        <span className="se-admin-login__error" role="alert">
          No se pudieron cargar los temas y los lugares. Recargue la página.
        </span>
      ) : null}
    </>
  );
};

ClasificacionAlAceptar.propTypes = {
  clasificacion: PropTypes.shape({
    opciones: PropTypes.shape({
      status: PropTypes.string.isRequired,
      temas: PropTypes.array.isRequired,
      lugares: PropTypes.array.isRequired,
    }).isRequired,
    temaId: PropTypes.string.isRequired,
    setTemaId: PropTypes.func.isRequired,
    lugarIds: PropTypes.array.isRequired,
    setLugarIds: PropTypes.func.isRequired,
  }).isRequired,
};
