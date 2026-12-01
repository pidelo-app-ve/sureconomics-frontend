/**
 * El estado del estudio de una pieza: su ficha, los textos del post, la foto de fondo y sus
 * ajustes, y las versiones de imagen con IA de esta sesión. La plantilla del equipo va
 * aparte (`usePlantilla`).
 *
 * La foto de fondo puede ser la de la pieza (su talla de 1400 de `/media`, del mismo
 * origen), una que se sube, arrastra o pega (se queda en el navegador) o una versión de la
 * IA. Solo esta última añade al copy la línea «Imagen generada con IA.» (la imagen no
 * lleva rótulo: decisión editorial de Ramón, dic-2026).
 */
import { useCallback, useEffect, useMemo, useState } from "react";
import { getFicha, proponerTextos } from "./api";
import { cargarImagen } from "./dibujo";
import { conLineaDeIa } from "./utils";

/** La foto entra recortada, centrada y nítida («Suavizar» apagado). */
const AJUSTES_INICIALES = { zoom: 1, posX: 50, posY: 50, suavizar: false };
const claveDeVersiones = (id) => `sureconomics_estudio_versiones_${id}`;

const leerVersiones = (id) => {
  try {
    const crudo = window.sessionStorage.getItem(claveDeVersiones(id));
    const lista = crudo ? JSON.parse(crudo) : [];
    return Array.isArray(lista) ? lista : [];
  } catch {
    return [];
  }
};

const guardarVersiones = (id, lista) => {
  try {
    window.sessionStorage.setItem(claveDeVersiones(id), JSON.stringify(lista.slice(-12)));
  } catch {
    // Sin almacenamiento (modo privado) las versiones duran lo que la página.
  }
};

const textosDe = (t) => {
  const primera = t?.opciones?.[0] ?? { titular: "", bajada: "" };
  return {
    opciones: t?.opciones ?? [],
    elegida: 0,
    titular: primera.titular,
    bajada: primera.bajada,
    etiqueta: t?.etiqueta ?? "",
    copy: t?.copy ?? "",
    nota: t?.nota_editorial ?? "",
    avisos: t?.avisos ?? [],
    conIa: Boolean(t?.con_ia),
  };
};

export const useEstudio = (piezaId) => {
  const [ficha, setFicha] = useState(null);
  const [carga, setCarga] = useState({ status: "idle", error: null });
  const [textos, setTextos] = useState(textosDe(null));
  const [proponiendo, setProponiendo] = useState(false);
  const [foto, setFoto] = useState(null); // { url, cruzada, imagenIa, origen, id? }
  const [fotoIm, setFotoIm] = useState(null);
  const [errorDeFoto, setErrorDeFoto] = useState(null);
  const [ajustesDeFoto, setAjustesDeFoto] = useState(AJUSTES_INICIALES);
  const [versiones, setVersiones] = useState([]);
  const [imagenes, setImagenes] = useState(null);

  useEffect(() => {
    if (!piezaId) return undefined;
    let vigente = true;
    setCarga({ status: "loading", error: null });
    getFicha(piezaId)
      .then((f) => {
        if (!vigente) return;
        setFicha(f);
        setTextos(textosDe(f.textos));
        setImagenes(f.imagenes);
        setFoto(f.foto ? { url: f.foto.url, cruzada: f.foto.cruzada, imagenIa: false, origen: "pieza" } : null);
        setAjustesDeFoto(AJUSTES_INICIALES);
        setVersiones(leerVersiones(piezaId));
        setCarga({ status: "success", error: null });
      })
      .catch((error) => vigente && setCarga({ status: "error", error }));
    return () => {
      vigente = false;
    };
  }, [piezaId]);

  useEffect(() => {
    if (!foto?.url) {
      setFotoIm(null);
      return undefined;
    }
    let vigente = true;
    setErrorDeFoto(null);
    cargarImagen(foto.url, { cruzada: foto.cruzada })
      .then((im) => vigente && setFotoIm(im))
      .catch(() => {
        if (!vigente) return;
        setFotoIm(null);
        setErrorDeFoto("No se pudo cargar la foto. Suba otra o arrástrela aquí.");
      });
    return () => {
      vigente = false;
    };
  }, [foto]);

  const proponer = useCallback(async () => {
    setProponiendo(true);
    try {
      const evitar = textos.conIa ? textos.opciones.map((o) => o.titular) : [];
      setTextos(textosDe(await proponerTextos(piezaId, evitar)));
    } finally {
      setProponiendo(false);
    }
  }, [piezaId, textos]);

  const elegirOpcion = useCallback((i) => {
    setTextos((t) => ({ ...t, elegida: i, titular: t.opciones[i]?.titular ?? t.titular, bajada: t.opciones[i]?.bajada ?? t.bajada }));
  }, []);

  const cambiarTexto = useCallback((campo, valor) => setTextos((t) => ({ ...t, [campo]: valor })), []);

  /** Una foto que se sube, arrastra o pega: se queda en el navegador (no es de IA). */
  const usarArchivo = useCallback((archivo) => {
    if (!archivo || !String(archivo.type).startsWith("image/")) {
      setErrorDeFoto("Eso no es una imagen: use un JPG, PNG o WebP.");
      return;
    }
    // El archivo se guarda: «Pasar una foto a vertical» lo sube si se elige «La que está en el post».
    setFoto({ url: URL.createObjectURL(archivo), cruzada: false, imagenIa: false, origen: "archivo", archivo });
  }, []);

  const usarFotoDeLaPieza = useCallback(() => {
    if (ficha?.foto) setFoto({ url: ficha.foto.url, cruzada: ficha.foto.cruzada, imagenIa: false, origen: "pieza" });
  }, [ficha]);

  /** Una imagen de la IA: pasa a ser el fondo y entra en el historial de la sesión. */
  const agregarVersion = useCallback(
    (version) => {
      setVersiones((lista) => {
        const nueva = [...lista.filter((v) => v.id !== version.id), version];
        guardarVersiones(piezaId, nueva);
        return nueva;
      });
      setFoto({ url: version.url, cruzada: false, imagenIa: true, origen: "ia", id: version.id });
      setAjustesDeFoto(AJUSTES_INICIALES);
    },
    [piezaId],
  );

  const usarVersion = useCallback((v) => setFoto({ url: v.url, cruzada: false, imagenIa: true, origen: "ia", id: v.id }), []);

  const copyFinal = useMemo(() => conLineaDeIa(textos.copy, Boolean(foto?.imagenIa)), [textos.copy, foto]);

  return {
    ficha,
    carga,
    textos,
    proponiendo,
    proponer,
    elegirOpcion,
    cambiarTexto,
    foto,
    fotoIm,
    errorDeFoto,
    ajustesDeFoto,
    setAjustesDeFoto,
    usarArchivo,
    usarFotoDeLaPieza,
    versiones,
    agregarVersion,
    usarVersion,
    imagenes,
    setImagenes,
    copyFinal,
    setFicha,
  };
};
