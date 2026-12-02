import { useCallback, useEffect, useRef, useState } from "react";
import { fechaDeComparacion } from "./comparar";
import { sumarDias } from "./utils";

/** Cuánto se espera, tras el último paso, para pedir el detalle del día (área, tasa, ficha). */
const RETARDO_MS = 350;
/** «Reproducir»: un día cada tanto; con movimiento reducido, una semana de golpe y más despacio. */
const PASO = { normal: { dias: 1, ms: 140 }, reducido: { dias: 7, ms: 700 } };

const reducido = () => typeof window !== "undefined" && Boolean(window.matchMedia?.("(prefers-reduced-motion: reduce)").matches);

/**
 * El tiempo de la página: el día que se ve (`vista`, cambia al instante al arrastrar o
 * reproducir) y el día que se pide al servidor (`pedida`, el mismo, pero un momento después
 * de soltar: no un pedido por cada paso). `null` en los dos es «el último día».
 *
 * También la comparación: el modo («semana», «mes», «inicio», «otra») y la fecha que sale
 * de él para el día que se ve (`comparada`): sale de las series, sin pedir nada.
 */
export const useTiempo = (periodo) => {
  const [vista, setVista] = useState(null);
  const [pedida, setPedida] = useState(null);
  const [reproduciendo, setReproduciendo] = useState(false);
  const [modo, setModo] = useState("");
  const [otra, setOtra] = useState(null);
  const espera = useRef(null);
  const actual = useRef(null);
  const dia = vista ?? periodo?.hasta ?? null;
  actual.current = dia;

  const irA = useCallback((fecha, { inmediato = false } = {}) => {
    setVista(fecha);
    window.clearTimeout(espera.current);
    if (inmediato) setPedida(fecha);
    else espera.current = window.setTimeout(() => setPedida(fecha), RETARDO_MS);
  }, []);

  useEffect(() => () => window.clearTimeout(espera.current), []);

  const desde = periodo?.desde ?? null;
  const elegirModo = useCallback(
    (m) => {
      setModo(m);
      if (m === "otra" && desde) setOtra((ya) => ya ?? desde);
    },
    [desde],
  );

  // Reproducir: avanza hasta el último día y se para solo. Si empieza en el último, vuelve al primero.
  useEffect(() => {
    if (!reproduciendo || !periodo) return undefined;
    const paso = reducido() ? PASO.reducido : PASO.normal;
    if (actual.current >= periodo.hasta) irA(periodo.desde);
    const reloj = window.setInterval(() => {
      const siguiente = sumarDias(actual.current, paso.dias);
      if (siguiente >= periodo.hasta) {
        irA(periodo.hasta);
        setReproduciendo(false);
      } else irA(siguiente);
    }, paso.ms);
    return () => window.clearInterval(reloj);
  }, [reproduciendo, periodo, irA]);

  return {
    vista: dia,
    pedida,
    irA,
    reproduciendo,
    alternarReproducir: () => setReproduciendo((r) => !r),
    pausar: () => setReproduciendo(false),
    modo,
    elegirModo,
    otra,
    elegirOtra: setOtra,
    comparada: fechaDeComparacion(modo, dia, periodo, otra),
  };
};
