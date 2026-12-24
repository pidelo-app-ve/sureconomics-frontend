import { useEffect, useState } from "react";
import { trasLaFoto } from "../../../lib/trasLaFoto";
import { getResumen } from "../api";

/**
 * El Termómetro en la portada del sitio. Aquí solo se pregunta si está publicado: sus datos
 * esperan a la foto de la apertura y su código baja después, solo si hay qué enseñar. Va
 * debajo de la primera plana, así que al llegar no mueve lo que se está leyendo. Apagado en
 * el panel, o si algo falla, no se pinta nada.
 */
export const TermometroEnPortada = () => {
  const [listo, setListo] = useState(null);
  useEffect(() => {
    let vivo = true;
    trasLaFoto()
      .then(() => (vivo ? getResumen() : null))
      .then(async (resumen) => {
        if (!resumen) return;
        const { ModuloDelTermometro } = await import("./ModuloDelTermometro");
        if (vivo) setListo({ Modulo: ModuloDelTermometro, resumen });
      })
      .catch(() => {});
    return () => {
      vivo = false;
    };
  }, []);
  return listo ? <listo.Modulo resumen={listo.resumen} /> : null;
};
