import { useCallback, useEffect, useState } from "react";
import { getEquipo } from "../../services/publicContentService";

/** Las fichas que ya vinieron en el HTML (`api/equipo.js` y `api/pagina.js`), o nulo. */
const equipoDelHtml = () => {
  try {
    const personas = JSON.parse(document.getElementById("se-equipo")?.textContent || "null");
    return Array.isArray(personas) && personas.length ? personas : null;
  } catch {
    return null;
  }
};

/**
 * El equipo, para «Quiénes somos» y la página de cada persona: `{ personas, error,
 * reintentar }`. `personas` es nulo mientras llega. Si la página vino con ellas dentro no
 * se piden: lo que ya se veía no desaparece al arrancar.
 */
export const useEquipo = () => {
  const [estado, setEstado] = useState(() => ({ personas: equipoDelHtml(), error: null }));
  const pedir = useCallback(() => {
    setEstado({ personas: null, error: null });
    return getEquipo().then(
      (personas) => setEstado({ personas, error: null }),
      (error) => setEstado({ personas: null, error })
    );
  }, []);
  useEffect(() => {
    if (!equipoDelHtml()) pedir();
  }, [pedir]);
  return { ...estado, reintentar: pedir };
};
