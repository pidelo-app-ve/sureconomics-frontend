import { useCallback, useEffect, useState } from "react";
import { userPublicRequest } from "../../lib/userApi";
import { NO_PARECE_PERSONA } from "../../hooks/useVerificacionHumana";
import { paraEnviar } from "./flujo";

const AVISO_ANTI_BOTS =
  "No pudimos completar la verificación de seguridad. Sus respuestas siguen aquí: espere unos segundos y pulse «Enviar respuestas» otra vez. Si usa una VPN o un bloqueador, desactívelo.";
const AVISO_DE_ENVIO = "No se pudo enviar. Sus respuestas siguen aquí: revise su conexión e inténtelo otra vez.";

/**
 * Lo que la página de la consulta privada necesita del servidor: el cuestionario de esa
 * clave (o «no existe») y mandar la respuesta. Recuerda en este navegador que ya se
 * respondió, para que la misma persona no la mande dos veces (no guarda nada más).
 */
const recordatorio = (clave) => `consulta_${clave}_enviada`;
const leer = (clave) => {
  try {
    return window.localStorage.getItem(recordatorio(clave)) === "1";
  } catch {
    return false;
  }
};
const apuntar = (clave) => {
  try {
    window.localStorage.setItem(recordatorio(clave), "1");
  } catch {
    /* sin almacenamiento (ventana privada): se puede responder, pero no se recuerda */
  }
};

export const useConsulta = (clave) => {
  const [estado, setEstado] = useState(() => (leer(clave) ? "ya" : "cargando"));
  const [definicion, setDefinicion] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (leer(clave)) return undefined;
    let vigente = true;
    userPublicRequest(`/consultas/${encodeURIComponent(clave)}`)
      .then((d) => {
        if (!vigente) return;
        setDefinicion(d);
        setEstado("inicio");
      })
      .catch(() => vigente && setEstado("no_existe"));
    return () => {
      vigente = false;
    };
  }, [clave]);

  /**
   * Manda lo respondido. `humano` (`useVerificacionHumana`) da el permiso anti-bots, que
   * vale una sola vez y caduca: si el servidor lo rechaza, se pide otro y se reintenta una
   * vez sin molestar. Si aun así no se puede, las respuestas siguen en pantalla.
   */
  const enviar = useCallback(
    async (respuestas, humano, intento = 1) => {
      setEstado("enviando");
      setError(null);
      try {
        const turnstile = await humano.pedirToken();
        if (turnstile === null) throw Object.assign(new Error("turnstile"), { code: NO_PARECE_PERSONA });
        const res = await userPublicRequest(`/consultas/${encodeURIComponent(clave)}/respuestas`, {
          method: "POST",
          json: { respuestas: paraEnviar(definicion, respuestas), turnstile },
        });
        apuntar(clave);
        setEstado(res?.estado === "fuera_de_marco" ? "fuera" : "gracias");
      } catch (err) {
        humano.reiniciar();
        const deBots = err?.code === NO_PARECE_PERSONA;
        if (deBots && err.message !== "turnstile" && intento === 1) return enviar(respuestas, humano, 2);
        setError(deBots ? AVISO_ANTI_BOTS : AVISO_DE_ENVIO);
        setEstado("preguntas");
      }
      return undefined;
    },
    [clave, definicion],
  );

  return { estado, setEstado, definicion, error, enviar };
};
