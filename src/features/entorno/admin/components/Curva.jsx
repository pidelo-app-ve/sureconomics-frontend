import PropTypes from "prop-types";
import { useLayoutEffect, useRef, useState } from "react";
import { claseDeColor, fechaLarga, franjasDelSemaforo, marcasDeFecha, numero, prepararCurva } from "../utils";

/** El ancho real del contenedor: la curva se dibuja en píxeles, no estirada. */
const useAncho = () => {
  const ref = useRef(null);
  const [ancho, setAncho] = useState(0);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    const medir = () => setAncho(el.clientWidth);
    medir();
    if (typeof ResizeObserver === "undefined") return undefined;
    // El menú del panel se pliega sin que la ventana cambie: por eso no basta con `resize`.
    const obs = new ResizeObserver(medir);
    obs.observe(el);
    return () => obs.disconnect();
  }, []);
  return [ref, ancho];
};

/**
 * Una curva del termómetro, dibujada a mano en SVG como las de Audiencia (sin librería).
 *
 * - `series`: `[{ clave, valores }]` alineadas con `fechas`; cada una con su clase
 *   (`se-ent-curva__linea--<clave>`), y la última encima.
 * - `banda`: un relleno entre dos listas (el rango de la tasa). `franjas`: el semáforo de
 *   fondo. `hitos`: rombos (`hitosEnCurva`). `cero`: la línea del cero.
 * - `fechaElegida` se marca con una raya; con `onElegir`, tocar un punto (o Intro) elige ese día.
 * - `fechaComparada`, con una raya discontinua, y el tramo entre las dos, sombreado.
 *
 * Con el teclado: se entra con Tab, las flechas recorren los días (Inicio y Fin, los
 * extremos) y el globo dice la fecha y los valores, que también lee el lector de pantalla.
 */
