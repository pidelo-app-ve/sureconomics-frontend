import PropTypes from "prop-types";
import { ancla } from "../../../../lib/guias/guiaEntorno";
import { diferencia } from "../comparar";
import { useDecimales } from "../decimales";
import { SIN_TASA, claseDeColor, esNumero, nivelDeIncertidumbre, numero, peso, porcentaje, pp, ppConSigno, tendenciaLegible } from "../utils";
import { Cifra, Diferencia } from "./Cifra";
import { Escala } from "./Escala";
import { IconoDireccion } from "./Iconos";

/**
 * `metodo` es lo que llega de `/metodologia` (o `null` si no llegó): de ahí salen el
 * semáforo, la ventana de la tendencia y los umbrales de la incertidumbre. Sin él, los
 * textos se dicen sin esos números, nunca con uno inventado.
 */
export const METODO = PropTypes.shape({
  semaforo: PropTypes.array,
  tendencia: PropTypes.shape({ dias: PropTypes.number }),
  incertidumbre_niveles: PropTypes.object,
  hitos_desde: PropTypes.number,
  duraciones: PropTypes.object,
  catalogo: PropTypes.array,
});

/** La banda del semáforo: el punto de color y, siempre, su nombre (el color no va solo). */
export const Banda = ({ banda, color }) => (
  <span className={`se-ent-banda ${claseDeColor(color)}`}>
    <span className="se-ent-banda__punto" aria-hidden="true" />
    {banda ?? "Sin banda"}
  </span>
);

Banda.propTypes = { banda: PropTypes.string, color: PropTypes.string };
Banda.defaultProps = { banda: null, color: null };

/**
 * «sube · +2,4 en 7 días», con su flecha dibujada (los días, del método). `corta` (en las
 * tarjetas de área): la flecha y el cambio; la palabra queda para el lector de pantalla.
 */
export const Tendencia = ({ tendencia, metodo, corta }) => {
  const t = tendenciaLegible(tendencia, metodo?.tendencia?.dias);
  const palabra = corta && t.simbolo ? <span className="se-ent-oculto">{t.texto} · </span> : `${t.texto} · `;
  return (
    <span className={`se-ent-tendencia se-ent-tendencia--${t.clase}`}>
      {t.simbolo ? <IconoDireccion direccion={t.texto} tam={13} /> : null}
      {palabra}
      {t.detalle}
    </span>
  );
};

Tendencia.propTypes = { tendencia: PropTypes.shape({ cambio_7d: PropTypes.number, flecha: PropTypes.string }), metodo: METODO, corta: PropTypes.bool };
Tendencia.defaultProps = { tendencia: null, metodo: null, corta: false };

/** «Incertidumbre media (31 de 100)»; `corta`, «Incertidumbre media · 31» (en las tarjetas de área). */
export const Incertidumbre = ({ valor, metodo, corta }) => {
  if (!esNumero(valor)) return null;
  const nivel = nivelDeIncertidumbre(valor, metodo?.incertidumbre_niveles);
  return (
    <span className="se-ent-dato">
      Incertidumbre{nivel ? ` ${nivel}` : ""}
      {corta ? ` · ${numero(valor, 0)}` : ` (${numero(valor, 0)} de 100)`}
    </span>
  );
};

Incertidumbre.propTypes = { valor: PropTypes.number, metodo: METODO, corta: PropTypes.bool };
Incertidumbre.defaultProps = { valor: null, metodo: null, corta: false };

/** Una de las dos partes del número general, con su letra en la escala, su peso y su cambio. */
const Parte = ({ letra, nombre, valor, antes, pesoDeParte, explica, comparada }) => {
  const dec = useDecimales();
  return (
    <div>
      <dt>
        <span className="se-ent-mezcla__letra" aria-hidden="true">
          {letra}
        </span>{" "}
        {nombre}
        {pesoDeParte !== null ? ` · pesa ${peso(pesoDeParte)}` : ""}
      </dt>
      <dd>
        <Cifra valor={valor} className="se-ent-mezcla__valor" />
        <Diferencia dif={diferencia(valor, antes, { dec })} fecha={comparada} />
        <span className="se-ent-mezcla__explica">{explica}</span>
      </dd>
    </div>
  );
};

Parte.propTypes = {
  letra: PropTypes.string.isRequired,
  nombre: PropTypes.string.isRequired,
  valor: PropTypes.number,
  antes: PropTypes.number,
  pesoDeParte: PropTypes.number,
  explica: PropTypes.string.isRequired,
  comparada: PropTypes.string,
};
Parte.defaultProps = { valor: null, antes: null, pesoDeParte: null, comparada: null };

