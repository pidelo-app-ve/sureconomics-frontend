import { useCallback, useEffect, useRef, useState } from "react";
import { recorridoEntorno } from "../../../lib/guias/guiaEntorno";
import { getArea, getAsunto, getHistoria, getHistoriaDeTasa, getMetodologia, getResumen, getTasa } from "./api";

/**
 * Un pedido al servidor que se repite cuando cambia `clave` (un texto con lo que lo
 * define: la fecha, el área…). `{ estado, datos, error, recargar }`, con `estado` en
 * `quieto` (apagado), `cargando`, `listo` o `error`.
 *
 * Mientras llega el siguiente se queda lo anterior a la vista (sin parpadeo al cambiar de
 * día); si falla, se quita, para no enseñar los números de otro día bajo la fecha nueva.
 * Una respuesta que llega tarde (ya se pidió otra cosa) se tira.
 */
export const usePedido = (pedir, clave, activo = true) => {
  const [pedido, setPedido] = useState({ estado: activo ? "cargando" : "quieto", datos: null, error: null });
  const [vuelta, setVuelta] = useState(0);
  const funcion = useRef(pedir);
  funcion.current = pedir;

  useEffect(() => {
    if (!activo) {
      setPedido({ estado: "quieto", datos: null, error: null });
      return undefined;
    }
    let vigente = true;
    setPedido((antes) => ({ ...antes, estado: "cargando", error: null }));
    funcion.current().then(
      (datos) => vigente && setPedido({ estado: "listo", datos, error: null }),
      (error) => vigente && setPedido({ estado: "error", datos: null, error }),
    );
    return () => {
      vigente = false;
    };
  }, [clave, activo, vuelta]);

  const recargar = useCallback(() => setVuelta((n) => n + 1), []);
  return { ...pedido, recargar };
};

/**
 * Todo lo que pide la página del termómetro, y lo que el lector elige (el día, el área
 * abierta, la curva y el asunto de la ficha).
 *
 * Primero el resumen del último día: dice si hay algo calculado (404 = todavía nada) y el
 * periodo. Solo entonces se pide lo demás, para no lanzar seis pedidos que darían 404.
 * `fecha` en `null` es «el último día»: así el primer pedido no espera a saber cuál es.
 */
export const useTermometro = () => {
  const [fecha, setFecha] = useState(null);
  const [abierta, setAbierta] = useState(null);
  const [curva, setCurva] = useState("");
  const [asunto, setAsunto] = useState(null);
  const [periodo, setPeriodo] = useState(null);

  const resumen = usePedido(() => getResumen(fecha), `resumen|${fecha}`);
  useEffect(() => {
    if (!periodo && resumen.datos?.periodo) setPeriodo(resumen.datos.periodo);
  }, [periodo, resumen.datos]);

  const hay = Boolean(periodo);
  const tasa = usePedido(() => getTasa(fecha), `tasa|${fecha}`, hay);
  const historia = usePedido(() => getHistoria(curva), `historia|${curva}`, hay);
  const historiaDeTasa = usePedido(getHistoriaDeTasa, "historia-tasa", hay);
  const metodologia = usePedido(getMetodologia, "metodologia", hay);
  const area = usePedido(() => getArea(abierta, fecha), `area|${abierta}|${fecha}`, hay && Boolean(abierta));
  const ficha = usePedido(() => getAsunto(asunto, fecha), `asunto|${asunto}|${fecha}`, Boolean(asunto));

  // Los pasos de la guía que hablan de un área por dentro (`abrirArea`) abren la primera.
  const primera = resumen.datos?.areas?.[0]?.id ?? null;
  useEffect(() => {
    if (!primera) return undefined;
    const mirar = () => {
      if (recorridoEntorno.definicionActual()?.abrirArea) setAbierta((antes) => antes ?? primera);
    };
    mirar();
    return recorridoEntorno.suscribir(mirar);
  }, [primera]);

  return {
    fecha: fecha ?? periodo?.hasta ?? null,
    periodo,
    elegirFecha: setFecha,
    abierta,
    alternarArea: (id) => setAbierta((antes) => (antes === id ? null : id)),
    curva,
    elegirCurva: setCurva,
    asunto,
    abrirAsunto: setAsunto,
    cerrarAsunto: () => setAsunto(null),
    resumen,
    tasa,
    historia,
    historiaDeTasa,
    metodologia,
    area,
    ficha,
  };
};
