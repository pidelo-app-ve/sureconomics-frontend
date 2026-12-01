/**
 * La plantilla del post: la del equipo (guardada en el servidor, la misma para todos) y la
 * de esta sesión, que cambia al arrastrar o con los deslizadores. «Guardar posición como
 * plantilla» sube la de la sesión para todo el equipo; «Volver a la del equipo» la
 * descarta. El logo del equipo se sube una vez y queda en la plantilla.
 */
import { useCallback, useEffect, useState } from "react";
import { getPlantilla, guardarPlantilla, quitarLogo, subirLogo } from "./api";
import { cargarImagen } from "./dibujo";
import { mover, sanearPlantilla } from "./utils";

export const usePlantilla = () => {
  const [equipo, setEquipo] = useState(null);
  const [plantilla, setPlantilla] = useState(() => sanearPlantilla({}));
  const [logoIm, setLogoIm] = useState(null);
  const [ocupada, setOcupada] = useState(false);

  const adoptar = useCallback((datos) => {
    setEquipo(datos);
    setPlantilla(sanearPlantilla(datos));
  }, []);

  useEffect(() => {
    getPlantilla()
      .then(adoptar)
      .catch(() => setEquipo(null));
  }, [adoptar]);

  useEffect(() => {
    const url = equipo?.logo?.url;
    if (!url) {
      setLogoIm(null);
      return undefined;
    }
    let vigente = true;
    cargarImagen(url, { cruzada: /^https?:/.test(url) })
      .then((im) => vigente && setLogoIm(im))
      .catch(() => vigente && setLogoIm(null));
    return () => {
      vigente = false;
    };
  }, [equipo?.logo?.url]);

  const moverElemento = useCallback((elemento, dx, dy) => setPlantilla((p) => mover(p, elemento, dx, dy)), []);
  const cambiar = useCallback((campo, valor) => setPlantilla((p) => sanearPlantilla({ ...p, [campo]: valor })), []);
  const volverALaDelEquipo = useCallback(() => setPlantilla(sanearPlantilla(equipo ?? {})), [equipo]);

  const conEspera = useCallback(
    async (accion) => {
      setOcupada(true);
      try {
        adoptar(await accion());
      } finally {
        setOcupada(false);
      }
    },
    [adoptar],
  );

  return {
    plantilla,
    equipo,
    logoIm,
    ocupada,
    moverElemento,
    cambiar,
    volverALaDelEquipo,
    guardar: () => conEspera(() => guardarPlantilla(plantilla)),
    subirLogo: (archivo) => conEspera(() => subirLogo(archivo)),
    quitarLogo: () => conEspera(() => quitarLogo()),
  };
};
