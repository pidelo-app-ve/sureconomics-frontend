import { useCallback, useEffect, useState } from "react";
import { leerDelHtml, soltarDelHtml } from "../../api/quiosco";
import { pedirPagina } from "./api";

/** Dónde viaja en el HTML lo que la página necesita (lo pone `api/termometro.js`). */
const ID_DEL_TERMOMETRO = "se-termometro";

/**
 * Los datos de una página del Termómetro: `{ estado, datos, noExiste, recargar }`. Si venían
 * en el HTML se pintan sin pedir nada; si son viejos, se pintan y se piden los de ahora.
 */
export const usePagina = (pagina) => {
  const [delHtml] = useState(() => leerDelHtml(ID_DEL_TERMOMETRO, pagina));
  const [s, setS] = useState(() => ({ pagina, estado: delHtml ? "listo" : "cargando", datos: delHtml?.respuesta ?? null, noExiste: false }));
  const [vuelta, setVuelta] = useState(0);
  const vale = delHtml && !delHtml.vieja && s.pagina === pagina && vuelta === 0;

  useEffect(() => {
    soltarDelHtml(ID_DEL_TERMOMETRO);
    if (vale) return undefined;
    let vivo = true;
    setS((antes) => (antes.pagina === pagina && antes.datos ? antes : { pagina, estado: "cargando", datos: null, noExiste: false }));
    pedirPagina(pagina).then(
      (datos) => vivo && setS({ pagina, estado: "listo", datos, noExiste: false }),
      (error) => vivo && setS((antes) => (antes.pagina === pagina && antes.datos ? antes : { pagina, estado: "error", datos: null, noExiste: error?.status === 404 }))
    );
    return () => {
      vivo = false;
    };
    // `vale` solo importa al montar: al cambiar de página ya no hay nada del HTML.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pagina, vuelta]);

  const recargar = useCallback(() => setVuelta((n) => n + 1), []);
  // Al cambiar de página, lo de la anterior no se pinta ni un instante con el título de esta.
  return s.pagina === pagina ? { ...s, recargar } : { pagina, estado: "cargando", datos: null, noExiste: false, recargar };
};
