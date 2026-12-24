import PropTypes from "prop-types";
import { useLayoutEffect, useRef, useState } from "react";
import { useIdioma } from "../../../i18n/ProveedorIdioma";
import { marcasDeAnio, prepararCurva, subirMarcas } from "../curva";
import { cifra, fechaDe, hitosEnSerie, nombreDeBanda } from "../frases";
import "./curvaPublica.css";

const UN_ANIO = 53; // un punto por semana
const MARGEN = { arriba: 22, derecha: 14, abajo: 28, izquierda: 34 };
/** Lo ancho del círculo de un hito, y a qué distancia del dedo (o del ratón) se da por tocado. */
const HITO = 21;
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

/** Lo que ocupa el nombre de un nivel sobre su línea, de sobra para el más largo. */
const NOMBRE = { ancho: 92, alto: 20 };

/**
 * Dónde empieza cada nivel: una línea con su nombre, para leer la curva sin mirar el eje. El
 * nombre va en el primer hueco por donde no pasa la curva; si no hay ninguno, no va.
 */
const Niveles = ({ c, semaforo, ancho, valores }) => {
  const { lang } = useIdioma();
  const util = ancho - MARGEN.izquierda - MARGEN.derecha - NOMBRE.ancho;
  const hueco = (y) =>
    [0, 0.2, 0.4, 0.6, 0.8]
      .map((parte) => MARGEN.izquierda + 4 + util * parte)
      .find((x) => {
        const dentro = valores.slice(c.indiceEn(x), c.indiceEn(x + NOMBRE.ancho) + 1);
        return dentro.every((v) => c.y(v) > y + 4 || c.y(v) < y - NOMBRE.alto);
      });
  return semaforo
    .filter((b) => b.desde > c.eje.min && b.desde < c.eje.max)
    .map((b) => {
      const y = c.y(b.desde);
      const x = hueco(y);
      return (
        <g key={b.banda}>
          <line className="se-curva__nivel" x1={MARGEN.izquierda} x2={ancho - MARGEN.derecha} y1={y} y2={y} />
          {x === undefined ? null : <text className="se-curva__nivel-nombre" x={x} y={y - 5}>{nombreDeBanda(b.banda, lang)}</text>}
        </g>
      );
    });
};

/** Los hechos, numerados sobre la línea; si dos se pisan, el segundo sube con su hilo. */
const Hitos = ({ c, marcados, valores }) => {
  const sitios = marcados.map((h) => ({ x: c.x(h.i), y: c.y(valores[h.i]) }));
  const suben = subirMarcas(sitios, HITO);
  return marcados.map((h, k) => (
    <g key={h.n} transform={`translate(${sitios[k].x} ${sitios[k].y})`}>
      {suben[k] ? <line className="se-curva__hilo" y2={-suben[k]} /> : null}
      <circle className="se-curva__hito" cy={-suben[k]} r="10" />
      <text className="se-curva__hito-n" y={4 - suben[k]} textAnchor="middle">{h.n}</text>
    </g>
  ));
};

/**
 * Una curva del Termómetro para el lector: un punto por semana desde 2019, o el último año.
 * Los hitos van numerados sobre la línea, con el mismo número que en su lista. Con el ratón,
 * el dedo o las flechas del teclado se lee cada semana, y sobre un hito, cuál es.
 * `alCambiar(fecha)`: desde qué día se ve, para que la lista de hitos sea la de la curva.
 */
export const CurvaPublica = ({ serie, hitos, etiqueta, unidad, semaforo, alCambiar }) => {
  const { t, lang } = useIdioma();
  const [ref, ancho] = useAncho();
  const [tramo, setTramo] = useState("todo");
  const [activo, setActivo] = useState(null);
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
            <path className="se-curva__linea" d={c.trazos[0].d} />
            <circle className="se-curva__hoy" cx={c.x(fin)} cy={c.y(valores[fin])} r="4.5" />
            <text className="se-curva__hoy-valor" x={c.x(fin) + 5} y={c.y(valores[fin]) - 12} textAnchor="end">{cifra(valores[fin], lang)}</text>
            {activo !== null ? <line className="se-curva__cruz" x1={c.x(activo)} x2={c.x(activo)} y1={MARGEN.arriba} y2={alto - MARGEN.abajo} /> : null}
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
