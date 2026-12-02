import { useCallback, useEffect, useRef, useState } from "react";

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
