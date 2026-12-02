import PropTypes from "prop-types";
import { useId } from "react";
import { ancla } from "../../../../lib/guias/guiaEntorno";
import { MODOS_DE_COMPARAR } from "../comparar";
import { dentroDelPeriodo, diasDelPeriodo, fechaCorta, fechaLarga } from "../utils";
import { IconoPausa, IconoReproducir } from "./Iconos";
import { SelectorDeFecha } from "./SelectorDeFecha";

const en = (i, n) => `${n > 1 ? (i / (n - 1)) * 100 : 50}%`;

/**
 * El deslizador de todo el periodo con «Reproducir»: arrastrarlo (o las flechas del
 * teclado) cambia el día al instante. Debajo, el primero de cada mes y una marca por hito;
 * con la comparación activa, la otra fecha y el tramo entre las dos.
 */
const Deslizador = ({ tiempo, periodo, hitos }) => {
  const dias = diasDelPeriodo(periodo);
  const n = dias.length;
  const i = Math.max(0, dias.indexOf(tiempo.vista));
  const j = tiempo.comparada ? dias.indexOf(tiempo.comparada) : -1;
  const meses = dias.map((f, k) => ({ f, k })).filter(({ f, k }) => k === 0 || f.endsWith("-01"));
  return (
    <div className="se-ent-tiempo__pista" style={{ "--ent-pos": en(i, n) }}>
      {j >= 0 ? <span className="se-ent-tiempo__tramo" style={{ left: en(Math.min(i, j), n), width: `${(Math.abs(i - j) / Math.max(1, n - 1)) * 100}%` }} aria-hidden="true" /> : null}
      {j >= 0 ? <span className="se-ent-tiempo__otra" style={{ left: en(j, n) }} aria-hidden="true" /> : null}
      <input
        type="range"
        className="se-ent-tiempo__rango"
        min={0}
        max={Math.max(0, n - 1)}
        step={1}
        value={i}
        aria-label="Día que se mira"
        aria-valuetext={fechaLarga(tiempo.vista)}
        onChange={(e) => {
          tiempo.pausar();
          tiempo.irA(dias[Number(e.target.value)]);
        }}
      />
      <div className="se-ent-tiempo__marcas" aria-hidden="true">
        {(hitos ?? []).map((h) => {
          const k = dias.indexOf(h.fecha);
          return k >= 0 ? <span key={`${h.fecha}|${h.asunto?.slug}`} className="se-ent-tiempo__hito" style={{ left: en(k, n) }} /> : null;
        })}
        {meses.map(({ f, k }) => (
          <span key={f} className="se-ent-tiempo__mes" style={{ left: en(k, n) }}>
            {fechaCorta(f)}
          </span>
        ))}
      </div>
    </div>
  );
};

Deslizador.propTypes = { tiempo: PropTypes.object.isRequired, periodo: PropTypes.object.isRequired, hitos: PropTypes.array };
Deslizador.defaultProps = { hitos: null };

/** «Comparar con»: sin comparar, una semana o un mes antes, el inicio del periodo u otra fecha. */
const Comparar = ({ tiempo, periodo }) => {
  const id = useId();
  return (
    <div className="se-ent-tiempo__comparar" {...ancla("comparar")}>
      <label className="se-ent-tiempo__rotulo" htmlFor={id}>
        Comparar con
      </label>
      <select id={id} className="se-form-control" value={tiempo.modo} onChange={(e) => tiempo.elegirModo(e.target.value)}>
        {MODOS_DE_COMPARAR.map((m) => (
          <option key={m.clave} value={m.clave}>
            {m.nombre}
          </option>
        ))}
      </select>
      {tiempo.modo === "otra" ? (
        <input
          type="date"
          className="se-form-control"
          aria-label="Fecha con que se compara"
          value={tiempo.otra ?? ""}
          min={periodo.desde}
          max={periodo.hasta}
          onChange={(e) => dentroDelPeriodo(e.target.value, periodo) && tiempo.elegirOtra(e.target.value)}
        />
      ) : null}
      {tiempo.comparada ? <span className="se-ent-tiempo__con">con el {fechaCorta(tiempo.comparada, true)}</span> : null}
    </div>
  );
};

Comparar.propTypes = { tiempo: PropTypes.object.isRequired, periodo: PropTypes.object.isRequired };

/**
 * La barra del tiempo, arriba de todo y pegada al desplazarse en la computadora: el día
 * que se mira (con «Reproducir» y el deslizador) y la fecha con que se compara.
 */
export const BarraDelTiempo = ({ tiempo, periodo, hitos }) => (
  <div className="se-ent-tiempo">
    <div className="se-ent-tiempo__mover" {...ancla("tiempo")}>
      <button
        type="button"
        className="se-ent-tiempo__play"
        onClick={tiempo.alternarReproducir}
        aria-pressed={tiempo.reproduciendo}
        aria-label={tiempo.reproduciendo ? "Pausar" : "Reproducir el periodo"}
      >
        {tiempo.reproduciendo ? <IconoPausa /> : <IconoReproducir />}
        <span className="se-ent-tiempo__play-texto">{tiempo.reproduciendo ? "Pausa" : "Reproducir"}</span>
      </button>
      <Deslizador tiempo={tiempo} periodo={periodo} hitos={hitos} />
    </div>
    <SelectorDeFecha
      fecha={tiempo.vista}
      periodo={periodo}
      onCambiar={(f) => {
        tiempo.pausar();
        tiempo.irA(f, { inmediato: true });
      }}
    />
    <Comparar tiempo={tiempo} periodo={periodo} />
  </div>
);

BarraDelTiempo.propTypes = {
  tiempo: PropTypes.shape({ vista: PropTypes.string, reproduciendo: PropTypes.bool, alternarReproducir: PropTypes.func, pausar: PropTypes.func, irA: PropTypes.func }).isRequired,
  periodo: PropTypes.shape({ desde: PropTypes.string, hasta: PropTypes.string }).isRequired,
  hitos: PropTypes.array,
};
BarraDelTiempo.defaultProps = { hitos: null };
