import PropTypes from "prop-types";
import { ancla } from "../../../../lib/guias/guiaEntorno";
import { SIN_TASA, claseDeColor, esNumero, nivelDeIncertidumbre, numero, peso, porcentaje, pp, ppConSigno, tendenciaLegible } from "../utils";

/** La banda del semáforo: el punto de color y, siempre, su nombre (el color no va solo). */
export const Banda = ({ banda, color }) => (
  <span className={`se-ent-banda ${claseDeColor(color)}`}>
    <span className="se-ent-banda__punto" aria-hidden="true" />
    {banda ?? "Sin banda"}
  </span>
);

Banda.propTypes = { banda: PropTypes.string, color: PropTypes.string };
Banda.defaultProps = { banda: null, color: null };

/** «↑ sube · +2,4 en 7 días». */
export const Tendencia = ({ tendencia }) => {
  const t = tendenciaLegible(tendencia);
  return (
    <span className={`se-ent-tendencia se-ent-tendencia--${t.clase}`}>
      {t.simbolo ? <span aria-hidden="true">{t.simbolo} </span> : null}
      {t.texto} · {t.detalle}
    </span>
  );
};

Tendencia.propTypes = { tendencia: PropTypes.shape({ cambio_7d: PropTypes.number, flecha: PropTypes.string }) };
Tendencia.defaultProps = { tendencia: null };

/** «Incertidumbre media (31 de 100)»; `corta`, «Incertidumbre media · 31» (en las tarjetas de área). */
export const Incertidumbre = ({ valor, corta }) =>
  esNumero(valor) ? (
    <span className="se-ent-dato">
      Incertidumbre {nivelDeIncertidumbre(valor)}
      {corta ? ` · ${numero(valor, 0)}` : ` (${numero(valor, 0)} de 100)`}
    </span>
  ) : null;

Incertidumbre.propTypes = { valor: PropTypes.number, corta: PropTypes.bool };
Incertidumbre.defaultProps = { valor: null, corta: false };

/**
 * La regla de 0 a 100 con el semáforo de fondo y tres marcas: el número general (grande),
 * la lectura propia y el ancla. Es solo un dibujo: los tres números van escritos al lado.
 */
const Regla = ({ semaforo, general, propia, anclaRiesgo }) => {
  const en = (v) => `${Math.min(100, Math.max(0, v))}%`;
  return (
    <div className="se-ent-regla" aria-hidden="true">
      <div className="se-ent-regla__pista">
        {(semaforo ?? []).map((b) => (
          <span
            key={b.color}
            className={`se-ent-regla__tramo ${claseDeColor(b.color)}`}
            style={{ left: en(b.desde), width: en(Math.min(100, b.hasta + 1) - b.desde) }}
          />
        ))}
      </div>
      {esNumero(propia) ? <span className="se-ent-regla__marca se-ent-regla__marca--propia" style={{ left: en(propia) }}>L</span> : null}
      {esNumero(anclaRiesgo) ? <span className="se-ent-regla__marca se-ent-regla__marca--ancla" style={{ left: en(anclaRiesgo) }}>A</span> : null}
      <span className="se-ent-regla__aguja" style={{ left: en(general) }} />
      <span className="se-ent-regla__fin">0</span>
      <span className="se-ent-regla__fin se-ent-regla__fin--alto">100</span>
    </div>
  );
};

Regla.propTypes = { semaforo: PropTypes.array, general: PropTypes.number.isRequired, propia: PropTypes.number, anclaRiesgo: PropTypes.number };
Regla.defaultProps = { semaforo: null, propia: null, anclaRiesgo: null };

/**
 * Los dos números protagonistas: el termómetro general (con la lectura propia y el ancla
 * que lo forman) y, a su lado, la Tasa de Riesgo Venezuela.
 */
