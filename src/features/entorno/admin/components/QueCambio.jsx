import PropTypes from "prop-types";
import { ancla } from "../../../../lib/guias/guiaEntorno";
import { diferencia } from "../comparar";
import { useDecimales } from "../decimales";
import { esNumero, fechaCorta, nombreDeTipo, numero } from "../utils";
import { BotonDeAsunto, Relacion, TipoDeHecho } from "./BotonDeAsunto";
import { Diferencia } from "./Cifra";
import { METODO } from "./Protagonistas";

/** «bajó 1,0 (de 44,5 a 43,5)», o «sigue en 43,5». */
const Movimiento = ({ nombre, ahora, antes, unidad, menorEsMejor }) => {
  const dec = useDecimales();
  const dif = diferencia(ahora, antes, { menorEsMejor, dec });
  if (!dif) return null;
  const u = unidad ? ` ${unidad}` : "";
  const verbo = dif.sentido === "igual" ? `sigue en ${numero(ahora, dec)}${u}` : `${dif.d > 0 ? "subió" : "bajó"} ${numero(Math.abs(dif.d), dec)}${u} (de ${numero(antes, dec)} a ${numero(ahora, dec)})`;
  const juicio = { mejora: ", a mejor", empeora: ", a peor", igual: "" }[dif.sentido];
  return (
    <li>
      <strong>{nombre}</strong> {verbo}
      {juicio}.
    </li>
  );
};

Movimiento.propTypes = { nombre: PropTypes.string.isRequired, ahora: PropTypes.number, antes: PropTypes.number, unidad: PropTypes.string, menorEsMejor: PropTypes.bool };
Movimiento.defaultProps = { ahora: null, antes: null, unidad: "", menorEsMejor: false };

/** Las áreas de la que más se movió a la que menos, con una barra que crece desde el cero. */
const AreasMovidas = ({ areas, comparada }) => {
  const dec = useDecimales();
  const tope = Math.max(0.1, ...areas.map((a) => Math.abs(a.d)));
  return (
    <ol className="se-ent-movidas">
      {areas.map((a) => (
        <li key={a.id}>
          <span className="se-ent-movidas__nombre">{a.nombre}</span>
          <span className="se-ent-movidas__barra" aria-hidden="true">
            <span className={a.d < 0 ? "is-baja" : "is-sube"} style={{ width: `${(Math.abs(a.d) / tope) * 50}%` }} />
          </span>
          <Diferencia dif={diferencia(a.ahora, a.antes, { dec })} fecha={comparada} />
        </li>
      ))}
    </ol>
  );
};

AreasMovidas.propTypes = { areas: PropTypes.arrayOf(PropTypes.object).isRequired, comparada: PropTypes.string.isRequired };

/**
 * «Qué cambió entre las dos fechas»: el número general y la tasa en una frase, las áreas
 * ordenadas por cuánto se movieron y los hitos del tramo, cada uno con su ficha. Todo sale
 * de las series ya pedidas.
 */
export const QueCambio = ({ dia, antes, cambios, comparada, metodo, onAsunto }) => {
  const [a, b] = comparada <= dia.fecha ? [comparada, dia.fecha] : [dia.fecha, comparada];
  return (
    <section className="se-ent-bloque se-ent-cambios" aria-labelledby="se-ent-cambios-t" {...ancla("cambios")}>
      <h2 className="se-ent-bloque__titulo" id="se-ent-cambios-t">
        Qué cambió del {fechaCorta(a, true)} al {fechaCorta(b, true)}
      </h2>
      {comparada === dia.fecha ? <p className="se-ent-nota">Las dos fechas son el mismo día: elija otra para comparar.</p> : null}
      <ul className="se-ent-cambios__frases">
        <Movimiento nombre="El número general" ahora={dia.general.valor} antes={antes.general.valor} />
        {esNumero(dia.tasa?.valor) ? <Movimiento nombre="La Tasa de Riesgo" ahora={dia.tasa.valor} antes={antes.tasa?.valor} unidad="pp" menorEsMejor /> : null}
      </ul>
      <div className="se-ent-cambios__cuerpo">
        <div>
          <h3 className="se-ent-subtitulo">Las áreas, de la que más se movió a la que menos</h3>
          <AreasMovidas areas={cambios.areas} comparada={comparada} />
        </div>
        <div>
          <h3 className="se-ent-subtitulo">Los hitos de esas fechas</h3>
          {cambios.hitos.length ? (
            <ul className="se-ent-hitos">
              {cambios.hitos.map((h) => (
                <li key={`${h.fecha}|${h.asunto?.slug}|${h.relacion}`}>
                  <span className="se-ent-dato">{fechaCorta(h.fecha, true)}</span>
                  <span>
                    {h.asunto ? <BotonDeAsunto asunto={h.asunto} onAbrir={onAsunto} /> : null}
                    <span className="se-ent-dato">
                      <TipoDeHecho codigo={h.tipo} nombre={nombreDeTipo(h.tipo, metodo?.catalogo)} puntos={h.puntos} /> · <Relacion relacion={h.relacion} />
                    </span>
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="se-ent-nota">Ningún hito entre las dos fechas: lo que se movió viene de hechos más pequeños o de los datos.</p>
          )}
        </div>
      </div>
    </section>
  );
};

QueCambio.propTypes = {
  dia: PropTypes.object.isRequired,
  antes: PropTypes.object.isRequired,
  cambios: PropTypes.shape({ areas: PropTypes.array, hitos: PropTypes.array }).isRequired,
  comparada: PropTypes.string.isRequired,
  metodo: METODO,
  onAsunto: PropTypes.func.isRequired,
};
QueCambio.defaultProps = { metodo: null };
