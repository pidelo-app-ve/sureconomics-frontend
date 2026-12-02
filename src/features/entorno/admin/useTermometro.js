import { useEffect, useMemo, useState } from "react";
import { recorridoEntorno } from "../../../lib/guias/guiaEntorno";
import { getArea, getAsunto, getHistoria, getHistoriaDeTasa, getMetodologia, getResumen, getTasa } from "./api";
import { cambiosEntre, diaDeLasSeries, fusionarDia, prepararSeries } from "./comparar";
import { usePedido } from "./usePedido";
import { useTiempo } from "./useTiempo";

/**
 * Todo lo que pide la página del termómetro y lo que se elige en ella (el día, la
 * comparación, el área abierta, la curva y el asunto de la ficha).
 *
 * Primero el resumen del último día: dice si hay algo calculado (404 = todavía nada) y el
 * periodo. Solo entonces se pide lo demás, para no lanzar seis pedidos que darían 404.
 *
 * Las series de todo el periodo (`/historia?areas=1` y `/tasa/historia`) se piden una vez:
 * con ellas el día que se ve cambia al instante al arrastrar o reproducir, y la comparación
 * no pide nada. El detalle (resumen, área, tasa, ficha) se pide para `tiempo.pedida`, un
 * momento después de soltar.
 */
export const useTermometro = () => {
  const [periodo, setPeriodo] = useState(null);
  const tiempo = useTiempo(periodo);
  const [abierta, setAbierta] = useState(null);
  const [curva, setCurva] = useState("");
  const [asunto, setAsunto] = useState(null);
  const { pedida } = tiempo;

  const resumen = usePedido(() => getResumen(pedida), `resumen|${pedida}`);
  useEffect(() => {
    if (!periodo && resumen.datos?.periodo) setPeriodo(resumen.datos.periodo);
  }, [periodo, resumen.datos]);

  const hay = Boolean(periodo);
  const tasa = usePedido(() => getTasa(pedida), `tasa|${pedida}`, hay);
  const historia = usePedido(() => getHistoria(), "historia", hay);
  const historiaDeArea = usePedido(() => getHistoria(curva), `historia|${curva}`, hay && Boolean(curva));
  const historiaDeTasa = usePedido(getHistoriaDeTasa, "historia-tasa", hay);
  const metodologia = usePedido(getMetodologia, "metodologia", hay);
  const area = usePedido(() => getArea(abierta, pedida), `area|${abierta}|${pedida}`, hay && Boolean(abierta));
  const ficha = usePedido(() => getAsunto(asunto, pedida), `asunto|${asunto}|${pedida}`, Boolean(asunto));

  const metodo = metodologia.datos ?? null;
  const series = useMemo(() => (historia.datos && historiaDeTasa.datos ? prepararSeries(historia.datos, historiaDeTasa.datos) : null), [historia.datos, historiaDeTasa.datos]);

  const areasDelMetodo = metodo?.areas ?? resumen.datos?.areas ?? null;
  const opciones = useMemo(
    () => ({
      metodo,
      areas: (areasDelMetodo ?? []).map(({ id, nombre, peso }) => ({ id, nombre, peso })),
      pesoAncla: resumen.datos?.ancla_riesgo_pais?.peso ?? metodo?.ancla_riesgo_pais?.peso ?? null,
    }),
    [metodo, areasDelMetodo, resumen.datos],
  );
  const dia = useMemo(() => fusionarDia(diaDeLasSeries(series, tiempo.vista, opciones), resumen.datos), [series, tiempo.vista, opciones, resumen.datos]);
  const antes = useMemo(() => (tiempo.comparada ? diaDeLasSeries(series, tiempo.comparada, opciones) : null), [series, tiempo.comparada, opciones]);
  const cambios = useMemo(
    () => (antes && series ? cambiosEntre(series, historia.datos?.hitos, tiempo.comparada, tiempo.vista, opciones.areas) : null),
    [antes, series, historia.datos, tiempo.comparada, tiempo.vista, opciones.areas],
  );

  // Los pasos de la guía que hablan de un área por dentro (`abrirArea`) abren la primera; el
  // de «qué cambió» (`abrirComparacion`) enciende la comparación con una semana antes.
  const primera = areasDelMetodo?.[0]?.id ?? null;
  const { modo, elegirModo } = tiempo;
  useEffect(() => {
    if (!primera) return undefined;
    const mirar = () => {
      const paso = recorridoEntorno.definicionActual();
      if (paso?.abrirArea) setAbierta((ya) => ya ?? primera);
      if (paso?.abrirComparacion && !modo) elegirModo("semana");
    };
    mirar();
    return recorridoEntorno.suscribir(mirar);
  }, [primera, modo, elegirModo]);

  return {
    periodo,
    tiempo,
    dia,
    antes,
    cambios,
    series,
    metodo,
    areas: opciones.areas,
    abierta,
    alternarArea: (id) => setAbierta((ya) => (ya === id ? null : id)),
    curva,
    elegirCurva: setCurva,
    asunto,
    abrirAsunto: setAsunto,
    cerrarAsunto: () => setAsunto(null),
    resumen,
    tasa,
    historia,
    historiaDeArea,
    historiaDeTasa,
    metodologia,
    area,
    ficha,
  };
};
