import { useCallback, useEffect, useState } from "react";
import { getPieces } from "../services/publicContentService";

/** Las mismas que manda el HTML del servidor (`api/equipo.js`). */
const CUANTAS = 30;

/** Las que ya vinieron en el HTML (`api/equipo.js`), si son de esta persona; o nulo. */
const piezasDelHtml = (slug) => {
  try {
    const datos = JSON.parse(document.getElementById("se-piezas-de-autor")?.textContent || "null");
    return datos?.autor === slug && Array.isArray(datos.filas) ? datos.filas : null;
  } catch {
    return null;
  }
};

/**
 * Lo que ha publicado, también lo que firma con otra persona: `{ filas, hayMas, cargarMas }`.
 * `filas` es nulo mientras llega; `total`, cuántas tiene según su ficha.
 */
export const usePiezasDeAutor = (slug, total) => {
  const [filas, setFilas] = useState(() => piezasDelHtml(slug));
  // La última página vino corta: no hay más, diga lo que diga la cuenta (se guarda un minuto).
  const [acabo, setAcabo] = useState(false);
  useEffect(() => {
    // Sin pedirlas otra vez: la lista que ya se veía no desaparece al arrancar.
    const suyas = piezasDelHtml(slug);
    setFilas(suyas);
    setAcabo(false);
    if (suyas) return undefined;
    let vivo = true;
    getPieces({ autor: slug, limit: CUANTAS })
      .then((r) => vivo && setFilas(r.filas))
      .catch(() => vivo && setFilas([]));
    return () => {
      vivo = false;
    };
  }, [slug]);

  const cargarMas = useCallback(() => {
    const pagina = Math.floor((filas?.length ?? 0) / CUANTAS) + 1;
    return getPieces({ autor: slug, limit: CUANTAS, page: pagina })
      .then((r) => {
        setAcabo(r.filas.length < CUANTAS);
        // Si entre una página y otra se publicó algo, la última de antes llega repetida.
        setFilas((antes) => [...antes, ...r.filas.filter((f) => !antes.some((a) => a.slug === f.slug))]);
      })
      .catch(() => {});
  }, [slug, filas]);

  const hayMas = !acabo && Boolean(filas?.length) && filas.length >= CUANTAS && filas.length < (total ?? 0);
  return { filas, hayMas, cargarMas };
};
