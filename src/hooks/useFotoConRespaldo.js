import { useState } from "react";

/**
 * Los atributos de una `<img>` con tallas (`{ src, srcSet, sizes }`) y su plan B: si la
 * talla elegida no carga (un 404 porque el servidor no la generó, un corte de red), la
 * `<img>` se queda solo con la original (`original`) y el navegador la pide. Como hace
 * `CardMedia` con las tallas pequeñas.
 *
 * `src` ya no es la original sino una talla (`imagenAncho`, 30-nov-2026): la original se
 * pasa aparte, y solo se pide si las tallas fallan. Sin `original`, el plan B es `src`.
 *
 * Una sola vez por foto: ya sin tallas no hay `onError`, así que si la original tampoco
 * carga no hay bucle. Lo que se recuerda es qué `srcSet` falló, no un sí o un no: si la
 * misma `<img>` pasa a otra foto (otra edición, otra pieza), esa vuelve a probar sus tallas.
 *
 * Sin `srcSet` devuelve solo `src`, tal cual.
 */
export const useFotoConRespaldo = ({ src, srcSet, sizes, original }) => {
  const [fallida, setFallida] = useState(null);
  if (!srcSet) return { src };
  if (fallida === srcSet) return { src: original || src };
  return { src, srcSet, sizes, onError: () => setFallida(srcSet) };
};
