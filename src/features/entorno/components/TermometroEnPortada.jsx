import { useEffect, useState } from "react";
import { useIdioma } from "../../../i18n/ProveedorIdioma";
import { cargarZonas } from "../../../i18n/motor";
import { trasLaFoto } from "../../../lib/trasLaFoto";
import { getHistoria } from "../api";
import { pedirResumen, resumenYa } from "../resumenDePortada";

/**
 * El módulo del Termómetro en la portada del sitio. Aquí solo se pregunta si está publicado:
 * su historia y su código esperan a la foto de la apertura y bajan solo si hay qué enseñar.
 * Si ya se sabe que lo hay (el resumen vino en el HTML), se le guarda el sitio mientras
 * llega: sin eso, a quien ya estaba leyendo más abajo se le movía la página. Apagado en el
 * panel, o si algo falla, no se pinta nada.
 */
export const TermometroEnPortada = () => {
  const { lang } = useIdioma();
  const [listo, setListo] = useState(null);
  const [seEspera, setSeEspera] = useState(() => Boolean(resumenYa()));
  useEffect(() => {
    let vivo = true;
    const cargar = async () => {
      await trasLaFoto();
      const resumen = vivo ? await pedirResumen() : null;
      if (!resumen) return;
      const [[{ ModuloDelTermometro }], historia] = await Promise.all([
        Promise.all([import("./ModuloDelTermometro"), cargarZonas(lang, ["termometro"])]),
        getHistoria().catch(() => null),
      ]);
      if (vivo) setListo({ Modulo: ModuloDelTermometro, resumen, historia });
    };
    cargar()
      .catch(() => {})
      .finally(() => vivo && setSeEspera(false));
    return () => {
      vivo = false;
    };
  }, [lang]);
  if (listo) return <listo.Modulo resumen={listo.resumen} historia={listo.historia} />;
  return seEspera ? <div className="se-termo-hueco" aria-hidden="true" /> : null;
};
