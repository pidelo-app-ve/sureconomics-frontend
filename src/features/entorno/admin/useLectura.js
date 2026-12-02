import { useCallback, useState } from "react";
import { adminErrorMessage } from "../../../lib/adminErrorMessage";
import { aprobarHecho, descartarHecho, encenderLectura, getLectura, getOpcionesDeRevision } from "./api";
import { usePedido } from "./usePedido";

/**
 * Lo que mueve «Lectura de noticias»: la vista y la página que se piden, las opciones
 * para corregir (una vez) y las tres decisiones sobre un hecho. Tras cada decisión se
 * vuelve a pedir la lista (los contadores cambian) y queda un aviso de lo que pasó.
 *
 * `ocupado` es el número del hecho que se está decidiendo (o «activa», al encender);
 * `aviso` es `{ tipo: "ok" | "error", texto }`.
 */
export const useLectura = (activo) => {
  const [vista, setVista] = useState("revisar");
  const [pagina, setPagina] = useState(1);
  const [ocupado, setOcupado] = useState(null);
  const [aviso, setAviso] = useState(null);
  const lectura = usePedido(() => getLectura(vista, pagina), `${vista}|${pagina}`, activo);
  const opciones = usePedido(getOpcionesDeRevision, "opciones", activo);

  const cambiarVista = useCallback((clave) => {
    setVista(clave);
    setPagina(1);
    setAviso(null);
  }, []);

  /** Corre una decisión: marca quién está ocupado, avisa del resultado y recarga. */
  const decidir = useCallback(
    async (quien, trabajo, dicho) => {
      setOcupado(quien);
      setAviso(null);
      try {
        const hecho = await trabajo();
        setAviso({ tipo: "ok", texto: dicho(hecho) });
        lectura.recargar();
        opciones.recargar();
        return true;
      } catch (error) {
        setAviso({ tipo: "error", texto: adminErrorMessage(error) });
        return false;
      } finally {
        setOcupado(null);
      }
    },
    [lectura, opciones],
  );

  const aprobar = useCallback(
    (id, cambios = {}) =>
      decidir(
        id,
        () => aprobarHecho(id, cambios),
        (hecho) =>
          `${hecho.decision === "corregida" ? "Corregido y aprobado" : "Aprobado"}: ya cuenta en «${hecho.asunto?.nombre ?? "su asunto"}».` +
          (hecho.propuestas_unidas ? ` ${hecho.propuestas_unidas} propuesta(s) de la misma historia ya apuntan a ese asunto.` : ""),
      ),
    [decidir],
  );

  const descartar = useCallback(
    (id, motivo) => decidir(id, () => descartarHecho(id, motivo), () => "Descartado: no entra a ningún asunto."),
    [decidir],
  );

  const encender = useCallback(
    (activa) =>
      decidir(
        "activa",
        () => encenderLectura(activa),
        () => (activa ? "Lectura encendida: en unos minutos empieza a leer lo publicado." : "Lectura apagada: no se lee ni se gasta nada más."),
      ),
    [decidir],
  );

  return { vista, pagina, lectura, opciones, ocupado, aviso, cambiarVista, irAPagina: setPagina, aprobar, descartar, encender, quitarAviso: () => setAviso(null) };
};
