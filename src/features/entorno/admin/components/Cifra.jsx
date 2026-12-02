import PropTypes from "prop-types";
import { useEffect, useRef, useState } from "react";
import { useDecimales } from "../decimales";
import { conSigno, esNumero, fechaCorta, numero } from "../utils";
import { IconoDireccion } from "./Iconos";

const DURACION_MS = 180;
const reducido = () => typeof window !== "undefined" && Boolean(window.matchMedia?.("(prefers-reduced-motion: reduce)").matches);
const salida = (t) => 1 - (1 - t) ** 3;

/**
 * Un número que pasa al valor nuevo en un instante corto (180 ms, frenando al final), no de
 * golpe: al arrastrar la fecha se ve hacia dónde va. Con movimiento reducido, de golpe.
 */
const useCifraSuave = (valor) => {
  const [mostrado, setMostrado] = useState(valor);
  const desde = useRef(valor);
  useEffect(() => {
    if (!esNumero(valor) || !esNumero(desde.current) || reducido()) {
      desde.current = valor;
      setMostrado(valor);
      return undefined;
    }
    const inicio = desde.current;
    const t0 = performance.now();
    let cuadro = 0;
    const paso = (ahora) => {
      const t = Math.min(1, (ahora - t0) / DURACION_MS);
      const v = inicio + (valor - inicio) * salida(t);
      desde.current = v;
      setMostrado(t === 1 ? valor : v);
      if (t < 1) cuadro = requestAnimationFrame(paso);
    };
    cuadro = requestAnimationFrame(paso);
    return () => cancelAnimationFrame(cuadro);
  }, [valor]);
  return mostrado;
};

/** Una cifra de la página con los decimales elegidos y su paso suave. `formato(x, dec)`. */
export const Cifra = ({ valor, formato, className }) => {
  const dec = useDecimales();
  const mostrado = useCifraSuave(valor);
  return <span className={`se-ent-num${className ? ` ${className}` : ""}`}>{formato(mostrado, dec)}</span>;
};

Cifra.propTypes = { valor: PropTypes.number, formato: PropTypes.func, className: PropTypes.string };
Cifra.defaultProps = { valor: null, formato: numero, className: "" };

/**
 * La diferencia con la fecha comparada: flecha, signo, unidad y color según mejore o
 * empeore (`dif` de `diferencia()`). El color nunca va solo: el lector de pantalla oye
 * «mejora» o «empeora» y la fecha.
 */
export const Diferencia = ({ dif, unidad, fecha }) => {
  const dec = useDecimales();
  if (!dif) return null;
  const direccion = dif.sentido === "igual" ? "estable" : dif.d > 0 ? "sube" : "baja";
  const palabra = { mejora: "mejora", empeora: "empeora", igual: "igual" }[dif.sentido];
  return (
    <span className={`se-ent-dif se-ent-dif--${dif.sentido}`}>
      <IconoDireccion direccion={direccion} tam={12} />
      <span className="se-ent-num">
        {conSigno(dif.d, dec)}
        {unidad ? ` ${unidad}` : ""}
      </span>
      <span className="se-ent-oculto">
        {" "}
        ({palabra} frente al {fechaCorta(fecha, true)})
      </span>
    </span>
  );
};

Diferencia.propTypes = {
  dif: PropTypes.shape({ d: PropTypes.number, sentido: PropTypes.string }),
  unidad: PropTypes.string,
  fecha: PropTypes.string,
};
Diferencia.defaultProps = { dif: null, unidad: "", fecha: null };