export const Protagonistas = ({ resumen, semaforo }) => {
  const { general, lectura_propia: propia, ancla_riesgo_pais: anclaRiesgo, tasa } = resumen;
  const pesoAncla = esNumero(anclaRiesgo?.peso) ? anclaRiesgo.peso : null;
  return (
    <div className="se-ent-protagonistas">
      <section className="se-ent-bloque se-ent-general" aria-labelledby="se-ent-general-t" {...ancla("general")}>
        <h2 className="se-ent-bloque__titulo" id="se-ent-general-t">Termómetro de Venezuela</h2>
        <div className="se-ent-general__cifra">
          <p className="se-ent-cifra">
            {numero(general.valor)}
            <span className="se-ent-cifra__de"> de 100</span>
          </p>
          <div className="se-ent-general__lectura">
            <Banda banda={general.banda} color={general.color} />
            <Tendencia tendencia={general.tendencia} />
            <Incertidumbre valor={general.incertidumbre} />
          </div>
        </div>
        <Regla semaforo={semaforo} general={general.valor} propia={propia} anclaRiesgo={anclaRiesgo?.valor} />
        <dl className="se-ent-mezcla">
          <div>
            <dt>
              <span className="se-ent-mezcla__letra" aria-hidden="true">L</span> Lectura propia
              {pesoAncla !== null ? ` · pesa ${peso(1 - pesoAncla)}` : ""}
            </dt>
            <dd>
              <strong>{numero(propia)}</strong> lo que dicen las seis áreas
            </dd>
          </div>
          <div>
            <dt>
              <span className="se-ent-mezcla__letra" aria-hidden="true">A</span> Ancla de riesgo país
              {pesoAncla !== null ? ` · pesa ${peso(pesoAncla)}` : ""}
            </dt>
            <dd>
              <strong>{numero(anclaRiesgo?.valor)}</strong> la Tasa de Riesgo llevada a 0-100
            </dd>
          </div>
        </dl>
      </section>

      <TarjetaDeTasa tasa={tasa} />
    </div>
  );
};

Protagonistas.propTypes = {
  resumen: PropTypes.shape({
    general: PropTypes.object.isRequired,
    lectura_propia: PropTypes.number,
    ancla_riesgo_pais: PropTypes.object,
    tasa: PropTypes.object,
  }).isRequired,
  semaforo: PropTypes.array,
};

Protagonistas.defaultProps = { semaforo: null };

/**
 * La Tasa de Riesgo del día. Un día sin datos para calcularla (`tasa: null` en el
 * resumen) lo dice en su sitio: el resto de la página sigue igual.
 */
const TarjetaDeTasa = ({ tasa }) => (
  <section className="se-ent-bloque se-ent-tasa" aria-labelledby="se-ent-tasa-t" {...ancla("tasa")}>
    <h2 className="se-ent-bloque__titulo" id="se-ent-tasa-t">Tasa de Riesgo Venezuela</h2>
    {!tasa ? (
      <p className="se-ent-nota">{SIN_TASA}</p>
    ) : (
      <>
        <p className="se-ent-cifra">
          {numero(tasa.valor)}
          <span className="se-ent-cifra__de"> puntos porcentuales</span>
        </p>
        <p className="se-ent-dato">
          {esNumero(tasa.cambio_7d) ? `${ppConSigno(tasa.cambio_7d)} en 7 días` : "Sin cambio a 7 días todavía"}
        </p>
        <dl className="se-ent-pares">
          <div>
            <dt>Rango</dt>
            <dd>
              {pp(tasa.rango?.[0])} a {pp(tasa.rango?.[1])}
            </dd>
          </div>
          <div>
            <dt>Rendimiento mínimo exigido</dt>
            <dd>{porcentaje(tasa.rendimiento_minimo_usd)} al año, en dólares</dd>
          </div>
        </dl>
        <p className="se-ent-nota">Lo que pide de más quien invierte en Venezuela frente a un país estable.</p>
      </>
    )}
  </section>
);

TarjetaDeTasa.propTypes = { tasa: PropTypes.object };
TarjetaDeTasa.defaultProps = { tasa: null };
