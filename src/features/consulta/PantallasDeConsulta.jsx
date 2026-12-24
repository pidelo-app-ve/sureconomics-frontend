import PropTypes from "prop-types";
import { Icono } from "./Iconos";

/**
 * Las pantallas de antes y después de las preguntas: la bienvenida con el consentimiento,
 * el cierre (con la marca que se dibuja en su círculo) y el aviso de que el enlace no sirve.
 */
export const Bienvenida = ({ definicion, acepta, setAcepta, onComenzar, onFoco }) => (
  <section className="cp-pantalla cp-pantalla--entra cp-pantalla--inicio">
    {/* La consulta es solo en español. i18n:ignorar */}
    <ul className="cp-datos" aria-label="Sobre la consulta">
      <li>
        <Icono nombre="reloj" />
        2 a 3 minutos
      </li>
      <li>
        <Icono nombre="candado" />
        Anónima
      </li>
    </ul>
    <h1 className="cp-titulo">{definicion.titulo}</h1>
    <p className="cp-texto">{definicion.intro}</p>
    <label className={`cp-acepto${acepta ? " cp-acepto--si" : ""}`}>
      <input type="checkbox" checked={acepta} onChange={(e) => setAcepta(e.target.checked)} onFocus={onFoco} />
      <span className="cp-opcion__marca cp-opcion__marca--checkbox">
        <Icono nombre="marca" />
      </span>
      <span>{definicion.consentimiento}</span>
    </label>
    <div className="cp-barra">
      <button type="button" className="cp-boton cp-boton--ancho" disabled={!acepta} onClick={onComenzar}>
        Comenzar
        <Icono nombre="adelante" />
      </button>
    </div>
  </section>
);
Bienvenida.propTypes = {
  definicion: PropTypes.shape({ titulo: PropTypes.string, intro: PropTypes.string, consentimiento: PropTypes.string }).isRequired,
  acepta: PropTypes.bool.isRequired,
  setAcepta: PropTypes.func.isRequired,
  onComenzar: PropTypes.func.isRequired,
  onFoco: PropTypes.func,
};

/** Las chispas del «¡Muchas gracias!»: ángulo, distancia, forma y color de cada una. */
const CHISPAS = Array.from({ length: 12 }, (_, i) => ({
  a: `${i * 30 + (i % 2 ? 12 : 0)}deg`,
  d: `${62 + (i % 3) * 14}px`,
  forma: i % 3 === 0 ? "cuadro" : "punto",
  tono: ["cobalto", "albaricoque", "cielo"][i % 3],
}));

/** El cierre: «gracias» (con su estallido de chispas), «fuera del público» o «ya respondió». */
export const Cierre = ({ titulo, texto, conMarca = true, celebra = false }) => (
  <section className="cp-pantalla cp-cierre" aria-live="polite">
    {conMarca ? (
      <span className="cp-cierre__sello" aria-hidden="true">
        <svg viewBox="0 0 64 64" fill="none" strokeLinecap="round" strokeLinejoin="round">
          <circle className="cp-cierre__circulo" cx="32" cy="32" r="28" />
          <path className="cp-cierre__marca" d="m20 33 8 8 16-18" />
        </svg>
        {celebra ? (
          <span className="cp-chispas">
            {CHISPAS.map((c) => (
              <i key={c.a} className={`cp-chispa cp-chispa--${c.forma} cp-chispa--${c.tono}`} style={{ "--a": c.a, "--d": c.d }} />
            ))}
          </span>
        ) : null}
      </span>
    ) : null}
    <h1 className="cp-titulo">{titulo}</h1>
    <p className="cp-texto">{texto}</p>
  </section>
);
Cierre.propTypes = { titulo: PropTypes.string.isRequired, texto: PropTypes.string.isRequired, conMarca: PropTypes.bool, celebra: PropTypes.bool };

/** Mientras llega el cuestionario: tres puntos que respiran. */
export const Cargando = () => (
  <section className="cp-pantalla cp-cargando" aria-busy="true">
    <span className="cp-puntos" aria-hidden="true">
      <i />
      <i />
      <i />
    </span>
    {/* i18n:ignorar */}
    <p className="cp-nota">Preparando la consulta…</p>
  </section>
);
