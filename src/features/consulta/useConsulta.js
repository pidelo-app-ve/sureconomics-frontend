import { useCallback, useEffect, useState } from "react";
import { userPublicRequest } from "../../lib/userApi";
import { paraEnviar } from "./flujo";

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

  /** Manda lo respondido; `turnstile`: el token de la verificación (o vacío). */
  const enviar = useCallback(
    async (respuestas, turnstile) => {
      setEstado("enviando");
      setError(null);
      try {
        const res = await userPublicRequest(`/consultas/${encodeURIComponent(clave)}/respuestas`, {
          method: "POST",
          json: { respuestas: paraEnviar(definicion, respuestas), turnstile: turnstile ?? "" },
        });
        apuntar(clave);
        setEstado(res?.estado === "fuera_de_marco" ? "fuera" : "gracias");
      } catch (err) {
        setError(err?.message || "No se pudo enviar. Revise su conexión e inténtelo otra vez.");
        setEstado("preguntas");
      }
    },
    [clave, definicion],
  );

  return { estado, setEstado, definicion, error, enviar };
};
