import PropTypes from "prop-types";
import { useId, useLayoutEffect, useRef, useState } from "react";
import { useIdioma } from "../../../i18n/ProveedorIdioma";
import { nivelDe } from "../basico";
import { marcasDeAnio, prepararCurva } from "../curva";
import { bandaDe, cifra, fechaDe, hitosEnSerie, nombreDeBanda } from "../frases";
import { ColorPorNivel, Hitos, Niveles } from "./PiezasDeCurva";
import "../niveles.css";
import "./curvaPublica.css";

const UN_ANIO = 53; // un punto por semana
const MARGEN = { arriba: 22, derecha: 14, abajo: 28, izquierda: 34 };
/** A qué distancia del dedo (o del ratón) se da por tocado un hito. */
const TOCA_HITO = 10;
/** Cuánto por encima de la curva se enseña el nivel que viene. */
const NIVEL_CERCA = 10;

/** El ancho real del hueco: la curva se dibuja en píxeles, sin estirarse. */
const useAncho = () => {
  const ref = useRef(null);
  const [ancho, setAncho] = useState(0);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    const medir = () => setAncho(el.clientWidth);
    medir();
    if (typeof ResizeObserver === "undefined") return undefined;
    const obs = new ResizeObserver(medir);
    obs.observe(el);
    return () => obs.disconnect();
  }, []);
  return [ref, ancho];
};

/** Bajo la curva larga, los años; bajo la de un año, un mes de cada tres. */
const rotulosDeFecha = (fechas, anchoUtil, lang) => {
  if (fechas.length > UN_ANIO) return marcasDeAnio(fechas, Math.floor(anchoUtil / 44));
  const meses = fechas.map((f, i) => ({ i, f })).filter(({ f }, k, todas) => k > 0 && f.slice(0, 7) !== todas[k - 1].f.slice(0, 7));
  return meses.filter((_, k) => k % 3 === 0).map(({ i, f }) => ({ i, texto: fechaDe(`${f.slice(0, 7)}-01`, lang, "mesAnio") }));
};

/**
 * Una curva del Termómetro para el lector: un punto por semana desde 2019, o el último año.
 * Los hitos van numerados sobre la línea, con el mismo número que en su lista. Con el ratón,
 * el dedo o las flechas del teclado se lee cada semana, y sobre un hito, cuál es.
 * Con `semaforo`, la línea lleva el color del nivel por el que pasa; sin él (la tasa, que no
 * tiene niveles), va en cobre.
 * `alCambiar(fecha)`: desde qué día se ve, para que la lista de hitos sea la de la curva.
 */
