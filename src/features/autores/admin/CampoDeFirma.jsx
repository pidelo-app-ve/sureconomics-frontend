import { useEffect, useState } from "react";
import PropTypes from "prop-types";
import { getAutores } from "./api";
import { useFirma } from "./useFirma";
import { sumarFirma } from "./utils";
import "./autores-admin.css";

/** «Óscar Doval y Luis Martínez». */
const juntar = (nombres) => new Intl.ListFormat("es", { type: "conjunction" }).format(nombres);

/**
 * La firma de una pieza en el editor: se escribe libre o se añade a alguien de «Equipo y
 * autores», y debajo dice de quién saldrá el recuadro al final de la noticia. Con varias
 * personas, sus nombres van separados por una coma o por «y».
 */
export const CampoDeFirma = ({ valor, onCambio }) => {
  const [equipo, setEquipo] = useState([]);
  const firmantes = useFirma(valor);
  useEffect(() => {
    let vivo = true;
    // Sin la lista se escribe a mano, como siempre.
    getAutores()
      .then(({ autores }) => vivo && setEquipo(autores.filter((a) => !a.oculto)))
      .catch(() => {});
    return () => {
      vivo = false;
    };
  }, []);

  const conFicha = firmantes.filter((a) => a.slug).map((a) => a.nombre);
  const sueltas = firmantes.filter((a) => !a.slug);
  const sinFicha = sueltas.map((a) => a.nombre);
  const puestos = new Set(conFicha);
  const porAnadir = equipo.filter((a) => !puestos.has(a.nombre));

  return (
    <div className="aut-firma">
      <label className="se-form-field" htmlFor="post-byline">
        <span className="se-form-label">Firma — nombre con el que se publica</span>
        <input
          id="post-byline"
          className="se-form-control"
          value={valor}
          onChange={(e) => onCambio(e.target.value)}
          placeholder="Pablo Quintero, Redacción SurEconomics, …"
        />
      </label>
      {porAnadir.length ? (
        <label className="se-form-field" htmlFor="post-byline-equipo">
          <span className="se-form-label">{valor.trim() ? "Sumar a otra persona" : "Elegir del equipo"}</span>
          <select
            id="post-byline-equipo"
            className="se-form-control"
            value=""
            onChange={(e) => e.target.value && onCambio(sumarFirma(valor, e.target.value))}
          >
            <option value="">Elija un nombre…</option>
            {porAnadir.map((a) => (
              <option key={a.id} value={a.nombre}>
                {a.nombre}
              </option>
            ))}
          </select>
        </label>
      ) : null}
      <span className="se-admin-meta-hint" role="status">
        {!valor.trim() ? "Si lo deja vacío, la pieza sale sin nombre arriba y con el recuadro de la Redacción al final. No se usa el nombre de la cuenta." : null}
        {conFicha.length ? `Al final de la noticia sale el recuadro de ${juntar(conFicha)}. ` : null}
        {conFicha.length && sinFicha.length ? `Sin ficha: ${juntar(sinFicha)}. ` : null}
        {valor.trim() && !conFicha.length ? "Nadie con esa firma tiene ficha: sale el nombre, sin recuadro. Se crea en «Equipo y autores»." : null}
      </span>
      {sueltas
        .filter((a) => a.parecida)
        .map((a) => (
          <p key={a.nombre} className="aut-firma__parecida" role="status">
            ¿«{a.nombre}» es {a.parecida.nombre}? Con ese nombre la pieza sale en su página.
            <button type="button" className="se-btn se-btn--secondary se-btn--small" onClick={() => onCambio(valor.replace(a.nombre, a.parecida.nombre))}>
              Firmar como {a.parecida.nombre}
            </button>
          </p>
        ))}
    </div>
  );
};

CampoDeFirma.propTypes = {
  valor: PropTypes.string.isRequired,
  onCambio: PropTypes.func.isRequired,
};
