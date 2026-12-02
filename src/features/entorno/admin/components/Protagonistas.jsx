import PropTypes from "prop-types";
import { ancla } from "../../../../lib/guias/guiaEntorno";
import {
  SIN_TASA,
  alAnio,
  claseDeColor,
  esNumero,
  nivelDeIncertidumbre,
  numero,
  peso,
  pp,
  ppConSigno,
  tendenciaLegible,
  tramosDelSemaforo,
} from "../utils";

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

/** «↑ sube · +2,4 en 7 días» (los días, del método). */
export const Tendencia = ({ tendencia, metodo }) => {
  const t = tendenciaLegible(tendencia, metodo?.tendencia?.dias);
  return (
    <span className={`se-ent-tendencia se-ent-tendencia--${t.clase}`}>
      {t.simbolo ? <span aria-hidden="true">{t.simbolo} </span> : null}
      {t.texto} · {t.detalle}
    </span>
  );
};

Tendencia.propTypes = { tendencia: PropTypes.shape({ cambio_7d: PropTypes.number, flecha: PropTypes.string }), metodo: METODO };
Tendencia.defaultProps = { tendencia: null, metodo: null };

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

/**
 * La regla de 0 a 100 con el semáforo de fondo y tres marcas: el número general (la aguja),
 * la lectura propia (L) y el ancla (A). El dibujo no se lee en voz alta (los tres números
 * van escritos al lado); su leyenda sí se ve.
 */
const Regla = ({ semaforo, general, propia, anclaRiesgo }) => {
  const en = (v) => `${Math.min(100, Math.max(0, v))}%`;
  return (
    <>
      <div className="se-ent-regla" aria-hidden="true">
        <div className="se-ent-regla__pista">
          {tramosDelSemaforo(semaforo).map((t) => (
            <span key={t.color} className={`se-ent-regla__tramo ${claseDeColor(t.color)}`} style={{ left: en(t.desde), width: en(t.hasta - t.desde) }} />
          ))}
        </div>
        {esNumero(propia) ? <span className="se-ent-regla__marca" style={{ left: en(propia) }}>L</span> : null}
        {esNumero(anclaRiesgo) ? <span className="se-ent-regla__marca" style={{ left: en(anclaRiesgo) }}>A</span> : null}
        <span className="se-ent-regla__aguja" style={{ left: en(general) }} />
        <span className="se-ent-regla__fin">0</span>
        <span className="se-ent-regla__fin se-ent-regla__fin--alto">100</span>
      </div>
      <p className="se-ent-dato se-ent-regla__leyenda" aria-hidden="true">
        <span className="se-ent-regla__leyenda-aguja" /> número general · L lectura propia · A ancla de riesgo país
      </p>
    </>
  );
};

Regla.propTypes = { semaforo: PropTypes.array, general: PropTypes.number.isRequired, propia: PropTypes.number, anclaRiesgo: PropTypes.number };
Regla.defaultProps = { semaforo: null, propia: null, anclaRiesgo: null };

/** Una de las dos partes del número general, con su peso (del servidor). */
const Parte = ({ letra, nombre, valor, pesoDeParte, explica }) => (
  <div>
    <dt>
      <span className="se-ent-mezcla__letra" aria-hidden="true">
        {letra}
      </span>{" "}
      {nombre}
      {pesoDeParte !== null ? ` · pesa ${peso(pesoDeParte)}` : ""}
    </dt>
    <dd>
      <strong>{numero(valor)}</strong> {explica}
    </dd>
  </div>
);

Parte.propTypes = { letra: PropTypes.string.isRequired, nombre: PropTypes.string.isRequired, valor: PropTypes.number, pesoDeParte: PropTypes.number, explica: PropTypes.string.isRequired };
Parte.defaultProps = { valor: null, pesoDeParte: null };

/**
 * Los dos números protagonistas: el termómetro general (con la lectura propia y el ancla
 * que lo forman, cada una con el peso que manda el servidor) y, a su lado, la Tasa de Riesgo.
 */
export const Protagonistas = ({ resumen, metodo }) => {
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
            <Tendencia tendencia={general.tendencia} metodo={metodo} />
            <Incertidumbre valor={general.incertidumbre} metodo={metodo} />
          </div>
        </div>
        <Regla semaforo={metodo?.semaforo} general={general.valor} propia={propia} anclaRiesgo={anclaRiesgo?.valor} />
        <dl className="se-ent-mezcla">
          <Parte letra="L" nombre="Lectura propia" valor={propia} pesoDeParte={pesoAncla !== null ? 1 - pesoAncla : null} explica="lo que dicen las seis áreas" />
          <Parte letra="A" nombre="Ancla de riesgo país" valor={anclaRiesgo?.valor} pesoDeParte={pesoAncla} explica="la Tasa de Riesgo llevada a 0-100" />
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
  metodo: METODO,
};

Protagonistas.defaultProps = { metodo: null };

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
          <span className="se-ent-cifra__de"> puntos porcentuales (pp)</span>
        </p>
        <p className="se-ent-dato">
          {esNumero(tasa.cambio_7d) ? `${ppConSigno(tasa.cambio_7d)} en una semana` : "Sin cambio semanal todavía"}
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
            <dd>{alAnio(tasa.rendimiento_minimo_usd)}, en dólares</dd>
          </div>
        </dl>
        <p className="se-ent-nota">Lo que pide de más quien invierte en Venezuela frente a un país estable.</p>
      </>
    )}
  </section>
);

TarjetaDeTasa.propTypes = { tasa: PropTypes.object };
TarjetaDeTasa.defaultProps = { tasa: null };
