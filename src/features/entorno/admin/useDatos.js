import { useCallback, useEffect, useState } from "react";
import { adminErrorMessage } from "../../../lib/adminErrorMessage";
import { cargarDato, getDatos, pedirDatos } from "./api";
import { usePedido } from "./usePedido";

/** Cada cuánto se vuelve a mirar mientras el reloj trae los datos que se pidieron. */
const REFRESCO_MS = 15_000;

/**
 * Lo que mueve «Datos»: la lista de indicadores, pedir que se traigan los que tienen
 * fuente automática y cargar uno a mano. Tras cada cosa se vuelve a pedir la lista y queda
 * un aviso de lo que pasó (`{ tipo: "ok" | "error", texto }`).
 *
 * Traerlos no se espera dentro de la petición (las fuentes pueden tardar): se le pide al
 * reloj, y mientras está en ello la página mira cada quince segundos hasta que termina.
 * `ocupado` es «traer» o el id del indicador que se está cargando.
 */
export const useDatos = (activo) => {
  const [ocupado, setOcupado] = useState(null);
  const [aviso, setAviso] = useState(null);
  const datos = usePedido(getDatos, "datos", activo);
  const { recargar } = datos;
  const trayendo = Boolean(activo && datos.datos?.estado?.pedido);

  useEffect(() => {
    if (!trayendo) return undefined;
    const reloj = setInterval(() => document.visibilityState === "visible" && recargar(), REFRESCO_MS);
    return () => clearInterval(reloj);
  }, [trayendo, recargar]);

  const hacer = useCallback(
    async (quien, trabajo, dicho) => {
      setOcupado(quien);
      setAviso(null);
      try {
        const respuesta = await trabajo();
        setAviso({ tipo: "ok", texto: dicho(respuesta) });
        recargar();
        return true;
      } catch (error) {
        setAviso({ tipo: "error", texto: adminErrorMessage(error) });
        return false;
      } finally {
        setOcupado(null);
      }
    },
    [recargar],
  );

  const traer = useCallback(
    () => hacer("traer", pedirDatos, () => "Pedido: el sistema los está trayendo. Tarda un minuto como mucho y esta página se pone al día sola."),
    [hacer],
  );

  const cargar = useCallback(
    (indicador, cuerpo) =>
      hacer(
        indicador.id,
        () => cargarDato(indicador.id, cuerpo),
        (r) =>
          `${r.reemplazo ? "Dato corregido" : "Dato cargado"} en «${indicador.nombre}».` +
          (r.fotos_rehechas ? ` El termómetro se recalculó en ${r.fotos_rehechas} día(s).` : ""),
      ),
    [hacer],
  );

  return { datos, ocupado, aviso, trayendo, traer, cargar, quitarAviso: () => setAviso(null) };
};
