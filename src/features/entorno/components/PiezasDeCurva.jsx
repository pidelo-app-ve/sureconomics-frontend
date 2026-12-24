import PropTypes from "prop-types";
import { useIdioma } from "../../../i18n/ProveedorIdioma";
import { nivelDe } from "../basico";
import { paradasDeNivel, subirMarcas } from "../curva";
import { nombreDeBanda } from "../frases";

/** Lo ancho del círculo de un hito. */
const HITO = 21;
/** Lo que ocupa el nombre de un nivel sobre su línea, de sobra para el más largo. */
const NOMBRE = { ancho: 92, alto: 20 };

/** El color de la curva: cambia a la altura en que empieza cada nivel. */
export const ColorPorNivel = ({ id, c, semaforo }) => (
  <defs>
    <linearGradient id={id} gradientUnits="userSpaceOnUse" x1="0" x2="0" y1={c.y(c.eje.min)} y2={c.y(c.eje.max)}>
      {paradasDeNivel(semaforo, c.eje).flatMap(({ banda, desde, hasta }) =>
        [desde, hasta].map((en, k) => (
          <stop key={`${banda}${k}`} offset={en} style={{ stopColor: `var(--nivel-${nivelDe(banda)})` }} />
        ))
      )}
    </linearGradient>
  </defs>
);
ColorPorNivel.propTypes = { id: PropTypes.string.isRequired, c: PropTypes.object.isRequired, semaforo: PropTypes.array.isRequired };

/**
 * Dónde empieza cada nivel: una línea con su nombre, para leer la curva sin mirar el eje. El
 * nombre va en el primer hueco por donde no pasa la curva; si no hay ninguno, no va.
 */
export const Niveles = ({ c, semaforo, ancho, valores }) => {
  const { lang } = useIdioma();
  const util = ancho - c.margen.izquierda - c.margen.derecha - NOMBRE.ancho;
  const hueco = (y) =>
    [0, 0.2, 0.4, 0.6, 0.8]
      .map((parte) => c.margen.izquierda + 4 + util * parte)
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
          <line className="se-curva__nivel" x1={c.margen.izquierda} x2={ancho - c.margen.derecha} y1={y} y2={y} />
          {x === undefined ? null : <text className="se-curva__nivel-nombre" x={x} y={y - 5}>{nombreDeBanda(b.banda, lang)}</text>}
        </g>
      );
    });
};

Niveles.propTypes = { c: PropTypes.object.isRequired, semaforo: PropTypes.array.isRequired, ancho: PropTypes.number.isRequired, valores: PropTypes.arrayOf(PropTypes.number).isRequired };

/** Los hechos, numerados sobre la línea; si dos se pisan, el segundo sube con su hilo. */
export const Hitos = ({ c, marcados, valores }) => {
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
Hitos.propTypes = { c: PropTypes.object.isRequired, marcados: PropTypes.array.isRequired, valores: PropTypes.arrayOf(PropTypes.number).isRequired };