export const Curva = ({ fechas, series, banda, franjas, hitos, cero, fechaElegida, fechaComparada, onElegir, alto, etiqueta, describir }) => {
  const [ref, ancho] = useAncho();
  const [activo, setActivo] = useState(null);
  const listo = ancho > 0 && fechas.length > 0;
  const c = listo ? prepararCurva({ fechas, series, banda, ancho, alto, incluirCero: cero }) : null;
  const elegida = fechas.indexOf(fechaElegida);
  const comparada = fechaComparada ? fechas.indexOf(fechaComparada) : -1;
  const decimales = c?.eje.marcas.some((m) => !Number.isInteger(m)) ? 1 : 0;

  const indiceDe = (e) => c.indiceEn(e.clientX - e.currentTarget.getBoundingClientRect().left);
  const alPulsar = (e) => {
    const n = fechas.length - 1;
    const paso = { ArrowLeft: -1, ArrowRight: 1, ArrowDown: -1, ArrowUp: 1 }[e.key];
    if (paso) setActivo((i) => Math.min(n, Math.max(0, (i ?? Math.max(0, elegida)) + paso)));
    else if (e.key === "Home") setActivo(0);
    else if (e.key === "End") setActivo(n);
    else if (e.key === "Enter" && onElegir && activo !== null) onElegir(fechas[activo]);
    else return;
    e.preventDefault();
  };

  return (
    <div
      className={`se-ent-curva${onElegir ? " se-ent-curva--elige" : ""}`}
      ref={ref}
      tabIndex={0}
      role="group"
      aria-label={`${etiqueta}. Use las flechas para recorrer los días${onElegir ? " e Intro para ir a ese día" : ""}.`}
      onKeyDown={listo ? alPulsar : undefined}
      onBlur={() => setActivo(null)}
    >
      {c ? (
        <svg
          width={ancho}
          height={alto}
          aria-hidden="true"
          onPointerMove={(e) => setActivo(indiceDe(e))}
          onPointerLeave={() => setActivo(null)}
          onClick={onElegir ? (e) => onElegir(fechas[indiceDe(e)]) : undefined}
        >
          {franjasDelSemaforo(franjas, c.eje).map((f) => (
            <rect
              key={f.color}
              className={`se-ent-curva__franja ${claseDeColor(f.color)}`}
              x={c.margen.izquierda}
              width={c.util.ancho}
              y={c.y(f.hasta)}
              height={c.y(f.desde) - c.y(f.hasta)}
            />
          ))}
          {c.eje.marcas.map((m) => (
            <g key={m}>
              <line className="se-ent-curva__rejilla" x1={c.margen.izquierda} x2={ancho - c.margen.derecha} y1={c.y(m)} y2={c.y(m)} />
              <text className="se-ent-curva__eje" x={c.margen.izquierda - 6} y={c.y(m) + 4} textAnchor="end">
                {numero(m, decimales)}
              </text>
            </g>
          ))}
          {cero && c.eje.min < 0 && c.eje.max > 0 ? (
            <line className="se-ent-curva__cero" x1={c.margen.izquierda} x2={ancho - c.margen.derecha} y1={c.y(0)} y2={c.y(0)} />
          ) : null}
          {comparada >= 0 && elegida >= 0 ? (
            <rect
              className="se-ent-curva__tramo"
              x={Math.min(c.x(comparada), c.x(elegida))}
              width={Math.abs(c.x(elegida) - c.x(comparada))}
              y={c.margen.arriba}
              height={alto - c.margen.arriba - c.margen.abajo}
            />
          ) : null}
          {c.relleno ? <path className="se-ent-curva__banda" d={c.relleno} /> : null}
          {c.trazos.map((t) => (
            <path key={t.clave} className={`se-ent-curva__linea se-ent-curva__linea--${t.clave}`} d={t.d} />
          ))}
          {(hitos ?? []).map((h) => (
            <rect
              key={h.fecha}
              className="se-ent-curva__hito"
              x={c.x(h.i) - 4.5}
              y={c.y(h.valor) - 4.5}
              width="9"
              height="9"
              transform={`rotate(45 ${c.x(h.i)} ${c.y(h.valor)})`}
            />
          ))}
          {comparada >= 0 ? (
            <line className="se-ent-curva__comparada" x1={c.x(comparada)} x2={c.x(comparada)} y1={c.margen.arriba} y2={alto - c.margen.abajo} />
          ) : null}
          {elegida >= 0 ? (
            <line className="se-ent-curva__elegida" x1={c.x(elegida)} x2={c.x(elegida)} y1={c.margen.arriba} y2={alto - c.margen.abajo} />
          ) : null}
          {activo !== null ? (
            <line className="se-ent-curva__cruz" x1={c.x(activo)} x2={c.x(activo)} y1={c.margen.arriba} y2={alto - c.margen.abajo} />
          ) : null}
          {marcasDeFecha(fechas, Math.max(2, Math.floor(c.util.ancho / 64))).map((m, k, todas) => (
            <text
              key={m.i}
              className="se-ent-curva__eje"
              x={c.x(m.i)}
              y={alto - 8}
              textAnchor={k === 0 ? "start" : k === todas.length - 1 && m.i > fechas.length * 0.9 ? "end" : "middle"}
            >
              {m.texto}
            </text>
          ))}
        </svg>
      ) : null}
      {c && activo !== null ? (
        <div className="se-ent-curva__globo" style={{ left: `${Math.min(Math.max(c.x(activo), 90), ancho - 90)}px` }} aria-live="polite">
          <strong>{fechaLarga(fechas[activo])}</strong>
          {describir(activo).map((linea) => (
            <span key={linea}>{linea}</span>
          ))}
        </div>
      ) : null}
    </div>
  );
};

Curva.propTypes = {
  fechas: PropTypes.arrayOf(PropTypes.string).isRequired,
  series: PropTypes.arrayOf(PropTypes.shape({ clave: PropTypes.string, valores: PropTypes.array })).isRequired,
  banda: PropTypes.shape({ bajo: PropTypes.array, alto: PropTypes.array }),
  franjas: PropTypes.array,
  hitos: PropTypes.array,
  cero: PropTypes.bool,
  fechaElegida: PropTypes.string,
  fechaComparada: PropTypes.string,
  onElegir: PropTypes.func,
  alto: PropTypes.number,
  etiqueta: PropTypes.string.isRequired,
  describir: PropTypes.func.isRequired,
};

Curva.defaultProps = {
  banda: null,
  franjas: null,
  hitos: null,
  cero: false,
  fechaElegida: null,
  fechaComparada: null,
  onElegir: null,
  alto: 240,
};