export const CurvaPublica = ({ serie, hitos, etiqueta, unidad, semaforo, alCambiar }) => {
  const { t, lang } = useIdioma();
  const [ref, ancho] = useAncho();
  const [tramo, setTramo] = useState("todo");
  const [activo, setActivo] = useState(null);
  const color = `nivel${useId().replace(/\W/g, "")}`;
  const desde = tramo === "anio" ? Math.max(0, serie.length - UN_ANIO) : 0;
  const puntos = serie.slice(desde);
  const fechas = puntos.map((p) => p.fecha);
  const valores = puntos.map((p) => p.valor);
  const alto = ancho < 600 ? 250 : 340;
  const techo = Math.max(...valores);
  const siguiente = semaforo.find((b) => b.desde > techo && b.desde - techo <= NIVEL_CERCA);
  const referencias = siguiente ? [siguiente.desde] : [];
  const c = ancho > 0 && puntos.length > 1 ? prepararCurva({ fechas, series: [{ clave: "valor", valores }], ancho, alto, margen: MARGEN, referencias }) : null;
  const marcados = hitosEnSerie(hitos, serie).map((h) => ({ ...h, i: h.i - desde })).filter((h) => h.i >= 0 && h.fecha >= fechas[0]);
  const fin = puntos.length - 1;

  const banda = (i) => (semaforo.length ? bandaDe(valores[i], semaforo) : "");
  const hito = marcados.find((h) => h.i === activo);

  const elegirTramo = (cual) => {
    setTramo(cual);
    setActivo(null);
    alCambiar?.(cual === "anio" ? serie[Math.max(0, serie.length - UN_ANIO)].fecha : null);
  };
  const alSenalar = (e) => {
    const x = e.clientX - e.currentTarget.getBoundingClientRect().left;
    const cerca = marcados.find((h) => Math.abs(c.x(h.i) - x) <= TOCA_HITO);
    setActivo(cerca ? cerca.i : c.indiceEn(x));
  };
  const alPulsar = (e) => {
    const paso = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
    if (paso) setActivo((i) => Math.min(fin, Math.max(0, (i ?? fin) + (i === null ? 0 : paso))));
    else if (e.key === "Home") setActivo(0);
    else if (e.key === "End") setActivo(fin);
    else return;
    e.preventDefault();
  };

  return (
    <div className="se-curva">
      <div className="se-curva__tramos" role="group" aria-label={t("termometro.curva.periodo")}>
        {["todo", "anio"].map((cual) => (
          <button key={cual} type="button" aria-pressed={tramo === cual} onClick={() => elegirTramo(cual)}>
            {cual === "todo" ? t("termometro.curva.todo") : t("termometro.curva.anio")}
          </button>
        ))}
      </div>
      <div
        className="se-curva__lienzo"
        ref={ref}
        style={{ minHeight: `${alto}px` }}
        tabIndex={0}
        role="group"
        aria-label={t("termometro.curva.etiqueta", { que: etiqueta, desde: fechaDe(fechas[0], lang), hasta: fechaDe(fechas[fin], lang) })}
        onKeyDown={alPulsar}
        onBlur={() => setActivo(null)}
      >
        {c ? (
          <svg
            width={ancho}
            height={alto}
            aria-hidden="true"
            onPointerDown={alSenalar}
            onPointerMove={alSenalar}
            // Al levantar el dedo la lectura se queda; el ratón, al salir, la quita.
            onPointerLeave={(e) => e.pointerType === "mouse" && setActivo(null)}
          >
            {c.eje.marcas.map((m) => (
              <g key={m}>
                <line className="se-curva__guia" x1={MARGEN.izquierda} x2={ancho - MARGEN.derecha} y1={c.y(m)} y2={c.y(m)} />
                <text className="se-curva__eje" x={MARGEN.izquierda - 8} y={c.y(m) + 4} textAnchor="end">{cifra(m, lang, 0)}</text>
              </g>
            ))}
            {rotulosDeFecha(fechas, c.util.ancho, lang).map((m) => (
              <text key={m.i} className="se-curva__eje" x={c.x(m.i)} y={alto - 6} textAnchor={m.i === 0 ? "start" : c.x(m.i) > ancho - 50 ? "end" : "middle"}>{m.texto}</text>
            ))}
            <Niveles c={c} semaforo={semaforo} ancho={ancho} valores={valores} />
            {semaforo.length ? <ColorPorNivel id={color} c={c} semaforo={semaforo} /> : null}
            <g style={semaforo.length ? { "--trazo": `url(#${color})` } : undefined}>
              <path className="se-curva__relleno" d={c.trazos[0].relleno} />
              <path className="se-curva__linea" d={c.trazos[0].d} />
            </g>
            <circle className="se-curva__hoy" data-nivel={nivelDe(banda(fin))} cx={c.x(fin)} cy={c.y(valores[fin])} r="4.5" />
            <text className="se-curva__hoy-valor" x={c.x(fin) + 5} y={c.y(valores[fin]) - 12} textAnchor="end">{cifra(valores[fin], lang)}</text>
            {activo !== null ? <line className="se-curva__cruz" x1={c.x(activo)} x2={c.x(activo)} y1={MARGEN.arriba} y2={alto - MARGEN.abajo} /> : null}
            {activo !== null ? <circle className="se-curva__hoy" data-nivel={nivelDe(banda(activo))} cx={c.x(activo)} cy={c.y(valores[activo])} r="4.5" /> : null}
            <Hitos c={c} marcados={marcados} valores={valores} />
          </svg>
        ) : null}
        {/* Siempre en la página, vacío: un aviso que nace ya con texto no se lee en voz alta. */}
        <p
          className="se-curva__globo"
          style={c && activo !== null ? { left: `${Math.min(Math.max(c.x(activo), 112), ancho - 112)}px` } : undefined}
          aria-live="polite"
        >
          {c && activo !== null ? (
            <>
              {fechaDe(fechas[activo], lang)}
              <strong>{unidad ? `${cifra(valores[activo], lang)} ${unidad}` : cifra(valores[activo], lang)}</strong>
              {banda(activo) ? <span className="se-curva__globo-nivel" data-nivel={nivelDe(banda(activo))}>{nombreDeBanda(banda(activo), lang)}</span> : null}
              {hito ? <span>{hito.nombre}</span> : null}
            </>
          ) : null}
        </p>
      </div>
    </div>
  );
};

CurvaPublica.propTypes = {
  serie: PropTypes.arrayOf(PropTypes.shape({ fecha: PropTypes.string.isRequired, valor: PropTypes.number })).isRequired,
  hitos: PropTypes.arrayOf(PropTypes.shape({ fecha: PropTypes.string, nombre: PropTypes.string })),
  etiqueta: PropTypes.string.isRequired,
  unidad: PropTypes.string,
  semaforo: PropTypes.arrayOf(PropTypes.shape({ banda: PropTypes.string, desde: PropTypes.number })),
  alCambiar: PropTypes.func,
};
CurvaPublica.defaultProps = { hitos: [], unidad: "", semaforo: [], alCambiar: undefined };
