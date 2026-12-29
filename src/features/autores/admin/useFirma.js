import { useEffect, useState } from "react";
import { getFirma } from "./api";

/**
 * Las fichas de quienes firman `texto`, tal como saldrán en la noticia. Lo resuelve el
 * servidor (la misma regla que la noticia), un momento después de dejar de escribir. Si no
 * contesta, ninguna: la firma se ve tal cual.
 */
export const useFirma = (texto) => {
  const [autores, setAutores] = useState([]);
  const firma = (texto ?? "").trim();
  useEffect(() => {
    if (!firma) {
      setAutores([]);
      return undefined;
    }
    let vivo = true;
    const espera = setTimeout(() => {
      getFirma(firma)
        .then((a) => vivo && setAutores(a))
        .catch(() => vivo && setAutores([]));
    }, 400);
    return () => {
      vivo = false;
      clearTimeout(espera);
    };
  }, [firma]);
  return autores;
};