/** El protagonista: el número general, dónde cae en la escala y de qué se compone. */
const General = ({ dia, antes, metodo, comparada }) => {
  const dec = useDecimales();
  const { general, lectura_propia: propia, ancla_riesgo_pais: anclaRiesgo } = dia;
  const pesoAncla = esNumero(anclaRiesgo?.peso) ? anclaRiesgo.peso : null;
  return (
    <section className="se-ent-vitrina__general" aria-labelledby="se-ent-general-t" {...ancla("general")}>
      <h2 className="se-ent-vitrina__titulo" id="se-ent-general-t">
        Termómetro de Venezuela
      </h2>
      <div className="se-ent-vitrina__cifra">
        <p className="se-ent-cifra">
          <Cifra valor={general.valor} />
          <span className="se-ent-cifra__de"> de 100</span>
        </p>
        <div className="se-ent-vitrina__lectura">
          <Banda banda={general.banda} color={general.color} />
          <Diferencia dif={diferencia(general.valor, antes?.general.valor, { dec })} fecha={comparada} />
          <Tendencia tendencia={general.tendencia} metodo={metodo} />
          <Incertidumbre valor={general.incertidumbre} metodo={metodo} />
        </div>
      </div>
      <Escala semaforo={metodo?.semaforo} general={general.valor} antes={antes?.general.valor} propia={propia} anclaRiesgo={anclaRiesgo?.valor} />
      <dl className="se-ent-mezcla">
        <Parte letra="L" nombre="Lectura propia" valor={propia} antes={antes?.lectura_propia} pesoDeParte={pesoAncla !== null ? 1 - pesoAncla : null} explica="lo que dicen las seis áreas" comparada={comparada} />
        <Parte letra="A" nombre="Ancla de riesgo país" valor={anclaRiesgo?.valor} antes={antes?.ancla_riesgo_pais.valor} pesoDeParte={pesoAncla} explica="la Tasa de Riesgo llevada a 0-100" comparada={comparada} />
      </dl>
    </section>
  );
};

General.propTypes = { dia: PropTypes.object.isRequired, antes: PropTypes.object, metodo: METODO, comparada: PropTypes.string };
General.defaultProps = { antes: null, metodo: null, comparada: null };

/** El segundo protagonista: la Tasa de Riesgo del día (en la tasa, bajar es mejorar). */
const Tasa = ({ tasa, antes, pendiente, comparada }) => {
  const dec = useDecimales();
  return (
    <section className="se-ent-vitrina__tasa" aria-labelledby="se-ent-tasa-t" {...ancla("tasa")}>
      <h2 className="se-ent-vitrina__titulo" id="se-ent-tasa-t">
        Tasa de Riesgo Venezuela
      </h2>
      {!tasa ? (
        <p className="se-ent-nota">{SIN_TASA}</p>
      ) : (
        <>
          <p className="se-ent-cifra se-ent-cifra--segunda">
            <Cifra valor={tasa.valor} />
            <span className="se-ent-cifra__de"> puntos porcentuales (pp)</span>
          </p>
          <p className="se-ent-vitrina__lectura">
            <Diferencia dif={diferencia(tasa.valor, antes?.valor, { menorEsMejor: true, dec })} unidad="pp" fecha={comparada} />
            <span className="se-ent-dato">{esNumero(tasa.cambio_7d) ? `${ppConSigno(tasa.cambio_7d, dec)} en una semana` : "Sin cambio semanal todavía"}</span>
          </p>
          <dl className="se-ent-pares">
            <div>
              <dt>Rango</dt>
              <dd className="se-ent-num">
                {pp(tasa.rango?.[0], dec)} a {pp(tasa.rango?.[1], dec)}
              </dd>
            </div>
            <div className={pendiente && !esNumero(tasa.rendimiento_minimo_usd) ? "is-pendiente" : ""}>
              <dt>Rendimiento mínimo exigido</dt>
              <dd>
                <Cifra valor={tasa.rendimiento_minimo_usd} formato={porcentaje} /> al año, en dólares{" "}
                <Diferencia dif={diferencia(tasa.rendimiento_minimo_usd, antes?.rendimiento_minimo_usd, { menorEsMejor: true, dec })} unidad="pp" fecha={comparada} />
              </dd>
            </div>
          </dl>
          <p className="se-ent-nota">Lo que pide de más quien invierte en Venezuela frente a un país estable. Más alta, más riesgo.</p>
        </>
      )}
    </section>
  );
};

Tasa.propTypes = { tasa: PropTypes.object, antes: PropTypes.object, pendiente: PropTypes.bool, comparada: PropTypes.string };
Tasa.defaultProps = { tasa: null, antes: null, pendiente: false, comparada: null };

/**
 * Los dos números del día, en una sola franja: el termómetro general manda (grande, con su
 * escala y sus dos partes) y la Tasa de Riesgo va a su lado, más pequeña. Con la comparación
 * activa, cada número dice cuánto cambió y si es a mejor o a peor.
 */
export const Protagonistas = ({ dia, antes, metodo, comparada }) => (
  <div className="se-ent-vitrina">
    <General dia={dia} antes={antes} metodo={metodo} comparada={comparada} />
    <Tasa tasa={dia.tasa} antes={antes?.tasa} pendiente={dia.pendiente} comparada={comparada} />
  </div>
);

Protagonistas.propTypes = {
  dia: PropTypes.shape({ general: PropTypes.object.isRequired, tasa: PropTypes.object, pendiente: PropTypes.bool }).isRequired,
  antes: PropTypes.object,
  metodo: METODO,
  comparada: PropTypes.string,
};

Protagonistas.defaultProps = { antes: null, metodo: null, comparada: null };
