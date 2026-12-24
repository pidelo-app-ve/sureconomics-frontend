import { useCallback, useEffect, useState } from "react";
import { adminErrorMessage } from "../../../lib/adminErrorMessage";
import { aprobarHecho, descartarHecho, encenderLectura, getLectura, getOpcionesDeRevision, reintentarLectura } from "./api";
import { usePedido } from "./usePedido";

/** Cada cuánto se vuelve a pedir la lista mientras la IA tiene cola por leer. */
const REFRESCO_MS = 30_000;

/**
 * Lo que mueve «Lectura de noticias»: la vista y la página que se piden, las opciones
 * para corregir (una vez), las tres decisiones sobre un hecho y los botones del Admin
 * (encender, sumar los titulares de Última hora y reintentar lo que falló). Tras cada
 * cosa se vuelve a pedir la lista (los contadores cambian) y queda un aviso de lo que pasó.
 *
 * Mientras la lectura está encendida y queda cola, la lista se pide sola cada medio
 * minuto, para ver cómo avanza sin recargar la página; `cargando` es falso en esos
 * refrescos callados (la lista no se atenúa).
 *
 * `ocupado` es el número del hecho que se está decidiendo (o «activa», «titulares» o
 * «reintentar», los botones del Admin); `aviso` es `{ tipo: "ok" | "error", texto }`.
 */
export const useLectura = (activo) => {
  const [vista, setVista] = useState("revisar");
  const [pagina, setPagina] = useState(1);
  const [ocupado, setOcupado] = useState(null);
  const [aviso, setAviso] = useState(null);
  const [callado, setCallado] = useState(false);
  const lectura = usePedido(() => getLectura(vista, pagina), `${vista}|${pagina}`, activo);
  const opciones = usePedido(getOpcionesDeRevision, "opciones", activo);

  const estado = lectura.datos?.estado;
  const leyendo = Boolean(activo && estado?.activa && estado.publicaciones?.pendiente > 0);
  const { recargar } = lectura;
  useEffect(() => {
    if (!leyendo) return undefined;
    const reloj = setInterval(() => {
      if (document.visibilityState !== "visible") return;
      setCallado(true);
      recargar();
    }, REFRESCO_MS);
    return () => clearInterval(reloj);
  }, [leyendo, recargar]);
  useEffect(() => {
    if (lectura.estado !== "cargando") setCallado(false);
  }, [lectura.estado]);

  const cambiarVista = useCallback((clave) => {
    setVista(clave);
    setPagina(1);
    setAviso(null);
  }, []);

  /** Corre una decisión: marca quién está ocupado, avisa del resultado y recarga. */
  const decidir = useCallback(
    async (quien, trabajo, dicho) => {
      setOcupado(quien);
      setAviso(null);
      try {
        const hecho = await trabajo();
        setAviso({ tipo: "ok", texto: dicho(hecho) });
        lectura.recargar();
        opciones.recargar();
        return true;
      } catch (error) {
        setAviso({ tipo: "error", texto: adminErrorMessage(error) });
        return false;
      } finally {
        setOcupado(null);
      }
    },
    [lectura, opciones],
  );

  const aprobar = useCallback(
    (id, cambios = {}) =>
      decidir(
        id,
        () => aprobarHecho(id, cambios),
        (hecho) =>
          `${hecho.decision === "corregida" ? "Corregido y aprobado" : "Aprobado"}: ya cuenta en «${hecho.asunto?.nombre ?? "su asunto"}».` +
          (hecho.propuestas_unidas ? ` ${hecho.propuestas_unidas} propuesta(s) de la misma historia ya apuntan a ese asunto.` : ""),
      ),
    [decidir],
  );

  const descartar = useCallback(
    (id, motivo) => decidir(id, () => descartarHecho(id, motivo), () => "Descartado: no entra a ningún asunto."),
    [decidir],
  );

  const encender = useCallback(
    (activa) =>
      decidir(
        "activa",
        () => encenderLectura({ activa }),
        (e) =>
          activa
            ? `Lectura encendida: ${e.publicaciones.pendiente} noticia(s) por leer. La IA empieza ya y esta página se pone al día sola.`
            : "Lectura apagada: no se lee ni se gasta nada más.",
      ),
    [decidir],
  );

  const sumarTitulares = useCallback(
    (titulares) =>
      decidir(
        "titulares",
        () => encenderLectura({ titulares }),
        (e) =>
          titulares
            ? `Titulares de Última hora sumados: ${e.publicaciones.pendiente} publicación(es) por leer en total.` +
              (e.activa ? "" : " Empezarán a entrar cuando se encienda la lectura.")
            : "Los titulares de Última hora ya no entran; los que esperaban sin leer salieron de la cola.",
      ),
    [decidir],
  );

  const sumarMedios = useCallback(
    (medios) =>
      decidir(
        "medios",
        () => encenderLectura({ medios }),
        (e) =>
          medios
            ? `Noticias de los medios sumadas: ${e.publicaciones.pendiente} publicación(es) por leer en total.` +
              (e.activa ? "" : " Empezarán a entrar cuando se encienda la lectura.")
            : "Las noticias de los medios ya no entran; las que esperaban sin leer salieron de la cola.",
      ),
    [decidir],
  );

  const reintentar = useCallback(
    () => decidir("reintentar", reintentarLectura, (e) => `De vuelta a la cola: ${e.publicaciones.pendiente} noticia(s) por leer.`),
    [decidir],
  );

  return {
    vista,
    pagina,
    lectura,
    opciones,
    ocupado,
    aviso,
    cargando: lectura.estado === "cargando" && !callado,
    cambiarVista,
    irAPagina: setPagina,
    aprobar,
    descartar,
    encender,
    sumarTitulares,
    sumarMedios,
    reintentar,
    quitarAviso: () => setAviso(null),
  };
};
